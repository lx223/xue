// Item generators for subjects taught through facts and ideas (science, computing, English) rather than numbers:
// the pack lists its questions, cards or pairs as plain JSON rows and code picks, mixes and shuffles them.
//
//   question-bank  a list of written questions, each for a difficulty band; any widget
//   sort-bank      cards that belong in groups; a fresh handful each time (drag-sort)
//   match-bank     pairs that go together; a fresh handful each time (match-pairs)
//
// Format and examples: research/content/AUTHORING.md §15. Numbers that should vary belong in "template".
import type { Answer, AnswerCheck, Card, ChoiceOption, Visual, WidgetSpec } from "../../content/types";
import { ICON_NAMES, type IconName } from "../../content/icon-names";
import { isEarlyYears } from "../../content/lint-review";
import { defaultCheck, normaliseWidget, VISUAL_SCHEMA } from "../../content/schemas";
import { isRepresentation } from "../../curriculum/vocab";
import type { Rep } from "../../curriculum/types";
import { answersEqual } from "../../grader/grade";
import { check, s, type Schema } from "../../schema";
import type { Rng } from "../../util/rng";
import type { GeneratorDef, GeneratorInput, Item } from "../types";

// ---- shared pieces ---------------------------------------------------------------------------------------------

/** A card, option or group as written in a pack: its text, or an object. `value` defaults to the label (then the icon). */
export type BankCard = string | { label?: string; value?: string; icon?: IconName; visual?: Visual; say?: string; alt?: string };

const bankCard = s.custom("a card: text, or {label?, value?, icon?, visual?, say?, alt?}", (v, p) => {
  if (typeof v === "string") return v.trim() ? [] : [`${p}: empty text`];
  const out = check(CARD, v, p);
  const c = v as { label?: string; icon?: string; visual?: unknown };
  if (!out.length && c.label === undefined && !c.icon && !c.visual) out.push(`${p}: needs a label, an icon or a visual`);
  if (!out.length && c.icon && c.visual) out.push(`${p}: give an icon or a visual, not both`);
  return out;
});
const CARD_PROPS: Record<string, Schema> = {
  label: s.opt(s.text()),
  value: s.opt(s.text()),
  icon: s.opt(s.str(ICON_NAMES)),
  visual: s.opt(VISUAL_SCHEMA),
  say: s.opt(s.text()),
  alt: s.opt(s.text()),
};
const CARD = s.obj(CARD_PROPS);
const rep = s.custom("representation", (v, p) => (typeof v === "string" && isRepresentation(v) ? [] : [`${p}: unknown representation ${JSON.stringify(v)}`]));
const band = s.opt(s.int(1, 3));

const valueOf = (c: BankCard): string => (typeof c === "string" ? c : (c.value ?? c.label ?? c.alt ?? c.icon?.replace(/-/g, " ") ?? "?"));
/** How a card is named in a sentence. */
const nameOf = (c: BankCard): string => (typeof c === "string" ? c : (c.label ?? c.say ?? c.alt ?? valueOf(c)));

function toCard(c: BankCard): Card & ChoiceOption {
  if (typeof c === "string") return { label: c, value: c };
  const { icon, ...rest } = c;
  const name = nameOf(c);
  return {
    ...rest,
    value: valueOf(c),
    ...(icon ? { visual: { kind: "icon", icon, alt: c.alt ?? name } as Visual } : {}),
    ...(c.label === undefined && c.alt === undefined ? { alt: name } : {}),
  };
}

export const listWords = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const noStop = (t: string) => t.replace(/\.$/, ""); // a sentence inside a longer one
const endStop = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);

/** Rows a band may use: its own, and those with no band. */
const forBand = <T extends { band?: number }>(rows: T[], b: number) => rows.filter((r) => r.band === undefined || r.band === b);
/** Cards and pairs build up: a band also uses the easier ones. */
const upToBand = <T extends { band?: number }>(rows: T[], b: number) => rows.filter((r) => (r.band ?? 1) <= b);

/** Shuffle, but never into the order given (a "put these in order" question must not start solved). */
function shuffleAway<T>(xs: T[], rng: Rng): T[] {
  for (let k = 0; k < 20; k++) {
    const out = rng.shuffle(xs);
    if (out.some((x, i) => x !== xs[i])) return out;
  }
  return [...xs].reverse();
}

