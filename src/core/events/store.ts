import { type EventArchive, join } from "./archive";
import { migrateEvents } from "./migrate";
import type { TutorEvent, TutorEventBody } from "./types";

export interface EventLog {
  append(body: TutorEventBody, at: number): TutorEvent;
  all(): TutorEvent[];
  clear(): void;
}

let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export class MemoryEventLog implements EventLog {
  private events: TutorEvent[] = [];
  constructor(initial: TutorEvent[] = []) {
    this.events = [...initial];
  }
  append(body: TutorEventBody, at: number): TutorEvent {
    const e = { ...body, id: newId(), at } as TutorEvent;
    this.events.push(e);
    return e;
  }
  all() {
    return [...this.events];
  }
  clear() {
    this.events = [];
  }
}

/** The same log, telling `seen` about each new event and what was in the log before it. */
export function observe(log: EventLog, seen: (e: TutorEvent, before: TutorEvent[]) => void): EventLog {
  return {
    append(body, at) {
      const before = log.all();
      const e = log.append(body, at);
      seen(e, before);
      return e;
    },
    all: () => log.all(),
    clear: () => log.clear(),
  };
}

export const EVENTS_KEY = "tutor.events.v2";
export const LEGACY_EVENTS_KEYS = ["tutor.events.v1"];

/** Minimal storage interface so migration can be tested without a browser. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** When what is in localStorage gets this long (characters), it moves to the archive. About two months of daily lessons. */
export const RECENT_LIMIT = 1_000_000;

/**
 * The first entry in localStorage when older events are in the archive, and the key they are under there. It is saved
 * together with the recent events, so that one can't be there without the other.
 */
interface ArchivedMark {
  type: "archived";
  key: string;
}
const isMark = (e: TutorEvent | ArchivedMark | undefined): e is ArchivedMark => e?.type === "archived";
const asText = (key: string | undefined, recent: TutorEvent[]) => JSON.stringify(key === undefined ? recent : [{ type: "archived", key } satisfies ArchivedMark, ...recent]);

/** A long history as text, moved to the archive if it can be. Returns the text to save in localStorage. */
export async function archiveIfLong(text: string, archive: EventArchive): Promise<string> {
  if (text.length <= RECENT_LIMIT) return text;
  try {
    const events = JSON.parse(text) as TutorEvent[];
    await archive.add(events[0].id, events);
    return asText(events[0].id, []);
  } catch {
    return text; // it may still fit
  }
}

/**
 * Browser persistence. Append-only list in localStorage; fine for one child on one device.
 * On first load it copies the v1 log (old unit ids like "NPV.2-u1") into v2 with ids migrated through
 * the curriculum aliases. v1 is left untouched as a backup. Aliases are re-applied on every load,
 * so later renames in the knowledge-point map carry progress forward too.
 *
 * New events are saved in localStorage, at once. When that gets long (or full), everything moves to the archive, and
 * leaves localStorage only once it is safely there. Call `open` before using the log: it brings back what was archived.
 */
export class LocalStorageEventLog implements EventLog {
  private cache: TutorEvent[];
  private archiveKey: string | undefined; // set when some events are in the archive
  private archived = 0; // how many, from the start of `cache`
  private moving = false;
  private cantMove = false; // the archive failed: try again next time Pip opens
  readonly migrated: number;
  constructor(
    private aliases: Record<string, string> = {},
    private key = EVENTS_KEY,
    private legacyKeys = LEGACY_EVENTS_KEYS,
    private store: KeyValueStore | undefined = typeof localStorage === "undefined" ? undefined : localStorage,
    private archive?: EventArchive,
  ) {
    const { events, changed } = this.load();
    this.cache = events;
    this.migrated = changed;
  }
  /** Fails if older events can't be read. Nothing is lost then: they are still in the archive. */
  async open(): Promise<void> {
    if (this.archive && this.archiveKey !== undefined) {
      const old = await this.archive.read(this.archiveKey);
      this.cache = migrateEvents(join(old, this.cache), this.aliases).events;
      this.archived = old.length;
    }
    if (asText(this.archiveKey, this.recent()).length > RECENT_LIMIT) void this.makeRoom();
  }
  private recent() {
    return this.cache.slice(this.archived);
  }
  private read(key: string): TutorEvent[] | undefined {
    try {
      const raw = this.store?.getItem(key);
      if (!raw) return undefined;
      const [first, ...rest] = JSON.parse(raw) as (TutorEvent | ArchivedMark)[];
      if (first === undefined) return [];
      if (!isMark(first)) return [first, ...rest] as TutorEvent[];
      this.archiveKey = first.key;
      return rest as TutorEvent[];
    } catch {
      return undefined;
    }
  }
  private load(): { events: TutorEvent[]; changed: number } {
    let events = this.read(this.key);
    let fromLegacy = false;
    if (!events) {
      for (const k of this.legacyKeys) {
        events = this.read(k);
        if (events) {
          fromLegacy = true;
          break;
        }
      }
    }
    if (!events) return { events: [], changed: 0 };
    const res = migrateEvents(events, this.aliases);
    if (res.changed || fromLegacy) this.save(res.events);
    return res;
  }
  /** True if it was saved and is still short. */
  private save(recent: TutorEvent[]): boolean {
    const text = asText(this.archiveKey, recent);
    try {
      this.store?.setItem(this.key, text);
      return text.length <= RECENT_LIMIT;
    } catch {
      return false; // storage full or blocked: keep in memory for this session, unless the archive can take it
    }
  }
  private async makeRoom(): Promise<void> {
    if (!this.archive || this.moving || this.cantMove || !this.cache.length) return;
    this.moving = true;
    const first = this.cache[0];
    const key = this.archiveKey ?? first.id;
    const upTo = this.cache.length; // the child may carry on meanwhile
    try {
      await this.archive.add(key, this.recent());
      if (this.cache[0] !== first) return await this.archive.clear(); // progress was deleted meanwhile
      this.archiveKey = key;
      this.archived = upTo;
      this.save(this.recent());
    } catch {
      this.cantMove = true;
    } finally {
      this.moving = false;
    }
  }
  append(body: TutorEventBody, at: number): TutorEvent {
    const e = { ...body, id: newId(), at } as TutorEvent;
    this.cache.push(e);
    if (!this.save(this.recent())) void this.makeRoom();
    return e;
  }
  all() {
    return [...this.cache];
  }
  /** Clears the current log. Legacy logs are cleared too, so they can't be re-imported. */
  clear() {
    this.cache = [];
    this.archived = 0;
    this.archiveKey = undefined;
    this.archive?.clear().catch(() => {}); // if it fails, nothing points at those events any more
    try {
      this.store?.removeItem(this.key);
      for (const k of this.legacyKeys) this.store?.removeItem(k);
    } catch {
      /* ignore */
    }
  }
}
