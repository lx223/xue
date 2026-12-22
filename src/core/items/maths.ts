// The template maths library: pure functions for secondary items (number theory, exact fractions, surds,
// standard form, rounding, trig in degrees, combinatorics, statistics, coordinates). Spread into FUNCS in
// ./expr.ts, so templates and misconception rules can call them: gcd(a, b), sf(x, 3), sin(30), quartiles(xs) …
// Angles are in degrees unless the name says otherwise (rsin, rcos, rtan take radians).
import { trigDeg } from "../grader/algebra";
import type { Value } from "./expr";

const num = (v: Value): number => {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "string" && v.trim() !== "" && !isNaN(Number(v))) return Number(v);
  return NaN;
};
const nums = (xs: Value[]): number[] => xs.flatMap((x) => (Array.isArray(x) ? x : [x])).map(num);
const isObj = (v: Value): v is { [k: string]: Value } => typeof v === "object" && v !== null && !Array.isArray(v);
/** Strip float noise: 0.1 + 0.2 → 0.3, 2.9999999999999996 → 3. */
export const clean = (x: number) => (Number.isFinite(x) ? Number(x.toPrecision(12)) : x);
const D = Math.PI / 180;

export function gcd2(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) [a, b] = [b, a % b];
  return a;
}
export const lcm2 = (a: number, b: number) => (a && b ? Math.abs(Math.round(a) * Math.round(b)) / gcd2(a, b) : 0);

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let k = 2; k * k <= n; k++) if (n % k === 0) return false;
  return true;
}
export function primeFactors(n: number): number[] {
  const out: number[] = [];
  let m = Math.abs(Math.round(n));
  for (let k = 2; k * k <= m; k++) while (m % k === 0) (out.push(k), (m /= k));
  if (m > 1) out.push(m);
  return out;
}
export const factors = (n: number) => {
  const m = Math.abs(Math.round(n));
  const out: number[] = [];
  for (let k = 1; k <= m && k <= 1e6; k++) if (m % k === 0) out.push(k);
  return out;
};

/** {n, d} in lowest terms, sign on the numerator, d > 0. */
export function simplest(n: number, d: number): { n: number; d: number } {
  if (!d) return { n: NaN, d: NaN };
  const g = gcd2(n, d) || 1;
  const s = Math.sign(n) * Math.sign(d) || 1;
  return { n: (s * Math.abs(n)) / g, d: Math.abs(d) / g };
}
/** Read a fraction-ish value: {n, d}, {w, n, d}, a number (integer or terminating decimal), or "3/4". */
export function toFrac(v: Value): { n: number; d: number } {
  if (isObj(v) && "d" in v) {
    const n = num(v.n);
    const d = num(v.d);
    if ("w" in v) {
      const w = num(v.w);
      const sign = w < 0 || Object.is(w, -0) ? -1 : 1;
      return simplest(sign * (Math.abs(w) * d + n), d);
    }
    return simplest(n, d);
  }
  if (typeof v === "string" && v.includes("/")) {
    const [a, b] = v.split("/").map(Number);
    return simplest(a, b);
  }
  const x = num(v);
  for (let d = 1; d <= 1e6; d *= 10) if (Number.isInteger(clean(x * d))) return simplest(clean(x * d), d);
  return { n: NaN, d: NaN };
}
const fracOp = (op: (a: { n: number; d: number }, b: { n: number; d: number }) => [number, number]) => (a: Value, b: Value) => {
  const [n, d] = op(toFrac(a), toFrac(b));
  return simplest(n, d);
};
/** Improper → mixed: {w, n, d} with 0 ≤ n < d; the sign goes on w (or on n when w is 0). */
export function mixed(n: number, d: number): { w: number; n: number; d: number } {
  const f = simplest(n, d);
  const w = Math.trunc(f.n / f.d);
  const r = Math.abs(f.n) - Math.abs(w) * f.d;
  return { w, n: w === 0 ? f.n : r, d: f.d };
}

