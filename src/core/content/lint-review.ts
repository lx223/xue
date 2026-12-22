// Review lints (round 9): problems from the Wave A review (research/content/review-wave-a-r-y3.md) that a reviewer
// otherwise has to find by hand. They run in `npm run content:check` beside the round-4 lints but are REVIEW
// findings: listed in the lint report and the console, and failing only with `content:check -- --strict-review`
// (so packs written before them still pass while their authors fix them). Each starts "review:<code>:". Codes:
//   answer-set      a choice item's options: a second right answer (same text or same number as the answer), two
//                   options the same, options collapsing (a distractor equal to another, so fewer shown), or — with
//                   `isRight` on the template — the options that satisfy the KP's rule aren't exactly the answer(s)
//   band3-trap      a `band3Trap` claim that band 3 output doesn't back up: its `when` holds in under half of band
//                   3; a rule it names never fires in band 3; band 3 drops a rule bands 1–2 use
//                   (the difficulty measure is left to band3-easy: it can't see non-number traps)
//   band3-unchecked a `band3Trap` given only as a reason string (nothing to sample): give {reason, when}
//   early-unspoken  Reception / Year 1: text-only choices that are never spoken (no `say`, no readOptions), or
//                   letter labels A/B/C
//   yes-no          the line before a widget ends in a yes/no question ("Am I right?") but the widget isn't yes/no
//   near-right-angle a drawn polygon (grid, diagram, figure — as drawn) has an angle of 80°–100° that isn't 90°:
//                   a child testing with a page corner calls it a right angle (angles.ts)
import { toNumber } from "../grader/grade";
import { evaluate, type Env, type Value } from "../items/expr";
import type { Item } from "../items/types";
import type { Answer, ChoiceOption, WidgetSpec } from "./types";

export const REVIEW_CODES = ["answer-set", "band3-trap", "band3-unchecked", "early-unspoken", "yes-no", "near-right-angle"] as const;
export type ReviewCode = (typeof REVIEW_CODES)[number];
export const reviewMsg = (code: ReviewCode, msg: string) => `review:${code}: ${msg}`;

/** A band-3 trap: the reason, plus (preferred, round 9) a `when` over the template's vars that is true for an item
 * that has the trap, and the misconception rules that diagnose it. */
export type Band3Trap = string | { reason: string; when?: string; rules?: string[] };
export const trapReason = (t: Band3Trap | undefined) => (typeof t === "string" ? t : t?.reason);

type Opt = { value: string; label?: string; say?: string; alt?: string; visual?: unknown };

/** The choices a widget offers (options, shape tiles), or undefined if it has none. */
export function choicesOf(w: WidgetSpec): Opt[] | undefined {
  const o = w as unknown as { options?: Opt[]; shapes?: Opt[] };
  return Array.isArray(o.options) ? o.options : Array.isArray(o.shapes) ? o.shapes : undefined;
}

/** A bare number written on an option, as a value: "0.5", "05", "1,000". Not money or fractions: "5" next to "5p",
 * or 2/4 next to 1/2, is usually the point of the question. */
export function plainNumber(label: string): number | undefined {
  return /^\s*-?[\d,]*\.?\d+\s*$/.test(label) ? toNumber(label) : undefined;
}
const text = (o: Opt, cased = false) => {
  const t = (o.label ?? o.value).replace(/\s+/g, " ").trim();
  return cased ? t : t.toLowerCase();
};
const same = (a: Opt, b: Opt, cased: boolean) => {
  if (text(a, cased) === text(b, cased) && !a.visual && !b.visual) return true;
  const x = plainNumber(a.label ?? a.value);
  const y = plainNumber(b.label ?? b.value);
  return x !== undefined && y !== undefined && x === y && !a.visual && !b.visual;
};
const answers = (a: Answer) => (Array.isArray(a) ? a.map(String) : [String(a)]);

