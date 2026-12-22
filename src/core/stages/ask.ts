import type { AskStage } from "../events/types";
import { grade } from "../grader/grade";
import type { Item } from "../items/types";
import { line } from "../buddy/lines";
import type { StageContext, Step, StepResponse } from "./types";

export interface AskOptions {
  stage: AskStage;
  attempts: number; // 1 = test conditions; 2 = practise (hint after first miss)
  progress: [number, number];
  revealOnMiss: boolean; // say the worked answer after the last miss
}

/**
 * Ask one item and react to what the child actually did:
 * misconception-specific line > near-miss line > worked answer. Returns true if right on the first attempt.
 */
export function* askItem(ctx: StageContext, item: Item, opts: AskOptions): Generator<Step, boolean, StepResponse> {
  let hint: string | undefined;
  for (let attempt = 1; attempt <= opts.attempts; attempt++) {
    const res = yield { kind: "item", item, stage: opts.stage, attempt, hint, progress: opts.progress };
    if (res.type === "skip") {
      ctx.log({ type: "item_skipped", unit: item.unit, stage: opts.stage, itemKind: item.kind, widget: item.widget.type });
      return false;
    }
    if (res.type !== "answer") throw new Error(`expected answer, got ${res.type}`);
    const g = grade(item, res.value);
    ctx.log({
      type: "item_answered",
      unit: item.unit,
      stage: opts.stage,
      itemKind: item.kind,
      rep: item.rep,
      correct: g.correct,
      attempt,
      hinted: !!hint,
      misconception: g.misconception,
      ms: res.ms,
      response: res.value,
    });

    const vars = { answer: item.answerText, explain: item.explain, name: ctx.child.name };
    if (g.correct) {
      yield {
        kind: "feedback",
        correct: true,
        mood: "wow",
        line: line(ctx.lines, attempt === 1 ? "correct" : "correct_after_hint", ctx.rng, vars),
      };
      return attempt === 1;
    }

    const m = g.misconception ? ctx.pack.misconceptions.find((x) => x.id === g.misconception) : undefined;
    const last = attempt === opts.attempts;
    let say: string;
    if (m) say = m.reaction.replace("{answer}", item.answerText);
    else if (g.nearMiss && !last) say = line(ctx.lines, "near_miss", ctx.rng, vars);
    else if (!last) say = line(ctx.lines, "try_again", ctx.rng, vars);
    else say = "";

    if (last && opts.revealOnMiss) say = `${say} ${line(ctx.lines, "show_answer", ctx.rng, vars)}`.trim();
    else if (last && !say) say = `The answer is ${item.answerText}.`;

    yield { kind: "feedback", correct: false, mood: "oops", line: say };
    hint = m?.hint;
  }
  return false;
}