type Wrong = { answer: Answer; id: string };
/** Names the misconception behind a wrong answer the pack predicted. */
const diagnoser = (wrong: Wrong[], how: AnswerCheck | undefined) => (response: Answer) =>
  wrong.find((w) => answersEqual(w.answer, response, how))?.id;
const examplesOf = (wrong: Wrong[]) => Object.fromEntries(wrong.map((w) => [w.id, w.answer]));

// ---- question-bank ---------------------------------------------------------------------------------------------

export interface BankQuestion {
  /** 1 meeting the idea, 2 using it, 3 the tricky cases. Left out: asked at any band. */
  band?: 1 | 2 | 3;
  rep?: Rep;
  prompt: string;
  say?: string;
  show?: Visual;
  /** Tap one (or, when `answer` is a list, tap all that fit). */
  options?: BankCard[];
  /** A true or false question: the claim. `answer` is true or false. */
  statement?: string;
  /** Put these in order: the cards, already in the right order. No `answer` needed. */
  order?: BankCard[];
  ends?: [string, string];
  /** Any other widget, written out in full. */
  widget?: Record<string, unknown>;
  answer?: Answer | boolean;
  check?: AnswerCheck;
  answerText?: string;
  explain: string;
  /** Wrong answers worth naming, each tied to a misconception the pack explains. */
  wrong?: Wrong[];
  /** false keeps options and cards in the order written. */
  shuffle?: boolean;
  /** Overrides the bank's `readOptions` for this question. */
  readOptions?: boolean;
}

export interface QuestionBankParams {
  rep: Rep;
  readOptions?: boolean;
  questions: BankQuestion[];
}

const QUESTION = s.obj({
  band,
  rep: s.opt(rep),
  prompt: s.text(),
  say: s.opt(s.text()),
  show: s.opt(VISUAL_SCHEMA),
  options: s.opt(s.arr(bankCard, 2, 8)),
  statement: s.opt(s.text()),
  order: s.opt(s.arr(bankCard, 2, 8)),
  ends: s.opt(s.tuple(s.text(), s.text())),
  widget: s.opt(s.obj({ type: s.text() }, true)),
  answer: s.opt(s.any()),
  check: s.opt(s.obj({ kind: s.text() }, true)),
  answerText: s.opt(s.text()),
  explain: s.text(),
  wrong: s.opt(s.arr(s.obj({ answer: s.any(), id: s.text() }), 1)),
  shuffle: s.opt(s.bool()),
  readOptions: s.opt(s.bool()),
});

const QUESTION_BANK = s.custom("question-bank params", (v, p) => {
  const out = check(s.obj({ rep, readOptions: s.opt(s.bool()), questions: s.arr(QUESTION, 1, 200) }), v, p);
  if (out.length) return out;
  const { questions } = v as unknown as QuestionBankParams;
  questions.forEach((q, i) => {
    const at = `${p}.questions[${i}]`;
    const ways = [q.options, q.statement, q.order, q.widget].filter((x) => x !== undefined).length;
    if (ways !== 1) out.push(`${at}: give exactly one of options, statement, order or widget`);
    if (q.order ? q.answer !== undefined : q.answer === undefined) out.push(`${at}: ${q.order ? "an order question works out its own answer" : "needs an answer"}`);
    if (q.statement !== undefined && typeof q.answer !== "boolean") out.push(`${at}: a statement's answer is true or false`);
    if (q.options) {
      const values = q.options.map(valueOf);
      for (const a of [q.answer, ...(q.wrong ?? []).map((w) => w.answer)].flat()) if (!values.includes(String(a))) out.push(`${at}: ${JSON.stringify(a)} is not one of the options`);
    }
  });
  return out;
});

/** A lesson asks several, so a bank needs a choice at every band. (A fixed `band` on the item spec isn't visible here.) */
const tooFew = (params: Record<string, unknown>) =>
  [1, 2, 3].flatMap((b) => (forBand((params as unknown as QuestionBankParams).questions, b).length < 2 ? [`questions: band ${b} needs at least 2 questions`] : []));

/** Lists inside a written-out widget that the child sees in a mixed order. */
const MIXED = ["options", "shapes", "items", "right", "labels", "cards", "tiles"];

