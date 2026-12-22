// Several solutions and inequalities, typed as text in algebra-entry (mode "solutions" / "inequality"):
//   "x = 3 or x = −2", "x = ±√5", "3, −2", "none" (no real solutions)
//   "x < 3", "−2 ≤ x < 5", "x ≤ −1 or x > 4", "x > 2 and x < 5", "all", "none"
// Each number is read with the maths parser (no letters except pi and e), so "√5", "1/3" and "2π" work.
import { evalMath, MathError, normaliseMath, parseExpression, type ParseOptions } from "./algebra";

const NONE = /^(none|no( real)? (solutions?|roots?|values?)|∅|\{\s*\})$/i;
const ALL = /^(all|all real( numbers| values)?|any( real)?( number| value)?|ℝ)$/i;

function value(src: string, opts: ParseOptions): number {
  const v = evalMath(parseExpression(src, [], opts), {});
  if (!Number.isFinite(v)) throw new MathError(`"${src.trim()}" isn't a number`);
  return v;
}

/** Split "a or b, c and d" at the joining words/commas (not inside brackets). */
function split(src: string, by: RegExp): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  const parts = src.split(by);
  for (const p of parts) {
    if (by.test(p) && depth === 0) {
      out.push(cur);
      cur = "";
      continue;
    }
    if (by.test(p)) {
      cur += p;
      continue;
    }
    for (const c of p) depth += c === "(" ? 1 : c === ")" ? -1 : 0;
    cur += p;
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

/** "x = 3 or x = −2" → [3, −2]; "none" → []. Throws MathError when it can't read it. */
export function parseSolutions(src: string, v = "x", opts: ParseOptions = {}): number[] {
  const t = src.trim();
  if (NONE.test(t)) return [];
  const out: number[] = [];
  for (let part of split(t, /(\s+or\s+|\s+and\s+|,|;)/i)) {
    part = part.replace(new RegExp(`^\\s*${v}\\s*=`), "").trim();
    if (!part) throw new MathError("a solution is missing");
    if (new RegExp(`(^|[^a-z])${v}([^a-z]|$)`).test(part)) throw new MathError(`write each solution as ${v} = a number`);
    const pm = part.split("±");
    if (pm.length === 2) {
      const a = pm[0].trim() ? value(pm[0], opts) : 0;
      const b = value(pm[1], opts);
      out.push(a + b, a - b);
    } else if (pm.length === 1) out.push(value(part, opts));
    else throw new MathError("only one ± please");
  }
  return out;
}

const close = (a: number, b: number, tol: number) => a === b || Math.abs(a - b) <= tol + 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const uniq = (xs: number[], tol: number) => xs.reduce<number[]>((acc, x) => (acc.some((y) => close(x, y, tol)) ? acc : [...acc, x]), []);

/** Same set of solutions (order and repeats don't matter). Expected: a list of numbers or text in the same syntax. */
export function sameSolutions(expected: unknown, response: unknown, o: { var?: string; tolerance?: number } & ParseOptions = {}): boolean {
  try {
    const tol = o.tolerance ?? 0;
    const e = uniq(Array.isArray(expected) ? expected.map(Number) : parseSolutions(String(expected), o.var, o), tol);
    const r = uniq(parseSolutions(String(response ?? ""), o.var, o), tol);
    return e.length === r.length && e.every((x) => r.some((y) => close(x, y, tol)));
  } catch {
    return false;
  }
}

// ---- inequalities: a union of intervals on the real line -----------------------------------------------

export interface Interval {
  lo: number;
  hi: number;
  loIn: boolean; // closed at lo
  hiIn: boolean;
}
const ALL_LINE: Interval = { lo: -Infinity, hi: Infinity, loIn: false, hiIn: false };

function intersect(a: Interval, b: Interval): Interval | undefined {
  const lo = Math.max(a.lo, b.lo);
  const hi = Math.min(a.hi, b.hi);
  const loIn = a.lo === b.lo ? a.loIn && b.loIn : a.lo > b.lo ? a.loIn : b.loIn;
  const hiIn = a.hi === b.hi ? a.hiIn && b.hiIn : a.hi < b.hi ? a.hiIn : b.hiIn;
  if (lo > hi || (lo === hi && !(loIn && hiIn))) return undefined;
  return { lo, hi, loIn, hiIn };
}

/** Sort and merge touching or overlapping intervals. */
export function normaliseIntervals(xs: Interval[]): Interval[] {
  const s = [...xs].sort((a, b) => a.lo - b.lo || Number(b.loIn) - Number(a.loIn));
  const out: Interval[] = [];
  for (const x of s) {
    const last = out[out.length - 1];
    if (last && (x.lo < last.hi || (x.lo === last.hi && (x.loIn || last.hiIn)))) {
      if (x.hi > last.hi) {
        last.hi = x.hi;
        last.hiIn = x.hiIn;
      } else if (x.hi === last.hi) last.hiIn = last.hiIn || x.hiIn;
    } else out.push({ ...x });
  }
  return out;
}

const REL = /(<=|>=|=<|=>|≤|≥|<|>)/;
const relOf = (r: string) => ({ "<=": "≤", "=<": "≤", ">=": "≥", "=>": "≥" })[r] ?? r;

/** One chain: "−2 ≤ x < 5", "x > 3", "4 ≥ x". */
function chain(src: string, v: string, opts: ParseOptions): Interval {
  const bits = src.split(REL).map((b) => b.trim());
  if (bits.length < 3 || bits.length > 5) throw new MathError(`write it like ${v} < 3 or −2 ≤ ${v} < 5`);
  const terms = bits.filter((_, i) => i % 2 === 0);
  const rels = bits.filter((_, i) => i % 2 === 1).map(relOf);
  const at = terms.findIndex((t) => t === v);
  if (at < 0) throw new MathError(`${v} should be on its own on one side`);
  let iv: Interval = { ...ALL_LINE };
  for (let k = 0; k < rels.length; k++) {
    const [left, right, r] = [terms[k], terms[k + 1], rels[k]];
    if (left !== v && right !== v) throw new MathError(`compare ${v} with each number`);
    const num = value(left === v ? right : left, opts);
    // normalise to "x REL num"
    const flip: Record<string, string> = { "<": ">", ">": "<", "≤": "≥", "≥": "≤" };
    const rel = left === v ? r : flip[r];
    const piece: Interval =
      rel === "<" ? { lo: -Infinity, hi: num, loIn: false, hiIn: false }
      : rel === "≤" ? { lo: -Infinity, hi: num, loIn: false, hiIn: true }
      : rel === ">" ? { lo: num, hi: Infinity, loIn: false, hiIn: false }
      : { lo: num, hi: Infinity, loIn: true, hiIn: false };
    const next = intersect(iv, piece);
    if (!next) return { lo: 1, hi: 0, loIn: false, hiIn: false }; // empty
    iv = next;
  }
  return iv;
}

/** "x ≤ −1 or x > 4" → intervals. "all" → the whole line; "none" → []. Throws MathError when unreadable. */
export function parseInequality(src: string, v = "x", opts: ParseOptions = {}): Interval[] {
  const t = normaliseMath(src.replace(/≤/g, "<=").replace(/≥/g, ">=")).trim();
  if (NONE.test(t)) return [];
  if (ALL.test(t)) return [{ ...ALL_LINE }];
  const union: Interval[] = [];
  for (const orPart of split(t, /(\s+or\s+|∪)/i)) {
    let iv: Interval | undefined = { ...ALL_LINE };
    for (const andPart of split(orPart, /(\s+and\s+|,|∩)/i)) iv = iv && intersect(iv, chain(andPart, v, opts));
    if (iv && iv.lo <= iv.hi) union.push(iv);
  }
  return normaliseIntervals(union);
}

export function sameIntervals(a: Interval[], b: Interval[], tol = 0): boolean {
  if (a.length !== b.length) return false;
  const eq = (x: number, y: number) => (Number.isFinite(x) ? close(x, y, tol) : x === y);
  return a.every((x, i) => eq(x.lo, b[i].lo) && eq(x.hi, b[i].hi) && (!Number.isFinite(x.lo) || x.loIn === b[i].loIn) && (!Number.isFinite(x.hi) || x.hiIn === b[i].hiIn));
}

/** Same solution set on the real line. Expected: text like "x < 3", or a list of intervals. */
export function sameInequality(expected: unknown, response: unknown, o: { var?: string; tolerance?: number } & ParseOptions = {}): boolean {
  try {
    const e = Array.isArray(expected) ? normaliseIntervals(expected as Interval[]) : parseInequality(String(expected), o.var, o);
    const r = parseInequality(String(response ?? ""), o.var, o);
    return sameIntervals(e, r, o.tolerance ?? 0);
  } catch {
    return false;
  }
}
