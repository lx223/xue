import type { Rep, UnitId } from "../curriculum/types";
import type { JourneyId } from "../journeys/types";
import type { FlowName } from "../planner/planner";
import type { FlowResult } from "../session/flows";
import type { Way } from "../piano/progress";
import type { FactForm } from "../tables/facts";

export type StageName = "check" | "teach" | "practise" | "quiz" | "reflect" | "revisit";
/** Where an item was asked: a flow stage, the placement quick check, a topic check or the end of a journey. */
export type AskStage = StageName | "placement" | "topic" | "finale";

interface Base {
  id: string;
  at: number; // epoch ms
}

// The event log is the single source of truth. Mastery, parent views and analytics are all derived from it.
export type TutorEventBody =
  /** `chosen`: the child picked the lesson, rather than Pip. */
  | { type: "session_started"; chosen?: true }
  /** `stopped`: the child stopped it part-way. */
  | { type: "session_ended"; stopped?: true }
  /** The session's one lesson. Stopping the session part-way leaves no `lesson_ended`. `storyline`: it was a chapter of this one. */
  | { type: "lesson_started"; unit: UnitId; flow: FlowName; storyline?: JourneyId }
  | { type: "lesson_ended"; unit: UnitId; result: FlowResult }
  | {
      type: "item_answered";
      unit: UnitId;
      stage: AskStage;
      itemKind: string;
      rep: Rep;
      correct: boolean;
      attempt: number;
      hinted: boolean;
      misconception?: string;
      ms: number;
      response: unknown;
    }
  | { type: "episode_watched"; unit: UnitId; episode: string; reteach: boolean }
  | { type: "your_turn"; unit: UnitId; correct: boolean; reaction: string }
  | {
      type: "stage_result";
      unit: UnitId;
      stage: StageName;
      outcome: string;
      correct?: number;
      total?: number;
      reps?: number;
      stepBackTo?: UnitId[]; // check → step_back: the prerequisites sent back for review
      was?: string; // the lesson's id then, if it has since been renamed or joined with another
    }
  | { type: "item_skipped"; unit: UnitId; stage: AskStage; itemKind: string; widget: string }
  /** Placement quick check: one probe per unit. "gap" = below-year unit the child needs to learn. */
  | { type: "placement_result"; unit: UnitId; outcome: "known" | "gap" }
  | { type: "placement_done"; year: string; subjects: string[]; probed: number; gaps: UnitId[]; skipped?: true }
  /** A finished topic check. `topic`: "<subject>.<strand>". `revisit`: the lessons with a wrong answer, in teaching order. */
  | { type: "topic_checked"; topic: string; year: string; correct: number; total: number; revisit: UnitId[] }
  /** Pip told the child how a journey starts. */
  | { type: "journey_started"; journey: JourneyId }
  /** The finale is done. `correct`: steps right first time. `revisit`: the lessons of the others, in teaching order. */
  | { type: "journey_finished"; journey: JourneyId; correct: number; total: number; revisit: UnitId[] }
  | { type: "flagged_for_parent"; unit: UnitId; reason: string }
  /** Times tables: one try at one fact, `a × b`. Attempt 2 is after a hint. Not tied to a unit, so mastery ignores it. */
  | { type: "fact_answered"; a: number; b: number; form: FactForm; attempt: 1 | 2; correct: boolean; ms: number; response: number }
  | { type: "tables_started"; table: number | "mix" }
  | { type: "tables_ended"; stopped?: true }
  /** Piano: not tied to a unit, so mastery ignores these. `right` = notes right first time, or in time with Pip. */
  | { type: "piano_lesson_done"; lesson: string }
  /** `heard` is how Pip knew: a cable, the microphone, or because the child said so. "screen": from when there were keys to tap. */
  | { type: "piano_song_played"; song: string; way: Way; notes: number; right: number; heard: "screen" | "midi" | "mic" | "child" }
  /** A decoration for Pip that the child chose to keep (an id from src/core/pip/decorations.ts). */
  | { type: "decoration_chosen"; decoration: string }
  /** A dance or greeting for Pip that the child chose to keep (an id from src/core/pip/moves.ts). */
  | { type: "move_chosen"; move: string }
  | { type: "reflect"; unit: UnitId; confidence: 1 | 2 | 3 };

export type TutorEvent = Base & TutorEventBody;
