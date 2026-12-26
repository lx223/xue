// What may leave the device: real sessions, summed up and filtered, never with a name, an answer or anything unlisted.
import type { CaptureResult } from "posthog-js";
import { clean, type Send } from "../src/analytics/events";
import { onlyListed } from "../src/analytics/posthog";
import { createTracker } from "../src/analytics/tracker";
import { loadCatalog } from "../src/catalog";
import { THEMES } from "../src/content";
import { LINES } from "../src/core/buddy/lines";
import { MemoryEventLog, observe } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import { rulesPicker } from "../src/core/planner/picker";
import { runSession } from "../src/core/session/session";
import { type RoundPlan } from "../src/core/tables/memory";
import { runTableRound, type TableReply } from "../src/core/tables/round";
import { answerOf } from "../src/core/tables/facts";
import { DAY, FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { alwaysRight, alwaysWrong, drive, type Policy } from "./helpers";

const { curriculum: C, packs } = await loadCatalog(["MA"]);
const LESSON = "MA.Y2.NPV.2.k1";
const NAME = "Zebedee";

function child(...history: TutorEventBody[]) {
  const sent: { name: string; details: Record<string, unknown> }[] = [];
  const send: Send = (name, details) => {
    // Nothing the tracker makes should need the filter: a dropped detail is a bug in one of them.
    const defined = Object.fromEntries(Object.entries(details).filter(([, v]) => v !== undefined));
    expect(clean(name, details), name).toEqual(defined);
    sent.push({ name, details: defined });
  };
  const start: TutorEventBody[] = [{ type: "placement_done", year: "Y2", subjects: ["MA"], probed: 0, gaps: [] }, ...history];
  const stored = new MemoryEventLog(start.map((e, i) => ({ ...e, id: `s${i}`, at: i })));
  const log = observe(stored, createTracker(send, () => "Y2").onEvent);
  const clock = new FixedClock(40 * DAY);
  const rng = makeRng(3);
  const session = (chosen?: string, year = "Y2") =>
    runSession({
      curriculum: C, packs, log, clock, rng, picker: rulesPicker, lines: LINES, chosen,
      child: { name: NAME, theme: THEMES.space }, reward: { goal: 1, text: "a trip to Narnia" }, scope: { year, subjects: ["MA"] },
    });
  const table = (plan: RoundPlan) => runTableRound(plan, { log, clock, rng, childName: NAME });
  const all = (name: string) => sent.filter((e) => e.name === name).map((e) => e.details);
  return { sent, log, clock, session, table, all };
}

describe("what is shared", () => {
  it("a lesson taught after a shaky start", () => {
    const c = child();
    let checks = 0;
    const policy: Policy = (item, attempt) => (checks++ === 1 ? alwaysWrong : alwaysRight)(item, attempt); // one slip in the opening questions
    drive(c.session(LESSON), policy);
    expect(c.sent.map((e) => e.name)).toEqual(["session_started", "lesson_started", "lesson_ended", "session_ended"]);
    expect(c.all("session_started")).toEqual([{ year: "Y2", picked_by: "child", visit: "1" }]);
    expect(c.all("lesson_ended")).toMatchObject([
      { lesson: LESSON, flow: "learn", picked_by: "child", result: "learnt", last_stage_finished: "reflect", quiz_tries: 1, first_quiz_passed: true, practice_right: 4, practice_questions: 4, felt: "easy" },
    ]);
    expect(c.all("session_ended")).toEqual([{ finished: true, minutes: "under 5" }]);
  });

  it("a lesson that never clicks keeps the first quiz's score and counts both tries", () => {
    const c = child();
    drive(c.session(LESSON), alwaysWrong);
    expect(c.all("lesson_ended")).toMatchObject([{ result: "struggling", quiz_tries: 2, first_quiz_passed: false, first_quiz_right: 0 }]);
  });

  it("stopping part-way says how far the child got", () => {
    const c = child();
    const gen = c.session(LESSON);
    while (gen.next({ type: "answer", value: 0, ms: 1 }).value && c.log.all().at(-1)?.type !== "lesson_started");
    c.clock.advance(6 * 60_000);
    c.log.append({ type: "session_ended", stopped: true }, c.clock.now());
    expect(c.all("lesson_ended")).toMatchObject([{ result: "stopped", last_stage_finished: "none", quiz_tries: 0, mistakes: [] }]);
    expect(c.all("session_ended")).toEqual([{ finished: false, minutes: "5-10" }]);
  });

  it("re-checks say which one it was, and whether it was remembered", () => {
    const passed = (stage: "quiz" | "revisit"): TutorEventBody => ({ type: "stage_result", unit: LESSON, stage, outcome: "pass" });
    const c = child(passed("quiz"), passed("revisit"));
    drive(c.session(), alwaysRight);
    expect(c.all("review_answered")).toEqual([{ lesson: LESSON, recheck: "2", remembered: true, second_question: false }]);
  });

  it("the quick check is counts only", () => {
    const c = child();
    drive(c.session(undefined, "Y3"), alwaysWrong); // the stored quick check was for Year 2
    expect(c.all("quick_check_ended")).toEqual([{ year: "Y3", questions: 10, gaps: expect.any(Number), skipped: false }]);
  });

  it.each([
    [0, "0"], [1, "1"], [6, "2-6"], [29, "7-29"], [30, "30+"],
  ])("%i days since the last session is sent as %s", (days, group) => {
    const c = child();
    c.log.append({ type: "session_started" }, c.clock.now());
    c.clock.advance(days * DAY);
    c.log.append({ type: "session_started" }, c.clock.now());
    expect(c.all("session_started")[1]).toEqual({ year: "Y2", picked_by: "pip", visit: "2-3", days_since_last: group });
  });

  it("a times tables round, finished or stopped", () => {
    const c = child();
    const play = (stopAfter = Infinity) => {
      const gen = c.table({ kind: "table", table: 2 });
      let asked = 0;
      let reply: TableReply = { type: "next" };
      for (let s = gen.next(reply); !s.done; s = gen.next(reply)) {
        if (s.value.kind === "ask" && asked++ === stopAfter) return void c.log.append({ type: "tables_ended", stopped: true }, c.clock.now());
        reply = s.value.kind === "ask" ? { type: "answer", value: answerOf(s.value.question) + (asked === 1 ? 1 : 0), ms: 1 } : { type: "next" };
      }
    };
    play();
    play(1);
    const [whole, part] = c.all("tables_round_ended") as { questions: number; right_first_time: number }[];
    expect(whole).toMatchObject({ table: "2", finished: true, right_first_time: whole.questions - 1 });
    expect(part).toEqual({ table: "2", questions: 1, right_first_time: 0, finished: false });
  });

  it("never includes the name, the reward or an answer", () => {
    const c = child();
    drive(c.session(), alwaysWrong);
    drive(c.session(LESSON), alwaysRight);
    const text = JSON.stringify(c.sent);
    for (const secret of [NAME, "Narnia", "space", "response", '"ms"']) expect(text).not.toContain(secret);
  });
});

describe("the filter before the network", () => {
  const captured = (event: string, properties: Record<string, unknown>): CaptureResult => ({ uuid: "u", event, properties, $set: { name: NAME }, $set_once: { $initial_referrer: "x" } });

  it("lets through only listed events and details", () => {
    const e = captured("grown_ups_opened", { token: "t", distinct_id: "$posthog_cookieless", $cookieless_mode: true, $raw_user_agent: "UA", $host: "h", $current_url: "https://x/?a", $referrer: "r", $screen_width: 1, $timezone: "Europe/London", name: NAME, app: "other" });
    expect(onlyListed(e)).toEqual({ uuid: "u", event: "grown_ups_opened", timestamp: undefined, properties: { token: "t", distinct_id: "$posthog_cookieless", $cookieless_mode: true, $raw_user_agent: "UA", $host: "h", app: "pip" } });
    for (const other of ["$pageview", "$autocapture", "$identify", "$exception", "toString"]) expect(onlyListed(captured(other, {}))).toBeNull();
  });

  it("drops a listed detail with a value that isn't allowed", () => {
    expect(clean("setup_finished", { year: NAME, reward_set: "a trip to Narnia" })).toEqual({});
    expect(clean("lesson_started", { lesson: NAME, flow: "learn", picked_by: NAME })).toEqual({ flow: "learn" });
  });

  it("allows every lesson and every mistake the packs can report", () => {
    for (const p of Object.values(packs)) {
      const details = { lesson: p.unit, mistakes: p.misconceptions.map((m) => m.id).slice(0, 10) };
      expect(clean("lesson_ended", details)).toEqual(details);
      for (const m of p.misconceptions) expect(clean("lesson_ended", { mistakes: [m.id] })).toEqual({ mistakes: [m.id] });
    }
  });
});
