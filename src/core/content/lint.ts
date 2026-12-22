// Content lints (round 4): systemic problems from the Y2 review that the structural checks can't see.
// They run only in `npm run content:check` (ValidateContext.lint) and report warnings, which content:check fails on.
// Each warning starts "lint:<code>:" so the lint report can group them. Codes:
//   form-check     equation-entry with no form `check` (opt out: "anyTrueSentence": true)
//   rule-overlap   a rule's predicted wrong answer equals answer ± 1 or a number shown in the question
//   plus-minus-one a named rule fires on both answer + 1 and answer − 1 (that's a slip, not a misconception)
//   band3-easy     band 3 isn't measurably harder than band 2 (see `difficulty`)
//   blocked-phrase text copies a known publisher small-step title (research/content/blocked-phrases.txt)
//   misconception-id a pack uses a misconception id the registry (research/content/misconceptions*.md) doesn't list
import { toNumber } from "../grader/grade";
import type { Item } from "../items/types";
import type { ContentPack } from "./types";

export const LINT_CODES = ["form-check", "rule-overlap", "plus-minus-one", "band3-easy", "blocked-phrase", "misconception-id"] as const;
export type LintCode = (typeof LINT_CODES)[number];
export const lintMsg = (code: LintCode, msg: string) => `lint:${code}: ${msg}`;

/** Words in a prompt that say the answer must have a particular form. */
export const FORM_WORDS = /\b(subtraction|take[- ]away|minus|division|divide|share|times|multiplication|turnaround|other|inverse|fact family|addition)\b/i;

const NUM = /-?\d+(?:\.\d+)?/g;

// Widget fields that are lists of choices/cards or settings, not numbers in the question.
const NOT_SHOWN = new Set(["type", "coins", "options", "items", "buckets", "left", "right", "labels", "shapes", "maxDigits", "allowNegative", "allowDecimal", "keys", "ask"]);
// Layout and drawing settings at any depth: sizes, scales, ticks, coordinates, colours, file paths. The child doesn't
// read these as numbers in the question (a number line's tick step, a ten frame count, a diagram's coordinates).
export const LAYOUT_KEYS = new Set([
  "frames", "labelEvery", "step", "min", "max", "w", "h", "x", "y", "x1", "y1", "x2", "y2", "r", "rx", "ry", "cx", "cy",
  "points", "d", "size", "anchor", "fill", "stroke", "colour", "color", "src", "rotate", "angle", "scale", "width", "height",
  "gap", "dashed", "arrow", "symbol", "hour24", "zoom",
]);
const HEX = /#[0-9a-f]{3,8}\b/gi;

/** Numbers in a widget/visual the child sees: text, labels, values, counts — not layout (LAYOUT_KEYS) or colours. */
function contentNumbers(v: unknown, out: number[], key = ""): void {
  if (LAYOUT_KEYS.has(key)) return;
  if (typeof v === "number") out.push(v);
  else if (typeof v === "string") out.push(...(v.replace(HEX, " ").match(NUM) ?? []).map(Number));
  else if (Array.isArray(v)) v.forEach((x) => contentNumbers(x, out, key === "points" ? key : ""));
  else if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    // a diagram element shows only its text; everything else in it is drawing
    if ("el" in o) return void (typeof o.text === "string" && contentNumbers(o.text, out));
    for (const [k, x] of Object.entries(o)) contentNumbers(x, out, k);
  }
}

/** Numbers the child can see or hear in the question: prompt, say, and the widget (its picture, text, count, target…). */
export function shownNumbers(item: Item): number[] {
  const w = item.widget as unknown as Record<string, unknown>;
  const out: number[] = [];
  for (const t of [item.prompt, item.say]) if (t) contentNumbers(t, out);
  for (const [k, x] of Object.entries(w)) if (!NOT_SHOWN.has(k)) contentNumbers(x, out, k);
  return [...new Set(out)];
}

/** The answer as one number where it is one: 47, "47", {tens: 4, ones: 7} → 47. */
function answerNumber(item: Item): number | undefined {
  if (item.widget.type === "code-read" && item.widget.tap === "block") return undefined; // "1" is a place in the program
  const a = item.answer as unknown;
  if (a && typeof a === "object" && !Array.isArray(a) && "tens" in a && "ones" in a) {
    const x = a as { hundreds?: number; tens: number; ones: number };
    return (x.hundreds ?? 0) * 100 + x.tens * 10 + x.ones;
  }
  return toNumber(a as never);
}

