// The end of a journey or a storyline: a story told in steps, each a question on one of its lessons. Two tries at each, and the child
// adds a piece either way, so the story always gets to its end. A miss doesn't undo a lesson, but brings its next
// re-check forward, as a topic check does (learner/mastery.ts).
import { fill } from "../buddy/lines";
import { getUnit } from "../curriculum/graph";
import type { TutorEventBody } from "../events/types";
import { generate } from "../items/registry";
import { selectItems } from "../items/select";
import type { Item } from "../items/types";
import { normaliseWidget } from "../content/schemas";
import { viewJourney } from "../journeys/journeys";
import { isStoryline } from "../journeys/storylines";
import type { FinaleStep, Tale } from "../journeys/types";
import { computeMastery } from "../learner/mastery";
import { askItem } from "../stages/ask";
import type { StageContext, Step, StepResponse } from "../stages/types";
import type { SessionDeps, SessionEnd } from "./session";

/** The hardest questions: by now the child has learnt every lesson. */
export const FINALE_BAND = 3;

/** The finale by itself, when the child chose it. */
export function* runFinaleSession(d: SessionDeps, journey: Tale): Generator<Step, SessionEnd, StepResponse> {
  const log = (e: TutorEventBody) => d.log.append(e, d.clock.now());
  log({ type: "session_started", chosen: true });
  yield* runFinale(d, journey);
  log({ type: "session_ended" });
  return {};
}

export function* runFinale(d: SessionDeps, journey: Tale): Generator<Step, void, StepResponse> {
  const { finale } = journey;
  const say = (text: string) => fill(text, { name: d.child.name });
  const log = (e: TutorEventBody) => d.log.append(e, d.clock.now());
  const steps = finale.steps.flatMap((step, seq) => {
    const ctx: StageContext = { unit: getUnit(d.curriculum, step.unit), pack: d.packs[step.unit], child: d.child, rng: d.rng, lines: d.lines, log, canRender: d.canRender };
    const item = question(step, ctx, seq);
    return item ? [{ step, ctx, item }] : [];
  });
  const pieces = steps.map(({ step }) => step.piece);
  const about = () => {
    const view = isStoryline(journey) ? viewJourney(d.curriculum, journey, computeMastery(d.log.all(), d.curriculum), d.log.all()) : undefined;
    return { title: finale.title, question: journey.question, icon: journey.icon, pieces, view };
  };

  yield { kind: "finale", at: "start", ...about(), mood: "wow", line: say(finale.intro) };
  const missed = new Set<string>();
  let correct = 0;
  for (const [i, { step, ctx, item }] of steps.entries()) {
    const right = yield* askItem(ctx, item, {
      stage: "finale",
      attempts: 2,
      progress: [i + 1, steps.length],
      revealOnMiss: true,
      story: { text: say(step.say), pieces },
    });
    if (right) correct++;
    else missed.add(step.unit);
  }
  log({ type: "journey_finished", journey: journey.id, correct, total: steps.length, revisit: journey.lessons.flatMap((l) => (missed.has(l.unit) ? [l.unit] : [])) });
  yield { kind: "finale", at: "end", ...about(), mood: "wow", line: say(finale.win) };
}

/** The step's own question, or a hard one from its lesson. Nothing if this device can't show either: the step is left out. */
function question(step: FinaleStep, ctx: StageContext, seq: number): Item | undefined {
  if (step.item) {
    try {
      const { generator, params = {}, band = FINALE_BAND } = step.item;
      const item = generate(generator, { rng: ctx.rng, unit: ctx.unit.id, params, seq, band });
      item.widget = normaliseWidget(item.widget);
      if (!ctx.canRender || ctx.canRender(item.widget.type)) return item;
    } catch {
      // never crash a session: ask one of the lesson's own questions instead
    }
  }
  return selectItems(ctx.pack, 1, ctx.rng, new Set(), { bandFor: () => FINALE_BAND, canRender: ctx.canRender })[0];
}
