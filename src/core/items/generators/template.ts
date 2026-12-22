// "template": items declared as data in a pack. Parameters with ranges, per-band overrides, constraints,
// an answer expression and misconception rules — code fills the numbers and computes the answer.
//
// { "generator": "template", "band": 2, "params": {
//     "vars":  { "a": { "int": [21, 89] }, "b": { "int": [1, 9] }, "sum": "a + b" },
//     "bands": { "1": { "a": { "int": [11, 19] } }, "3": { "a": { "int": [61, 89] } } },
//     "where": ["ones(a) + b < 10"],
//     "rep": "symbols",
//     "prompt": "{a} + {b} = ?", "say": "What is {words(a)} add {b}?",
//     "widget": { "type": "number-entry", "show": { "kind": "equation", "parts": ["{a}", "+", "{b}", "=", null] } },
//     "answer": "sum",
//     "explain": "{a} add {b} is {sum}.",
//     "misconceptions": [ { "id": "subtracted", "when": "response == a - b", "example": "a - b" } ] } }
// Each rule should carry an `example`: an expression for a wrong answer it must catch. `npm run content:check`
// generates items and checks every rule fires on its example (rules without one only get a warning).
import type { Answer, AnswerCheck, MisconceptionRule, WidgetSpec } from "../../content/types";
import { defaultCheck, normaliseWidget, WIDGET_SPECS } from "../../content/schemas";
import type { Rep } from "../../curriculum/types";
import { isRepresentation } from "../../curriculum/vocab";
import { answersEqual } from "../../grader/grade";
import { check, s } from "../../schema";
import type { Rng } from "../../util/rng";
import { evaluate, fillValue, interpolate, type Env, type Value } from "../expr";
import type { Band3Trap } from "../../content/lint-review";
import type { GeneratorDef, GeneratorInput, Item } from "../types";

export type VarSpec =
  | number
  | string // an expression over earlier vars
  | { int: [number, number]; step?: number; not?: number[] }
  | { choose: (number | string)[] }
  | { expr: string };

/**
 * `example`: an expression for a wrong answer the rule must catch (content:check). `overlapOk`: the rule's wrong
 * answer is meant to equal a number shown in the question or the answer ± 1 (that IS the misconception).
 */
/** An opt-out: `true`, or (preferred, round 8) the reason as a string — "the shown denominator given back IS the misconception". */
export type OptOut = boolean | string;
export type TemplateRule = MisconceptionRule & { example?: string; overlapOk?: OptOut };

export interface TemplateParams {
  vars: Record<string, VarSpec>;
  bands?: Record<string, Record<string, VarSpec>>;
  where?: string[];
  rep: Rep;
  prompt: string;
  say?: string;
  widget: Record<string, unknown>;
  answer: string; // expression
  check?: AnswerCheck;
  answerText?: string; // template; default: the answer
  explain: string;
  misconceptions?: TemplateRule[];
  /** Shuffle choice options / drag-order items (default true). */
  shuffle?: boolean;
  /** equation-entry: any true sentence with the same numbers is right (opts out of the form-check lint). */
  anyTrueSentence?: OptOut;
  /** What bands.3 makes harder when the difficulty lint can't see it (e.g. "same tens digit"). Round 9: or
   * {reason, when, rules?} — `when` (over the vars) is true for an item with the trap; content:check samples it. */
  band3Trap?: Band3Trap;
  /** Choice items (round 9): an expression over the vars and `option` (the option's value; a number if numeric) and
   * `label` that is true exactly for the right option(s). content:check checks no distractor satisfies it. */
  isRight?: string;
}

const varSpec = s.union(
  s.num(),
  s.text(),
  s.obj({ int: s.tuple(s.num(), s.num()), step: s.opt(s.num({ min: 1 })), not: s.opt(s.arr(s.num())) }),
  s.obj({ choose: s.arr(s.union(s.num(), s.str()), 1) }),
  s.obj({ expr: s.text() }),
);

/** `true`, or the reason as a non-empty string. */
const optOut = s.union(s.bool(), s.text());

