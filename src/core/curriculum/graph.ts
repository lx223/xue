import { resolveAlias } from "./ids";
import type { Curriculum, Unit, UnitId } from "./types";

// Index per curriculum object: thousands of units make linear find() too slow inside event folds.
const index = new WeakMap<Curriculum, { byId: Map<UnitId, Unit>; ordered: Unit[]; units: Unit[]; n: number }>();
function idx(c: Curriculum) {
  let i = index.get(c);
  if (!i || i.units !== c.units || i.n !== c.units.length) {
    i = {
      byId: new Map(c.units.map((u) => [u.id, u])),
      ordered: [...c.units].sort((a, b) => a.order - b.order),
      units: c.units,
      n: c.units.length,
    };
    index.set(c, i);
  }
  return i;
}

/** Look up a unit by its id, or by an old id listed in `c.aliases`. */
export function findUnit(c: Curriculum, id: UnitId): Unit | undefined {
  const i = idx(c);
  return i.byId.get(id) ?? i.byId.get(resolveAlias(c.aliases, id));
}

export function getUnit(c: Curriculum, id: UnitId): Unit {
  const u = findUnit(c, id);
  if (!u) throw new Error(`Unknown unit ${id}`);
  return u;
}

export function unitsInOrder(c: Curriculum): Unit[] {
  return idx(c).ordered;
}

/**
 * Prerequisites that can actually be taught. A prerequisite with no content is "seen through":
 * its own prerequisites count instead, so a gap in content never blocks a child forever.
 */
export function effectivePrereqs(c: Curriculum, unit: Unit, teachable: (id: UnitId) => boolean): UnitId[] {
  const out = new Set<UnitId>();
  const seen = new Set<UnitId>();
  const walk = (ids: UnitId[]) => {
    for (const p of ids) {
      if (seen.has(p)) continue;
      seen.add(p);
      if (teachable(p)) out.add(p);
      else walk(findUnit(c, p)?.prereqs ?? []);
    }
  };
  walk(unit.prereqs);
  return [...out];
}

/** Returns a list of problems: unknown objectives, missing prereqs, cycles, duplicate ids. Empty = valid. */
export function validateCurriculum(c: Curriculum): string[] {
  const problems: string[] = [];
  const ids = new Set<UnitId>();
  for (const u of c.units) {
    if (ids.has(u.id)) problems.push(`duplicate unit ${u.id}`);
    ids.add(u.id);
  }
  const objectives = new Set(c.objectives.map((o) => o.id));
  for (const u of c.units) {
    if (!objectives.has(u.objective)) problems.push(`${u.id}: unknown objective ${u.objective}`);
    for (const p of u.prereqs) if (!ids.has(p)) problems.push(`${u.id}: unknown prereq ${p}`);
  }
  for (const [from, to] of Object.entries(c.aliases ?? {})) {
    if (!ids.has(resolveAlias(c.aliases, from))) problems.push(`alias ${from} → ${to}: target not in curriculum`);
  }
  const byId = idx(c).byId;
  const state = new Map<UnitId, "visiting" | "done">();
  const visit = (id: UnitId, path: UnitId[]) => {
    if (state.get(id) === "done") return;
    if (state.get(id) === "visiting") {
      problems.push(`cycle: ${[...path, id].join(" → ")}`);
      return;
    }
    state.set(id, "visiting");
    for (const p of byId.get(id)?.prereqs ?? []) visit(p, [...path, id]);
    state.set(id, "done");
  };
  for (const u of c.units) visit(u.id, []);
  return problems;
}