/** (b) rule-overlap: the rule's example equals answer ± 1 or a shown number. Returns a description, or undefined. */
export function ruleOverlap(item: Item, id: string, example: unknown): string | undefined {
  if (item.lintOk?.includes(id)) return undefined;
  const ex = toNumber(example as never);
  const ans = answerNumber(item);
  if (ex === undefined || ans === undefined || ex === ans) return undefined;
  const where = `"${item.prompt}"`;
  if (Math.abs(ex - ans) === 1) return `example ${ex} = answer ${ex > ans ? "+" : "−"} 1 for ${where} (answer ${ans})`;
  if (shownNumbers(item).includes(ex)) return `example ${ex} is a number shown in the question ${where} (answer ${ans})`;
  return undefined;
}

/** (c) plus-minus-one: the same named rule catches answer + 1 and answer − 1. */
export function plusMinusOne(item: Item): string | undefined {
  const ans = answerNumber(item);
  if (ans === undefined || typeof item.answer === "object") return undefined;
  const as = (n: number) => (typeof item.answer === "string" ? String(n) : n);
  const up = item.diagnose(as(ans + 1) as never);
  const down = item.diagnose(as(ans - 1) as never);
  if (up && up === down && !item.lintOk?.includes(up)) return up;
  return undefined;
}

/**
 * (d) A simple difficulty measure for one item, comparable across bands of the same spec:
 *   size        log10(1 + largest number in the question or answer)
 *   + carrying  1 when the first "a + b" / "a − b" in the question crosses a ten (ones sum ≥ 10, or ones(a) < ones(b));
 *               0.5 for a product of 20 or more ("a × b")
 *   + steps     0.5 per extra operation sign in the question (+ − × ÷), beyond the first
 *   + closeness for numeric options: 1 / (1 + smallest gap between a wrong option and the answer)
 *               (also when the question doesn't write the sum: the answer is the sum or difference of the first
 *               two numbers shown, as in a story or a number-line jump)
 *   + traps     0.5 if a shown number or the answer, of 2+ digits, has a 0 digit (placeholder); 0.5 for a non-unit
 *               fraction (3/4) in the question or answer; 0.5 if the answer (or the first
 *               shown 2-digit number) has ones > tens (a swapped reading looks plausible) — only when the
 *               question has no "a + b" style calculation
 *   + words     0.5 when the prompt or statement has a reading trap: a negation or a reverse comparison
 *               (not, isn't, fewer, less, least, smallest, shortest, lightest, before, odd one out)
 *   + unknown   0.5 when the unknown in a number sentence isn't last ("? + 4 = 9", "□ − 3 = 5", "{0} + 4 = 9")
 *   + options   0.5 × closeness of the nearest wrong text option to the right one (shared letters, edit distance);
 *               0.25 × log2(number of options or cards) — more to choose from or sort is harder
 *   + pictures  0.5 when a shape in the question or its options is turned (rotate ≠ 0), flipped or irregular;
 *               0.5 when the options' pictures are all the same kind (choosing between similar pictures)
 *   + backwards 0.5 when the prompt or voice line gives three or more numbers going down (counting back)
 *   + money     0.25 per extra coin in the fewest-coins answer (coin-select), counted under steps
 *   + pictures  also 0.5 for a pictogram with part symbols (a value that isn't a whole number of keys)
 * Scored over 40 items per band from the same seed. `band3-easy` flags a spec when band 3 gives exactly the same
 * items as band 2, or when band 3 is harder on no dimension: neither its mean total nor the mean of any one part
 * (size, carrying, steps, closeness, zero, fraction, swap, words, unknown, options, pictures, backwards) is at least 0.05 higher.
 * (A band 3 that forces one trap with smaller numbers is harder on that part, so it passes.) A trap the measure can't see (similar
 * sounding numbers, which blank is missing) can be declared with "band3Trap": "<what it is>" on the spec's params
 * (code generators: GeneratorDef.band3Trap); that silences the second case, never the first.
 */