export function sf(x: number, n: number): number {
  if (!x || !Number.isFinite(x)) return x;
  return Number(x.toPrecision(Math.max(1, Math.min(21, Math.round(n)))));
}
/** Standard form a × 10^e with 1 ≤ |a| < 10 (a cleaned of float noise): the shape exact-entry "standard" submits. */
export function stdForm(x: number): { a: number; e: number } {
  if (!x) return { a: 0, e: 0 };
  let e = Math.floor(Math.log10(Math.abs(x)));
  let a = clean(x / 10 ** e);
  if (Math.abs(a) >= 10) (a = clean(a / 10), e++);
  return { a, e };
}
const SUP: Record<string, string> = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export const sup = (n: number | string) => [...String(n)].map((c) => SUP[c] ?? c).join("");

/** √n as k√r with r square-free: surd(72) → {k: 6, r: 2}. */
export function surd(n: number): { k: number; r: number } {
  let k = 1;
  let r = Math.abs(Math.round(n));
  for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) (k *= f, (r /= f * f));
  return { k, r };
}
export const surdText = (k: number, r: number) => (r === 1 ? String(k) : r === 0 ? "0" : `${k === 1 ? "" : k === -1 ? "−" : k}√${r}`);

export const factorial = (n: number) => {
  let f = 1;
  for (let k = 2; k <= n && k <= 170; k++) f *= k;
  return f;
};
export function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let c = 1;
  for (let k = 1; k <= Math.min(r, n - r); k++) c = (c * (n - k + 1)) / k;
  return Math.round(c);
}
export const nPr = (n: number, r: number) => (r < 0 || r > n ? 0 : Math.round(factorial(n) / factorial(n - r)));

export const mean = (xs: number[]) => (xs.length ? clean(xs.reduce((a, b) => a + b, 0) / xs.length) : NaN);
export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : clean((s[m - 1] + s[m]) / 2);
}
/** [Q1, median, Q3]: medians of the lower and upper halves, the middle value left out when n is odd. */
export function quartiles(xs: number[]): number[] {
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length >> 1;
  return [median(s.slice(0, h)), median(s), median(s.slice(s.length - h))];
}
/** Population variance (÷ n); sampleVar divides by n − 1. */
export const variance = (xs: number[]) => (xs.length ? clean(xs.reduce((a, x) => a + (x - mean(xs)) ** 2, 0) / xs.length) : NaN);
export const sampleVar = (xs: number[]) => (xs.length > 1 ? clean((variance(xs) * xs.length) / (xs.length - 1)) : NaN);
export function modes(xs: number[]): number[] {
  const c = new Map<number, number>();
  for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1);
  const top = Math.max(...c.values());
  return [...c].filter(([, k]) => k === top).map(([x]) => x).sort((a, b) => a - b);
}

const pt = (v: Value) => (isObj(v) ? { x: num(v.x), y: num(v.y) } : Array.isArray(v) ? { x: num(v[0]), y: num(v[1]) } : { x: NaN, y: NaN });