function buildQuestion(q: BankQuestion, p: QuestionBankParams, i: GeneratorInput): { widget: WidgetSpec; answer: Answer; text: string } {
  const mix = <T>(xs: T[]) => (q.shuffle === false ? xs : i.rng.shuffle(xs));
  const show = q.show ? { show: q.show } : {};
  if (q.statement !== undefined)
    return { widget: { type: "true-false", ...show, statement: q.statement } as WidgetSpec, answer: String(q.answer), text: q.answer ? "true" : "false" };
  if (q.order) {
    const cards = q.order.map(toCard);
    const items = shuffleAway(cards, i.rng);
    return { widget: { type: "drag-order", ...show, items, ...(q.ends ? { ends: q.ends } : {}) } as WidgetSpec, answer: cards.map((c) => c.value), text: q.order.map((c) => noStop(nameOf(c))).join(", then ") };
  }
  if (q.options) {
    const many = Array.isArray(q.answer);
    const read = q.readOptions ?? p.readOptions ?? isEarlyYears(i.unit);
    const options = mix(q.options).map(toCard);
    const answer = many ? (q.answer as unknown[]).map(String) : String(q.answer);
    const text = listWords(q.options.filter((o) => (Array.isArray(answer) ? answer.includes(valueOf(o)) : answer === valueOf(o))).map(nameOf));
    return { widget: { type: many ? "multi-choice" : "single-choice", ...show, options, ...(read ? { readOptions: true } : {}) } as WidgetSpec, answer, text };
  }
  const raw: Record<string, unknown> = { ...show, ...q.widget };
  for (const k of MIXED) if (Array.isArray(raw[k])) raw[k] = raw.type === "drag-order" || raw.type === "sentence-build" ? (q.shuffle === false ? raw[k] : shuffleAway(raw[k], i.rng)) : mix(raw[k]);
  const answer = q.answer as Answer;
  return { widget: normaliseWidget(raw as { type: string }) as WidgetSpec, answer, text: Array.isArray(answer) ? answer.map((a) => (Array.isArray(a) ? a[1] : a)).join(", ") : String(answer) };
}

function questionBank(i: GeneratorInput): Item {
  const p = i.params as unknown as QuestionBankParams;
  const q = i.rng.pick(forBand(p.questions, i.band ?? 1));
  const { widget, answer, text } = buildQuestion(q, p, i);
  const how = q.check ?? defaultCheck(widget);
  const wrong = (q.wrong ?? []).map((w) => (typeof w.answer === "boolean" ? { ...w, answer: String(w.answer) } : w));
  return {
    id: `${i.unit}:question-bank:${i.seq}`,
    key: JSON.stringify([q.prompt, q.say, q.show, q.statement, q.answer ?? q.order, q.widget]),
    unit: i.unit,
    kind: "question-bank",
    rep: q.rep ?? p.rep,
    prompt: q.prompt,
    say: q.say ?? (q.statement !== undefined ? `${endStop(q.statement)} True or false?` : q.prompt),
    widget,
    answer,
    check: how,
    answerText: q.answerText ?? text,
    explain: q.explain,
    diagnose: diagnoser(wrong, how),
    examples: examplesOf(wrong),
  };
}

// ---- sort-bank -------------------------------------------------------------------------------------------------

type SortCard = Exclude<BankCard, string> & {
  bucket: string;
  /** 1 clear-cut, 2 less familiar, 3 the ones children often put in the wrong group. */
  band?: 1 | 2 | 3;
  /** Why it belongs there: said after a miss. */
  why?: string;
  /** Wrong groups worth naming: {group value: misconception id}. */
  wrong?: Record<string, string>;
};
export interface SortBankParams {
  rep: Rep;
  prompt: string;
  say?: string;
  show?: Visual;
  buckets: BankCard[];
  cards: SortCard[];
  /** How many cards to sort at bands 1, 2 and 3 (default 4, 5, 6). */
  counts?: [number, number, number];
}

