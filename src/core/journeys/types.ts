// A journey joins 3 to 9 lessons of one subject and year into a story with a big question, and ends with a finale that
// uses them together. Journeys are data (src/content/journeys/<SUBJECT>/<YEAR>.json); the lessons stay in their packs.
// A storyline does the same with lessons of several subjects (src/content/storylines/<YEAR>.json). Its lessons are on
// journeys too: it borrows them, and doesn't change the order in which Pip teaches.
import type { IconName } from "../content/icon-names";
import type { ItemSpec } from "../content/types";
import type { UnitId } from "../curriculum/types";

export type JourneyId = string; // "<SUBJECT>.<YEAR>.<slug>", e.g. "MA.Y2.tens-and-ones"; a storyline's starts with "ST."

/** What a storyline's id has where a journey's has its subject. */
export const STORY = "ST";
export const isStoryId = (id: string) => id.startsWith(`${STORY}.`);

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

/** What journeys and storylines have in common. */
export interface Tale {
  id: JourneyId;
  title: string;
  icon: IconName;
  /** The big question that the finale answers. */
  question: string;
  /** Pip's line that starts it. */
  open: string;
  lessons: JourneyLesson[];
  finale: Finale;
}

export interface Journey extends Tale {
  /** Strand code with a name in TOPIC_LABELS, e.g. "NPV": the topic the journey is listed under. */
  area: string;
}

/** The picture behind a storyline: src/ui/journey/scenes draws each one. */
export const SCENES = ["camp", "island", "snow", "museum", "studio", "mars", "harbour"] as const;
export type SceneName = (typeof SCENES)[number];

export interface Chapter extends JourneyLesson {
  /** What the child wins by learning this lesson. It appears in the story's picture. */
  wins: {
    icon: IconName;
    /** What Pip says then, such as "You won the torch!". */
    line: string;
    /** Its middle, in hundredths of the picture's width and height. */
    at: [number, number];
    /** Its width, in hundredths of the picture's. */
    size: number;
  };
}

export interface Storyline extends Tale {
  scene: SceneName;
  lessons: Chapter[];
}
