// Topic check: up to ten mixed questions from the lessons a child has learnt in one topic, with one try at each.
// It ends with a score and the lessons worth practising. A wrong answer doesn't undo a lesson, but brings its next
// re-check forward (learner/mastery.ts).
import { line } from "../buddy/lines";
import type { Unit } from "../curriculum/types";
import type { TutorEvent, TutorEventBody } from "../events/types";
import { selectItems } from "../items/select";
import type { Item } from "../items/types";
import { computeMastery, isSecureOrBetter } from "../learner/mastery";
import type { Topic } from "../planner/topics";
import { askItem } from "../stages/ask";
import type { StageContext, Step, StepResponse } from "../stages/types";
import type { Rng } from "../util/rng";
import type { SessionDeps, SessionEnd } from "./session";

export const TOPIC_QUESTIONS = 10;
const MAX_PER_LESSON = 3;
/** A long list of things to practise is no help to a child. Grown-ups see all of them. */
const PRACTISE_SHOWN = 3;

export function* runTopicCheck(d: SessionDeps, topic: Pick<Topic, "id" | "title" | "units">, year: string): Generator<Step, SessionEnd, StepResponse> {
  const log = (e: TutorEventBody) => d.log.append(e, d.clock.now());
  const { name } = d.child;
  const mastery = computeMastery(d.log.all(), d.curriculum);
  const learnt = topic.units.filter((u) => d.packs[u.id] && isSecureOrBetter(mastery.get(u.id)));
  const lessons = longestSinceChecked(learnt, d.log.all(), d.rng).slice(0, TOPIC_QUESTIONS);
  const questions = mixedQuestions(
    lessons.map((unit) => ({ unit, pack: d.packs[unit.id], child: d.child, rng: d.rng, lines: d.lines, log, canRender: d.canRender })),
  );

  log({ type: "session_started", chosen: true });
  yield { kind: "say", mood: "happy", cta: "Let's go!", line: line(d.lines, "topic_intro", d.rng, { name, topic: topic.title, count: questions.length }) };

  const wrong = new Set<Unit>();
  let correct = 0;
  for (const [i, { ctx, item }] of questions.entries()) {
    const right = yield* askItem(ctx, item, { stage: "topic", attempts: 1, progress: [i + 1, questions.length], revealOnMiss: true });
    if (right) correct++;
    else wrong.add(ctx.unit);
  }

  const total = questions.length;
  const revisit = topic.units.filter((u) => wrong.has(u));
  log({ type: "topic_checked", topic: topic.id, year, correct, total, revisit: revisit.map((u) => u.id) });
  const most = correct * 3 >= total * 2;
  const reply = yield {
    kind: "results",
    mood: most ? "wow" : "happy",
    line: line(d.lines, correct === total ? "topic_all" : most ? "topic_most" : "topic_some", d.rng, { name }),
    correct,
    total,
    revisit: revisit.slice(0, PRACTISE_SHOWN).map((u) => ({ unit: u.id, title: u.title })),
  };
  log({ type: "session_ended" });
  return reply.type === "practise" ? { practiseNext: reply.unit } : {};
}

/** Lessons that no topic check has asked about come first, so that a few checks cover a big topic. */
function longestSinceChecked(units: Unit[], events: TutorEvent[], rng: Rng): Unit[] {
  const lastAsked = new Map<string, number>();
  for (const e of events) if (e.type === "item_answered" && e.stage === "topic") lastAsked.set(e.unit, e.at);
  return rng.shuffle(units).sort((a, b) => (lastAsked.get(a.id) ?? 0) - (lastAsked.get(b.id) ?? 0));
}

/**
 * One question from each lesson in turn, so that no two in a row are on the same one. The first on a lesson is middle
 * difficulty. In a small topic lessons are asked about again, and those questions are the hardest ones.
 */
function mixedQuestions(lessons: StageContext[]): { ctx: StageContext; item: Item }[] {
  const each = Math.min(MAX_PER_LESSON, Math.ceil(TOPIC_QUESTIONS / lessons.length));
  const items = lessons.map((ctx) => selectItems(ctx.pack, each, ctx.rng, new Set(), { bandFor: (i) => (i ? 3 : 2), canRender: ctx.canRender }));
  const mixed = Array.from({ length: each }, (_, turn) => lessons.flatMap((ctx, i) => (items[i][turn] ? [{ ctx, item: items[i][turn] }] : [])));
  return mixed.flat().slice(0, TOPIC_QUESTIONS);
}
