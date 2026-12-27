// Runtime schemas for content-as-data: visuals and widget specs (keyed by SPEC interaction names).
// A widget type listed in WIDGET_SPECS is "built": it has a schema here and a component in src/widgets/kinds/.
// tests/widgets.test.ts checks the two sides match.
import { check, s, type Schema } from "../schema";
import type { AnswerCheck, Respond, WidgetSpec } from "./types";
import { lineObject } from "./line-values";
import { VISUAL_SCHEMA } from "./visual-schema";
import { MORE_WIDGET_SPECS, option, respondProblems } from "./widget-specs";

export { VISUAL_SCHEMA } from "./visual-schema";
const card = s.custom("card {label?, value, visual?, say?, alt?}", (v, path) => {
  const out = check(s.obj({ label: s.opt(s.text()), value: s.text(), visual: s.opt(VISUAL_SCHEMA), say: s.opt(s.text()), alt: s.opt(s.text()) }), v, path);
  const c = v as { label?: unknown; visual?: unknown };
  if (!out.length && c.label === undefined && c.visual === undefined) out.push(`${path}: a card needs a label or a visual`);
  return out;
});
/** Choice widgets: read the options aloud after the question (default: when any option has `say`). */
const readOptions = s.opt(s.bool());
const show = s.opt(VISUAL_SCHEMA); // optional: no picture beside the question

/** A drag-order end label: text, or {label, say} (round 9: ends are spoken on tap, `say` when given). */
const orderEnd = s.union(s.str(), s.obj({ label: s.text(), say: s.opt(s.text()) }));

export interface WidgetSpecDef {
  schema: Schema;
  /** How answers from this widget are compared when the item doesn't say: a kind, or built from the spec. */
  check: AnswerCheck["kind"] | ((spec: never) => AnswerCheck);
  /** Extra consistency checks between the spec and the expected answer. */
  answerProblems?: (spec: never, answer: unknown) => string[];
}

type Base10Spec = Extract<WidgetSpec, { type: "base-10-build" }>;
/** Value of a block count ({hundreds?, tens, ones}) or a plain number. */
export const blocksValue = (b: number | { hundreds?: number; tens: number; ones: number }) =>
  typeof b === "number" ? b : (b.hundreds ?? 0) * 100 + b.tens * 10 + b.ones;
function base10Problems(spec: Base10Spec, a: unknown): string[] {
  const out: string[] = [];
  if (spec.answer === "blocks") {
    const b = a as { hundreds?: number; tens?: number; ones?: number };
    if (typeof b !== "object" || b === null || typeof b.tens !== "number" || typeof b.ones !== "number")
      return [`answer must be the blocks left, {hundreds?, tens, ones}`];
    if (blocksValue(b as { tens: number; ones: number }) !== spec.target) out.push(`answer's blocks must make target ${spec.target}`);
    if (b.tens > 19 || b.ones > 19 || (b.hundreds ?? 0) > 9) out.push(`answer needs more blocks than the mat holds (≤ 9 hundreds, 19 tens, 19 ones)`);
  } else if (a !== spec.target) out.push(`answer must equal target ${spec.target}`);
  if (spec.start !== undefined) {
    const v = blocksValue(spec.start);
    if (spec.only === "remove" && spec.target > v) out.push(`only "remove": target ${spec.target} is more than the start ${v}`);
    if (spec.only === "add" && spec.target < v) out.push(`only "add": target ${spec.target} is less than the start ${v}`);
  } else if (spec.only === "remove") out.push(`only "remove" needs start blocks`);
  return out;
}

const uniqueValues = (xs: { value: string }[], what: string) =>
  new Set(xs.map((x) => x.value)).size === xs.length ? [] : [`${what} values must be unique`];

