// One round of times tables: meet a few new facts, then recall them mixed in with ones already known.
// A generator of steps, like the lesson stages: the UI shows a step and sends back what the child did.
import { fill } from "../buddy/lines";
import type { EventLog } from "../events/store";
import type { Clock } from "../util/clock";
import type { Rng } from "../util/rng";
import { ALL_FACTS, answerOf, askText, type Fact, factKey, factText, flip, hintText, LEARN_ORDER, missText, type Question, showText, tableFacts, TRICKS } from "./facts";
import { computeFacts, type FactMemories, isDue, isLearnt, type RoundPlan } from "./memory";

/** Questions a round aims for. Second goes at missed facts come on top. */
const ROUND_LENGTH = 10;
const NEW_PER_ROUND = 3;
/** The 1 times table needs little teaching, so it goes faster. */
const NEW_PER_ROUND_ONES = 5;
/** Facts known at least this well are sometimes asked as "3 × ? = 12". */
const MISSING_FROM_LEVEL = 2;
const MISSING_SHARE = 0.4;
/** Other questions between a missed fact and its second go. */
const RETRY_GAP = 3;

export type TableStep =
  | { kind: "say"; line: string }
  | { kind: "show"; fact: Fact; line: string }
  | { kind: "ask"; question: Question; attempt: 1 | 2; line: string; progress: { done: number; total: number } }
  | { kind: "right"; question: Question; line: string }
  | { kind: "answer"; question: Question; line: string }
  | { kind: "end"; result: RoundResult; line: string };

export type TableReply = { type: "next" } | { type: "answer"; value: number; ms: number };

export interface RoundResult {
  /** Facts that became learnt in this round. */
  learnt: Fact[];
  /** Older facts still remembered after a gap. */
  remembered: Fact[];
}

export interface RoundDeps {
  log: EventLog;
  clock: Clock;
  rng: Rng;
  childName: string;
}

const RIGHT = ["Yes! {fact}.", "That's it! {fact}.", "Spot on! {fact}."];
const RIGHT_WITH_HINT = ["You worked it out! {fact}.", "Got it! {fact}."];

/** The facts a round teaches and the questions it asks after teaching them. */
export function planRound(plan: RoundPlan, facts: FactMemories, now: number, rng: Rng): { teach: Fact[]; ask: Question[] } {
  const mem = (f: Fact) => facts.get(factKey(f));
  const pool = plan.kind === "table" ? tableFacts(plan.table) : ALL_FACTS;
  const quota = plan.kind === "mix" ? 0 : plan.table === 1 ? NEW_PER_ROUND_ONES : NEW_PER_ROUND;
  const teach = pool.filter((f) => !mem(f)).slice(0, quota);

  const shaky = rng.shuffle(pool.filter((f) => mem(f)?.level === 0));
  const byNeed = (x: Fact, y: Fact) => {
    const [mx, my] = [mem(x)!, mem(y)!];
    return Number(isDue(my, now)) - Number(isDue(mx, now)) || (mx.nextReview ?? 0) - (my.nextReview ?? 0);
  };
  const known = rng.shuffle(pool.filter((f) => isLearnt(mem(f)))).sort(byNeed);

  // New and shaky facts first; a shaky fact with no right answer yet needs two goes to be learnt.
  const musts = [...teach.map(flip), ...shaky, ...shaky.filter((f) => mem(f)?.hits === 0).map(flip)].slice(0, ROUND_LENGTH);
  const chosen = [...musts, ...known.slice(0, Math.max(0, ROUND_LENGTH - teach.length - musts.length))];

  const ask = spread(rng.shuffle(chosen), teach.at(-1)).map((f): Question => {
    const turned = plan.kind === "mix" && rng.next() < 0.5 ? flip(f) : f;
    const missing = (mem(f)?.level ?? 0) >= MISSING_FROM_LEVEL && rng.next() < MISSING_SHARE;
    return { ...turned, form: missing ? "missing" : "product" };
  });
  return { teach, ask };
}

/** Reorder so the same fact never comes twice in a row, where that is possible. */
function spread(facts: Fact[], previous?: Fact): Fact[] {
  const left = [...facts];
  const out: Fact[] = [];
  let last = previous && factKey(previous);
  while (left.length) {
    const i = Math.max(0, left.findIndex((f) => factKey(f) !== last));
    const [f] = left.splice(i, 1);
    out.push(f);
    last = factKey(f);
  }
  return out;
}