export const MATHS_FUNCS: Record<string, (...a: Value[]) => Value> = {
  // constants and powers
  pi: () => Math.PI,
  sqrt: (x) => Math.sqrt(num(x)),
  cbrt: (x) => Math.cbrt(num(x)),
  root: (x, n) => (num(x) < 0 && num(n) % 2 === 1 ? -(Math.abs(num(x)) ** (1 / num(n))) : clean(num(x) ** (1 / num(n)))),
  isSquare: (x) => Number.isInteger(num(x)) && num(x) >= 0 && Number.isInteger(Math.round(Math.sqrt(num(x)) * 1e9) / 1e9),
  isCube: (x) => Number.isInteger(num(x)) && Math.round(Math.cbrt(num(x))) ** 3 === num(x),
  exp: (x) => Math.exp(num(x)),
  ln: (x) => Math.log(num(x)),
  /** log(x) is base 10; log(x, b) is base b. */
  log: (x, b = 10) => clean(Math.log(num(x)) / Math.log(num(b))),
  clean: (x) => clean(num(x)),
  sign: (x) => Math.sign(num(x)),
  // trig in degrees (exact at multiples of 30° and 45°); r-prefixed take radians
  sin: (x) => trigDeg("sin", num(x)),
  cos: (x) => trigDeg("cos", num(x)),
  tan: (x) => trigDeg("tan", num(x)),
  asin: (x) => clean(Math.asin(num(x)) / D),
  acos: (x) => clean(Math.acos(num(x)) / D),
  atan: (x) => clean(Math.atan(num(x)) / D),
  /** Angle of the vector (x, y) from the positive x-axis, in degrees, 0 ≤ θ < 360. */
  atan2: (y, x) => clean(((Math.atan2(num(y), num(x)) / D) % 360 + 360) % 360),
  rsin: (x) => Math.sin(num(x)),
  rcos: (x) => Math.cos(num(x)),
  rtan: (x) => Math.tan(num(x)),
  rad: (deg) => num(deg) * D,
  deg: (rad) => clean(num(rad) / D),
  hyp: (a, b) => clean(Math.hypot(num(a), num(b))),
  // number theory
  gcd: (...xs) => nums(xs).reduce((a, b) => gcd2(a, b)),
  hcf: (...xs) => nums(xs).reduce((a, b) => gcd2(a, b)),
  lcm: (...xs) => nums(xs).reduce((a, b) => lcm2(a, b)),
  isPrime: (n) => isPrime(num(n)),
  primes: (a, b) => {
    const out: number[] = [];
    for (let k = Math.max(2, Math.ceil(num(a))); k <= num(b) && out.length < 1000; k++) if (isPrime(k)) out.push(k);
    return out;
  },
  primeFactors: (n) => primeFactors(num(n)),
  /** "2³ × 3 × 5": a prime factorisation in index form. */
  primeFactorText: (n) => {
    const c = new Map<number, number>();
    for (const p of primeFactors(num(n))) c.set(p, (c.get(p) ?? 0) + 1);
    return [...c].map(([p, k]) => (k > 1 ? `${p}${sup(k)}` : String(p))).join(" × ");
  },
  factors: (n) => factors(num(n)),
  // exact fractions: answers in the shapes exact-entry submits ({n, d}, {w, n, d})
  simplest: (n, d) => (d === undefined ? toFrac(n) : simplest(num(n), num(d))),
  toFrac: (v) => toFrac(v),
  fracAdd: fracOp((a, b) => [a.n * b.d + b.n * a.d, a.d * b.d]),
  fracSub: fracOp((a, b) => [a.n * b.d - b.n * a.d, a.d * b.d]),
  fracMul: fracOp((a, b) => [a.n * b.n, a.d * b.d]),
  fracDiv: fracOp((a, b) => [a.n * b.d, a.d * b.n]),
  fracValue: (v) => {
    const f = toFrac(v);
    return f.n / f.d;
  },
  /** "3/4", "−5/2", "7" (whole numbers have no denominator). */
  fracText: (n, d) => {
    const f = d === undefined ? toFrac(n) : { n: num(n), d: num(d) };
    return f.d === 1 ? String(f.n) : `${f.n}/${f.d}`;
  },
  mixed: (n, d) => {
    const f = d === undefined ? toFrac(n) : { n: num(n), d: num(d) };
    return mixed(f.n, f.d);
  },
  /** "2 1/3", "−1 1/2", "3/4" (no whole part), "5" (no fraction part). */
  mixedText: (n, d) => {
    const f = d === undefined ? toFrac(n) : { n: num(n), d: num(d) };
    const m = mixed(f.n, f.d);
    return m.n === 0 ? String(m.w) : m.w === 0 ? `${m.n}/${m.d}` : `${m.w} ${m.n}/${m.d}`;
  },
  /** A ratio in simplest form: ratio([12, 18]) → [2, 3]. Fractions and decimals are scaled to whole numbers. */
  ratio: (...xs) => {
    const fs = nums(xs).map((x) => toFrac(x));
    const l = fs.reduce((a, f) => lcm2(a, f.d), 1);
    const ints = fs.map((f) => (f.n * l) / f.d);
    const g = ints.reduce((a, b) => gcd2(a, b));
    return ints.map((x) => x / (g || 1));
  },
  ratioText: (...xs) => nums(xs).join(" : "),
  // rounding and forms
  sf: (x, n) => sf(num(x), num(n)),
  dp: (x, n = 0) => clean(Math.round(num(x) * 10 ** num(n)) / 10 ** num(n)),
  truncate: (x, n = 0) => clean(Math.trunc(num(x) * 10 ** num(n)) / 10 ** num(n)),
  /** A number as text with exactly n decimal places: fixed(2.5, 2) → "2.50". */
  fixed: (x, n = 0) => num(x).toFixed(Math.max(0, Math.min(20, num(n)))),
  stdForm: (x) => stdForm(num(x)),
  /** "3.2 × 10⁴" */
  stdText: (x) => {
    const s = stdForm(num(x));
    return `${s.a} × 10${sup(s.e)}`;
  },
  sup: (n) => sup(String(n)),
  surd: (n) => surd(num(n)),
  /** "3√2"; surdText(72) or surdText(k, r). */
  surdText: (k, r) => {
    const s = r === undefined ? surd(num(k)) : { k: num(k), r: num(r) };
    return surdText(s.k, s.r);
  },
  // counting
  factorial: (n) => factorial(num(n)),
  nCr: (n, r) => nCr(num(n), num(r)),
  nPr: (n, r) => nPr(num(n), num(r)),
  // statistics (lists of numbers)
  mean: (...xs) => mean(nums(xs)),
  median: (...xs) => median(nums(xs)),
  modes: (...xs) => modes(nums(xs)),
  quartiles: (...xs) => quartiles(nums(xs)),
  iqr: (...xs) => {
    const q = quartiles(nums(xs));
    return clean(q[2] - q[0]);
  },
  spread: (...xs) => {
    const s = nums(xs).sort((a, b) => a - b);
    return clean(s[s.length - 1] - s[0]);
  },
  variance: (...xs) => variance(nums(xs)),
  sd: (...xs) => clean(Math.sqrt(variance(nums(xs)))),
  sampleSd: (...xs) => clean(Math.sqrt(sampleVar(nums(xs)))),
  // coordinates (points are {x, y}; angles in degrees, anticlockwise from the positive x-axis)
  /** The point at distance r and angle θ from the origin, or from `from`: polar(5, 30) → {x: 4.33…, y: 2.5}. */
  polar: (r, angle, from) => {
    const o = from === undefined ? { x: 0, y: 0 } : pt(from);
    return { x: clean(o.x + num(r) * trigDeg("cos", num(angle))), y: clean(o.y + num(r) * trigDeg("sin", num(angle))) };
  },
  dist: (p, q) => clean(Math.hypot(pt(p).x - pt(q).x, pt(p).y - pt(q).y)),
  mid: (p, q) => ({ x: clean((pt(p).x + pt(q).x) / 2), y: clean((pt(p).y + pt(q).y) / 2) }),
  /** Gradient of the line through p and q (null when vertical). */
  gradient: (p, q) => (pt(q).x === pt(p).x ? null : clean((pt(q).y - pt(p).y) / (pt(q).x - pt(p).x))),
  /** Three-figure bearing from p to q (north = +y, clockwise): 0 ≤ b < 360. */
  bearing: (p, q) => clean(((90 - Math.atan2(pt(q).y - pt(p).y, pt(q).x - pt(p).x) / D) % 360 + 360) % 360),
  /** Bearing as three-figure text: 45 → "045°". */
  bearingText: (b) => `${String(Math.round(num(b)) % 360).padStart(3, "0")}°`,
  /** Rotate p about c (default origin) by θ degrees anticlockwise. */
  rotate: (p, angle, c) => {
    const o = c === undefined ? { x: 0, y: 0 } : pt(c);
    const q = pt(p);
    const cs = trigDeg("cos", num(angle));
    const sn = trigDeg("sin", num(angle));
    const dx = q.x - o.x;
    const dy = q.y - o.y;
    return { x: clean(o.x + dx * cs - dy * sn), y: clean(o.y + dx * sn + dy * cs) };
  },
};
