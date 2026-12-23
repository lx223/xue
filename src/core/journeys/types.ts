// A journey joins 3 to 9 lessons of one subject and year into a story with a big question, and ends with a finale that
// uses them together. Journeys are data (src/content/journeys/<SUBJECT>/<YEAR>.json); the lessons stay in their packs.
import type { IconName } from "../content/icon-names";
import type { ItemSpec } from "../content/types";
import type { UnitId } from "../curriculum/types";

export type JourneyId = string; // "<SUBJECT>.<YEAR>.<slug>", e.g. "MA.Y2.tens-and-ones"

export interface JourneyLesson {
  unit: UnitId;
  /** Joins this lesson to the one before, and says what it is about. Pip says it instead of the pack's intro. Not on the first. */
  link?: string;
  /** A hint of the next lesson, after this one is learnt. Not on the last: Pip points to the finale. */
  next?: string;
}

export interface FinaleStep {
  /** The story so far, shown and read before the question. */
  say: string;
  /** What the child adds with this step: the row of pieces fills up on screen. */
  piece: IconName;
  /** The lesson this step uses. A miss brings its re-check forward. */
  unit: UnitId;
  /** A question written for the story. Without one, Pip asks a hardest-band question from the lesson's pack. */
  item?: ItemSpec;
}

export interface Finale {
  title: string;
  intro: string;
  steps: FinaleStep[];
  win: string;
}

export interface Journey {
  id: JourneyId;
  /** Strand code with a name in TOPIC_LABELS, e.g. "NPV": the topic the journey is listed under. */
  area: string;
  title: string;
  icon: IconName;
  /** The big question that the finale answers. */
  question: string;
  /** Pip's line that starts the journey. */
  open: string;
  lessons: JourneyLesson[];
  finale: Finale;
}
