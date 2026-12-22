// Placement quick check: after the parent picks the child's school year, a short adaptive probe (≤ 10 items)
// starts at that year's entry points and, on a wrong answer, steps back into earlier years' prerequisites to
// find gaps. Gaps are logged (placement_result "gap") and the planner then offers them before year content.
// Right answers change nothing: at-year units still get their own check stage, earlier years stay assumed known.
// It can be skipped at any step. Gaps found by then are kept, and it isn't offered again for that year.
import { effectivePrereqs, findUnit } from "../curriculum/graph";
import { yearRank } from "../curriculum/ids";
import type { Curriculum, Unit, UnitId } from "../curriculum/types";
import type { ContentPack } from "../content/types";
import { selectItems } from "../items/select";
import { line } from "../buddy/lines";
import type { TutorEvent } from "../events/types";
import { unitRankFor, yearUnits, type LearnerScope } from "../planner/scope";
import { askItem } from "../stages/ask";
import type { StageContext, Step, StepResponse } from "../stages/types";

export const PLACEMENT_MAX_ITEMS = 10;
export const PLACEMENT_MAX_ENTRY = 4;

/**
 * Subjects the quick check covers. Only maths: with every subject it would be long, or too thin to find anything. In
 * the others, a gap shows when a child gets nothing right before a lesson (the check stage steps back).
 */
const PLACEMENT_SUBJECTS = ["MA"];
export const placementScope = (s: LearnerScope): LearnerScope => ({ ...s, subjects: s.subjects.filter((x) => PLACEMENT_SUBJECTS.includes(x)) });

/** Has placement run for this year and these subjects? (Changing the year in Grown-ups runs it again.) */
export function placementDone(events: TutorEvent[], scope: LearnerScope): boolean {
  return events.some(
    (e) => e.type === "placement_done" && e.year === scope.year && scope.subjects.every((s) => e.subjects.includes(s)),
  );
}

/** Where to start probing: taught units at the child's year (see yearUnits) with no taught prerequisite at that year. */
export function entryUnits(c: Curriculum, scope: LearnerScope, teachable: (id: UnitId) => boolean): Unit[] {
  const atRank = yearUnits(c, scope, teachable);
  const ids = new Set(atRank.map((u) => u.id));
  return atRank.filter((u) => !effectivePrereqs(c, u, teachable).some((p) => ids.has(p))).slice(0, PLACEMENT_MAX_ENTRY);
}

export interface PlacementDeps {
  curriculum: Curriculum;
  packs: Record<UnitId, ContentPack>;
  scope: LearnerScope;
  ctx: Omit<StageContext, "unit" | "pack">;
}

export function* runPlacement(d: PlacementDeps): Generator<Step, UnitId[], StepResponse> {
  const teachable = (id: UnitId) => d.packs[id] !== undefined;
  const queue = entryUnits(d.curriculum, d.scope, teachable);
  const seen = new Set(queue.map((u) => u.id));
  const gaps: UnitId[] = [];
  const childRank = yearRank(d.scope.year);
  let asked = 0;
  let skipped = false;
  if (queue.length) {
    const res = yield {
      kind: "say",
      mood: "thinking",
      cta: "OK!",
      canSkip: true,
      line: line(d.ctx.lines, "placement_intro", d.ctx.rng, { name: d.ctx.child.name }),
    };
    skipped = res.type === "skip_warmup";
  }
  while (!skipped && queue.length && asked < PLACEMENT_MAX_ITEMS) {
    const unit = queue.shift()!;
    const pack = d.packs[unit.id];
    const ctx: StageContext = { ...d.ctx, unit, pack };
    const [item] = selectItems(pack, 1, d.ctx.rng, new Set(), { band: 1, canRender: d.ctx.canRender });
    if (!item) continue;
    const n = asked + 1;
    const right = yield* skippable(
      askItem(ctx, item, {
        stage: "placement",
        attempts: 1,
        progress: [n, Math.min(PLACEMENT_MAX_ITEMS, n + queue.length)],
        revealOnMiss: false,
      }),
    );
    if (right === "skipped") {
      skipped = true;
      break;
    }
    asked = n;
    if (right) {
      d.ctx.log({ type: "placement_result", unit: unit.id, outcome: "known" });
      continue;
    }
    // Wrong: below their year it's a gap to fill; either way, look one step further back.
    if (unitRankFor(d.curriculum, unit, d.scope.year) < childRank) {
      gaps.push(unit.id);
      d.ctx.log({ type: "placement_result", unit: unit.id, outcome: "gap" });
    }
    for (const p of effectivePrereqs(d.curriculum, unit, teachable)) {
      const pu = findUnit(d.curriculum, p);
      if (pu && !seen.has(p)) {
        seen.add(p);
        queue.push(pu);
      }
    }
  }
  d.ctx.log({
    type: "placement_done",
    year: d.scope.year,
    subjects: d.scope.subjects,
    probed: asked,
    gaps,
    ...(skipped ? { skipped } : {}),
  });
  if (asked || skipped) {
    const say = skipped ? "placement_skipped" : "placement_done";
    yield { kind: "say", mood: "happy", cta: "OK!", line: line(d.ctx.lines, say, d.ctx.rng, { name: d.ctx.child.name }) };
  }
  return gaps;
}

/** Run some steps with a way out: every step can be skipped, which abandons the rest. */
function* skippable<R>(steps: Generator<Step, R, StepResponse>): Generator<Step, R | "skipped", StepResponse> {
  let s = steps.next();
  while (!s.done) {
    const res = yield { ...s.value, canSkip: true };
    if (res.type === "skip_warmup") return "skipped";
    s = steps.next(res);
  }
  return s.value;
}
