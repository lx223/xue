import type { Answer } from "../src/core/content/types";
import type { Item } from "../src/core/items/types";
import type { Step, StepResponse } from "../src/core/stages/types";

export type Policy = (item: Item, attempt: number) => Answer;

export const alwaysRight: Policy = (item) => item.answer;

/** A wrong answer of the right shape. */
export const alwaysWrong: Policy = (item) => {
  const a = item.answer;
  if (Array.isArray(a)) return a.length > 1 ? ([...a].reverse() as Answer) : ([] as string[]);
  if (typeof a === "object" && "tens" in a) return { tens: a.tens + 1, ones: a.ones };
  if (typeof a === "object" && "x" in a) return { x: a.x + 5, y: a.y + 5 };
  if (typeof a === "object" && "h" in a) return { h: (a.h % 12) + 1, m: a.m };
  if (typeof a === "object" && "n" in a) return { n: a.n + 1, d: a.d };
  if (typeof a === "object" && "rows" in a) return { rows: a.rows + 1, cols: a.cols };
  if (typeof a === "number") return a + 11;
  const opts = item.widget.type === "single-choice" ? item.widget.options.map((o) => o.value) : [];
  if (item.widget.type === "true-false") return a === "true" ? "false" : "true";
  return opts.find((o) => o !== a) ?? "nope";
};

/** Drive a step generator to completion with a simulated child. Returns the steps seen and the result. */
export function drive<R>(gen: Generator<Step, R, StepResponse>, policy: Policy) {
  const steps: Step[] = [];
  let res = gen.next(undefined as unknown as StepResponse);
  while (!res.done) {
    const step = res.value;
    steps.push(step);
    let reply: StepResponse;
    switch (step.kind) {
      case "item":
        reply = { type: "answer", value: policy(step.item, step.attempt), ms: 1000 };
        break;
      case "episode":
        reply = { type: "episode_done", yourTurns: [] };
        break;
      case "reflect":
        reply = { type: "confidence", value: 3 };
        break;
      default:
        reply = { type: "continue" };
    }
    res = gen.next(reply);
  }
  return { steps, result: res.value };
}
