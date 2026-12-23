// Everything Pip may send to PostHog: these events, these details, these values. `clean` drops anything else, so a
// name or an answer can't get out by mistake. Changing this list changes what public/privacy.html promises parents.

interface Rule<T> {
  ok: (v: unknown) => boolean;
  /** Only for its type. */
  type?: T;
}

const oneOf = <const T extends string | number>(...values: T[]): Rule<T> => ({ ok: (v) => values.includes(v as T) });
const count = (max: number): Rule<number> => ({ ok: (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max });
const yesNo: Rule<boolean> = { ok: (v) => typeof v === "boolean" };
const matching = (re: RegExp): Rule<string> => ({ ok: (v) => typeof v === "string" && re.test(v) });
const listOf = <T>(rule: Rule<T>, max: number): Rule<T[]> => ({ ok: (v) => Array.isArray(v) && v.length <= max && v.every(rule.ok) });
const maybe = <T>(rule: Rule<T>): Rule<T | undefined> => rule;

const year = matching(/^(R|Y\d{1,2})$/);
const lesson = matching(/^[A-Z]{2}\.(R|Y\d{1,2})\.[A-Z]+\.\d+[a-z]?\.k\d+$/);
const pickedBy = oneOf("pip", "child");
const flow = oneOf("learn", "relearn", "again", "practise");

export const MAX_MISTAKES = 10;

export const EVENTS = {
  setup_finished: { year, reward_set: yesNo },
  session_started: {
    year,
    picked_by: pickedBy,
    visit: oneOf("1", "2-3", "4-10", "11+"),
    days_since_last: maybe(oneOf("0", "1", "2-6", "7-29", "30+")),
  },
  session_ended: { finished: yesNo, minutes: oneOf("under 5", "5-10", "10-20", "over 20") },
  quick_check_ended: { year, questions: count(20), gaps: count(20), skipped: yesNo },
  lesson_started: { lesson, flow, picked_by: pickedBy },
  lesson_ended: {
    lesson,
    flow,
    picked_by: pickedBy,
    result: oneOf("already_knew", "sent_back", "learnt", "struggling", "practised", "stopped"),
    last_stage_finished: oneOf("none", "check", "teach", "practise", "quiz", "reflect"),
    quiz_tries: count(5),
    first_quiz_passed: maybe(yesNo),
    first_quiz_right: maybe(count(20)),
    first_quiz_questions: maybe(count(20)),
    practice_right: maybe(count(20)),
    practice_questions: maybe(count(20)),
    mistakes: listOf(matching(/^[a-z0-9][a-z0-9_:.-]{0,79}$/i), MAX_MISTAKES), // misconception ids from the lesson pack
    felt: maybe(oneOf("easy", "ok", "tricky")),
  },
  review_answered: { lesson, recheck: oneOf("1", "2", "3", "4+"), remembered: yesNo, second_question: yesNo },
  tables_round_ended: { table: oneOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "mix"), questions: count(60), right_first_time: count(60), finished: yesNo },
  grown_ups_opened: {},
  app_problem: {
    kind: oneOf("lessons_not_loaded", "no_voice", "question_not_shown", "crash"),
    lesson: maybe(lesson),
    app_version: matching(/^([0-9a-f]{7}|local)$/),
  },
} satisfies Record<string, Record<string, Rule<unknown>>>;

export type EventName = keyof typeof EVENTS;
export type Details<N extends EventName> = {
  [K in keyof (typeof EVENTS)[N]]: (typeof EVENTS)[N][K] extends Rule<infer T> ? T : never;
};
export type Send = <N extends EventName>(name: N, details: Details<N>) => void;

/** The listed details with allowed values, or undefined for an event that isn't listed. */
export function clean(name: string, details: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!Object.hasOwn(EVENTS, name)) return undefined;
  const rules: Record<string, Rule<unknown>> = EVENTS[name as EventName];
  return Object.fromEntries(Object.entries(rules).flatMap(([k, rule]) => (rule.ok(details[k]) ? [[k, details[k]]] : [])));
}