export function difficultyParts(item: Item): Record<string, number> {
  const w = item.widget as unknown as Record<string, unknown>;
  const qText = [item.prompt, JSON.stringify(w.show ?? ""), String(w.text ?? ""), String(w.statement ?? "")].join(" ");
  const shown = shownNumbers(item);
  const ans = answerNumber(item);
  const all = [...shown, ...(ans !== undefined ? [ans] : []), ...(Array.isArray(item.answer) ? item.answer.map((x) => toNumber(x as never) ?? 0) : [])];
  const parts: Record<string, number> = { size: Math.log10(1 + Math.max(0, ...all.map(Math.abs))) };
  const add = (k: string, x: number) => void (parts[k] = (parts[k] ?? 0) + x);
  const flat = qText.replace(/","|",|,"|"/g, " ");
  const m = /(\d+)\s*([+\-−×x*])\s*(\d+)/.exec(flat);
  // a calculation in a story or on a number line: the answer is the sum or difference of the first two numbers shown
  let calc: string[] | null = m;
  if (!m && ans !== undefined && shown.length >= 2) {
    const [x, y] = shown;
    if (ans === x + y) calc = ["", String(x), "+", String(y)];
    else if (ans === Math.abs(x - y)) calc = ["", String(Math.max(x, y)), "-", String(Math.min(x, y))];
  }
  if (calc) {
    const a = Number(calc[1]);
    const b = Number(calc[3]);
    if (calc[2] === "+" && (a % 10) + (b % 10) >= 10) add("carrying", 1);
    else if ((calc[2] === "-" || calc[2] === "−") && a % 10 < b % 10) add("carrying", 1);
    else if (/[×x*]/.test(calc[2]) && a * b >= 20) add("carrying", 0.5);
  }
  const ops = (flat.match(/\s[+\-−×÷]\s/g) ?? []).length;
  add("steps", 0.5 * Math.max(0, ops - 1));
  const opts = (w.options as { value: string }[] | undefined)?.map((o) => toNumber(o.value as never)).filter((x): x is number => x !== undefined);
  if (opts && ans !== undefined) {
    const gaps = opts.filter((o) => o !== ans).map((o) => Math.abs(o - ans));
    if (gaps.length) add("closeness", 1 / (1 + Math.min(...gaps)));
  }
  if ([...shown, ...(ans !== undefined ? [ans] : [])].some((n) => Math.abs(n) >= 10 && /0/.test(String(Math.abs(n))))) add("zero", 0.5);
  const fa = item.answer as unknown as { n?: number; d?: number };
  if (/(^|[^\d])([2-9]|\d{2,})\/\d/.test(qText) || (typeof fa?.n === "number" && typeof fa?.d === "number" && fa.n > 1)) add("fraction", 0.5);
  const two = ans !== undefined && ans >= 10 && ans <= 99 ? ans : shown.find((n) => n >= 10 && n <= 99);
  if (!m && two !== undefined && two % 10 > Math.floor(two / 10)) add("swap", 0.5); // place-value reading only, not sums
  const words = [item.prompt, String(w.statement ?? ""), String(w.text ?? "")].join(" ");
  if (READING_TRAP.test(words)) add("words", 0.5);
  if (UNKNOWN_FIRST.test(flat)) add("unknown", 0.5);
  const options = (w.options ?? w.items ?? w.left ?? w.shapes) as { value?: string; label?: string; visual?: { kind?: string } }[] | undefined;
  if (Array.isArray(options) && options.length > 1) {
    add("options", 0.25 * Math.log2(options.length));
    const right = String(item.answer);
    const texts = options.map((o) => String(o?.label ?? o?.value ?? "")).filter((t) => t && toNumber(t as never) === undefined);
    const rightText = options.find((o) => o?.value === right)?.label ?? right;
    const wrong = texts.filter((t) => t !== rightText && t !== right);
    if (wrong.length && toNumber(rightText as never) === undefined) add("closeness", 0.5 * Math.max(...wrong.map((t) => similarity(t, rightText))));
    const kinds = options.map((o) => o?.visual?.kind).filter(Boolean);
    if (kinds.length === options.length && new Set(kinds).size === 1) add("pictures", 0.5);
  }
  if (TURNED.test(JSON.stringify(w))) add("pictures", 0.5);
  const seq = (t?: string) => {
    const out: number[] = [];
    if (t) contentNumbers(t, out);
    return out.length >= 3 && out.every((n, i) => i === 0 || n < out[i - 1]);
  };
  if (seq(item.prompt) || seq(item.say)) add("backwards", 0.5); // counting back
  // money: each extra coin in the fewest-coins answer is another step
  const coins = (w.coins as number[] | undefined)?.filter((c) => c > 0).sort((a, b) => b - a);
  if (w.type === "coin-select" && coins?.length && ans !== undefined) {
    let left = ans;
    let n = 0;
    for (const c of coins) while (left >= c && n < 50) (left -= c), n++;
    add("steps", 0.25 * Math.max(0, n - 1));
  }
  // a pictogram with part symbols (a value that isn't a whole number of keys)
  if (/"kind":"pictogram"/.test(JSON.stringify(w))) {
    const walk = (v: unknown): boolean =>
      Array.isArray(v)
        ? v.some(walk)
        : !!v && typeof v === "object" &&
          (((v as { kind?: string }).kind === "pictogram" &&
            ((v as { values?: number[] }).values ?? []).some((x) => x % ((v as { key?: number }).key || 1) !== 0)) ||
            Object.values(v).some(walk));
    if (walk(w)) add("pictures", 0.5);
  }
  return parts;
}

/** The total of difficultyParts. */
export const difficulty = (item: Item) => Object.values(difficultyParts(item)).reduce((a, b) => a + b, 0);

const READING_TRAP = /\b(not|isn't|aren't|doesn't|don't|fewer|less|least|smallest|shortest|lightest|lowest|before|odd one out|false)\b/i;
// a blank ("?", "□", "_", "{0}") before an operation sign: the unknown isn't the result
const UNKNOWN_FIRST = /(\?|□|_{2,}|\{\d\})\s*[+\-−×÷]\s*\d/;
// a shape drawn turned, flipped or irregular
const TURNED = /"rotate":\s*-?[1-9]|"flip":\s*true|"mirror":\s*true|"irregular":\s*true/;

/** 0…1: how alike two short texts are (1 − edit distance / longer length). "twelve" vs "twenty" → 0.5. */
export function similarity(a: string, b: string): number {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  if (!x.length || !y.length) return 0;
  const row = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= y.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (x[i - 1] === y[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return 1 - row[y.length] / Math.max(x.length, y.length);
}

/** Is band 3 measurably harder than band 2? Total, or any one part, at least `by` higher on average. */
export function harderOnSomePart(b2: Record<string, number>[], b3: Record<string, number>[], by = 0.05): { harder: boolean; d2: number; d3: number } {
  const tot = (xs: Record<string, number>[]) => mean(xs.map((p) => Object.values(p).reduce((a, b) => a + b, 0)));
  const d2 = tot(b2);
  const d3 = tot(b3);
  const keys = new Set([...b2, ...b3].flatMap((p) => Object.keys(p)));
  const part = (xs: Record<string, number>[], k: string) => mean(xs.map((p) => p[k] ?? 0));
  return { harder: d3 >= d2 + by || [...keys].some((k) => part(b3, k) >= part(b2, k) + by), d2, d3 };
}

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** (e) Known publisher small-step titles: one per line in research/content/blocked-phrases.txt (# = comment). */
export function parseBlockedPhrases(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export function blockedPhraseHits(pack: ContentPack, phrases: string[]): string[] {
  const out: string[] = [];
  const ps = phrases.map(norm);
  const walk = (v: unknown, path: string) => {
    if (typeof v === "string") {
      const n = norm(v);
      for (let i = 0; i < ps.length; i++) if (ps[i] && n.includes(ps[i])) out.push(`${path} copies "${phrases[i]}"`);
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
  };
  walk(pack, "");
  return out;
}

/**
 * The misconception registry: research/content/misconceptions.md and a file per other subject, joined. Every Markdown table row whose first cell is a
 * `backticked_id` defines that id; the cell under the column headed "meaning…" is its meaning. An id listed twice is a
 * registry problem (one id, one meaning).
 */
export function parseMisconceptionRegistry(text: string): { meanings: Map<string, string>; problems: string[] } {
  const meanings = new Map<string, string>();
  const problems: string[] = [];
  let meaningCol = -1;
  text.split("\n").forEach((line, i) => {
    if (!line.trim().startsWith("|")) return void (meaningCol = line.trim() ? meaningCol : -1);
    const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const id = /^`([a-z0-9_]+)`$/.exec(cells[0] ?? "")?.[1];
    if (!id) {
      const m = cells.findIndex((c) => /^meaning\b/i.test(c));
      if (m >= 0) meaningCol = m;
      return;
    }
    const meaning = meaningCol >= 0 ? (cells[meaningCol] ?? "") : (cells[1] ?? "");
    if (meanings.has(id)) problems.push(`misconception id "${id}" is listed twice (line ${i + 1}): one id, one meaning`);
    else if (!meaning) problems.push(`misconception id "${id}" has no meaning (line ${i + 1})`);
    else meanings.set(id, meaning);
  });
  return { meanings, problems };
}
