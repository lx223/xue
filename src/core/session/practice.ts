// "Just practise": more questions on one lesson the child has learnt, without the teaching. Hints as usual.
// It asks nothing else first: re-checks that are due wait for the next lesson. Mastery and re-check dates don't change.
import { line } from "../buddy/lines";
import { getUnit } from "../curriculum/graph";
import type { UnitId } from "../curriculum/types";
import type { TutorEventBody } from "../events/types";
import type { Step, StepResponse } from "../stages/types";
import { runFlow } from "./flows";
import type { SessionDeps, SessionEnd } from "./session";

export function* runPractice(d: SessionDeps, id: UnitId): Generator<Step, SessionEnd, StepResponse> {
  const log = (e: TutorEventBody) => d.log.append(e, d.clock.now());
  const unit = getUnit(d.curriculum, id);
  log({ type: "session_started", chosen: true });
  log({ type: "lesson_started", unit: unit.id, flow: "practise" });
  const result = yield* runFlow("practise", {
    unit,
    pack: d.packs[unit.id],
    child: d.child,
    rng: d.rng,
    lines: d.lines,
    log,
    canRender: d.canRender,
  });
  log({ type: "lesson_ended", unit: unit.id, result });
  yield { kind: "say", mood: "happy", line: line(d.lines, "again_done", d.rng, { name: d.child.name }) };
  log({ type: "session_ended" });
  return {};
}
