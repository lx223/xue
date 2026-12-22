// Turns the child's event log, as it is written, into the few summaries worth sending. Pure: no network, no storage.
import type { TutorEvent } from "../core/events/types";
import type { FlowName } from "../core/planner/planner";
import type { FlowResult } from "../core/session/flows";
import { DAY } from "../core/util/clock";
import { type Details, MAX_MISTAKES, type Send } from "./events";

type LessonEnded = Details<"lesson_ended">;

const RESULTS: Record<FlowResult, LessonEnded["result"]> = {
  known: "already_knew",
  step_back: "sent_back",
  secure: "learnt",
  struggling: "struggling",
  done: "practised",
};
const FELT = { 1: "tricky", 2: "ok", 3: "easy" } as const;

interface Lesson {
  unit: string;
  flow: FlowName;
  lastStage: LessonEnded["last_stage_finished"];
  practice?: { right: number; questions: number };
  firstQuiz?: { right: number; questions: number; passed: boolean };
  quizTries: number;
  mistakes: Set<string>;
  felt?: LessonEnded["felt"];
}

export function createTracker(send: Send, year: () => string) {
  let session: { startedAt: number; pickedBy: "pip" | "child" } | undefined;
  let lesson: Lesson | undefined;
  let round: { table: Details<"tables_round_ended">["table"]; asked: number; right: number } | undefined;

  const endLesson = (result: LessonEnded["result"]) => {
    if (!lesson) return;
    const { unit, flow, lastStage, practice, firstQuiz, quizTries, mistakes, felt } = lesson;
    send("lesson_ended", {
      lesson: unit,
      flow,
      picked_by: session?.pickedBy ?? "pip",
      result,
      last_stage_finished: lastStage,
      quiz_tries: quizTries,
      first_quiz_passed: firstQuiz?.passed,
      first_quiz_right: firstQuiz?.right,
      first_quiz_questions: firstQuiz?.questions,
      practice_right: practice?.right,
      practice_questions: practice?.questions,
      mistakes: [...mistakes].slice(0, MAX_MISTAKES),
      felt,
    });
    lesson = undefined;
  };

  return {
    /** The lesson being taught now, if any. */
    lesson: () => lesson?.unit,

    onEvent(e: TutorEvent, before: TutorEvent[]) {
      switch (e.type) {
        case "session_started":
          session = { startedAt: e.at, pickedBy: e.chosen ? "child" : "pip" };
          lesson = undefined;
          send("session_started", { year: year(), picked_by: session.pickedBy, visit: visit(before), days_since_last: daysSinceLast(before, e.at) });
          break;
        case "session_ended":
          endLesson("stopped");
          if (session) send("session_ended", { finished: !e.stopped, minutes: minutes(e.at - session.startedAt) });
          session = undefined;
          break;
        case "placement_done":
          send("quick_check_ended", { year: e.year, questions: e.probed, gaps: e.gaps.length, skipped: !!e.skipped });
          break;
        case "lesson_started":
          lesson = { unit: e.unit, flow: e.flow, lastStage: "none", quizTries: 0, mistakes: new Set() };
          send("lesson_started", { lesson: e.unit, flow: e.flow, picked_by: session?.pickedBy ?? "pip" });
          break;
        case "lesson_ended":
          endLesson(RESULTS[e.result]);
          break;
        case "item_answered":
          if (lesson && !e.correct && e.misconception) lesson.mistakes.add(e.misconception);
          break;
        case "stage_result": {
          if (e.stage === "revisit") {
            send("review_answered", { lesson: e.unit, recheck: recheck(before, e.unit), remembered: e.outcome === "pass", second_question: e.total === 2 });
            break;
          }
          if (!lesson) break;
          lesson.lastStage = e.stage;
          const score = { right: e.correct ?? 0, questions: e.total ?? 0 };
          if (e.stage === "practise") lesson.practice ??= score;
          if (e.stage === "quiz") {
            lesson.quizTries++;
            lesson.firstQuiz ??= { ...score, passed: e.outcome === "pass" };
          }
          break;
        }
        case "reflect":
          if (lesson) lesson.felt = FELT[e.confidence];
          break;
        case "item_skipped":
          send("app_problem", { kind: "question_not_shown", lesson: e.unit, app_version: __APP_VERSION__ });
          break;
        case "tables_started":
          round = { table: String(e.table) as Details<"tables_round_ended">["table"], asked: 0, right: 0 };
          break;
        case "fact_answered":
          if (!round || e.attempt !== 1) break;
          round.asked++;
          if (e.correct) round.right++;
          break;
        case "tables_ended":
          if (round) send("tables_round_ended", { table: round.table, questions: round.asked, right_first_time: round.right, finished: !e.stopped });
          round = undefined;
          break;
        default: // the rest stays on the device
      }
    },
  };
}

// Rough groups, not exact numbers: enough to see patterns, and harder to pick out one child.

function visit(before: TutorEvent[]): Details<"session_started">["visit"] {
  const n = before.filter((e) => e.type === "session_started").length + 1;
  return n === 1 ? "1" : n <= 3 ? "2-3" : n <= 10 ? "4-10" : "11+";
}

function daysSinceLast(before: TutorEvent[], now: number): Details<"session_started">["days_since_last"] {
  const last = before.filter((e) => e.type === "session_started").at(-1);
  if (!last) return undefined;
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(now) - midnight(last.at)) / DAY); // rounded: a day is 23 or 25 hours when the clocks change
  return days <= 0 ? "0" : days === 1 ? "1" : days < 7 ? "2-6" : days < 30 ? "7-29" : "30+";
}

function minutes(ms: number): Details<"session_ended">["minutes"] {
  const m = ms / 60_000;
  return m < 5 ? "under 5" : m < 10 ? "5-10" : m <= 20 ? "10-20" : "over 20";
}

/** Which re-check this is since the lesson was last learnt. Matches how computeMastery counts them. */
function recheck(before: TutorEvent[], unit: string): Details<"review_answered">["recheck"] {
  let passed = 0;
  for (const e of before) {
    if (e.type !== "stage_result" || e.unit !== unit) continue;
    if (e.stage === "revisit" && e.outcome === "pass") passed++;
    if ((e.stage === "quiz" && e.outcome === "pass") || (e.stage === "check" && e.outcome === "known")) passed = 0;
  }
  return passed === 0 ? "1" : passed === 1 ? "2" : passed === 2 ? "3" : "4+";
}
