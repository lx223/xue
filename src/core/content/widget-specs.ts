// Widget specs added with the full SPEC interaction set (the original 13 are in ./schemas.ts).
// Each entry: params schema (checked when packs load), the default answer check (may depend on the spec),
// and consistency checks between a spec and its expected answer.
import { LENGTH_OBJECTS } from "./measure-units";
import { equationsMatch, expressionsMatch, MathError, parseEquation, parseExpression, type ParseOptions } from "../grader/algebra";
import { isP, isPointList } from "../grader/geometry";
import { isMixed, isStd, isSurd, rational } from "../grader/exact";
import { parseInequality, parseSolutions } from "../grader/solutions";
import { canMake, fewestCoins, purseHas } from "../grader/money";
import { gcd2, surd } from "../items/maths";
import { programProblem, runProgram, codeRows } from "../code/program";
import { ANSWERS_SCHEMA, BLOCK_NAMES, INPUTS_SCHEMA, PROGRAM_SCHEMA, WORLD_SCHEMA } from "../code/schema";
import { flip, isCircuit, slotFor, unmetGoal as unmetCircuitGoal } from "../circuit/circuit";
import { CIRCUIT_GOALS_SCHEMA, CIRCUIT_SCHEMA, TRAY_SCHEMA } from "../circuit/schema";
import { isDoc, readDoc, unmetGoal } from "../doc/doc";
import { DOC_SCHEMA, DOC_TOOLS, GOALS_SCHEMA, type DocTool } from "../doc/schema";
import { isDataWork, isNumberField, unmetGoal as unmetDataGoal, valuesOf } from "../database/database";
import { DATA_GOALS_SCHEMA, DATA_TOOLS, DATA_WORK_SCHEMA, TABLE_SCHEMA as DATA_TABLE_SCHEMA } from "../database/schema";
import { isDeskWork, MINE, unmetGoal as unmetDeskGoal } from "../files/files";
import { DESK_GOALS_SCHEMA, DESK_WORK_SCHEMA, FILE_NAMES, STAMPS } from "../files/schema";
import { madeProblems, MAKERS, type MakerType } from "../making/making";
import { boardProblems, isLightWork, sameBoard, startOf, unmetGoal as unmetLightGoal } from "../light/light";
import { LAB_SCHEMA, LIGHT_GOALS_SCHEMA, LIGHT_WORK_SCHEMA } from "../light/schema";
import { isMagnetWork, pushTogether, turned, unmetGoal as unmetMagnetGoal } from "../magnets/magnets";
import { MAGNET_GOALS_SCHEMA, MAGNET_WORK_SCHEMA, OTHER_SCHEMA, TABLE_SCHEMA } from "../magnets/schema";
import { CELL_NAME, SHEET_GOALS_SCHEMA, SHEET_WORK_SCHEMA } from "../sheet/schema";
import { isSheetWork, nameOf as cellName, OOPS, rawAt, unmetGoal as unmetSheetGoal, valueAt } from "../sheet/sheet";
import { isMagnetic } from "../things";
import { check, s, type Schema } from "../schema";
import { splitText } from "./text";
import type { CodeBlock } from "../code/program";
import type { AnswerCheck, BarSpec, MoreWidgetSpec, Respond } from "./types";
import { ICON_NAMES } from "./icon-names";
import { COLOUR_NAMES, PICTURE_NAMES } from "./picture-names";
import { CLOCK_FACE_PROPS, COIN_SCHEMA, GRID_SCHEMA, visualRef } from "./visual-schema";
import { lineNum, lineObject, lineValue } from "./line-values";
import { boxVolume, reaches, SCOOPS } from "../solids/cubes";
import { foldsInto, NET_NAMES, oppositeLetter } from "../solids/nets";
import { countOf, PARTS, SOLID_NAMES } from "../solids/solids";
import { PHASES } from "../space/phases";
import { WRITTEN_METHODS, writtenLayout, writtenProblems } from "../items/written";

const writtenAnswer = (w: { method: string; a: number; b: number }) =>
  writtenProblems(w.method, w.a, w.b).length ? undefined : writtenLayout(w.method as never, w.a, w.b).answer;

export interface SpecDef {
  schema: Schema;
  /** Default answer check: a kind, or built from the spec (e.g. options → choice, else number). */
  check: AnswerCheck["kind"] | ((spec: never) => AnswerCheck);
  answerProblems?: (spec: never, answer: unknown) => string[];
}

const show = s.opt(visualRef);
const optText = () => s.opt(s.str());
/**
 * A choice option: text, a picture, or both. A picture-only option still needs an accessible name (`alt`, or
 * `say` if Pip reads it aloud). `say` is spoken when the option is tapped or focused, and after the question.
 */
export const option = s.custom("option {label?, value, visual?, say?, alt?}", (v, path) => {
  const out = check(s.obj({ label: s.opt(s.text()), value: s.text(), visual: s.opt(visualRef), say: s.opt(s.text()), alt: s.opt(s.text()) }), v, path);
  const o = v as { label?: unknown; visual?: unknown; say?: unknown; alt?: unknown };
  if (!out.length && o.label === undefined) {
    if (o.visual === undefined) out.push(`${path}: an option needs a label or a visual`);
    else if (o.alt === undefined && o.say === undefined) out.push(`${path}: a picture-only option needs alt (its accessible name) or say`);
  }
  return out;
});
const card = s.obj({ label: s.text(), value: s.text() }); // label-diagram labels: text
const time = s.obj({ h: s.int(0, 23), m: s.int(0, 59) });
const letter = s.custom("a single letter", (v, p) => (typeof v === "string" && /^[a-zA-Z]$/.test(v) ? [] : [`${p}: variables are single letters`]));
const isObj = (a: unknown): a is Record<string, unknown> => typeof a === "object" && a !== null && !Array.isArray(a);
const uniqueValues = (xs: { value: string }[], what: string) =>
  new Set(xs.map((x) => x.value)).size === xs.length ? [] : [`${what} values must be unique`];

// ---- "read and answer": options, typed text, or a number pad ------------------------------------------

export const RESPOND_PROPS: Record<string, Schema> = {
  options: s.opt(s.arr(option, 2)),
  readOptions: s.opt(s.bool()), // round 9: options spoken as in single-choice (or give each option a say)
  input: s.opt(s.str(["number", "text"])),
  unit: optText(),
  allowDecimal: s.opt(s.bool()),
  allowNegative: s.opt(s.bool()),
  maxDigits: s.opt(s.int(1, 12)),
  placeholder: optText(),
};
export const respondCheck = (spec: Respond): AnswerCheck =>
  spec.options ? { kind: "choice" } : spec.input === "text" ? { kind: "text" } : { kind: "number" };
export function respondProblems(spec: Respond, a: unknown): string[] {
  if (spec.options)
    return [
      ...uniqueValues(spec.options, "option"),
      ...(spec.options.some((o) => o.value === a) ? [] : [`answer ${JSON.stringify(a)} is not one of the options`]),
    ];
  if (spec.input === "text") return typeof a === "string" && a.trim() ? [] : [`answer must be non-empty text`];
  if (typeof a !== "number") return [`answer should be a number, got ${JSON.stringify(a)}`];
  if (!spec.allowDecimal && !Number.isInteger(a)) return [`answer ${a} has decimals: set allowDecimal`];
  if (!spec.allowNegative && a < 0) return [`answer ${a} is negative: set allowNegative`];
  return [];
}
const respondDef = (type: string, props: Record<string, Schema>): SpecDef => ({
  schema: s.obj({ type: s.lit(type), show, ...props, ...RESPOND_PROPS }),
  check: respondCheck as (spec: never) => AnswerCheck,
  answerProblems: respondProblems as (spec: never, a: unknown) => string[],
});

