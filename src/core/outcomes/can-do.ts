// The curriculum as a child sees it: what they can do, what they are learning, and a little of what comes next.
import type { UnitId } from "../curriculum/types";
import type { OutcomeGroup, OutcomeReport } from "./outcomes";

/** curriculum/for-children/<subject>.json */
export interface ChildWords {
  subject: string;
  /** By the code of the strand, sub-strand or topic that holds the outcomes: "GEO", "CAL-MON". */
  groups: Record<string, { title: string; icon: string }>;
  /** Each outcome as the end of "I can …". */
  can: Record<string, string>;
}

export interface CanDoItem {
  id: string;
  /** The end of "I can …", or of "You can …". */
  words: string;
  /** Lessons learnt, out of all that teach it. */
  learnt: number;
  lessons: number;
  /** The lesson that comes next for it, if there is one the child can open. */
  next?: UnitId;
}

export interface CanDoGroup {
  code: string;
  title: string;
  icon: string;
  can: CanDoItem[];
  learning: CanDoItem[];
  comingNext: CanDoItem[];
}

/** So that a list of what is left never looks long. */
const NEXT_SHOWN = 3;

/**
 * `open`: whether the child can open this lesson. `thisYear`: whether it is one of their year's. Only those are "coming next",
 * because Pip hasn't seen what a child learnt before they met.
 */
export function canDo(report: OutcomeGroup[], words: ChildWords, open: (id: UnitId) => boolean, thisYear: (id: UnitId) => boolean): CanDoGroup[] {
  const item = (o: OutcomeReport, may = open): CanDoItem => ({
    id: o.id,
    words: words.can[o.id],
    learnt: o.lessons - o.toLearn.length,
    lessons: o.lessons,
    next: o.toLearn.find(may),
  });
  return report
    .map(({ code, outcomes }): CanDoGroup => {
      const inState = (...states: OutcomeReport["state"][]) => outcomes.filter((o) => states.includes(o.state));
      return {
        code,
        ...words.groups[code],
        // "part": the child has learnt all that Pip teaches of it. What Pip leaves out is for grown-ups to know.
        can: inState("learnt", "part").map((o) => item(o)),
        learning: inState("learning", "needs_review").map((o) => item(o)),
        comingNext: inState("unknown")
          .map((o) => item(o, (id) => open(id) && thisYear(id)))
          .filter((i) => i.next)
          .slice(0, NEXT_SHOWN),
      };
    })
    .filter((g) => g.can.length + g.learning.length + g.comingNext.length > 0);
}