export function* runTableRound(plan: RoundPlan, d: RoundDeps): Generator<TableStep, void, TableReply> {
  const before = computeFacts(d.log.all());
  const { teach, ask } = planRound(plan, before, d.clock.now(), d.rng);
  d.log.append({ type: "tables_started", table: plan.kind === "mix" ? "mix" : plan.table }, d.clock.now());
  const queue = [...ask];
  const progress = { done: 0, total: teach.length + ask.length };
  const cameBack = new Set<string>();

  yield { kind: "say", line: introLine(plan, before, teach) };
  for (const fact of teach) {
    yield { kind: "show", fact, line: showText(fact) };
    yield* askOne({ ...fact, form: "product" });
  }
  for (let q = queue.shift(); q; q = queue.shift()) yield* askOne(q);

  const result = compareFacts(before, computeFacts(d.log.all()));
  d.log.append({ type: "tables_ended" }, d.clock.now());
  yield { kind: "end", result, line: endLine(result, d.childName) };

  /** Ask, then ask again with a hint, then show the answer. A miss brings the fact back later in the round. */
  function* askOne(question: Question): Generator<TableStep, void, TableReply> {
    const say = (lines: string[]) => fill(d.rng.pick(lines), { fact: factText(question) });

    const first = yield* tryOnce(question, 1, askText(question));
    if (first.correct) {
      progress.done++;
      yield { kind: "right", question, line: say(RIGHT) };
      return;
    }
    const second = yield* tryOnce(question, 2, `${missText(question, first.value)} ${hintText(question)}`);
    progress.done++;
    if (second.correct) yield { kind: "right", question, line: say(RIGHT_WITH_HINT) };
    else yield { kind: "answer", question, line: `Let's look together. ${showText(question)}` };
    bringBack(question);
  }

  function* tryOnce(question: Question, attempt: 1 | 2, line: string): Generator<TableStep, { value: number; correct: boolean }, TableReply> {
    const reply = yield { kind: "ask", question, attempt, line, progress: { ...progress } };
    if (reply.type !== "answer") throw new Error("a times-table question needs an answer");
    const { value, ms } = reply;
    const correct = value === answerOf(question);
    d.log.append({ type: "fact_answered", ...question, attempt, correct, ms, response: value }, d.clock.now());
    return { value, correct };
  }

  function bringBack(q: Question) {
    if (cameBack.has(factKey(q))) return;
    cameBack.add(factKey(q));
    queue.splice(RETRY_GAP, 0, { ...q, form: "product" });
    progress.total++;
  }
}

function introLine(plan: RoundPlan, facts: FactMemories, teach: Fact[]): string {
  if (plan.kind === "mix") return "Let's see what your brain kept! These come from all your tables.";
  const n = plan.table;
  const table = tableFacts(n);
  if (!teach.length) return `Let's practise the ${n} times table. You've met all of it now!`;
  const met = table.length - table.filter((f) => !facts.has(factKey(f))).length;
  // The first look at a table: earlier tables already cover part of it (2 × 7 is 7 × 2).
  const headStart = met > 0 && n !== LEARN_ORDER[0] ? ` You've already met ${met} of these, so there are only ${table.length - met} new ones.` : "";
  return `The ${n} times table! ${TRICKS[n]}${headStart}`;
}

/** What changed for the child between two moments. */
export function compareFacts(before: FactMemories, after: FactMemories): RoundResult {
  const level = (facts: FactMemories, f: Fact) => facts.get(factKey(f))?.level ?? 0;
  return {
    learnt: ALL_FACTS.filter((f) => level(before, f) === 0 && level(after, f) > 0),
    remembered: ALL_FACTS.filter((f) => level(before, f) > 0 && level(after, f) > level(before, f)),
  };
}

function endLine({ learnt, remembered }: RoundResult, name: string): string {
  const facts = (n: number) => (n === 1 ? "1 fact" : `${n} facts`);
  if (learnt.length && remembered.length) return `You learnt ${facts(learnt.length)} and still remembered ${facts(remembered.length)} from before!`;
  if (learnt.length) return `You learnt ${facts(learnt.length)}, ${name}! We'll check them again in a few days.`;
  if (remembered.length) return `You still remembered ${facts(remembered.length)} from before! They're really sticking.`;
  return `Good practice, ${name}. Every go helps your brain remember.`;
}