const SORT_CARD = s.obj({ ...CARD_PROPS, bucket: s.text(), band, why: s.opt(s.text()), wrong: s.opt(s.record(s.text())) });
const COUNTS = s.opt(s.tuple(s.int(2, 8), s.int(2, 8), s.int(2, 8)));
const SORT_BANK = s.custom("sort-bank params", (v, p) => {
  const out = check(
    s.obj({ rep, prompt: s.text(), say: s.opt(s.text()), show: s.opt(VISUAL_SCHEMA), buckets: s.arr(bankCard, 2, 6), cards: s.arr(SORT_CARD, 4, 80), counts: COUNTS }),
    v,
    p,
  );
  if (out.length) return out;
  const { buckets, cards } = v as unknown as SortBankParams;
  const groups = buckets.map(valueOf);
  const values = cards.map(valueOf);
  values.forEach((x, i) => values.indexOf(x) !== i && out.push(`${p}.cards[${i}]: "${x}" is there twice`));
  cards.forEach((c, i) => {
    for (const g of [c.bucket, ...Object.keys(c.wrong ?? {})]) if (!groups.includes(g)) out.push(`${p}.cards[${i}]: "${g}" is not one of the groups`);
    if (c.wrong && c.bucket in c.wrong) out.push(`${p}.cards[${i}]: its own group is listed as wrong`);
    if (c.label === undefined && !c.icon && !c.visual) out.push(`${p}.cards[${i}]: needs a label, an icon or a visual`);
  });
  for (const g of groups) if (!cards.some((c) => c.bucket === g && (c.band ?? 1) === 1)) out.push(`${p}: group "${g}" has no band 1 card`);
  if (cards.filter((c) => c.band === 3).length < 2) out.push(`${p}.cards: needs at least 2 band 3 cards (the ones children often misplace)`);
  return out;
});

/** The groups written out: "Fish: trout. Mammals: whale and bat". */
const grouped = (buckets: BankCard[], cards: SortCard[]) =>
  buckets
    .map((b) => ({ b, xs: cards.filter((c) => c.bucket === valueOf(b)).map(nameOf) }))
    .filter((g) => g.xs.length)
    .map((g) => `${capital(nameOf(g.b))}: ${listWords(g.xs.map(noStop))}`)
    .join(". ");

function sortBank(i: GeneratorInput): Item {
  const p = i.params as unknown as SortBankParams;
  const b = i.band ?? 1;
  const pool = upToBand(p.cards, b);
  const n = Math.min(pool.length, (p.counts ?? [4, 5, 6])[b - 1]);
  const chosen: SortCard[] = [];
  const take = (from: SortCard[], k: number) => {
    for (const c of i.rng.shuffle(from.filter((x) => !chosen.includes(x))).slice(0, Math.max(0, k))) chosen.push(c);
  };
  // the hard ones first at band 3, then something in as many groups as fit, then anything
  if (b === 3) take(pool.filter((c) => c.band === 3), Math.ceil(n / 2));
  for (const g of i.rng.shuffle(p.buckets.map(valueOf))) if (chosen.length < n && !chosen.some((c) => c.bucket === g)) take(pool.filter((c) => c.bucket === g), 1);
  take(pool, n - chosen.length);
  const cards = i.rng.shuffle(chosen);
  const answer = cards.map((c): [string, string] => [valueOf(c), c.bucket]);
  const wrong = cards.flatMap((c) => Object.entries(c.wrong ?? {}).map(([g, id]) => ({ card: valueOf(c), g, id })));
  const whys = [...cards].sort((x, y) => (y.band ?? 1) - (x.band ?? 1)).flatMap((c) => (c.why ? [endStop(c.why)] : []));
  const text = grouped(p.buckets, cards);
  return {
    id: `${i.unit}:sort-bank:${i.seq}`,
    key: JSON.stringify([p.prompt, cards.map(valueOf).sort()]),
    unit: i.unit,
    kind: "sort-bank",
    rep: p.rep,
    prompt: p.prompt,
    say: p.say ?? p.prompt,
    widget: {
      type: "drag-sort",
      ...(p.show ? { show: p.show } : {}),
      items: cards.map(({ bucket: _b, band: _n, why: _w, wrong: _x, ...c }) => toCard(c)),
      buckets: p.buckets.map(toCard),
    } as WidgetSpec,
    answer,
    check: { kind: "pairs" },
    answerText: text,
    explain: [`${text}.`, ...whys.slice(0, 2)].join(" "),
    diagnose: (r) => (Array.isArray(r) ? wrong.find((w) => (r as unknown[]).some((x) => Array.isArray(x) && x[0] === w.card && x[1] === w.g))?.id : undefined),
    // one slip each: the first card (in the rules' order) that could show this misconception, in the wrong group
    examples: Object.fromEntries([...wrong].reverse().map((w) => [w.id, answer.map(([c, g]): [string, string] => [c, c === w.card ? w.g : g])])),
  };
}

// ---- match-bank ------------------------------------------------------------------------------------------------

export interface MatchBankParams {
  rep: Rep;
  prompt: string;
  say?: string;
  show?: Visual;
  pairs: { left: BankCard; right: BankCard; band?: 1 | 2 | 3; say?: string }[];
  /** How many pairs to match at bands 1, 2 and 3 (default 3, 4, 5). */
  counts?: [number, number, number];
}

