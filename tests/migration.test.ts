import { loadCatalog } from "../src/catalog";
import { migrateEvents } from "../src/core/events/migrate";
import { EVENTS_KEY, LocalStorageEventLog, type KeyValueStore } from "../src/core/events/store";
import type { TutorEvent } from "../src/core/events/types";
import { computeMastery, knownNow } from "../src/core/learner/mastery";
import { wardrobe } from "../src/core/pip/wardrobe";
import aliases from "../src/curriculum/aliases.json";

const { curriculum: CURRICULUM } = await loadCatalog(["MA"]);

class FakeStore implements KeyValueStore {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

// A v0.1 log as it sits in a child's browser today: old unit ids and old rep tags.
const V1_LOG: TutorEvent[] = [
  { id: "a", at: 1000, type: "session_started" },
  { id: "b", at: 1100, type: "item_answered", unit: "NPV.2-u1", stage: "check", itemKind: "bundle_count", rep: "base10" as never, correct: true, attempt: 1, hinted: false, ms: 900, response: { tens: 3, ones: 4 } },
  { id: "c", at: 1200, type: "stage_result", unit: "NPV.2-u1", stage: "check", outcome: "known", correct: 3, total: 3 },
  { id: "d", at: 1300, type: "stage_result", unit: "NPV.2-u2", stage: "teach", outcome: "done" },
  { id: "e", at: 1400, type: "flagged_for_parent", unit: "NPV.2-u2", reason: "failed quiz twice" },
  { id: "f", at: 1500, type: "session_ended" },
];

describe("event-log migration", () => {
  it("rewrites old unit ids and rep tags, and is idempotent", () => {
    const { events, changed } = migrateEvents(V1_LOG, aliases);
    expect(changed).toBe(4);
    expect(events.filter((e) => "unit" in e).map((e) => (e as { unit: string }).unit)).toEqual([
      "MA.Y2.NPV.2.k1",
      "MA.Y2.NPV.2.k1",
      "MA.Y2.NPV.2.k2",
      "MA.Y2.NPV.2.k2",
    ]);
    expect(events[1]).toMatchObject({ rep: "base-10" });
    expect(migrateEvents(events, aliases).changed).toBe(0);
  });

  it("a child's progress survives: v1 log in localStorage → v2 with the same mastery; v1 kept as backup", () => {
    const store = new FakeStore();
    store.setItem("tutor.events.v1", JSON.stringify(V1_LOG));
    const log = new LocalStorageEventLog(aliases, EVENTS_KEY, ["tutor.events.v1"], store);
    expect(log.migrated).toBe(4);
    expect(JSON.parse(store.getItem(EVENTS_KEY)!)).toHaveLength(V1_LOG.length);
    expect(store.getItem("tutor.events.v1")).toBe(JSON.stringify(V1_LOG));
    const m = computeMastery(log.all(), CURRICULUM);
    expect(m.get("MA.Y2.NPV.2.k1")!.state).toBe("secure");
    expect(m.get("MA.Y2.NPV.2.k2")!.state).toBe("learning");

    // Re-opening uses v2 and doesn't re-import v1 (new events aren't lost).
    log.append({ type: "session_started" }, 2000);
    const again = new LocalStorageEventLog(aliases, EVENTS_KEY, ["tutor.events.v1"], store);
    expect(again.all()).toHaveLength(V1_LOG.length + 1);
    expect(again.migrated).toBe(0);
  });

  it("mastery also reads un-migrated ids through curriculum aliases", () => {
    const m = computeMastery(V1_LOG, CURRICULUM);
    expect(m.get("MA.Y2.NPV.2.k1")!.state).toBe("secure");
  });
});

// "MA.Y3.AS.2.k1" was joined into "MA.Y3.AS.2.k3" (column addition, with and without an exchange).
describe("a child who learnt lessons that are now one", () => {
  const JOINED = "MA.Y3.AS.2.k3";
  const FOLDED = "MA.Y3.AS.2.k1";
  const DAY_1 = Date.UTC(2026, 11, 1);
  const result = (unit: string, stage: "quiz" | "check" | "revisit", outcome: string, at = DAY_1): TutorEvent => ({ id: `${unit}-${stage}-${at}`, at, type: "stage_result", unit, stage, outcome });
  const now = (...log: TutorEvent[]) => {
    const { events } = migrateEvents(log, aliases);
    return { events, state: computeMastery(events, CURRICULUM).get(JOINED)!.state, known: knownNow(events, CURRICULUM), choices: wardrobe(events).choices };
  };

  it("knows the joined lesson, whichever of the two they learnt", () => {
    expect(now(result(FOLDED, "quiz", "pass"))).toMatchObject({ state: "secure", known: 1, choices: 2 });
    expect(now(result(JOINED, "quiz", "pass"))).toMatchObject({ state: "secure", known: 1, choices: 2 });
  });

  it("keeps both towards the reward and Pip's decorations", () => {
    const both = [result(FOLDED, "quiz", "pass"), result(JOINED, "check", "known", DAY_1 + 1)];
    const joined = now(...both);
    expect(joined).toMatchObject({ state: "secure", known: 2, choices: 3 });
    expect(migrateEvents(joined.events, aliases)).toEqual({ events: joined.events, changed: 0 });
  });

  it("keeps their re-checks, passed or not", () => {
    const passed = now(result(FOLDED, "quiz", "pass"), result(FOLDED, "revisit", "pass", DAY_1 + 1));
    expect(passed.state).toBe("learnt");
    const forgot = now(result(FOLDED, "quiz", "pass"), result(FOLDED, "revisit", "fail", DAY_1 + 1));
    expect(forgot).toMatchObject({ state: "needs_review", known: 0, choices: 2 });
  });
});
