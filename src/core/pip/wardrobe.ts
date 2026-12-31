// Collecting decorations, and dances and greetings for Pip to do after a right answer. Learning something earns a choice, and the child picks what they like.
// Worked out from the event log, and only ever goes up: forgetting a lesson later never takes anything away.
// Nothing here is random, timed or lost by staying away. Keep it so: the children are as young as four.
import type { TutorEvent } from "../events/types";
import { lessonsEarned } from "../learner/mastery";
import { computeFacts } from "../tables/memory";
import { type Decoration, type DecorationId, DECORATIONS, findDecoration, type Look, SLOTS } from "./decorations";
import { findMove, FIRST_MOVE, type MoveId, MOVES } from "./moves";

/** One choice before learning anything, so a new child can see how it works. */
const WELCOME_CHOICES = 1;
/** Times tables facts learnt for each choice. A lesson learnt is one choice. */
export const FACTS_PER_CHOICE = 5;

export interface Wardrobe {
  owned: ReadonlySet<DecorationId>;
  /** The dances and greetings Pip knows. */
  moves: ReadonlySet<MoveId>;
  /** How many things the child can choose now: decorations or moves, whichever they like. */
  choices: number;
}

/** The moves the child has. Quicker than the whole wardrobe. */
export function movesOwned(events: TutorEvent[]): ReadonlySet<MoveId> {
  const moves = new Set<MoveId>([FIRST_MOVE]);
  for (const e of events) {
    const m = e.type === "move_chosen" && findMove(e.move);
    if (m) moves.add(m.id);
  }
  return moves;
}

/** Pure: same events in, same wardrobe out. */
export function wardrobe(events: TutorEvent[]): Wardrobe {
  const owned = new Set<DecorationId>();
  for (const e of events) {
    if (e.type === "decoration_chosen") {
      const d = findDecoration(e.decoration);
      if (d) owned.add(d.id);
    }
  }
  const facts = [...computeFacts(events).values()].filter((m) => m.learntAt !== undefined).length;
  const earned = WELCOME_CHOICES + lessonsEarned(events).size + Math.floor(facts / FACTS_PER_CHOICE);
  const moves = movesOwned(events);
  const chosen = owned.size + moves.size - 1; // the first move was free
  const left = DECORATIONS.length + MOVES.length - 1 - chosen;
  return { owned, moves, choices: Math.max(0, Math.min(earned - chosen, left)) };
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
