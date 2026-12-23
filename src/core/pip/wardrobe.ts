// Collecting decorations. Learning something earns a choice, and the child picks what they like.
// Worked out from the event log, and only ever goes up: forgetting a lesson later never takes anything away.
// Nothing here is random, timed or lost by staying away. Keep it so: the children are as young as four.
import type { TutorEvent } from "../events/types";
import { computeFacts } from "../tables/memory";
import { type Decoration, type DecorationId, DECORATIONS, findDecoration, type Look, SLOTS } from "./decorations";

/** One choice before learning anything, so a new child can see how it works. */
const WELCOME_CHOICES = 1;
/** Times tables facts learnt for each choice. A lesson learnt is one choice. */
export const FACTS_PER_CHOICE = 5;

export interface Wardrobe {
  owned: ReadonlySet<DecorationId>;
  /** How many decorations the child can choose now. */
  choices: number;
}

/** Pure: same events in, same wardrobe out. */
export function wardrobe(events: TutorEvent[]): Wardrobe {
  const lessons = new Set<string>();
  const owned = new Set<DecorationId>();
  for (const e of events) {
    // The same two results that make a lesson "secure" (src/core/learner/mastery.ts), counted once each.
    if (e.type === "stage_result" && ((e.stage === "quiz" && e.outcome === "pass") || (e.stage === "check" && e.outcome === "known"))) lessons.add(e.unit);
    if (e.type === "decoration_chosen") {
      const d = findDecoration(e.decoration);
      if (d) owned.add(d.id);
    }
  }
  const facts = [...computeFacts(events).values()].filter((m) => m.learntAt !== undefined).length;
  const earned = WELCOME_CHOICES + lessons.size + Math.floor(facts / FACTS_PER_CHOICE);
  const left = DECORATIONS.length - owned.size;
  return { owned, choices: Math.max(0, Math.min(earned - owned.size, left)) };
}

/** Put a decoration on, or take it off if Pip already has it on. */
export function toggle(look: Look, d: Decoration & { id: DecorationId }): Look {
  const worn = { ...look.worn };
  if (worn[d.slot] === d.id) delete worn[d.slot];
  else worn[d.slot] = d.id;
  return { ...look, worn };
}

/** The look with anything the child doesn't own taken off (tried on but not kept, or progress was reset). */
export function onlyOwned(look: Look, owned: ReadonlySet<DecorationId>): Look {
  const worn: Look["worn"] = {};
  for (const slot of SLOTS) {
    const id = look.worn[slot];
    if (id && owned.has(id) && findDecoration(id)?.slot === slot) worn[slot] = id;
  }
  return { ...look, worn };
}
