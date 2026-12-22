import { describe, expect, it } from "vitest";
import { computeMastery } from "../src/core/learner/mastery";
import { MemoryEventLog } from "../src/core/events/store";
import {
  ALL_FACTS, answerOf, type Fact, FACTORS, factKey, hintText, LEARN_ORDER, MAX_FACTOR, missText, type Question, showText, tableFacts, TRICKS,
} from "../src/core/tables/facts";
import { computeFacts, factReport, factState, learntInTable, nextUp, type RoundPlan } from "../src/core/tables/memory";
import { planRound, runTableRound, type TableStep } from "../src/core/tables/round";
import { DAY, FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";

const START = Date.UTC(2026, 0, 5, 9);
type Child = (q: Question, attempt: 1 | 2) => number;
const right: Child = (q) => answerOf(q);
const wrong: Child = (q) => answerOf(q) + 1;

function setup(seed = 1) {
  const log = new MemoryEventLog();
  const clock = new FixedClock(START);
  const rng = makeRng(seed);
  const facts = () => computeFacts(log.all());
  const play = (plan: RoundPlan, child: Child = right) => {
    const gen = runTableRound(plan, { log, clock, rng, childName: "Mia" });
    const steps: TableStep[] = [];
    let res = gen.next({ type: "next" });
    while (!res.done) {
      const step = res.value;
      steps.push(step);
      clock.advance(1000);
      res = gen.next(step.kind === "ask" ? { type: "answer", value: child(step.question, step.attempt), ms: 1000 } : { type: "next" });
    }
    return steps;
  };
  const answer = (f: Fact, attempt: 1 | 2, correct: boolean) =>
    log.append({ type: "fact_answered", ...f, form: "product", attempt, correct, ms: 1000, response: 0 }, clock.now());
  return { log, clock, rng, facts, play, answer };
}

const asks = (steps: TableStep[]) => steps.filter((s) => s.kind === "ask");
const PRODUCTS: Question[] = FACTORS.flatMap((a) => FACTORS.map((b) => ({ a, b, form: "product" as const })));

describe("times-table facts", () => {
  it("cover 1 × 1 to 9 × 9: 81 questions, 45 facts to remember", () => {
    expect(MAX_FACTOR).toBe(9);
    expect(PRODUCTS).toHaveLength(81);
    expect(ALL_FACTS).toHaveLength(45);
    expect(new Set(PRODUCTS.map(factKey)).size).toBe(45);
    expect(tableFacts(7).map((f) => f.a * f.b)).toEqual([7, 14, 21, 28, 35, 42, 49, 56, 63]);
  });

  it("have a place in the order and a trick for every table", () => {
    expect([...LEARN_ORDER].sort((x, y) => x - y)).toEqual(FACTORS);
    for (const n of FACTORS) expect(TRICKS[n]).toBeTruthy();
  });

  it("hints never say the answer, and their sums are right", () => {
    for (const q of [...PRODUCTS, ...PRODUCTS.map((q) => ({ ...q, form: "missing" as const }))]) {
      const hint = hintText(q);
      // The answer may appear only as one of the numbers in the question (for example 1 × 6, or 5 × 1).
      const given = q.form === "product" ? [q.a, q.b, 5, 10] : [q.a];
      if (!given.includes(answerOf(q))) expect(hint.match(/\d+/g)?.map(Number) ?? [], hint).not.toContain(answerOf(q));
      expect(hint).toMatch(/^[A-Z]/);
      for (const [, x, y, z] of hint.matchAll(/Start with (\d+) lots of (\d+)\. That's (\d+)/g)) expect(Number(x) * Number(y)).toBe(Number(z));
      for (const [, x, y] of hint.matchAll(/^Double (\d+) is (\d+)/g)) expect(2 * Number(x)).toBe(Number(y));
    }
  });

  it("react to what the child typed", () => {
    const q: Question = { a: 3, b: 4, form: "product" };
    expect(missText(q, 7)).toContain("3 add 4");
    expect(missText(q, 16)).toContain("too many");
    expect(missText(q, 8)).toContain("too few");
    expect(missText(q, 21)).toContain("other way round");
    expect(missText(q, 50)).toBe("Not quite.");
    expect(missText({ ...q, form: "missing" }, 5)).toBe("3 × 5 is 15. We need 12.");
    expect(showText({ a: 1, b: 4 })).toMatch(/^1 row of 4 makes 4\./);
  });
});

describe("remembering facts", () => {
  const f = { a: 3, b: 4 };

  it("needs two right answers to learn a fact, either way round", () => {
    const t = setup();
    expect(factState(t.facts().get(factKey(f)))).toBe("new");
    t.answer(f, 1, true);
    expect(factState(t.facts().get(factKey(f)))).toBe("learning");
    t.answer({ a: 4, b: 3 }, 1, true);
    expect(factState(t.facts().get(factKey(f)))).toBe("growing");
  });

  it("comes back after 2, 7, 21 and 60 days, and extra practice in between doesn't count", () => {
    const t = setup();
    t.answer(f, 1, true);
    t.answer(f, 1, true);
    for (const days of [2, 7, 21, 60, 60]) {
      const m = t.facts().get(factKey(f))!;
      expect(m.nextReview).toBe(t.clock.now() + days * DAY);
      t.clock.advance(DAY);
      t.answer(f, 1, true); // early
      expect(t.facts().get(factKey(f))!.nextReview).toBe(m.nextReview);
      t.clock.advance((days - 1) * DAY);
      t.answer(f, 1, true); // due
    }
    expect(factState(t.facts().get(factKey(f)))).toBe("strong");
  });

  it("a slip put right with a hint is checked again soon; a real miss starts again", () => {
    const t = setup();
    t.answer(f, 1, true);
    t.answer(f, 1, true);
    t.clock.advance(2 * DAY);
    t.answer(f, 1, true);
    t.answer(f, 1, false);
    t.answer(f, 2, true);
    expect(t.facts().get(factKey(f))).toMatchObject({ level: 2, nextReview: t.clock.now() + 2 * DAY, misses: 1 });
    t.answer(f, 1, false);
    t.answer(f, 2, false);
    expect(t.facts().get(factKey(f))).toMatchObject({ level: 0, hits: 0, misses: 2 });
    expect(factReport(t.facts()).tricky).toEqual([{ a: 3, b: 4, misses: 2 }]);
  });

  it("leaves lesson mastery alone", () => {
    const t = setup();
    t.play({ kind: "table", table: 2 });
    expect(computeMastery(t.log.all(), { objectives: [], units: [] }).size).toBe(0);
  });
});

describe("a round", () => {
  it("shows three new facts before asking them, then asks each one again turned round", () => {
    const t = setup();
    const steps = t.play({ kind: "table", table: 2 });
    expect(steps.map((s) => s.kind).slice(0, 5)).toEqual(["say", "show", "ask", "right", "show"]);
    expect(steps.filter((s) => s.kind === "show").map((s) => s.fact)).toEqual([{ a: 1, b: 2 }, { a: 2, b: 2 }, { a: 3, b: 2 }]);
    expect(asks(steps)).toHaveLength(6);
    expect(learntInTable(2, t.facts())).toBe(3);
    const end = steps.at(-1)!;
    expect(end.kind === "end" && end.result.learnt).toHaveLength(3);
  });

  it("gives a hint, then the answer, then brings a missed fact back once", () => {
    const t = setup();
    const steps = t.play({ kind: "table", table: 2 }, wrong);
    const first = steps.slice(2, 5);
    expect(first.map((s) => (s.kind === "ask" ? s.attempt : s.kind))).toEqual([1, 2, "answer"]);
    expect(asks(steps).filter((s) => s.attempt === 1)).toHaveLength(9); // 6 planned + 3 brought back once
    expect(learntInTable(2, t.facts())).toBe(0);
  });

  it("counts progress up to its total", () => {
    for (const child of [right, wrong]) {
      const seen = asks(setup(3).play({ kind: "table", table: 5 }, child)).map((s) => s.progress);
      expect(seen[0].done).toBe(0);
      expect(seen.at(-1)!.done).toBe(seen.at(-1)!.total - 1);
    }
  });

  it("never asks the same fact twice in a row once several are known", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const t = setup(seed);
      t.play({ kind: "table", table: 2 });
      t.play({ kind: "table", table: 2 });
      const { teach, ask } = planRound({ kind: "table", table: 2 }, t.facts(), t.clock.now(), t.rng);
      const keys = [...teach.slice(-1), ...ask].map(factKey);
      keys.slice(1).forEach((k, i) => expect(k).not.toBe(keys[i]));
    }
  });

  it("following Pip's suggestions teaches all 45 facts, then keeps every one of them", () => {
    const t = setup(7);
    let days = 0;
    while (factReport(t.facts()).learnt < 45) {
      t.play(nextUp(t.facts(), t.clock.now()));
      t.clock.advance(DAY);
      expect(++days).toBeLessThan(60);
    }
    for (let i = 0; i < 90; i++) {
      t.play(nextUp(t.facts(), t.clock.now()));
      t.clock.advance(DAY);
    }
    expect(factReport(t.facts())).toMatchObject({ learnt: 45, strong: 45, tricky: [] });
    const asked = new Set(t.log.all().flatMap((e) => (e.type === "fact_answered" ? [`${e.a}x${e.b}`] : [])));
    expect(asked.size).toBe(81);
  });

  it("suggests older facts first once enough are waiting", () => {
    const t = setup();
    t.play({ kind: "table", table: 2 });
    t.play({ kind: "table", table: 2 });
    expect(nextUp(t.facts(), t.clock.now())).toEqual({ kind: "table", table: 2 });
    t.clock.advance(3 * DAY);
    expect(nextUp(t.facts(), t.clock.now())).toEqual({ kind: "mix" });
    expect(asks(t.play({ kind: "mix" }))).toHaveLength(6);
  });
});