// ---- helpers ---------------------------------------------------------------------------------------

export const barBlanks = (bars: BarSpec[]) =>
  bars.reduce((n, b) => n + (b.total === null ? 1 : 0) + b.parts.filter((p) => p.value === null).length, 0);
export const tableBlanks = (rows: (string | number | null)[][]) => rows.reduce((n, r) => n + r.filter((c) => c === null).length, 0);

const listOfLength = (a: unknown, n: number, what: string) =>
  Array.isArray(a) && a.length === n ? [] : [`answer must be a list with one entry per ${what} (${n})`];

const inGrid = (g: { x: [number, number]; y: [number, number] }, p: { x: number; y: number }) =>
  p.x >= Math.min(...g.x) && p.x <= Math.max(...g.x) && p.y >= Math.min(...g.y) && p.y <= Math.max(...g.y);
const onSnap = (v: number, snap: number) => Math.abs(v / snap - Math.round(v / snap)) < 1e-6;

/** Can this word/sentence be made from the tiles (each tile once)? */
function makeableFrom(tiles: string[], answer: unknown, sep: string): boolean {
  if (Array.isArray(answer)) return purseHas(tiles, answer.map(String));
  if (typeof answer !== "string") return false;
  const target = sep ? answer.split(/\s+/).filter(Boolean) : [answer];
  if (sep) return purseHas(tiles, target);
  const norm = (x: string) => x.toLowerCase();
  const go = (rest: string, left: string[]): boolean =>
    !rest || left.some((t, i) => t && norm(rest).startsWith(norm(t)) && go(rest.slice(t.length), left.filter((_, j) => j !== i)));
  return go(answer, tiles);
}

const exprOk = (a: unknown, vars: string[] | undefined, eq: boolean, opts: ParseOptions = {}) => {
  if (typeof a !== "string" || !a.trim()) return [`answer must be text like ${eq ? '"2x + 1 = 7"' : '"3x + 2"'}`];
  try {
    if (eq) parseEquation(a, vars, opts);
    else parseExpression(a, vars, opts);
    return [];
  } catch (e) {
    return [`answer ${JSON.stringify(a)} can't be read: ${e instanceof MathError ? e.message : String(e)}`];
  }
};

// ---- the specs ----------------------------------------------------------------------------------

type T = MoreWidgetSpec["type"];
type Of<K extends T> = Extract<MoreWidgetSpec, { type: K }>;
const def = <K extends T>(
  _type: K,
  d: { schema: Schema; check: AnswerCheck["kind"] | ((spec: Of<K>) => AnswerCheck); answerProblems?: (spec: Of<K>, a: unknown) => string[] },
): SpecDef => d as unknown as SpecDef;

/** A tool to make something with (core/making): marked by the goals its work must meet. */
const maker = (type: MakerType) =>
  def(type, {
    schema: s.obj({ type: s.lit(type), show, start: MAKERS[type].work, goals: s.arr(MAKERS[type].goal, 1, 6), ...MAKERS[type].props }),
    check: (spec) => ({ kind: "made", spec }),
    answerProblems: madeProblems,
  });