/** What's wrong with one item's option set (empty = fine). `authored`: options before duplicates were removed. */
export function answerSetIssues(item: Item, isRight?: string): string[] {
  const opts = choicesOf(item.widget);
  if (!opts?.length) return [];
  const out: string[] = [];
  const cased = item.unit.startsWith("EN."); // in English "We had fun." and "we had fun." can be the whole question
  const right = new Set(answers(item.answer));
  const correct = opts.filter((o) => right.has(o.value));
  const wrong = opts.filter((o) => !right.has(o.value));
  for (const w of wrong) {
    const twin = correct.find((c) => same(c, w, cased));
    if (twin) out.push(`option "${w.label ?? w.value}" is the same as the answer "${twin.label ?? twin.value}"`);
  }
  for (let i = 0; i < wrong.length; i++)
    for (let j = i + 1; j < wrong.length; j++) if (same(wrong[i], wrong[j], cased)) out.push(`options "${wrong[i].label ?? wrong[i].value}" and "${wrong[j].label ?? wrong[j].value}" are the same`);
  if (item.optionsAuthored !== undefined && item.optionsAuthored > opts.length)
    out.push(`options collapse to ${opts.length} of ${item.optionsAuthored} (a distractor equals another option or the answer)`);
  if (isRight) {
    const vars = (item.vars ?? {}) as Env;
    const ok: string[] = [];
    for (const o of opts) {
      const n = toNumber(o.value);
      let v: Value;
      try {
        v = evaluate(isRight, { ...vars, option: n ?? o.value, label: o.label ?? o.value });
      } catch (e) {
        out.push(`isRight can't be evaluated for option "${o.value}": ${(e as Error).message}`);
        return out;
      }
      if (v) ok.push(o.value);
    }
    const want = [...right].sort().join(" | ");
    const got = ok.sort().join(" | ");
    if (want !== got) out.push(`isRight holds for [${got || "none"}] but the answer is [${want}]`);
  }
  return out;
}

/** Reception / Year 1 knowledge points ("MA.R.N.1.k1", "MA.Y1.…"). */
export const isEarlyYears = (unit: string) => /^[A-Z]{2}\.(R|Y1)\./.test(unit);

/** Text-only choices a pre-reader never hears, and letter labels. */
export function unspokenChoices(w: WidgetSpec): string | undefined {
  // every widget with options (choice widgets, clock-read, the read/respond widgets…); cards are spoken on tap
  const opts = choicesOf(w) ?? [];
  if (!opts.length) return undefined;
  const letters = opts.filter((o) => /^[A-D]$/.test((o.label ?? "").trim()));
  if (letters.length >= 2) return `options are labelled ${letters.map((o) => o.label).join("/")}: a pre-reader can't use letters (give a picture + alt, or say)`;
  if ((w as { readOptions?: boolean }).readOptions === true) return undefined;
  const silent = opts.filter((o) => o.label && !o.visual && !o.say);
  if (w.type === "audio-choice" && silent.length) return `audio-choice options ${silent.map((o) => `"${o.label}"`).join(", ")} are text with no say`;
  if (silent.length && !opts.some((o) => o.say)) return `text options ${silent.slice(0, 4).map((o) => `"${o.label}"`).join(", ")} are never spoken (give each a say, or readOptions: true)`;
  if (silent.length) return `options ${silent.slice(0, 4).map((o) => `"${o.label}"`).join(", ")} have no say while others do`;
  return undefined;
}

/** The last sentence of a line. */
export const lastSentence = (s: string) => (s.trim().match(/[^.!?]*[.!?]*\s*$/)?.[0] ?? s).trim();
// Yes/no: "Am I right?", "Right?", "Is that fair?", "Does it roll?". Not requests ("Can you find…?") or wh-questions.
const YES_NO = /^(?:(?:so|and|but|ok|okay|well|now|hmm)[,!]?\s+)?(?:(?:am|is|are|was|were|do|does|did|has|have|had|isn't|aren't|doesn't|don't)\b[^?]*|(?:right|ok|okay|correct|true|yes)|(?:that's|is that|am i) (?:right|correct|fair|true))\?$/i;
export const isYesNoQuestion = (line: string) => {
  const q = lastSentence(line);
  return YES_NO.test(q) && !/\bor\b/i.test(q); // "Is it flat or solid?" offers the answers: not yes/no
};

// "yes", "No, not a half", "right", "not fair"…
const YES_NO_WORDS = /^(yes|no|right|wrong|true|false|agree|disagree|fair|not fair|correct|not correct)\b/i;
/** A widget a yes/no question fits: true-false, or a choice whose options are yes/no words. */
export function answersYesNo(w: WidgetSpec): boolean {
  if (w.type === "true-false") return true;
  const opts = choicesOf(w);
  return !!opts?.length && opts.every((o) => YES_NO_WORDS.test((o.label ?? o.say ?? o.value).trim()));
}

/** A beat (or item) whose spoken line ends in a yes/no question before a widget that isn't yes/no. */
export function yesNoMismatch(say: string | undefined, w: WidgetSpec | undefined): string | undefined {
  if (!say || !w || !isYesNoQuestion(say) || answersYesNo(w)) return undefined;
  return `"${lastSentence(say)}" is a yes/no question, then a ${w.type} appears. End the line with the question the widget answers`;
}


export type { ChoiceOption };
