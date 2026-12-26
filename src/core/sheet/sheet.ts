// A small spreadsheet: cells hold a number, some words, or a formula that works itself out again when a cell changes.
// Pure data and pure functions. The widget (src/widgets/kinds/spreadsheet.tsx) draws it, and the grader marks it by what
// it does (`unmetGoal`), so any formula that works is right.

/** What is typed in each cell, row by row. "" is empty, and a formula starts with "=". */
export type Cells = string[][];
/** A cell's value: `undefined` when it is empty, and "#?" when a formula makes no sense. */
export type Value = number | string | undefined;
export const OOPS = "#?";

export const isFormula = (raw: string | undefined): boolean => !!raw?.startsWith("=");
export const nameOf = (row: number, col: number) => `${String.fromCharCode(65 + col)}${row + 1}`;
export function placeOf(name: string): [row: number, col: number] | undefined {
  const m = /^([A-Z])([1-9]\d?)$/.exec(name);
  return m ? [Number(m[2]) - 1, m[1].charCodeAt(0) - 65] : undefined;
}
export const rawAt = (cells: Cells, name: string): string | undefined => {
  const at = placeOf(name);
  return at && cells[at[0]]?.[at[1]];
};
export function put(cells: Cells, name: string, raw: string): Cells {
  const at = placeOf(name);
  return cells.map((r, i) => (i === at?.[0] ? r.map((c, j) => (j === at[1] ? raw : c)) : r));
}

const TOKEN = /\s*(SUM|[A-Z][1-9]\d?|\d+(?:\.\d+)?|\.\d+|[-+*/():])/y;

/** Every cell a formula uses, with each cell of a block. */
export function uses(raw: string): string[] {
  return [...raw.matchAll(/([A-Z][1-9]\d?)(?::([A-Z][1-9]\d?))?/g)].flatMap(([, a, b]) => (b ? block(a, b) : [a]));
}
function block(a: string, b: string): string[] {
  const [[r1, c1], [r2, c2]] = [placeOf(a)!, placeOf(b)!];
  const out: string[] = [];
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) out.push(nameOf(r, c));
  return out;
}

/** Work out a cell. A formula that uses itself, or words, or a cell that isn't there, gives "#?". */
export function valueAt(cells: Cells, name: string, through: readonly string[] = []): Value {
  const raw = rawAt(cells, name)?.trim();
  if (!raw) return undefined;
  if (!isFormula(raw)) return /^-?\d*\.?\d+$/.test(raw) ? Number(raw) : raw;
  if (through.includes(name)) return OOPS;
  const get = (n: string): Value => (rawAt(cells, n) === undefined ? OOPS : valueAt(cells, n, [...through, name]));
  try {
    const x = work(raw.slice(1), get);
    return Number.isFinite(x) ? Math.round(x * 1e6) / 1e6 : OOPS;
  } catch {
    return OOPS;
  }
}

function work(text: string, get: (name: string) => Value): number {
  const tokens: string[] = [];
  TOKEN.lastIndex = 0;
  for (let end = 0; end < text.trimEnd().length; end = TOKEN.lastIndex) {
    const m = TOKEN.exec(text);
    if (!m) throw new Error("not a formula");
    tokens.push(m[1]);
  }
  let i = 0;
  const take = (t: string) => {
    if (tokens[i++] !== t) throw new Error(`expected ${t}`);
  };
  const cell = (n: string): number => {
    const v = get(n) ?? 0;
    if (typeof v !== "number") throw new Error("not a number");
    return v;
  };
  const one = (): number => {
    const t = tokens[i++];
    if (t === "-") return -one();
    if (t === "(") {
      const v = sum();
      take(")");
      return v;
    }
    if (t === "SUM") {
      take("(");
      const a = tokens[i++];
      let names = [a];
      if (tokens[i] === ":") names = block(a, tokens[(i += 2) - 1]);
      take(")");
      // like a real one, SUM passes over words
      return names.reduce((n, x) => {
        const v = get(x);
        if (v === OOPS) throw new Error("a cell that doesn't work");
        return n + (typeof v === "number" ? v : 0);
      }, 0);
    }
    if (t === undefined || /^[-+*/():]$/.test(t)) throw new Error("something is missing");
    return placeOf(t) ? cell(t) : Number(t);
  };
  const times = (): number => {
    let v = one();
    while (tokens[i] === "*" || tokens[i] === "/") v = tokens[i++] === "*" ? v * one() : v / one();
    return v;
  };
  const sum = (): number => {
    let v = times();
    while (tokens[i] === "+" || tokens[i] === "-") v = tokens[i++] === "+" ? v + times() : v - times();
    return v;
  };
  const v = sum();
  if (i < tokens.length) throw new Error("something is left over");
  return v;
}

// ---- marking ----------------------------------------------------------------------------------------------

/** The child's work. */
export interface SheetWork {
  cells: Cells;
}

/**
 * One thing the sheet must do. `key` names the reaction to give while it doesn't.
 * - `cell`: the cell it is about. `shows`: its value. `atLeast`: its value, or more. `formula`: it is worked out by a formula, or typed in.
 * - `when`: change these cells first, to see that the formula still gives `shows`.
 * - `kept`: these cells are as they were at the start.
 */
export interface SheetGoal {
  cell?: string;
  shows?: number | string;
  atLeast?: number;
  formula?: boolean;
  when?: Record<string, string>;
  kept?: string[];
  key?: string;
}

export function meets({ cells }: SheetWork, g: SheetGoal, start: Cells): boolean {
  if (g.kept?.some((c) => rawAt(cells, c) !== rawAt(start, c))) return false;
  if (!g.cell) return true;
  if (g.formula !== undefined && isFormula(rawAt(cells, g.cell)) !== g.formula) return false;
  const changed = Object.entries(g.when ?? {}).reduce((c, [name, raw]) => put(c, name, raw), cells);
  const v = valueAt(changed, g.cell);
  if (g.shows !== undefined && v !== g.shows) return false;
  return g.atLeast === undefined || (typeof v === "number" && v >= g.atLeast);
}

export const unmetGoal = (w: SheetWork, goals: readonly SheetGoal[], start: Cells): SheetGoal | undefined => goals.find((g) => !meets(w, g, start));

export const isSheetWork = (v: unknown): v is SheetWork =>
  typeof v === "object" && v !== null && Array.isArray((v as SheetWork).cells) && (v as SheetWork).cells.every((r) => Array.isArray(r) && r.every((c) => typeof c === "string"));
