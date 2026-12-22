// Placement quick check: after the parent picks the child's school year, a short adaptive probe (≤ 10 items)
// starts at that year's entry points and, on a wrong answer, steps back into earlier years' prerequisites to
// find gaps. Gaps are logged (placement_result "gap") and the planner then offers them before year content.
// Right answers change nothing: at-year units still get their own check stage, earlier years stay assumed known.
import { effectivePrereqs, findUnit, unitsInOrder } from "../curriculum/graph";
import { yearRank } from "../curriculum/ids";
import type { Curriculum, Unit, UnitId } from "../curriculum/types";
import type { ContentPack } from "../content/types";
import { selectItems } from "../items/select";
import { line } from "../buddy/lines";
import type { TutorEvent } from "../events/types";
import { unitRankFor, type LearnerScope } from "../planner/scope";
import { askItem } from "../stages/ask";
import type { StageContext, Step, StepResponse } from "../stages/types";

export const PLACEMENT_MAX_ITEMS = 10;
export const PLACEMENT_MAX_ENTRY = 4;

/** Has placement run for this year and these subjects? (Changing the year in Grown-ups runs it again.) */
export function placementDone(events: TutorEvent[], scope: LearnerScope): boolean {
  return events.some(
    (e) => e.type === "placement_done" && e.year === scope.year && scope.subjects.every((s) => e.subjects.includes(s)),
  );
}

/**
 * Where to start probing: taught units at the child's year with no taught prerequisite at that year. If their
 * year has no content yet, the nearest earlier year that has some.
 */
export function entryUnits(c: Curriculum, scope: LearnerScope, teachable: (id: UnitId) => boolean): Unit[] {
  const childRank = yearRank(scope.year);
  const taught = unitsInOrder(c).filter((u) => scope.subjects.includes(u.subject) && teachable(u.id));
  const ranks = [...new Set(taught.map((u) => unitRankFor(c, u, scope.year)).filter((r) => r <= childRank))];
  if (!ranks.length) return [];
  const rank = Math.max(...ranks);
  const atRank = taught.filter((u) => unitRankFor(c, u, scope.year) === rank);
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
  if (queue.length) {
    yield { kind: "say", mood: "thinking", cta: "OK!", line: line(d.ctx.lines, "placement_intro", d.ctx.rng, { name: d.ctx.child.name }) };
  }
  while (queue.length && asked < PLACEMENT_MAX_ITEMS) {
    const unit = queue.shift()!;
    const pack = d.packs[unit.id];
    const ctx: StageContext = { ...d.ctx, unit, pack };
    const [item] = selectItems(pack, 1, d.ctx.rng, new Set(), { band: 1, canRender: d.ctx.canRender });
    if (!item) continue;
    asked++;
    const right = yield* askItem(ctx, item, {
      stage: "placement",
      attempts: 1,
      progress: [asked, Math.min(PLACEMENT_MAX_ITEMS, asked + queue.length)],
      revealOnMiss: false,
    });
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
  d.ctx.log({ type: "placement_done", year: d.scope.year, subjects: d.scope.subjects, probed: asked, gaps });
  if (asked) yield { kind: "say", mood: "happy", cta: "OK!", line: line(d.ctx.lines, "placement_done", d.ctx.rng, { name: d.ctx.child.name }) };
  return gaps;
}
