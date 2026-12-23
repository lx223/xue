// Number-line values in fraction mode (round 8). A value may be a number or a fraction string — "3/4", "1 1/2",
// "-2/5" — so packs can write thirds and sevenths exactly. Labels are drawn as fractions over the line's
// denominator: 6/8 stays 6/8 (eighths line), 1 2/8 with `mixed`.
import { check, s, type Schema } from "../schema";

export type LineValue = number | string;

const FRACTION = /^\s*(-)?\s*(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)\s*$/;

/** "3/4" → 0.75, "1 1/2" → 1.5, "-2/5" → -0.4, 2 → 2; NaN if unreadable. */
export function lineNum(v: LineValue): number {
  if (typeof v === "number") return v;
  const m = FRACTION.exec(v);
  if (m) {
    const d = Number(m[4]);
    if (!d) return NaN;
    const x = Number(m[2] ?? 0) + Number(m[3]) / d;
    return m[1] ? -x : x;
  }
  return v.trim() === "" ? NaN : Number(v);
}

/** Schema: a number, or a fraction string like "3/4" or "1 1/2". */
// A whole number written as a string ("34") is a mistake, not a fraction: only strings with "/" are read.
export const lineValue = s.custom("number or fraction like 3/4", (v, p) =>
  typeof v === "number" || (typeof v === "string" && FRACTION.test(v) && Number.isFinite(lineNum(v))) ? [] : [`${p}: expected number (or a fraction like "3/4"), got ${JSON.stringify(v)}`],
);

/** The value as a count of 1/d steps, e.g. (0.75, 8) → 6. */
export const stepsOf = (v: number, d: number) => Math.round(v * d);

/** The answer a fraction line submits: improper n/d over the line's denominator (graded by value, so 2/4 = 1/2). */
export const asFraction = (v: number, d: number) => ({ n: stepsOf(v, d), d });

export type FractionLabel = { whole: number } | { sign: "" | "-"; w?: number; n: number; d: number };

/** How a point is labelled on a line of `d`ths: whole numbers plain, others n/d (or w n/d with `mixed`). */
export function fractionLabel(v: number, d: number, mixed = false): FractionLabel {
  const k = stepsOf(v, d);
  if (k % d === 0) return { whole: k / d };
  const sign = k < 0 ? "-" : "";
  const a = Math.abs(k);
  return mixed && a > d ? { sign, w: Math.floor(a / d), n: a % d, d } : { sign, n: a, d };
}

/** Text form for captions and screen readers: "3/4", "1 2/8", "2". */
export function fractionText(v: number, d: number, mixed = false): string {
  const f = fractionLabel(v, d, mixed);
  if ("whole" in f) return String(f.whole);
  return `${f.sign}${f.w ? `${f.w} ` : ""}${f.n}/${f.d}`;
}

/**
 * A number line's object schema, plus one check across its fields: labelEvery counts in the line's own units, not in
 * steps (0 to 1 in tenths wants 0.5 or 1, not 5), so a labelEvery longer than the line would label only its start.
 */
export const lineObject = (props: Record<string, Schema>): Schema =>
  s.custom("number line", (v, path) => {
    const problems = check(s.obj(props), v, path);
    if (problems.length) return problems;
    const { min, max, labelEvery, unmarked } = v as { min: number; max: number; labelEvery?: number; unmarked?: boolean };
    return labelEvery !== undefined && !unmarked && labelEvery > max - min + 1e-9
      ? [`${path}.labelEvery: ${labelEvery} is longer than the line (${min} to ${max}), so only ${min} would be labelled; it counts in the line's units, not in steps`]
      : [];
  });
