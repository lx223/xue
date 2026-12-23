// One module per stage, common interface. Flows are just lists of these.
import { masteryRule } from "../curriculum/types";
import { selectItems } from "../items/select";
import { line } from "../buddy/lines";
import { askItem } from "./ask";
import type { Stage, StageContext } from "./types";

const vars = (ctx: StageContext) => ({ name: ctx.child.name, title: ctx.unit.title, unitTitle: ctx.unit.title.toLowerCase() });
/**
 * Difficulty bands by stage (template `bands` overrides; item specs with a fixed `band` keep it):
 * check probes at band 2, practise climbs 1 → 2, extra practice climbs 1 → 2 → 3, the quiz mixes 2 and 3.
 * The mixed review and the topic check have their own (session/mixed-review.ts and session/topic-check.ts).
 */
export const BAND_PLAN: Record<"check" | "practise" | "practise_more" | "quiz", (i: number, n: number) => number> = {
  check: () => 2,
  practise: (i, n) => (i < n / 2 ? 1 : 2),
  practise_more: (i, n) => 1 + Math.floor((i * 3) / n),
  quiz: (i) => (i % 2 ? 3 : 2),
};
const pick = (ctx: StageContext, n: number, stage: keyof typeof BAND_PLAN) =>
  selectItems(ctx.pack, n, ctx.rng, new Set(), { band: ctx.unit.band, bandFor: (i) => BAND_PLAN[stage](i, n), canRender: ctx.canRender, asked: ctx.asked });

/** Probe: already know it → skip; nothing right and has prereqs → step back; otherwise teach. */
export const check: Stage = {
  name: "check",
  *run(ctx) {
    const rule = masteryRule(ctx.unit);
    yield { kind: "say", mood: "thinking", line: line(ctx.lines, "check_intro", ctx.rng, vars(ctx)) };
    const items = pick(ctx, rule.checkItems, "check");
    let correct = 0;
    for (const [i, item] of items.entries()) {
      if (yield* askItem(ctx, item, { stage: "check", attempts: 1, progress: [i + 1, items.length], revealOnMiss: false }))
        correct++;
    }
    // Step back only to prerequisites that can be taught; a prereq with no content (e.g. a year not built yet)
    // would otherwise send the child round in a loop. Without one, teach this unit as normal.
    const stepBackTo = ctx.prereqsTaught ?? ctx.unit.prereqs;
    const outcome = correct === items.length ? "known" : correct === 0 && stepBackTo.length ? "step_back" : "teach";
    ctx.log({
      type: "stage_result",
      unit: ctx.unit.id,
      stage: "check",
      outcome,
      correct,
      total: items.length,
      ...(outcome === "step_back" ? { stepBackTo } : {}),
    });
    if (outcome === "known") yield { kind: "say", mood: "wow", line: line(ctx.lines, "check_known", ctx.rng, vars(ctx)) };
    return outcome;
  },
};

export const teach: Stage = {
  name: "teach",
  *run(ctx, opts) {
    const reteach = !!opts?.reteach;
    const episode = reteach ? ctx.pack.reteach : ctx.pack.episode;
    const res = yield { kind: "episode", episode, unit: ctx.unit, reteach };
    if (res.type === "episode_done") {
      for (const t of res.yourTurns) ctx.log({ type: "your_turn", unit: ctx.unit.id, correct: t.correct, reaction: t.reaction });
    }
    ctx.log({ type: "episode_watched", unit: ctx.unit.id, episode: episode.id, reteach });
    ctx.log({ type: "stage_result", unit: ctx.unit.id, stage: "teach", outcome: "done" });
    return "done";
  },
};

const practice = (plan: "practise" | "practise_more", questions: number): Stage => ({
  name: "practise",
  *run(ctx) {
    yield { kind: "say", mood: "happy", line: line(ctx.lines, `${plan}_intro`, ctx.rng, vars(ctx)) };
    const items = pick(ctx, questions, plan);
    let correct = 0;
    for (const [i, item] of items.entries()) {
      if (yield* askItem(ctx, item, { stage: "practise", attempts: 2, progress: [i + 1, items.length], revealOnMiss: true }))
        correct++;
    }
    ctx.log({ type: "stage_result", unit: ctx.unit.id, stage: "practise", outcome: "done", correct, total: items.length });
    return "done";
  },
});

/** Practice straight after the teaching. */
export const practise = practice("practise", 4);
/** Practice on its own, for a lesson already learnt: longer, and it ends with the hardest questions. */
export const practiseMore = practice("practise_more", 8);

/** Unaided, fresh items, mixed representations. Pass = enough right AND across enough representations. */
export const quiz: Stage = {
  name: "quiz",
  *run(ctx) {
    const rule = masteryRule(ctx.unit);
    yield { kind: "say", mood: "happy", line: line(ctx.lines, "quiz_intro", ctx.rng, vars(ctx)) };
    const items = pick(ctx, rule.quizItems, "quiz");
    let correct = 0;
    const reps = new Set<string>();
    const allReps = new Set(items.map((i) => i.rep));
    for (const [i, item] of items.entries()) {
      if (yield* askItem(ctx, item, { stage: "quiz", attempts: 1, progress: [i + 1, items.length], revealOnMiss: false })) {
        correct++;
        reps.add(item.rep);
      }
    }
    const repsNeeded = Math.min(rule.minReps, allReps.size);
    const outcome = correct >= rule.quizPass && reps.size >= repsNeeded ? "pass" : "fail";
    ctx.log({ type: "stage_result", unit: ctx.unit.id, stage: "quiz", outcome, correct, total: items.length, reps: reps.size });
    if (outcome === "pass") yield { kind: "say", mood: "wow", line: line(ctx.lines, "quiz_pass", ctx.rng, vars(ctx)) };
    return outcome;
  },
};

export const reflect: Stage = {
  name: "reflect",
  *run(ctx) {
    const res = yield { kind: "reflect", line: line(ctx.lines, "reflect_ask", ctx.rng, vars(ctx)) };
    if (res.type === "confidence") ctx.log({ type: "reflect", unit: ctx.unit.id, confidence: res.value });
    ctx.log({ type: "stage_result", unit: ctx.unit.id, stage: "reflect", outcome: "done" });
    return "done";
  },
};

export const STAGES = { check, teach, practise, practise_more: practiseMore, quiz, reflect } satisfies Record<string, Stage>;