const BASE_WIDGET_SPECS: Record<Exclude<WidgetSpec["type"], keyof typeof MORE_WIDGET_SPECS>, WidgetSpecDef> = {
  "number-entry": {
    schema: s.obj({
      type: s.lit("number-entry"),
      show,
      maxDigits: s.opt(s.int(1, 12)),
      allowNegative: s.opt(s.bool()),
      allowDecimal: s.opt(s.bool()),
      unit: s.opt(s.str()),
    }),
    check: "number",
    answerProblems: (spec: Pick<Respond, "allowDecimal" | "allowNegative">, a) => respondProblems(spec, a), // the pad has a "." only if the pack asks for one
  },
  "single-choice": {
    schema: s.obj({ type: s.lit("single-choice"), show, options: s.arr(option, 2), readOptions }),
    check: "choice",
    answerProblems: (spec: { options: { value: string }[] }, a) => [
      ...uniqueValues(spec.options, "option"),
      ...(spec.options.some((o) => o.value === a) ? [] : [`answer ${JSON.stringify(a)} is not one of the options`]),
    ],
  },
  "multi-choice": {
    schema: s.obj({ type: s.lit("multi-choice"), show, options: s.arr(option, 2), readOptions }),
    check: "set",
    answerProblems: (spec: { options: { value: string }[] }, a) =>
      Array.isArray(a) && a.every((v) => spec.options.some((o) => o.value === v))
        ? uniqueValues(spec.options, "option")
        : [`answer must be a list of option values`],
  },
  "true-false": {
    schema: s.obj({ type: s.lit("true-false"), show, statement: s.opt(s.text()) }),
    check: "choice",
    answerProblems: (_spec, a) => (a === "true" || a === "false" ? [] : [`answer must be "true" or "false"`]),
  },
  "text-entry": {
    schema: s.obj({ type: s.lit("text-entry"), show, placeholder: s.opt(s.str()), maxLength: s.opt(s.int(1, 500)) }),
    check: "text",
    answerProblems: (_spec, a) => (typeof a === "string" && a.trim() ? [] : [`answer must be non-empty text`]),
  },
  "fill-blanks": {
    schema: s.obj({
      type: s.lit("fill-blanks"),
      show,
      text: s.text(),
      blanks: s.arr(s.obj({ input: s.str(["number", "text"]) }), 1),
      anyOrder: s.opt(s.union(s.lit(true), s.arr(s.arr(s.int(0, 50), 2), 1))),
    }),
    // anyOrder on the widget is shorthand for the same option on the default "list" check.
    check: ((spec: { anyOrder?: true | number[][] }) => (spec.anyOrder ? { kind: "list", anyOrder: spec.anyOrder } : { kind: "list" })) as (spec: never) => AnswerCheck,
    answerProblems: (spec: { text: string; blanks: unknown[]; anyOrder?: true | number[][] }, a) => {
      const slots = [...spec.text.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1]));
      const out: string[] = [];
      if (Array.isArray(spec.anyOrder)) {
        const all = spec.anyOrder.flat();
        if (all.some((i) => i >= spec.blanks.length)) out.push(`anyOrder names a blank that doesn't exist`);
        if (new Set(all).size !== all.length) out.push(`anyOrder groups must not share a blank`);
      }
      if (slots.length !== spec.blanks.length || slots.some((n, i) => n !== i))
        out.push(`text must contain {0}…{${spec.blanks.length - 1}} once each, in order`);
      if (/\{\{|\}\}/.test(spec.text))
        out.push(`text would show stray braces: in a whole "{expression}", write a blank as {0}, not {{0}}`);
      if (!Array.isArray(a) || a.length !== spec.blanks.length) out.push(`answer must have one entry per blank`);
      return out;
    },
  },
  "drag-order": {
    schema: s.obj({ type: s.lit("drag-order"), show, items: s.arr(card, 2), ends: s.opt(s.tuple(orderEnd, orderEnd)) }),
    check: "list",
    answerProblems: (spec: { items: { value: string }[] }, a) =>
      Array.isArray(a) && a.length === spec.items.length && spec.items.every((i) => a.includes(i.value))
        ? uniqueValues(spec.items, "item")
        : [`answer must list every item value once`],
  },
  "drag-sort": {
    schema: s.obj({ type: s.lit("drag-sort"), show, items: s.arr(card, 1), buckets: s.arr(card, 2) }),
    check: "pairs",
    answerProblems: (spec: { items: { value: string }[]; buckets: { value: string }[] }, a) =>
      Array.isArray(a) &&
      a.length === spec.items.length &&
      a.every((p) => Array.isArray(p) && spec.items.some((i) => i.value === p[0]) && spec.buckets.some((b) => b.value === p[1]))
        ? [...uniqueValues(spec.items, "item"), ...uniqueValues(spec.buckets, "bucket")]
        : [`answer must be one [item, bucket] pair per item`],
  },
  "match-pairs": {
    schema: s.obj({ type: s.lit("match-pairs"), show, left: s.arr(card, 2), right: s.arr(card, 2) }),
    check: "pairs",
    answerProblems: (spec: { left: { value: string }[]; right: { value: string }[] }, a) =>
      Array.isArray(a) &&
      a.length === spec.left.length &&
      a.every((p) => Array.isArray(p) && spec.left.some((i) => i.value === p[0]) && spec.right.some((b) => b.value === p[1]))
        ? [...uniqueValues(spec.left, "left"), ...uniqueValues(spec.right, "right")]
        : [`answer must pair every left card with a right card`],
  },
  "number-line-place": {
    schema: lineObject({
      type: s.lit("number-line-place"),
      show,
      min: s.num(),
      max: s.num(),
      step: s.opt(s.num({ min: 0 })),
      labelEvery: s.opt(s.num({ min: 0 })),
      denominator: s.opt(s.int(2, 24)),
      mixed: s.opt(s.bool()),
      readout: s.opt(s.bool()),
      unmarked: s.opt(s.bool()), // round 9: only the ends marked, for estimating (grade with check {kind: "number", tolerance})
    }),
    // fraction mode (denominator): the child's point is submitted as n/d and graded by value, so 2/4 = 1/2
    check: ((spec: { denominator?: number }) => ({ kind: spec.denominator ? "fraction" : "number" })) as (spec: never) => AnswerCheck,
    answerProblems: (spec: { min: number; max: number; denominator?: number }, a) => {
      if (!spec.denominator) return typeof a === "number" && a >= spec.min && a <= spec.max ? [] : [`answer must be a number on the line`];
      const f = a as { w?: number; n?: number; d?: number };
      if (typeof f !== "object" || f === null || typeof f.n !== "number" || typeof f.d !== "number" || !f.d) return [`fraction mode: answer must be a fraction, frac(n, d) or mixed(w, n, d)`];
      const v = (f.w ?? 0) + f.n / f.d;
      if (v < spec.min - 1e-9 || v > spec.max + 1e-9) return [`answer ${v} is off the line`];
      return Math.abs(v * spec.denominator - Math.round(v * spec.denominator)) < 1e-9 ? [] : [`answer isn't on a 1/${spec.denominator} tick, so it can't be placed`];
    },
  },
  "base-10-build": {
    schema: s.obj({
      type: s.lit("base-10-build"),
      target: s.int(0, 999),
      hundreds: s.opt(s.bool()),
      start: s.opt(s.union(s.int(0, 999), s.obj({ hundreds: s.opt(s.int(0, 9)), tens: s.int(0, 19), ones: s.int(0, 19) }))),
      exchange: s.opt(s.bool()),
      only: s.opt(s.str(["add", "remove"])),
      answer: s.opt(s.str(["value", "blocks"])),
    }),
    check: ((spec: { answer?: string }) => ({ kind: spec.answer === "blocks" ? "tens_ones" : "number" })) as (spec: never) => AnswerCheck,
    answerProblems: (spec: Base10Spec, a) => base10Problems(spec, a),
  },
  "bundle-tens": {
    schema: s.obj({ type: s.lit("bundle-tens"), count: s.int(1, 60), ask: s.bool() }),
    check: "tens_ones",
    answerProblems: (spec: { count: number }, a) => {
      const x = a as { tens?: number; ones?: number };
      return x?.tens === Math.floor(spec.count / 10) && x?.ones === spec.count % 10 ? [] : [`answer must be the tens/ones of ${spec.count}`];
    },
  },
  "tens-ones": {
    schema: s.obj({ type: s.lit("tens-ones"), show }),
    check: "tens_ones",
    answerProblems: (_spec, a) =>
      typeof a === "object" && a !== null && "tens" in a && "ones" in a ? [] : [`answer must be {tens, ones}`],
  },
};

