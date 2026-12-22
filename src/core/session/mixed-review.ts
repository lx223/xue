// Mixed review: the due re-checks at the start of a session. One question from each of several older units, in
// mixed order, so the child also has to work out what each question is asking. A miss is explained and followed by
// a second, similar question. One slip doesn't count as forgetting, but two misses send the unit back to be taught again.
import type { UnitId } from "../curriculum/types";
import { line } from "../buddy/lines";
import { selectItems } from "../items/select";
import { askItem } from "../stages/ask";
import type { StageContext, Step, StepResponse } from "../stages/types";

/** Middle difficulty: this asks whether the memory is there, not whether the child can do the trap cases. */
export const REVIEW_BAND = 2;
const QUESTIONS_PER_UNIT = 2; // the second only after a miss

/** Ask about each unit and log a `revisit` result for it. Returns the units asked about. */
export function* runMixedReview(units: StageContext[]): Generator<Step, UnitId[], StepResponse> {
  if (!units.length) return [];
  const { child, lines, rng } = units[0];
  yield { kind: "say", mood: "thinking", cta: "OK!", line: line(lines, "review_intro", rng, { name: child.name }) };

  const forgotten: StageContext[] = [];
  for (const [i, ctx] of rng.shuffle(units).entries()) {
    if (!(yield* remembers(ctx, [i + 1, units.length]))) forgotten.push(ctx);
  }

  const vars = { name: child.name, unitTitle: forgotten[0]?.unit.title.toLowerCase() };
  const say = forgotten.length === 0 ? "review_all" : forgotten.length === units.length ? "review_none" : "review_some";
  yield { kind: "say", mood: forgotten.length ? "happy" : "wow", line: line(lines, say, rng, vars) };
  return units.map((ctx) => ctx.unit.id);
}

function* remembers(ctx: StageContext, progress: [number, number]): Generator<Step, boolean, StepResponse> {
  const items = selectItems(ctx.pack, QUESTIONS_PER_UNIT, ctx.rng, new Set(), { bandFor: () => REVIEW_BAND, canRender: ctx.canRender, asked: ctx.asked });
  let asked = 0;
  let right = false;
  for (const item of items) {
    asked++;
    right = yield* askItem(ctx, item, { stage: "revisit", attempts: 1, progress, revealOnMiss: true });
    if (right) break;
  }
  ctx.log({ type: "stage_result", unit: ctx.unit.id, stage: "revisit", outcome: right ? "pass" : "fail", correct: Number(right), total: asked });
  return right;
}
