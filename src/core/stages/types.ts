import type { Unit, UnitId } from "../curriculum/types";
import type { Answer, ContentPack, Episode, Theme } from "../content/types";
import type { IconName } from "../content/icon-names";
import type { JourneyView } from "../journeys/journeys";
import type { AskStage, StageName, TutorEventBody } from "../events/types";
import type { Item } from "../items/types";
import type { LineBank } from "../buddy/lines";
import type { Rng } from "../util/rng";

export type Mood = "happy" | "thinking" | "wow" | "oops" | "wave" | "sleepy";

/** The part of a finale's story that a question belongs to. */
export interface Story {
  text: string;
  /** One for each step. Those of the steps before this one are filled in. */
  pieces: IconName[];
}

/** What the UI is asked to show next. The UI never decides flow; it renders steps and sends responses. */
export type Step = StepBody & {
  /** Part of the placement warm-up, which can be skipped: the UI offers it, and answers `skip_warmup`. */
  canSkip?: true;
};

type StepBody =
  | { kind: "say"; line: string; mood: Mood; cta?: string }
  | { kind: "episode"; episode: Episode; unit: Unit; reteach: boolean }
  | { kind: "item"; item: Item; stage: AskStage; attempt: number; hint?: string; progress: [number, number]; story?: Story }
  | { kind: "feedback"; correct: boolean; line: string; mood: Mood }
  | { kind: "reflect"; line: string }
  /**
   * The child's journey or storyline: before a lesson, with what it is about, and after it, with a hint of what comes next.
   * `won`: the chapter of a storyline that they have just learnt.
   */
  | { kind: "journey"; line: string; mood: Mood; cta: string; view: JourneyView; won?: UnitId }
  /** The first and last screens of a finale. A storyline's has its picture, `view`. */
  | { kind: "finale"; at: "start" | "end"; line: string; mood: Mood; title: string; question: string; icon: IconName; pieces: IconName[]; view?: JourneyView }
  | { kind: "celebrate"; line: string; stars: number }
  /** How a topic check went, and lessons to practise: answered with `continue`, or `practise` for one of them. */
  | { kind: "results"; line: string; mood: Mood; correct: number; total: number; revisit: { unit: UnitId; title: string }[] };

export type StepResponse =
  | { type: "continue" }
  | { type: "answer"; value: Answer; ms: number }
  | { type: "skip"; reason: string } // the UI couldn't show this item (e.g. widget not built yet)
  | { type: "skip_warmup" } // only in reply to a step with `canSkip`
  | { type: "practise"; unit: UnitId } // only in reply to `results`
  | { type: "confidence"; value: 1 | 2 | 3 }
  | { type: "episode_done"; yourTurns: { correct: boolean; reaction: string }[] };

export interface ChildProfile {
  name: string;
  theme: Theme;
}

export interface StageContext {
  unit: Unit;
  pack: ContentPack;
  child: ChildProfile;
  rng: Rng;
  lines: LineBank;
  log(e: TutorEventBody): void;
  canRender?: (widgetType: string) => boolean;
  /** Questions already asked this session, so that the quiz doesn't repeat practice while there are others. */
  asked?: Set<string>;
  /** Lessons to go back to if the child gets nothing right on the opening questions. None: teach the unit anyway. Default: unit.prereqs. */
  stepBackTo?: UnitId[];
}

export type StageOutcome = string; // e.g. "known" | "teach" | "pass" | "fail" | "done"

export type StageRun = Generator<Step, StageOutcome, StepResponse>;

export interface Stage {
  name: StageName;
  run(ctx: StageContext, opts?: { reteach?: boolean }): StageRun;
}