/** Every built widget: the original set above plus ./widget-specs.ts. */
export const WIDGET_SPECS: Record<WidgetSpec["type"], WidgetSpecDef> = { ...BASE_WIDGET_SPECS, ...MORE_WIDGET_SPECS };

/** Old widget type names → SPEC interaction names. */
export const LEGACY_WIDGET_TYPES: Record<string, WidgetSpec["type"]> = {
  number: "number-entry",
  choice: "single-choice",
  build: "base-10-build",
  bundle: "bundle-tens",
  tens_ones: "tens-ones",
  "other:bundle-tens": "bundle-tens",
  "other:tens-ones": "tens-ones",
  "other:place-objects": "place-objects",
};

/** The comparison a widget's answers get when the item/your-turn doesn't declare one. */
export function defaultCheck(widget: { type: string } | undefined): AnswerCheck | undefined {
  if (!widget) return undefined;
  const w = normaliseWidget(widget);
  const c = WIDGET_SPECS[w.type as WidgetSpec["type"]]?.check;
  if (!c) return undefined;
  if (typeof c === "function") return (c as (spec: unknown) => AnswerCheck)(w);
  return c !== "blanks" ? ({ kind: c } as AnswerCheck) : undefined;
}

/** Can the widget begin from work already done (its `start`)? Then a lesson can carry a child's work from step to step. */
export const takesStart = (type: string): boolean => {
  const schema = WIDGET_SPECS[type as WidgetSpec["type"]]?.schema;
  return schema?.t === "object" && "start" in schema.props;
};

export const isBuiltWidget = (type: string): type is WidgetSpec["type"] => type in WIDGET_SPECS;

/** Rename legacy widget types; returns the same object when nothing changes. */
export function normaliseWidget<T extends { type: string }>(w: T): T {
  const t = LEGACY_WIDGET_TYPES[w.type];
  return t ? { ...w, type: t } : w;
}

/** Problems with a widget spec. Unbuilt (but valid vocabulary) types are reported via `unbuilt`, not as problems. */
export function widgetProblems(w: unknown, path: string, answer?: unknown, unbuilt?: (type: string) => void): string[] {
  const type = (w as { type?: unknown })?.type;
  if (typeof type !== "string") return [`${path}.type: missing`];
  const def = WIDGET_SPECS[type as WidgetSpec["type"]];
  if (!def) {
    unbuilt?.(type);
    return [];
  }
  const out = check(def.schema, w, path);
  if (!out.length && answer !== undefined && def.answerProblems) {
    out.push(...def.answerProblems(w as never, answer).map((p) => `${path}: ${p}`));
  }
  return out;
}