const TEMPLATE_PARAMS_BASE = s.obj({
  vars: s.record(varSpec),
  // band overrides: keys "1", "2", "3" only, and only for vars that `vars` defines (else a typo is silently ignored)
  bands: s.opt(
    s.custom("bands {\"1\"|\"2\"|\"3\": {var: spec}}", (v, p) => {
      const out = check(s.record(s.record(varSpec)), v, p);
      if (out.length || !v || typeof v !== "object") return out;
      for (const k of Object.keys(v)) if (!["1", "2", "3"].includes(k)) out.push(`${p}.${k}: band must be "1", "2" or "3"`);
      return out;
    }),
  ),
  where: s.opt(s.arr(s.text())),
  rep: s.custom("representation", (v, p) => (typeof v === "string" && isRepresentation(v) ? [] : [`${p}: unknown representation ${JSON.stringify(v)}`])),
  prompt: s.text(),
  say: s.opt(s.str()),
  widget: s.obj({ type: s.text() }, true),
  answer: s.text(),
  check: s.opt(s.obj({ kind: s.text() }, true)),
  answerText: s.opt(s.str()),
  explain: s.text(),
  misconceptions: s.opt(s.arr(s.obj({ id: s.text(), equals: s.opt(s.any()), when: s.opt(s.text()), example: s.opt(s.text()), overlapOk: s.opt(optOut) }))),
  anyTrueSentence: s.opt(optOut),
  band3Trap: s.opt(s.union(s.text(), s.obj({ reason: s.text(), when: s.opt(s.text()), rules: s.opt(s.arr(s.text(), 1)) }))),
  isRight: s.opt(s.text()),
  shuffle: s.opt(s.bool()),
});
/** The template params schema, plus: band overrides only for vars that `vars` defines (a typo would be ignored). */
export const TEMPLATE_PARAMS = s.custom("template params", (v, p) => {
  const out = check(TEMPLATE_PARAMS_BASE, v, p);
  if (out.length) return out;
  const t = v as { vars: Record<string, unknown>; bands?: Record<string, Record<string, unknown>> };
  for (const [b, o] of Object.entries(t.bands ?? {}))
    for (const k of Object.keys(o)) if (!(k in t.vars)) out.push(`${p}.bands.${b}.${k}: overrides a var that vars doesn't define`);
  return out;
});


function sample(spec: VarSpec, env: Env, rng: Rng): Value {
  if (typeof spec === "number") return spec;
  if (typeof spec === "string") return evaluate(spec, env);
  if ("expr" in spec) return evaluate(spec.expr, env);
  if ("choose" in spec) return rng.pick(spec.choose);
  const step = spec.step ?? 1;
  const [lo, hi] = spec.int;
  for (let k = 0; k < 50; k++) {
    const v = lo + step * rng.int(0, Math.floor((hi - lo) / step));
    if (!spec.not?.includes(v)) return v;
  }
  throw new Error(`no value in ${JSON.stringify(spec)}`);
}

/**
 * Choice options / cards may be given as plain values: [12, 21, 3] → [{label: "12", value: "12"}, …].
 * Object cards get their label/value turned into strings ("{a * 2}" evaluates to a number).
 */