export const MORE_WIDGET_SPECS: Record<T, SpecDef> = {
  "number-line-read": {
    ...respondDef("number-line-read", {
      line: lineObject({
        min: s.num(),
        max: s.num(),
        step: s.opt(s.num({ min: 0 })),
        labelEvery: s.opt(s.num({ min: 0 })),
        arrow: lineValue,
        marks: s.opt(s.arr(lineValue)),
        denominator: s.opt(s.int(2, 24)),
        mixed: s.opt(s.bool()),
        unmarked: s.opt(s.bool()),
      }),
    }),
    answerProblems: ((spec: Of<"number-line-read">, a: unknown) => [
      ...respondProblems(spec, a),
      ...(lineNum(spec.line.arrow) < spec.line.min || lineNum(spec.line.arrow) > spec.line.max ? [`the arrow (${spec.line.arrow}) is off the line`] : []),
    ]) as never,
  },

  "clock-read": def("clock-read", {
    schema: s.obj({ type: s.lit("clock-read"), show, time, options: s.opt(s.arr(option, 2)), readOptions: s.opt(s.bool()), ...CLOCK_FACE_PROPS }),
    check: (spec) => (spec.options ? { kind: "choice" } : { kind: "time", hour24: spec.hour24 }),
    answerProblems: (spec, a) =>
      spec.options
        ? respondProblems(spec, a)
        : isObj(a) && Number.isInteger(a.h) && Number.isInteger(a.m) && (a.m as number) < 60
          ? []
          : [`answer must be a time {h, m}`],
  }),

  "clock-set": def("clock-set", {
    schema: s.obj({ type: s.lit("clock-set"), show, step: s.opt(s.int(1, 60)), start: s.opt(time), ...CLOCK_FACE_PROPS }),
    check: (spec) => ({ kind: "time", hour24: spec.hour24 }),
    answerProblems: (spec, a) => {
      if (!isObj(a) || !Number.isInteger(a.h) || !Number.isInteger(a.m)) return [`answer must be a time {h, m}`];
      const step = spec.step ?? 5;
      return (a.m as number) % step ? [`answer minutes (${a.m}) can't be set with step ${step}`] : [];
    },
  }),

  "coin-select": def("coin-select", {
    schema: s.obj({
      type: s.lit("coin-select"),
      show,
      coins: s.arr(COIN_SCHEMA, 1, 24),
      unlimited: s.opt(s.bool()),
      showTotal: s.opt(s.union(s.bool(), s.str(["decimal", "and"]))),
      fewest: s.opt(s.bool()),
    }),
    check: (spec) => ({ kind: "total", fewest: spec.fewest, coins: spec.fewest ? [...new Set(spec.coins)] : undefined }),
    answerProblems: (spec, a) => {
      if (typeof a !== "number" || !Number.isInteger(a) || a <= 0) return [`answer must be a whole number of pence`];
      if (spec.unlimited) {
        const f = fewestCoins(a, [...new Set(spec.coins)]);
        return f ? [] : [`${a}p can't be made from these coins`];
      }
      if (!canMake(a, spec.coins)) return [`${a}p can't be made from the coins in the purse`];
      if (spec.fewest && !purseHas(spec.coins, fewestCoins(a, [...new Set(spec.coins)]) ?? [])) return [`the purse lacks the coins for the fewest-coins answer`];
      return [];
    },
  }),

  "money-entry": def("money-entry", {
    schema: s.obj({ type: s.lit("money-entry"), show, unit: s.opt(s.str(["£", "p", "£p"])) }),
    check: "number",
    answerProblems: (spec, a) =>
      typeof a !== "number" || !Number.isInteger(a) || a < 0
        ? [`answer must be a whole number of pence (345 for £3.45)`]
        : spec.unit === "p" && a > 99999
          ? [`answer too large for pence entry`]
          : [],
  }),

  "shade-fraction": def("shade-fraction", {
    schema: s.obj({
      type: s.lit("shade-fraction"),
      show,
      shape: s.opt(s.str(["rect", "circle", "bar", "grid"])),
      parts: s.int(1, 100),
      rows: s.opt(s.int(1, 10)),
      preset: s.opt(s.arr(s.int(0, 99))),
      exact: s.opt(s.bool()),
    }),
    check: (spec) => ({ kind: "fraction", exact: spec.exact }),
    answerProblems: (spec, a) => {
      if (!isObj(a) || !Number.isInteger(a.n) || !Number.isInteger(a.d) || (a.d as number) <= 0) return [`answer must be a fraction {n, d}`];
      const shaded = ((a.n as number) * spec.parts) / (a.d as number);
      const out: string[] = [];
      if (!Number.isInteger(shaded) || shaded > spec.parts) out.push(`${a.n}/${a.d} can't be shaded on ${spec.parts} parts`);
      if (spec.exact && a.d !== spec.parts) out.push(`exact answers need d = parts (${spec.parts})`);
      if ((spec.preset ?? []).some((i) => i >= spec.parts)) out.push(`preset shades a part that doesn't exist`);
      if (spec.shape === "grid" && spec.rows && spec.parts % spec.rows) out.push(`parts must divide into rows`);
      return out;
    },
  }),

  "chart-read": respondDef("chart-read", { chart: visualRef }),
  "graph-read": respondDef("graph-read", { graph: visualRef }),
  "measure-read": respondDef("measure-read", { instrument: visualRef }),

  "table-fill": def("table-fill", {
    schema: s.obj({
      type: s.lit("table-fill"),
      show,
      header: s.opt(s.arr(s.union(s.str(), s.num()), 1, 12)),
      rows: s.arr(s.arr(s.union(s.str(), s.num(), s.nul()), 1, 12), 1, 30),
      input: s.opt(s.str(["number", "text"])),
      start: s.opt(s.arr(s.union(s.str(), s.num()))),
      caption: optText(),
    }),
    check: "list",
    answerProblems: (spec, a) => {
      const n = tableBlanks(spec.rows);
      return n ? listOfLength(a, n, "blank cell") : [`the table needs at least one blank (null) cell`];
    },
  }),

  "shape-pick": def("shape-pick", {
    schema: s.obj({
      type: s.lit("shape-pick"),
      show,
      shapes: s.arr(s.obj({ value: s.text(), label: optText(), visual: visualRef, say: optText(), alt: optText() }), 2, 16),
      multiple: s.opt(s.bool()),
      readOptions: s.opt(s.bool()),
    }),
    check: (spec) => ({ kind: spec.multiple ? "set" : "choice" }),
    answerProblems: (spec, a) => {
      const vals = spec.shapes.map((x) => x.value);
      const ok = spec.multiple ? Array.isArray(a) && a.length > 0 && a.every((v) => vals.includes(String(v))) : vals.includes(String(a));
      return [...uniqueValues(spec.shapes, "shape"), ...(ok ? [] : [`answer must be ${spec.multiple ? "a list of" : "one of the"} shape values`])];
    },
  }),

  "array-build": def("array-build", {
    schema: s.obj({
      type: s.lit("array-build"),
      show,
      maxRows: s.opt(s.int(1, 12)),
      maxCols: s.opt(s.int(1, 12)),
      orientation: s.opt(s.str(["either", "exact"])),
    }),
    check: (spec) => ({ kind: "array", orientation: spec.orientation }),
    answerProblems: (spec, a) =>
      isObj(a) && Number.isInteger(a.rows) && Number.isInteger(a.cols) && (a.rows as number) >= 1 && (a.cols as number) >= 1
        ? (a.rows as number) <= (spec.maxRows ?? 10) && (a.cols as number) <= (spec.maxCols ?? 10)
          ? []
          : [`answer doesn't fit in ${spec.maxRows ?? 10} × ${spec.maxCols ?? 10}`]
        : [`answer must be {rows, cols}`],
  }),

  "bar-model": def("bar-model", {
    schema: s.obj({
      type: s.lit("bar-model"),
      show,
      bars: s.arr(
        s.obj({
          parts: s.arr(s.obj({ value: s.union(s.num(), s.str(), s.nul()), size: s.opt(s.num({ min: 0 })), label: optText() }), 1, 12),
          total: s.opt(s.union(s.num(), s.str(), s.nul())),
          label: optText(),
        }),
        1,
        4,
      ),
      input: s.opt(s.str(["number", "text"])),
    }),
    check: "list",
    answerProblems: (spec, a) => {
      const n = barBlanks(spec.bars);
      return n ? listOfLength(a, n, "blank in the bar model") : [`the bar model needs at least one blank (null)`];
    },
  }),

  tally: def("tally", {
    schema: s.obj({ type: s.lit("tally"), show, rows: s.arr(s.obj({ label: s.text(), start: s.opt(s.int(0, 100)) }), 1, 8) }),
    check: (spec) => ({ kind: spec.rows.length === 1 ? "number" : "list" }),
    answerProblems: (spec, a) => {
      const xs = spec.rows.length === 1 ? [a] : a;
      if (!Array.isArray(xs) || xs.length !== spec.rows.length || !xs.every((x) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 100))
        return [spec.rows.length === 1 ? `answer must be a count` : `answer must be one count per row`];
      return xs.some((x, i) => (x as number) < (spec.rows[i].start ?? 0)) ? [`a count is below the tally already shown`] : [];
    },
  }),

  "chart-build": def("chart-build", {
    schema: s.obj({
      type: s.lit("chart-build"),
      show,
      chart: s.str(["bar", "pictogram", "block", "dot"]),
      categories: s.arr(s.text(), 1, 12),
      max: s.num({ min: 1 }),
      step: s.opt(s.num({ min: 0 })),
      key: s.opt(s.num({ min: 0 })),
      start: s.opt(s.arr(s.num({ min: 0 }))),
      title: optText(),
      yLabel: optText(),
    }),
    check: "list",
    answerProblems: (spec, a) => {
      if (!Array.isArray(a) || a.length !== spec.categories.length || !a.every((x) => typeof x === "number"))
        return [`answer must be one number per category`];
      const step = spec.step ?? (spec.chart === "pictogram" ? (spec.key ?? 1) : 1);
      const out: string[] = [];
      if (a.some((x) => x < 0 || x > spec.max)) out.push(`a value is outside 0–${spec.max}`);
      if (a.some((x) => !onSnap(x, step))) out.push(`every value must be a multiple of ${step}`);
      if (spec.chart === "pictogram" && !spec.key) out.push(`a pictogram needs a key`);
      if (spec.start && spec.start.length !== spec.categories.length) out.push(`start needs one value per category`);
      return out;
    },
  }),

  "plot-point": def("plot-point", {
    schema: s.obj({
      type: s.lit("plot-point"),
      show,
      grid: GRID_SCHEMA,
      count: s.opt(s.int(1, 10)),
      labels: s.opt(s.arr(s.text())),
      snap: s.opt(s.num({ min: 0 })),
      readout: s.opt(s.bool()),
    }),
    check: (spec) => ({ kind: (spec.count ?? 1) > 1 ? "points" : "point" }),
    answerProblems: (spec, a) => {
      const pts = (spec.count ?? 1) > 1 ? a : [a];
      if (!isPointList(pts) || pts.length !== (spec.count ?? 1)) return [`answer must be ${(spec.count ?? 1) > 1 ? `${spec.count} points` : "a point {x, y}"}`];
      const snap = spec.snap ?? 1;
      return pts.every((p) => inGrid(spec.grid, p) && onSnap(p.x, snap) && onSnap(p.y, snap)) ? [] : [`a point is off the grid or between grid steps`];
    },
  }),

  "graph-draw": def("graph-draw", {
    schema: s.obj({
      type: s.lit("graph-draw"),
      show,
      grid: GRID_SCHEMA,
      mode: s.opt(s.str(["line", "points"])),
      count: s.opt(s.int(2, 20)),
      snap: s.opt(s.num({ min: 0 })),
      snapY: s.opt(s.num({ min: 0 })),
      join: s.opt(s.bool()),
      start: s.opt(s.arr(s.obj({ x: s.num(), y: s.num() }))),
    }),
    check: (spec) => ({ kind: (spec.mode ?? "line") === "line" ? "line" : "points" }),
    answerProblems: (spec, a) => {
      if (!isPointList(a) || a.length < 2) return [`answer must be a list of at least two points`];
      if (spec.mode === "points" && spec.count && a.length !== spec.count) return [`answer must have ${spec.count} points`];
      if (!a.every((p) => inGrid(spec.grid, p))) return [`a point is off the grid`];
      const [snapX, snapY] = [spec.snap ?? 1, spec.snapY ?? spec.snap ?? 1];
      return spec.mode !== "points" || a.every((p) => onSnap(p.x, snapX) && onSnap(p.y, snapY)) ? [] : [`a point is between the places that a finger can reach: change snap or snapY`];
    },
  }),

  "equation-entry": def("equation-entry", {
    schema: s.obj({
      type: s.lit("equation-entry"),
      show,
      keys: s.opt(s.arr(s.text(), 0, 16)),
      vars: s.opt(s.arr(letter, 0, 4)),
      placeholder: optText(),
      angle: s.opt(s.str(["deg", "rad"])),
    }),
    check: (spec) => ({ kind: "equation", vars: spec.vars, ...(spec.angle ? { angle: spec.angle } : {}) }),
    answerProblems: (spec, a) => {
      const p = exprOk(a, spec.vars, true, { angle: spec.angle });
      return p.length ? p : equationsMatch(a as string, a as string, { vars: spec.vars, angle: spec.angle }) ? [] : [`answer doesn't match itself (check it)`];
    },
  }),

  "algebra-entry": def("algebra-entry", {
    schema: s.obj({
      type: s.lit("algebra-entry"),
      show,
      vars: s.arr(letter, 1, 4),
      keys: s.opt(s.arr(s.text(), 0, 16)),
      prefix: optText(),
      placeholder: optText(),
      form: s.opt(s.str(["any", "expanded", "factorised", "simplified", "completed-square"])),
      angle: s.opt(s.str(["deg", "rad"])),
      constants: s.opt(s.arr(letter, 1, 2)),
      notSameAs: s.opt(s.arr(s.text(), 1, 6)),
      mode: s.opt(s.str(["expression", "solutions", "inequality"])),
    }),
    check: (spec): AnswerCheck =>
      spec.mode === "solutions"
        ? { kind: "roots", var: spec.vars[0], ...(spec.angle ? { angle: spec.angle } : {}) }
        : spec.mode === "inequality"
          ? { kind: "inequality", var: spec.vars[0] }
          : {
              kind: "expression",
              form: spec.form,
              vars: spec.vars,
              ...(spec.angle ? { angle: spec.angle } : {}),
              ...(spec.constants ? { constants: spec.constants } : {}),
              ...(spec.notSameAs ? { notSameAs: spec.notSameAs } : {}),
            },
    answerProblems: (spec, a) => {
      if (spec.mode === "solutions" || spec.mode === "inequality") {
        if (spec.mode === "solutions" && Array.isArray(a)) return a.every((x) => typeof x === "number") ? [] : [`answer list must be numbers`];
        try {
          if (typeof a !== "string") return [`answer must be text like ${spec.mode === "solutions" ? '"x = 3 or x = -2"' : '"x < 3"'}`];
          if (spec.mode === "solutions") parseSolutions(a, spec.vars[0], { angle: spec.angle });
          else parseInequality(a, spec.vars[0]);
          return [];
        } catch (e) {
          return [`answer ${JSON.stringify(a)} can't be read: ${e instanceof MathError ? e.message : String(e)}`];
        }
      }
      return [
        ...exprOk(a, spec.vars, false, { angle: spec.angle, constants: spec.constants }),
        ...(spec.constants?.some((c) => spec.vars.includes(c)) ? [`constants ${spec.constants.join(", ")} must not also be vars`] : []),
        ...((spec.form && spec.form !== "any") || spec.notSameAs
          ? expressionsMatch(a as string, a as string, { form: spec.form, vars: spec.vars, angle: spec.angle, constants: spec.constants, notSameAs: spec.notSameAs })
            ? []
            : [`answer ${JSON.stringify(a)} isn't accepted by its own check (form ${spec.form ?? "any"}${spec.notSameAs ? ", notSameAs" : ""})`]
          : []),
      ];
    },
  }),

  "written-method": def("written-method", {
    schema: s.obj({ type: s.lit("written-method"), show, method: s.str(WRITTEN_METHODS), a: s.int(0), b: s.int(0), working: s.opt(s.bool()) }),
    // "q r n" for a division with a remainder (text), otherwise the number
    check: (spec) => ({ kind: typeof writtenAnswer(spec) === "string" ? "text" : "number" }),
    answerProblems: (spec, a) => {
      const p = writtenProblems(spec.method, spec.a, spec.b);
      if (p.length) return p;
      const want = writtenAnswer(spec);
      return a === want ? [] : [`answer must be ${JSON.stringify(want)}, what the written method gives`];
    },
  }),

  "touch-count": def("touch-count", {
    schema: s.obj({
      type: s.lit("touch-count"),
      show,
      pic: s.str(PICTURE_NAMES),
      count: s.int(1, 20),
      colour: s.opt(s.str(COLOUR_NAMES)),
      layout: s.opt(s.str(["row", "grid", "scatter", "ring"])),
      seed: s.opt(s.int(0, 1000000)),
      sayNumbers: s.opt(s.bool()),
      ...RESPOND_PROPS,
    }),
    check: (spec) => respondCheck(spec),
    answerProblems: (spec, a) => respondProblems(spec, a),
  }),

  "exact-entry": def("exact-entry", {
    schema: s.obj({
      type: s.lit("exact-entry"),
      show,
      format: s.str(["fraction", "mixed", "ratio", "standard", "surd"]),
      parts: s.opt(s.int(2, 4)),
      simplest: s.opt(s.bool()),
      mixed: s.opt(s.str(["required", "either"])),
      names: s.opt(s.arr(s.text(), 2, 4)),
      prefix: optText(),
      unit: optText(),
    }),
    check: (spec) =>
      spec.format === "ratio"
        ? { kind: "ratio", ...(spec.simplest ? { simplest: true } : {}) }
        : spec.format === "standard"
          ? { kind: "standard" }
          : spec.format === "surd"
            ? { kind: "surd", ...(spec.simplest === false ? { simplest: false } : {}) }
            : { kind: "fraction", ...(spec.simplest ? { simplest: true } : {}), ...(spec.format === "mixed" ? { mixed: spec.mixed ?? "required" } : {}) },
    answerProblems: (spec, a) => {
      const out: string[] = [];
      if (spec.format === "fraction" || spec.format === "mixed") {
        const r = rational(a);
        if (!r) return [`answer must be a fraction {n, d} or mixed number {w, n, d} of whole numbers, got ${JSON.stringify(a)}`];
        if (spec.simplest && isObj(a) && (a as { n: number }).n !== 0 && gcd2((a as { n: number }).n, (a as { d: number }).d) !== 1)
          out.push(`answer ${JSON.stringify(a)} is not in lowest terms but simplest is set (use simplest(n, d))`);
        if (spec.format === "mixed" && (spec.mixed ?? "required") === "required" && isObj(a) && Math.abs((a as { n: number }).n) >= (a as { d: number }).d && (a as { n: number }).n !== 0)
          out.push(`answer ${JSON.stringify(a)} is improper but a mixed number is required (use mixed(n, d))`);
        if (spec.format === "fraction" && isMixed(a)) out.push(`format "fraction" answers are {n, d}; use format "mixed" for {w, n, d}`);
      } else if (spec.format === "ratio") {
        const n = spec.parts ?? 2;
        if (!Array.isArray(a) || a.length !== n || a.some((x) => typeof x !== "number" || !(x > 0)))
          return [`answer must be a list of ${n} positive numbers, got ${JSON.stringify(a)}`];
        if (spec.names && spec.names.length !== n) out.push(`names must have one entry per part (${n})`);
        if (spec.simplest && (!a.every(Number.isInteger) || (a as number[]).reduce((x, y) => gcd2(x, y)) !== 1))
          out.push(`answer ${JSON.stringify(a)} is not in simplest form but simplest is set (use ratio(...))`);
      } else if (spec.format === "standard") {
        if (!(typeof a === "number" && a !== 0 && Number.isFinite(a)) && !isStd(a)) return [`answer must be a non-zero number or {a, e}, got ${JSON.stringify(a)}`];
        if (isStd(a) && (Math.abs(a.a) < 1 || Math.abs(a.a) >= 10)) out.push(`answer ${JSON.stringify(a)}: a must have 1 ≤ |a| < 10 (use stdForm(x))`);
      } else if (spec.format === "surd") {
        if (!isSurd(a) || !Number.isInteger(a.k) || !Number.isInteger(a.r) || a.r < 0) return [`answer must be {k, r} (k√r) with whole numbers, got ${JSON.stringify(a)}`];
        if (spec.simplest !== false && a.r > 1 && surd(a.r).k !== 1) out.push(`answer ${JSON.stringify(a)} is not simplest (use surd(n))`);
      }
      return out;
    },
  }),

  "highlight-text": def("highlight-text", {
    schema: s.obj({
      type: s.lit("highlight-text"),
      show,
      text: s.text(),
      unit: s.opt(s.str(["word", "sentence", "segment"])),
      multiple: s.opt(s.bool()),
      punctuation: s.opt(s.bool()),
    }),
    check: (spec) => ({ kind: spec.multiple ? "set" : "choice" }),
    answerProblems: (spec, a) => {
      const n = splitText(spec.text, spec.unit, spec.punctuation).units.length;
      const ok = (v: unknown) => /^\d+$/.test(String(v)) && Number(v) < n;
      return (spec.multiple ? Array.isArray(a) && a.length > 0 && a.every(ok) : ok(a))
        ? []
        : [`answer must be ${spec.multiple ? "a list of" : "one"} unit index${spec.multiple ? "es" : ""} ("0"–"${n - 1}")`];
    },
  }),

  "sentence-build": def("sentence-build", {
    schema: s.obj({ type: s.lit("sentence-build"), show, cards: s.arr(s.text(), 2, 30) }),
    check: () => ({ kind: "joined", sep: " " }),
    answerProblems: (spec, a) => (makeableFrom(spec.cards, a, " ") ? [] : [`answer can't be built from the cards`]),
  }),

  "word-build": def("word-build", {
    schema: s.obj({ type: s.lit("word-build"), show, tiles: s.arr(s.text(), 2, 30), slots: s.opt(s.int(1, 20)) }),
    check: () => ({ kind: "joined", sep: "" }),
    answerProblems: (spec, a) => (makeableFrom(spec.tiles, a, "") ? [] : [`answer can't be built from the tiles`]),
  }),

  "label-diagram": def("label-diagram", {
    schema: s.obj({
      type: s.lit("label-diagram"),
      show,
      base: visualRef,
      targets: s.arr(s.obj({ value: s.text(), x: s.num({ min: 0, max: 100 }), y: s.num({ min: 0, max: 100 }) }), 1, 12),
      labels: s.arr(card, 1, 16),
      start: s.opt(s.arr(s.tuple(s.text(), s.text()))),
    }),
    check: "pairs",
    answerProblems: (spec, a) => {
      const out = [...uniqueValues(spec.targets, "target"), ...uniqueValues(spec.labels, "label")];
      if (spec.labels.length < spec.targets.length) out.push(`needs at least one label per target`);
      const ok =
        Array.isArray(a) &&
        a.length === spec.targets.length &&
        a.every((p) => Array.isArray(p) && spec.targets.some((t) => t.value === p[0]) && spec.labels.some((l) => l.value === p[1]));
      if (!ok) out.push(`answer must be one [target, label] pair per target`);
      return out;
    },
  }),

  "audio-choice": {
    schema: s.obj({
      type: s.lit("audio-choice"),
      show,
      say: s.text(),
      autoplay: s.opt(s.bool()),
      ...RESPOND_PROPS,
      // round 9: the same option as single-choice — a picture-only option with `alt` (or say), no letter labels
      options: s.opt(s.arr(option, 2)),
    }),
    check: respondCheck as (spec: never) => AnswerCheck,
    answerProblems: respondProblems as (spec: never, a: unknown) => string[],
  },

  "shape-draw": def("shape-draw", {
    schema: s.obj({
      type: s.lit("shape-draw"),
      show,
      grid: GRID_SCHEMA,
      closed: s.opt(s.bool()),
      maxPoints: s.opt(s.int(2, 20)),
      match: s.opt(s.str(["exact", "translate", "congruent"])),
      snap: s.opt(s.num({ min: 0.01 })),
    }),
    check: (spec) => ({ kind: "polygon", match: spec.match, closed: spec.closed }),
    answerProblems: (spec, a) => {
      if (!isPointList(a) || a.length < (spec.closed === false ? 2 : 3)) return [`answer must be the shape's corners as points`];
      if (a.length > (spec.maxPoints ?? 12)) return [`answer has more corners than maxPoints`];
      if (!a.every((p) => isP(p) && inGrid(spec.grid, p))) return [`a corner is off the grid`];
      return spec.snap && !a.every((p) => onSnap(p.x, spec.snap!) && onSnap(p.y, spec.snap!)) ? [`a corner is not on the snap ${spec.snap}`] : [];
    },
  }),

  "code-read": def("code-read", {
    schema: s.obj({
      type: s.lit("code-read"),
      show,
      code: PROGRAM_SCHEMA,
      world: s.opt(WORLD_SCHEMA),
      inputs: s.opt(INPUTS_SCHEMA),
      tap: s.opt(s.str(["cell", "block"])),
      ...RESPOND_PROPS,
    }),
    check: (spec) => (spec.tap === "cell" ? { kind: "point" } : spec.tap === "block" ? { kind: "choice" } : respondCheck(spec)),
    answerProblems: (spec, a) => {
      if (spec.tap === "block")
        return codeRows(spec.code).some((r) => r.block && r.path === a) ? [] : [`answer must be a block's path (${codeRows(spec.code).map((r) => r.path).join(", ")})`];
      if (spec.tap !== "cell") return respondProblems(spec, a);
      if (!spec.world) return [`tap "cell" needs a world`];
      const end = runProgram(spec.code, { world: spec.world, inputs: spec.inputs });
      if (end.endless) return [`the program never stops`];
      return isP(a) && a.x === end.x && a.y === end.y ? [] : [`the robot stops at {x: ${end.x}, y: ${end.y}}, not ${JSON.stringify(a)}`];
    },
  }),

  "code-build": def("code-build", {
    schema: s.obj({
      type: s.lit("code-build"),
      show,
      palette: s.custom("1 to 8 blocks", (v, p) => [...check(PROGRAM_SCHEMA, v, p), ...(Array.isArray(v) && (v.length < 1 || v.length > 8) ? [`${p}: needs 1 to 8 blocks`] : [])]),
      start: s.opt(PROGRAM_SCHEMA),
      world: s.opt(WORLD_SCHEMA),
      cases: s.opt(s.arr(s.obj({ inputs: s.opt(INPUTS_SCHEMA), answers: s.opt(ANSWERS_SCHEMA) }), 1, 6)),
      uses: s.opt(s.arr(s.str(BLOCK_NAMES))),
      maxBlocks: s.opt(s.int(1, 24)),
      facing: s.opt(s.bool()),
    }),
    check: (spec) => ({ kind: "program", world: spec.world, cases: spec.cases, uses: spec.uses, maxBlocks: spec.maxBlocks, facing: spec.facing }),
    answerProblems: (spec, a) => {
      const bad = check(PROGRAM_SCHEMA, a, "answer");
      if (bad.length) return bad;
      const prog = a as CodeBlock[];
      const why = programProblem(prog, prog, spec);
      const out = why ? [`the answer isn't a right program: ${why}`] : [];
      if (spec.world && runProgram(prog, { world: spec.world, ...spec.cases?.[0] }).bumped) out.push(`the answer bumps into something`);
      if (spec.start && !programProblem(prog, spec.start, spec)) out.push(`the start is already right`);
      return out;
    },
  }),

  "solid-count": def("solid-count", {
    schema: s.obj({ type: s.lit("solid-count"), show, solid: s.str(SOLID_NAMES), part: s.str(PARTS) }),
    check: "number",
    answerProblems: (spec, a) => {
      const n = countOf(spec.solid, spec.part);
      if (!n) return [`a ${spec.solid} has no ${spec.part} to tap`];
      return a === n ? [] : [`a ${spec.solid} has ${n} ${spec.part}`];
    },
  }),

  "net-fold": def("net-fold", {
    schema: s.obj({ type: s.lit("net-fold"), show, net: s.union(s.str(NET_NAMES), s.arr(s.text(), 1, 6)), start: s.opt(s.str(["flat", "folded"])), opposite: s.opt(s.text()) }),
    check: "choice",
    answerProblems: (spec, a) => {
      const { net, opposite } = spec;
      if (typeof net !== "string" && foldsInto(net) !== "cube") return [`the net doesn't fold into a cube: ${foldsInto(net)}`];
      if (opposite !== undefined) {
        const right = typeof net === "string" ? undefined : oppositeLetter(net, opposite);
        if (!right) return [`opposite needs a net with a letter on every square`];
        return a === right ? [] : [`${right} is opposite ${opposite}`];
      }
      if (a !== "folded" && a !== "flat") return [`answer must be "folded" or "flat"`];
      return a === (spec.start ?? "flat") ? [`the net starts at the answer: set another start`] : [];
    },
  }),

  "net-build": def("net-build", {
    schema: s.obj({ type: s.lit("net-build"), show, squares: s.arr(s.text(), 2, 6) }),
    check: "choice",
    answerProblems: (spec, a) => {
      if (a !== "cube") return [`answer must be "cube"`];
      if (new Set(spec.squares.map((r) => r.length)).size > 1) return [`squares: every row must be as long as the others`];
      return foldsInto(spec.squares) === "cube" ? [`the squares already make a net of a cube`] : [];
    },
  }),

  "cube-fill": def("cube-fill", {
    schema: s.obj({ type: s.lit("cube-fill"), show, box: s.tuple(s.int(1, 7), s.int(1, 6), s.int(1, 6)), start: s.opt(s.int(0, 252)), scoops: s.opt(s.arr(s.str(SCOOPS), 1, 3)) }),
    check: "number",
    answerProblems: (spec, a) => {
      const start = spec.start ?? 0;
      if (typeof a !== "number" || !Number.isInteger(a) || a <= start || a > boxVolume(spec.box)) return [`answer must be from ${start + 1} to ${boxVolume(spec.box)}, what the box holds`];
      const scoops = spec.scoops ?? SCOOPS;
      return reaches(spec.box, start, a, scoops) ? [] : [`${a} cubes can't be made with ${scoops.join(" and ")}`];
    },
  }),

  "moon-orbit": def("moon-orbit", {
    schema: s.obj({ type: s.lit("moon-orbit"), show, start: s.opt(s.str(PHASES)), names: s.opt(s.bool()), covered: s.opt(s.bool()), shadow: s.opt(s.bool()) }),
    check: "choice",
    answerProblems: (spec, a) => {
      if (!PHASES.some((p) => p === a)) return [`answer must be a phase: ${PHASES.join(", ")}`];
      if ((spec.start ?? "waxing crescent") === a) return [`the Moon starts at the answer: set another start`];
      return spec.names && spec.covered ? [`names would give away a covered window`] : [];
    },
  }),

  "text-editor": def("text-editor", {
    schema: s.obj({
      type: s.lit("text-editor"),
      show,
      start: DOC_SCHEMA,
      goals: GOALS_SCHEMA,
      tools: s.arr(s.str(DOC_TOOLS), 1),
      pictures: s.opt(s.arr(s.str(ICON_NAMES), 1, 8)),
    }),
    check: (spec) => ({ kind: "document", goals: spec.goals, start: spec.start }),
    answerProblems: (spec, a) => {
      const bad = check(DOC_SCHEMA, a, "answer");
      if (bad.length || !isDoc(a)) return bad;
      const start = readDoc(spec.start);
      const missing = unmetGoal(readDoc(a), spec.goals, start);
      const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
      if (spec.goals.length && !unmetGoal(start, spec.goals, start)) out.push(`the start already meets every goal`);
      const needs = new Set<DocTool>();
      for (const g of spec.goals) {
        for (const m of ["bold", "italic", "underline", "colour", "size"] as const) if (g.look?.[m]) needs.add(m);
        if (g.picture) needs.add("picture");
        if (g.wrote) needs.add("type");
      }
      for (const t of needs) if (!spec.tools.includes(t)) out.push(`a goal needs the tool "${t}"`);
      if (spec.tools.includes("picture") !== !!spec.pictures) out.push(`the picture tool and the pictures it offers go together`);
      return out;
    },
  }),

  "magnet-lab": def("magnet-lab", {
    schema: s.obj({ type: s.lit("magnet-lab"), show, goals: MAGNET_GOALS_SCHEMA, things: s.opt(TABLE_SCHEMA), card: s.opt(s.bool()), other: s.opt(OTHER_SCHEMA), hide: s.opt(s.bool()), start: s.opt(MAGNET_WORK_SCHEMA) }),
    check: (spec) => ({ kind: "magnets", goals: spec.goals }),
    answerProblems: (spec, a) => {
      const bad = check(MAGNET_WORK_SCHEMA, a, "answer");
      if (bad.length || !isMagnetWork(a)) return bad;
      const { things, other, goals, start } = spec;
      if (!things === !other) return [`give things for a table, or other for a track`];
      const missing = unmetMagnetGoal(a, goals);
      const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
      if (!unmetMagnetGoal(start ?? {}, goals)) out.push(`the start already meets every goal`);
      for (const t of [...(a.tried ?? []), ...(a.stuck ?? [])]) if (!things?.includes(t)) out.push(`"${t}" isn't on the table`);
      for (const t of a.stuck ?? []) if (!isMagnetic(t)) out.push(`a magnet doesn't pull "${t}"`);
      // either bar can be turned, so any pole can face any other; but plain steel never repels
      const canSee = other ? (["NS", "SN"] as const).flatMap((mine) => (other === "steel" ? [other] : [other, turned(other)]).flatMap((o) => pushTogether({ mine, other: o }).seen!)) : [];
      for (const x of a.seen ?? []) if (!canSee.includes(x)) out.push(`"${x}" can't happen with this bar`);
      return out;
    },
  }),

  "light-lab": def("light-lab", {
    schema: s.obj({ type: s.lit("light-lab"), show, goals: LIGHT_GOALS_SCHEMA, ...LAB_SCHEMA }),
    check: (spec) => ({ kind: "light", goals: spec.goals }),
    answerProblems: (spec, a) => {
      const bad = check(LIGHT_WORK_SCHEMA, a, "answer");
      if (bad.length || !isLightWork(a)) return bad;
      if ([spec.box, spec.shadow, spec.beam].filter(Boolean).length !== 1) return [`give one of box, shadow or beam`];
      const start = startOf(spec);
      const missing = unmetLightGoal(a, spec.goals);
      const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
      if (!unmetLightGoal(start, spec.goals)) out.push(`the start already meets every goal`);
      const things = spec.box ?? spec.shadow ?? [];
      for (const t of [a.thing, start.thing, ...(a.dark ?? []), ...(a.shadows ?? [])]) if (t && !things.includes(t)) out.push(`"${t}" isn't one of the things to try`);
      if (spec.box && !spec.torch && (a.torch || start.torch)) out.push(`the box has no torch: set torch`);
      if (spec.beam) {
        out.push(...boardProblems(spec.beam, spec.holes));
        if (!a.beam || !sameBoard(spec.beam, a.beam, spec.turn)) out.push(`the answer's board must be the spec's, with only mirrors${spec.turn ? " and the torch" : ""} turned`);
        if ((a.holes ?? []).length !== (spec.holes ?? []).length) out.push(`the answer must give a hole for each card`);
      }
      return out;
    },
  }),

  typing: maker("typing"),
  "photo-editor": maker("photo-editor"),
  "stop-motion": maker("stop-motion"),
  "sound-editor": maker("sound-editor"),
  "shape-drawing": maker("shape-drawing"),
  website: maker("website"),
  punctuate: maker("punctuate"),
  "word-swap": maker("word-swap"),
  pegboard: maker("pegboard"),
  "lucky-dip": maker("lucky-dip"),
  "shape-moves": maker("shape-moves"),
  "balance-scale": maker("balance-scale"),
  "sentence-train": maker("sentence-train"),
  "word-machine": maker("word-machine"),
  "word-cut": maker("word-cut"),
  "word-squash": maker("word-squash"),
  "clue-hunt": maker("clue-hunt"),
  "on-stage": maker("on-stage"),
  conversation: maker("conversation"),
  "word-homes": maker("word-homes"),
  "cut-stick": maker("cut-stick"),
  "spell-shop": maker("spell-shop"),
  "side-by-side": maker("side-by-side"),
  "fold-and-cut": maker("fold-and-cut"),
  "hide-and-seek": maker("hide-and-seek"),
  "pattern-maker": maker("pattern-maker"),
  "time-machine": maker("time-machine"),
  "true-size": maker("true-size"),
  "number-machine": maker("number-machine"),
  "pack-it": maker("pack-it"),
  "try-device": maker("try-device"),
  "guess-number": maker("guess-number"),
  "pretend-screen": maker("pretend-screen"),
  "network-build": maker("network-build"),
  "search-engine": maker("search-engine"),
  "video-editor": maker("video-editor"),
  "photo-tricks": maker("photo-tricks"),
  "material-lab": maker("material-lab"),
  "test-bench": maker("test-bench"),
  "sorting-game": maker("sorting-game"),
  "food-web": maker("food-web"),
  "who-survives": maker("who-survives"),
  "living-lab": maker("living-lab"),
  "space-lab": maker("space-lab"),

  "file-desk": def("file-desk", {
    schema: s.obj({ type: s.lit("file-desk"), show, start: DESK_WORK_SCHEMA, goals: DESK_GOALS_SCHEMA, folders: s.opt(FILE_NAMES), names: s.opt(FILE_NAMES), stamps: s.opt(STAMPS), saving: s.opt(s.bool()) }),
    check: (spec) => ({ kind: "files", goals: spec.goals }),
    answerProblems: ({ start, goals, folders = [], names = [], stamps, saving }, a) => {
      const bad = check(DESK_WORK_SCHEMA, a, "answer");
      if (bad.length || !isDeskWork(a)) return bad;
      const missing = unmetDeskGoal(a, goals);
      const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
      if (!unmetDeskGoal(start, goals)) out.push(`the start already meets every goal`);
      const ids = new Set([...start.files.map((f) => f.id), ...(stamps && saving !== false ? [MINE] : [])]);
      if (new Set(start.files.map((f) => f.id)).size !== start.files.length) out.push(`two files have the same id`);
      for (const id of goals.flatMap((g) => [...(g.open ? [g.open] : []), ...(g.opened ?? []), ...Object.keys({ ...g.named, ...g.filed })])) if (!ids.has(id)) out.push(`there is no file "${id}"`);
      for (const f of a.files) {
        const was = start.files.find((x) => x.id === f.id);
        if (!ids.has(f.id)) out.push(`there is no file "${f.id}"`);
        if (f.name !== was?.name && !names.includes(f.name)) out.push(`the child can't choose the name "${f.name}"`);
        if (f.folder && !folders.includes(f.folder)) out.push(`there is no folder "${f.folder}"`);
      }
      if (start.page && !stamps) out.push(`a page needs stamps to put on it`);
      return out;
    },
  }),

  spreadsheet: def("spreadsheet", {
    schema: s.obj({ type: s.lit("spreadsheet"), show, start: SHEET_WORK_SCHEMA, goals: SHEET_GOALS_SCHEMA, edit: s.arr(CELL_NAME, 1) }),
    check: (spec) => ({ kind: "sheet", goals: spec.goals, start: spec.start.cells }),
    answerProblems: ({ start, goals, edit }, a) => {
      const bad = check(SHEET_WORK_SCHEMA, a, "answer");
      if (bad.length || !isSheetWork(a)) return bad;
      const missing = unmetSheetGoal(a, goals, start.cells);
      const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
      if (!unmetSheetGoal(start, goals, start.cells)) out.push(`the start already meets every goal`);
      if (start.cells.some((r) => r.length !== start.cells[0].length)) out.push(`every row must have as many cells as the first`);
      for (const c of [...edit, ...goals.flatMap((g) => [...(g.cell ? [g.cell] : []), ...Object.keys(g.when ?? {})])]) if (rawAt(start.cells, c) === undefined) out.push(`there is no cell ${c}`);
      start.cells.forEach((r, i) => r.forEach((raw, j) => raw !== a.cells[i]?.[j] && !edit.includes(cellName(i, j)) && out.push(`the answer changes ${cellName(i, j)}, which the child can't`)));
      a.cells.forEach((r, i) => r.forEach((_, j) => valueAt(a.cells, cellName(i, j)) === OOPS && out.push(`the formula in ${cellName(i, j)} doesn't work`)));
      return out;
    },
  }),

  database: def("database", {
    schema: s.obj({ type: s.lit("database"), show, goals: DATA_GOALS_SCHEMA, can: s.arr(s.str(DATA_TOOLS), 1), start: s.opt(DATA_WORK_SCHEMA), ...DATA_TABLE_SCHEMA }),
    check: ({ goals, fields, records }) => ({ kind: "data", goals, table: { fields, records } }),
    answerProblems: (spec, a) => {
      const bad = check(DATA_WORK_SCHEMA, a, "answer");
      if (bad.length || !isDataWork(a)) return bad;
      const { goals, fields, records, can, start = {} } = spec;
      const missing = unmetDataGoal(spec, a, goals);
      const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
      if (!unmetDataGoal(spec, start, goals)) out.push(`the start already meets every goal`);
      if ([...records, ...(a.added ?? [])].some((r) => r.length !== fields.length)) out.push(`every record needs a value for each of the ${fields.length} fields`);
      fields.forEach((f, i) => records.some((r) => (typeof r[i] === "number") !== isNumberField(spec, f)) && out.push(`"${f}" mixes numbers and words`));
      if (new Set(records.map((r) => r[0])).size !== records.length) out.push(`the first field must be different in every record`);
      for (const f of a.filters ?? []) if (!fields.includes(f.field) || !valuesOf(spec, f.field).includes(f.value)) out.push(`the child can't choose the filter ${f.field} ${f.op} ${f.value}`);
      const needs = { sort: a.sort, filter: a.filters?.length, add: a.added?.length, point: a.record ?? a.field };
      for (const t of DATA_TOOLS) if (needs[t] && !can.includes(t) && !(t === "sort" && start.sort)) out.push(`the answer needs "${t}" in can`);
      if (can.includes("point") && can.includes("sort")) out.push(`a tap on a field either sorts or points: give one of the two`);
      return out;
    },
  }),

  "circuit-build": def("circuit-build", {
    schema: s.obj({ type: s.lit("circuit-build"), show, start: CIRCUIT_SCHEMA, goals: CIRCUIT_GOALS_SCHEMA, tray: TRAY_SCHEMA, symbols: s.opt(s.bool()), turn: s.opt(s.bool()) }),
    check: (spec) => ({ kind: "circuit", goals: spec.goals, start: spec.start }),
    answerProblems: (spec, a) => {
      const bad = check(CIRCUIT_SCHEMA, a, "answer");
      if (bad.length || !isCircuit(a)) return bad;
      const { start, goals, tray } = spec;
      if (a.loop.length !== start.loop.length) return [`the answer has ${a.loop.length} places round the loop, and the start has ${start.loop.length}`];
      const missing = unmetCircuitGoal(a, goals, start);
      const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
      if (!unmetCircuitGoal(start, goals, start)) out.push(`the start already meets every goal`);
      a.loop.forEach((x, i) => {
        const turned = spec.turn || !x.startsWith("cell") ? flip(start, i).loop[i] : undefined;
        const canPlace = tray.some((p) => slotFor(p) === x || flip({ loop: [slotFor(p)] }, 0).loop[0] === x);
        if (x !== start.loop[i] && x !== turned && !canPlace) out.push(`the answer needs "${x}" at place ${i + 1}, and the tray doesn't have it`);
      });
      for (const t of goals.flatMap((g) => g.tested ?? [])) if (!tray.includes(t) && !start.loop.includes(t)) out.push(`a goal needs "${t}" tested, and the tray doesn't have it`);
      return out;
    },
  }),

  "place-objects": def("place-objects", {
    schema: s.obj({
      type: s.lit("place-objects"),
      show,
      zones: s.arr(
        s.obj({
          label: optText(),
          kind: s.opt(s.str(["ten-frame", "plate", "box", "row", "two-frames", "tower"])),
          start: s.opt(s.int(0, 100)),
          capacity: s.opt(s.int(1, 100)),
          // round 9: a row (or tower, for the plant) lined up with a drawn object, one slot per unit
          object: s.opt(s.obj({ object: s.str([...LENGTH_OBJECTS]), length: s.num({ min: 0.5, max: 20 }) })),
        }),
        1,
        6,
      ),
      pool: s.opt(s.int(0, 100)),
      shape: s.opt(s.str(["marble", "bone", "ball", "star", "gem", "dot", "cube"])),
    }),
    check: (spec) => ({ kind: spec.zones.length === 1 ? "number" : "list" }),
    answerProblems: (spec, a) => {
      const xs = spec.zones.length === 1 ? [a] : a;
      if (!Array.isArray(xs) || xs.length !== spec.zones.length || !xs.every((x) => Number.isInteger(x) && (x as number) >= 0))
        return [spec.zones.length === 1 ? `answer must be a count` : `answer must be one count per zone`];
      const cap = (z: (typeof spec.zones)[number]) => zoneCapacity(z);
      const out: string[] = [];
      if (xs.some((x, i) => (x as number) > cap(spec.zones[i]))) out.push(`a count is more than its zone holds`);
      if (spec.pool !== undefined) {
        const start = spec.zones.reduce((n, z) => n + (z.start ?? 0), 0);
        if ((xs as number[]).reduce((n, x) => n + x, 0) > start + spec.pool) out.push(`answer needs more objects than the pool has`);
      }
      return out;
    },
  }),
};

/** How many objects a place-objects zone holds (round 9 adds two-frames: 20, towers: 20, object rows: length + 3). */
export function zoneCapacity(z: { kind?: string; capacity?: number; object?: { length: number } }): number {
  if (z.capacity !== undefined) return z.capacity;
  if (z.object) return Math.ceil(z.object.length) + 3;
  return z.kind === "ten-frame" ? 10 : z.kind === "two-frames" || z.kind === "tower" ? 20 : 30;
}
