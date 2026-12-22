import type { Rep, UnitId } from "../curriculum/types";
import type { FactForm } from "../tables/facts";

export type StageName = "check" | "teach" | "practise" | "quiz" | "reflect" | "revisit";
/** Where an item was asked: a flow stage, or the placement quick check. */
export type AskStage = StageName | "placement";

interface Base {
  id: string;
  at: number; // epoch ms
}

// The event log is the single source of truth. Mastery, parent views and analytics are all derived from it.
export type TutorEventBody =
  | { type: "session_started" }
  | { type: "session_ended" }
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
    }
  | { type: "item_skipped"; unit: UnitId; stage: AskStage; itemKind: string; widget: string }
  /** Placement quick check: one probe per unit. "gap" = below-year unit the child needs to learn. */
  | { type: "placement_result"; unit: UnitId; outcome: "known" | "gap" }
  | { type: "placement_done"; year: string; subjects: string[]; probed: number; gaps: UnitId[]; skipped?: true }
  | { type: "flagged_for_parent"; unit: UnitId; reason: string }
  /** Times tables: one try at one fact, `a × b`. Attempt 2 is after a hint. Not tied to a unit, so mastery ignores it. */
  | { type: "fact_answered"; a: number; b: number; form: FactForm; attempt: 1 | 2; correct: boolean; ms: number; response: number }
  /** A decoration for Pip that the child chose to keep (an id from src/core/pip/decorations.ts). */
  | { type: "decoration_chosen"; decoration: string }
  | { type: "reflect"; unit: UnitId; confidence: 1 | 2 | 3 };

export type TutorEvent = Base & TutorEventBody;