const MATCH_BANK = s.custom("match-bank params", (v, p) => {
  const out = check(
    s.obj({
      rep,
      prompt: s.text(),
      say: s.opt(s.text()),
      show: s.opt(VISUAL_SCHEMA),
      pairs: s.arr(s.obj({ left: bankCard, right: bankCard, band, say: s.opt(s.text()) }), 3, 60),
      counts: COUNTS,
    }),
    v,
    p,
  );
  if (out.length) return out;
  const { pairs, counts } = v as unknown as MatchBankParams;
  const lefts = pairs.map((x) => valueOf(x.left));
  lefts.forEach((x, i) => lefts.indexOf(x) !== i && out.push(`${p}.pairs[${i}]: "${x}" is on the left twice`));
  if (new Set(upToBand(pairs, 1).map((x) => valueOf(x.right))).size < 2) out.push(`${p}.pairs: band 1 needs at least 2 different pairs`);
  const most = new Set(pairs.map((x) => valueOf(x.right))).size;
  if (counts && counts[2] > most) out.push(`${p}.counts: only ${most} pairs can be on screen together`);
  if (!pairs.some((x) => x.band === 3) && most < 4) out.push(`${p}.pairs: band 3 would be the same as band 2 (mark harder pairs "band": 3, or add pairs)`);
  return out;
});

function matchBank(i: GeneratorInput): Item {
  const p = i.params as unknown as MatchBankParams;
  const b = i.band ?? 1;
  const n = (p.counts ?? [3, 4, 5])[b - 1];
  const pool = i.rng.shuffle(upToBand(p.pairs, b));
  if (b === 3) pool.sort((x, y) => (y.band === 3 ? 1 : 0) - (x.band === 3 ? 1 : 0));
  // two left cards may share a partner in the bank ("cow" and "sheep" → grass); only one of them is asked at a time
  const chosen: typeof pool = [];
  for (const x of pool) if (chosen.length < n && !chosen.some((c) => valueOf(c.right) === valueOf(x.right))) chosen.push(x);
  const pairs = i.rng.shuffle(chosen);
  const words = pairs.map((x) => x.say ?? `${capital(nameOf(x.left))}: ${nameOf(x.right)}`);
  const text = words.map((w) => w.replace(/\.$/, "")).join(". ");
  return {
    id: `${i.unit}:match-bank:${i.seq}`,
    key: JSON.stringify([p.prompt, pairs.map((x) => valueOf(x.left)).sort()]),
    unit: i.unit,
    kind: "match-bank",
    rep: p.rep,
    prompt: p.prompt,
    say: p.say ?? p.prompt,
    widget: { type: "match-pairs", ...(p.show ? { show: p.show } : {}), left: pairs.map((x) => toCard(x.left)), right: shuffleAway(pairs, i.rng).map((x) => toCard(x.right)) } as WidgetSpec,
    answer: pairs.map((x): [string, string] => [valueOf(x.left), valueOf(x.right)]),
    check: { kind: "pairs" },
    answerText: text,
    explain: `${text}.`,
    diagnose: () => undefined,
  };
}

// ---- registration ----------------------------------------------------------------------------------------------

const repsOf = (p: Record<string, unknown>) => [(p as { rep: Rep }).rep];

export const generators: GeneratorDef[] = [
  {
    name: "question-bank",
    generate: questionBank,
    params: QUESTION_BANK,
    packProblems: tooFew,
    emits: (p) => [...new Set((p as unknown as QuestionBankParams).questions.flatMap((q) => (q.wrong ?? []).map((w) => w.id)))],
    reps: (p) => [...new Set((p as unknown as QuestionBankParams).questions.map((q) => q.rep ?? (p as unknown as QuestionBankParams).rep))],
    band3Trap: "band 3 asks only the questions written for it (the tricky cases)",
  },
  {
    name: "sort-bank",
    generate: sortBank,
    params: SORT_BANK,
    emits: (p) => [...new Set((p as unknown as SortBankParams).cards.flatMap((c) => Object.values(c.wrong ?? {})))],
    reps: repsOf,
    band3Trap: "at least half the cards are the ones children often misplace",
  },
  {
    name: "match-bank",
    generate: matchBank,
    params: MATCH_BANK,
    emits: () => [],
    reps: repsOf,
    band3Trap: "more pairs to tell apart, the band 3 pairs first",
  },
];
