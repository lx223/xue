// "What I can do": the curriculum as a child sees it.
import { expect, it } from "vitest";
import { canDo, type ChildWords } from "../src/core/outcomes/can-do";
import type { OutcomeReport, OutcomeState } from "../src/core/outcomes/outcomes";

const outcome = (n: number, state: OutcomeState, toLearn: string[] = [], lessons = 2): OutcomeReport => ({ id: `MA.NPV.${n}`, text: "", state, lessons, toLearn, years: [], revisits: [] });
const words: ChildWords = {
  subject: "MA",
  groups: { "NPV-WHOLE": { title: "Numbers", icon: "123" } },
  can: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`MA.NPV.${n}`, `do ${n}`])),
};
const show = (outcomes: OutcomeReport[]) => {
  const [group] = canDo([{ code: "NPV-WHOLE", path: ["Number"], outcomes, tally: { total: 0, learnt: 0, started: 0, noLesson: 0 } }], words, (id) => id !== "locked", (id) => id.startsWith("this-year"));
  return group && { can: group.can.map((i) => i.words), learning: group.learning.map((i) => [i.words, i.learnt, i.next]), next: group.comingNext.map((i) => i.next) };
};

it("gives a star for what is learnt, even if Pip teaches only part of it", () => {
  expect(show([outcome(1, "learnt"), outcome(2, "part"), outcome(3, "learning", ["locked", "last-year"], 3), outcome(4, "needs_review", ["locked"])])).toEqual({
    can: ["do 1", "do 2"],
    learning: [["do 3", 1, "last-year"], ["do 4", 1, undefined]],
    next: [],
  });
});

it("offers a few things from the child's own year, and nothing without a lesson", () => {
  const later = [4, 5, 6, 7].map((n) => outcome(n, "unknown", [`this-year-${n}`]));
  expect(show([outcome(1, "none", [], 0), outcome(2, "unknown", ["last-year"]), ...later])?.next).toEqual(["this-year-4", "this-year-5", "this-year-6"]);
  expect(show([outcome(1, "none", [], 0), outcome(2, "unknown", ["last-year"])])).toBeUndefined(); // no empty cards
});
