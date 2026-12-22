// Exact answers from exact-entry: fractions and mixed numbers, ratios, standard form and surds.
// All comparisons are exact on integers where the answer is rational (no floating-point drift).
import { gcd2, simplest, surd } from "../items/maths";

const isObj = (a: unknown): a is Record<string, unknown> => typeof a === "object" && a !== null && !Array.isArray(a);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export const isMixed = (a: unknown): a is { w: number; n: number; d: number } => isObj(a) && isNum(a.w) && isNum(a.n) && isNum(a.d);
export const isStd = (a: unknown): a is { a: number; e: number } => isObj(a) && isNum(a.a) && isNum(a.e);
export const isSurd = (a: unknown): a is { k: number; r: number } => isObj(a) && isNum(a.k) && isNum(a.r);

/** {n, d} or {w, n, d} (or a whole number) → an exact {n, d} with d > 0, or undefined. */
export function rational(v: unknown): { n: number; d: number } | undefined {
  if (isNum(v) && Number.isInteger(v)) return { n: v, d: 1 };
  if (!isObj(v) || !isNum(v.n) || !isNum(v.d) || v.d === 0 || !Number.isInteger(v.n) || !Number.isInteger(v.d)) return undefined;
  if (!("w" in v)) return { n: v.d < 0 ? -v.n : v.n, d: Math.abs(v.d) };
  const w = v.w;
  if (!isNum(w) || !Number.isInteger(w) || v.n < 0 || v.d < 0) return undefined;
  const neg = w < 0 || Object.is(w, -0);
  return { n: (neg ? -1 : 1) * (Math.abs(w) * v.d + v.n), d: v.d };
}

/** fraction check with the exact-entry options. */
export function fractionsEqual(expected: unknown, response: unknown, o: { exact?: boolean; simplest?: boolean; mixed?: "required" | "either" }): boolean {
  const e = rational(expected);
  const r = rational(response);
  if (!e || !r) return false;
  if (o.exact) return isObj(expected) && isObj(response) && expected.n === response.n && expected.d === response.d && (expected.w ?? 0) === (response.w ?? 0);
  if (e.n * r.d !== r.n * e.d) return false;
  if (o.simplest && isObj(response) && isNum(response.n) && isNum(response.d) && response.n !== 0 && gcd2(response.n, response.d) !== 1) return false;
  if (o.mixed === "required" && isObj(response) && isNum(response.n) && isNum(response.d)) {
    // the whole number taken out: a proper fraction part (or none)
    if (Math.abs(response.n) >= Math.abs(response.d) && response.n !== 0) return false;
  }
  return true;
}

/** a : b (: c) by proportion; all parts positive. simplest: whole numbers with no common factor. */
export function ratiosEqual(expected: unknown, response: unknown, o: { simplest?: boolean }): boolean {
  if (!Array.isArray(expected) || !Array.isArray(response) || expected.length !== response.length || expected.length < 2) return false;
  const e = expected.map(Number);
  const r = response.map(Number);
  if (r.some((x) => !Number.isFinite(x) || x <= 0)) return false;
  if (!e.every((x, i) => Math.abs(x * r[0] - r[i] * e[0]) <= 1e-9 * Math.max(1, Math.abs(x * r[0])))) return false;
  if (o.simplest && (!r.every(Number.isInteger) || r.reduce((a, b) => gcd2(a, b)) !== 1)) return false;
  return true;
}

const stdValue = (v: unknown) => (isStd(v) ? v.a * 10 ** v.e : isNum(v) ? v : NaN);
/** a × 10^e: the right value, with 1 ≤ |a| < 10. */
export function standardEqual(expected: unknown, response: unknown): boolean {
  if (!isStd(response) || !Number.isInteger(response.e)) return false;
  const a = Math.abs(response.a);
  if (a < 1 || a >= 10) return false;
  const e = stdValue(expected);
  const r = stdValue(response);
  return Number.isFinite(e) && Math.abs(e - r) <= 1e-9 * Math.max(Math.abs(e), 1e-300);
}

/** k√r: the same value; simplest (default): r square-free, and r = 1 written as a plain number. */
export function surdsEqual(expected: unknown, response: unknown, o: { simplest?: boolean }): boolean {
  if (!isSurd(response) || !Number.isInteger(response.r) || response.r < 0 || !Number.isInteger(response.k)) return false;
  const ev = isSurd(expected) ? expected.k * Math.sqrt(expected.r) : isNum(expected) ? expected : NaN;
  const rv = response.k * Math.sqrt(response.r);
  if (!(Math.abs(ev - rv) <= 1e-9 * Math.max(1, Math.abs(ev)))) return false;
  // exact: k² r must match too (√8 vs 2.8284271247 can't sneak through as a float)
  if (isSurd(expected) && Math.sign(expected.k) * expected.k * expected.k * expected.r !== Math.sign(response.k) * response.k * response.k * response.r) return false;
  if (o.simplest !== false && response.r > 1 && surd(response.r).k !== 1) return false;
  return true;
}

export { simplest };
