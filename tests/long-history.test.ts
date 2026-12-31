// A history that no longer fits in localStorage: older events move to the archive, and none may be lost on the way.
import { type EventArchive, join } from "../src/core/events/archive";
import { archiveIfLong, EVENTS_KEY, type KeyValueStore, LocalStorageEventLog, RECENT_LIMIT } from "../src/core/events/store";
import type { TutorEvent } from "../src/core/events/types";

class Store implements KeyValueStore {
  data = new Map<string, string>();
  constructor(public room = 5_000_000) {}
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (v.length > this.room) throw new Error("full");
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

class Archive implements EventArchive {
  data = new Map<string, TutorEvent[]>();
  broken = false;
  private work<T>(what: () => T): Promise<T> {
    return this.broken ? Promise.reject(new Error("broken")) : Promise.resolve().then(what);
  }
  read = (key: string) => this.work(() => structuredClone(this.data.get(key) ?? []));
  add = (key: string, events: TutorEvent[]) => this.work(() => void this.data.set(key, structuredClone(join(this.data.get(key) ?? [], events))));
  clear = () => this.work(() => this.data.clear());
}

const event = (i: number): TutorEvent => ({ id: `e${i}`, at: i, type: "stage_result", unit: "MA.Y2.NPV.2.k1", stage: "quiz", outcome: "pass".padEnd(200, " ") });
const events = (n: number) => Array.from({ length: n }, (_, i) => event(i));
const LONG = events(4000); // over RECENT_LIMIT
const settle = () => new Promise((r) => setTimeout(r, 5));
const ids = (log: TutorEvent[]) => log.map((e) => e.id);

function setUp(before: TutorEvent[], room?: number) {
  const store = new Store();
  store.setItem(EVENTS_KEY, JSON.stringify(before));
  if (room) store.room = room;
  const archive = new Archive();
  const open = async () => {
    const log = new LocalStorageEventLog({}, EVENTS_KEY, [], store, archive);
    await log.open();
    await settle();
    return log;
  };
  return { store, archive, open, saved: () => store.getItem(EVENTS_KEY)! };
}

describe("a long history", () => {
  it("a short one stays where it is", async () => {
    const { archive, open, saved } = setUp(events(10));
    await open();
    expect(archive.data.size).toBe(0);
    expect(JSON.parse(saved())).toEqual(events(10));
  });

  it("moves to the archive, and is all there the next times Pip opens, in order", async () => {
    expect(JSON.stringify(LONG).length).toBeGreaterThan(RECENT_LIMIT);
    const { archive, open, saved } = setUp(LONG);
    const log = await open();
    expect(saved().length).toBeLessThan(100);
    expect(log.all()).toEqual(LONG);
    const added = log.append({ type: "session_started" }, 5000);
    expect(JSON.parse(saved())).toHaveLength(2); // where the rest is, and the new one
    const again = await open();
    expect(again.all()).toEqual([...LONG, added]);
    // Enough for a second move.
    for (let i = 0; i < 300; i++) again.append({ type: "flagged_for_parent", unit: "u", reason: "x".repeat(4000) }, 6000 + i);
    await settle();
    expect(saved().length).toBeLessThan(RECENT_LIMIT);
    expect([...archive.data.values()]).toHaveLength(1);
    expect(ids((await open()).all())).toEqual(ids(again.all()));
  });

  it("moves when the browser is full, and saves what didn't fit", async () => {
    const { open } = setUp(events(100), JSON.stringify(events(100)).length);
    const log = await open();
    log.append({ type: "session_started" }, 200);
    await settle();
    expect((await open()).all()).toEqual(log.all());
    expect(log.all()).toHaveLength(101);
  });

  it("stays in localStorage if the archive can't take it", async () => {
    const { archive, open, saved } = setUp(LONG);
    archive.broken = true;
    const log = await open();
    log.append({ type: "session_started" }, 5000);
    expect(JSON.parse(saved())).toEqual(log.all());
    expect(log.all()).toHaveLength(4001);
  });

  it("won't open without its older part, and loses nothing", async () => {
    const { archive, open } = setUp(LONG);
    await open();
    archive.broken = true;
    await expect(open()).rejects.toThrow("broken");
    archive.broken = false;
    expect((await open()).all()).toEqual(LONG);
  });

  it("isn't doubled if Pip closed between archiving and clearing up, or by a second tab", async () => {
    const { store, archive, open } = setUp(LONG);
    await archive.add("e0", LONG);
    expect((await open()).all()).toEqual(LONG);
    store.setItem(EVENTS_KEY, JSON.stringify([{ type: "archived", key: "e0" }, ...LONG.slice(-5), event(9999)]));
    expect(ids((await open()).all())).toEqual([...ids(LONG), "e9999"]);
  });

  it("is gone for good when progress is deleted, even part-way through a move", async () => {
    const { archive, store, open } = setUp(LONG);
    (await open()).clear();
    await settle();
    expect(archive.data.size + store.data.size).toBe(0);
    store.setItem(EVENTS_KEY, JSON.stringify(LONG));
    const log = new LocalStorageEventLog({}, EVENTS_KEY, [], store, archive);
    await log.open(); // the move has started
    log.clear();
    const next = log.append({ type: "session_started" }, 1);
    await settle();
    expect(archive.data.size).toBe(0);
    expect((await open()).all()).toEqual([next]);
  });

  it("can be pasted into the app when it is too long for localStorage", async () => {
    const { archive, store, open } = setUp([]);
    store.setItem(EVENTS_KEY, await archiveIfLong(JSON.stringify(LONG), archive));
    expect((await open()).all()).toEqual(LONG);
    archive.broken = true;
    expect(await archiveIfLong(JSON.stringify(LONG), archive)).toBe(JSON.stringify(LONG));
  });
});
