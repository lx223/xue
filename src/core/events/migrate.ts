// Event-log migration: keeps a child's progress when unit ids or rep tags change.
// Pure and idempotent: run it on every load; it only rewrites what an alias or legacy tag covers.
import { resolveAlias } from "../curriculum/ids";
import { LEGACY_REPS } from "../curriculum/vocab";
import type { TutorEvent } from "./types";

export interface MigrationResult {
  events: TutorEvent[];
  changed: number; // events rewritten
}

export function migrateEvents(events: TutorEvent[], aliases: Record<string, string> = {}): MigrationResult {
  let changed = 0;
  const out = events.map((e) => {
    let next: TutorEvent = e;
    if ("unit" in e && typeof e.unit === "string") {
      const unit = resolveAlias(aliases, e.unit);
      // A result keeps its old id, so that two learnt lessons still count as two after they are joined (`lessonsEarned`).
      if (unit !== e.unit) next = { ...next, unit, ...(e.type === "stage_result" && { was: e.was ?? e.unit }) } as TutorEvent;
    }
    if (next.type === "item_answered" && LEGACY_REPS[next.rep] && LEGACY_REPS[next.rep] !== next.rep) {
      next = { ...next, rep: LEGACY_REPS[next.rep] };
    }
    if (next !== e) changed++;
    return next;
  });
  return { events: out, changed };
}