function cards(xs: unknown, rng: Rng, shuffle: boolean): unknown {
  if (!Array.isArray(xs)) return xs;
  if (xs.every((x) => typeof x !== "object" || x === null)) {
    const uniq = [...new Set(xs.map((x) => String(x)))].map((v) => ({ label: v, value: v }));
    return shuffle ? rng.shuffle(uniq) : uniq;
  }
  const out = xs.map((x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? {
          ...x,
          ...("label" in x && (x as { label: unknown }).label !== undefined ? { label: String((x as { label: unknown }).label) } : {}),
          value: String((x as { value: unknown }).value),
        }
      : x,
  );
  return shuffle ? rng.shuffle(out) : out;
}

function buildWidget(raw: Record<string, unknown>, env: Env, rng: Rng, shuffle: boolean): WidgetSpec {
  const w = normaliseWidget(fillValue(raw, env) as { type: string } & Record<string, unknown>);
  // Options, shape-pick shapes, sortable items and right-hand match cards are shuffled; buckets and left cards keep their order.
  for (const key of ["options", "shapes", "items", "buckets", "left", "right"]) {
    if (!(key in w)) continue;
    const mix = shuffle && (key === "options" || key === "shapes" || key === "items" || key === "right");
    w[key] = cards(w[key], rng, mix);
  }
  return w as unknown as WidgetSpec;
}

/** Coerce an evaluated answer to the widget's answer shape (choice values are strings). */
function toAnswer(v: Value, widget: WidgetSpec, check?: AnswerCheck): Answer {
  const kind = check?.kind ?? defaultCheck(widget)?.kind ?? (WIDGET_SPECS[widget.type]?.check as string | undefined);
  if (kind === "choice" || kind === "text" || kind === "expression" || kind === "equation") return String(v);
  if (kind === "joined") return Array.isArray(v) ? v.map(String) : String(v);
  // Option/card values are strings; fill-blanks keeps numbers for number blanks.
  const asValues = widget.type === "multi-choice" || widget.type === "drag-order";
  if (kind === "set" || kind === "list") return (Array.isArray(v) ? v : [v]).map((x) => (typeof x === "number" && !asValues ? x : String(x)));
  if (kind === "number" && typeof v === "string" && v.trim() !== "" && !isNaN(Number(v))) return Number(v);
  return v as Answer;
}

export function generateFromTemplate(i: GeneratorInput): Item {
  const p = i.params as unknown as TemplateParams;
  const band = String(i.band ?? 1);
  const specs = { ...p.vars, ...(p.bands?.[band] ?? {}) };
  let env: Env = {};
  let ok = false;
  for (let attempt = 0; attempt < 200 && !ok; attempt++) {
    env = { band: Number(band) };
    for (const [name, spec] of Object.entries(specs)) env[name] = sample(spec, env, i.rng);
    ok = (p.where ?? []).every((w) => !!evaluate(w, env));
  }
  if (!ok) throw new Error(`template: constraints never met (${(p.where ?? []).join(" && ")})`);

  const widget = buildWidget(p.widget, env, i.rng, p.shuffle !== false);
  const listed = (fillValue(p.widget, env) as { options?: unknown; shapes?: unknown }) ?? {};
  const authored = [listed.options, listed.shapes].find(Array.isArray) as unknown[] | undefined;
  // `check` may use template expressions too (e.g. a generated `accept` list).
  const check = p.check ? (fillValue(p.check, env) as AnswerCheck) : undefined;
  const answer = toAnswer(evaluate(p.answer, env), widget, check);
  const vars = { ...env, answer: answer as Value };
  const rules = p.misconceptions ?? [];
  return {
    id: `${i.unit}:template:${i.seq}`,
    unit: i.unit,
    kind: "template",
    rep: p.rep,
    prompt: interpolate(p.prompt, vars),
    say: interpolate(p.say ?? p.prompt, vars),
    widget,
    answer,
    check: check ?? defaultCheck(widget),
    answerText: p.answerText ? interpolate(p.answerText, vars) : Array.isArray(answer) ? answer.join(", ") : String(answer),
    explain: interpolate(p.explain, vars),
    lintOk: rules.filter((r) => r.overlapOk).map((r) => r.id),
    vars: env,
    ...(authored ? { optionsAuthored: authored.length } : {}),
    examples: Object.fromEntries(
      rules.flatMap((r): [string, Answer][] => {
        if (r.example !== undefined) return [[r.id, toAnswer(evaluate(r.example, vars), widget, check)]];
        if (r.equals !== undefined) return [[r.id, fillValue(r.equals, vars) as Answer]];
        return [];
      }),
    ),
    diagnose: (response) => {
      for (const r of rules) {
        if (r.equals !== undefined) {
          const target = fillValue(r.equals, vars) as Answer;
          if (answersEqual(target, response, check ?? defaultCheck(widget))) return r.id;
        } else if (r.when) {
          try {
            if (evaluate(r.when, { ...vars, response: response as Value })) return r.id;
          } catch {
            /* a rule that can't apply to this response shape just doesn't match */
          }
        }
      }
      return undefined;
    },
  };
}

export const generators: GeneratorDef[] = [
  {
    name: "template",
    generate: generateFromTemplate,
    params: TEMPLATE_PARAMS,
    emits: (p) => ((p as unknown as TemplateParams).misconceptions ?? []).map((m) => m.id),
    reps: (p) => [(p as unknown as TemplateParams).rep],
  },
];
