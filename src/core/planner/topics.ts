// What a child can choose from: the taught units of their year, grouped by curriculum strand into topics.
import type { Curriculum, Unit, UnitId } from "../curriculum/types";
import { isSecureOrBetter, type Mastery } from "../learner/mastery";
import { eligible } from "./planner";
import { yearUnits, type LearnerScope } from "./scope";

/** Child-facing name and picture for each strand with content, by "<subject>.<strand>". */
export const TOPIC_LABELS: Record<string, { title: string; icon: string }> = {
  "MA.N": { title: "Numbers", icon: "123" },
  "MA.NP": { title: "Counting and patterns", icon: "🐾" },
  "MA.NPV": { title: "Numbers", icon: "123" },
  "MA.AS": { title: "Adding and taking away", icon: "+ −" },
  "MA.MD": { title: "Multiplying and sharing", icon: "× ÷" },
  "MA.F": { title: "Fractions", icon: "½" },
  "MA.RAT": { title: "Ratio", icon: "1:2" },
  "MA.ALG": { title: "Algebra", icon: "x + y" },
  "MA.M": { title: "Measuring, money and time", icon: "📏" },
  "MA.GS": { title: "Shapes", icon: "🔺" },
  "MA.GP": { title: "Position and patterns", icon: "🧭" },
  "MA.S": { title: "Charts and tables", icon: "📊" },
  "MA.EXT": { title: "Extra adventures", icon: "🚀" },
};

export interface Topic {
  id: string; // "<subject>.<strand>"
  title: string;
  icon: string;
  units: Unit[];
  learnt: number;
  /** What Pip would teach next in this topic. Missing once everything in it is learnt. */
  next?: Unit;
}

export function topicsFor(
  c: Curriculum,
  mastery: Map<UnitId, Mastery>,
  scope: LearnerScope,
  teachable: (id: UnitId) => boolean,
  now: number,
): Topic[] {
  const byStrand = new Map<string, Unit[]>();
  for (const u of yearUnits(c, scope, teachable)) {
    const id = `${u.subject}.${u.strand}`;
    byStrand.set(id, [...(byStrand.get(id) ?? []), u]);
  }
  const ready = new Set(eligible(c, mastery, now, { teachable, scope }).learn.map((l) => l.unit));
  return [...byStrand].map(([id, units]) => {
    const todo = units.filter((u) => !isSecureOrBetter(mastery.get(u.id)));
    return {
      id,
      ...(TOPIC_LABELS[id] ?? { title: units[0].strand, icon: "⭐" }),
      units,
      learnt: units.length - todo.length,
      next: todo.find((u) => ready.has(u.id)) ?? todo[0],
    };
  });
}
