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

/**
 * Browser persistence. Append-only list in localStorage; fine for one child on one device.
 * On first load it copies the v1 log (old unit ids like "NPV.2-u1") into v2 with ids migrated through
 * the curriculum aliases. v1 is left untouched as a backup. Aliases are re-applied on every load,
 * so later renames in the knowledge-point map carry progress forward too.
 */
export class LocalStorageEventLog implements EventLog {
  private cache: TutorEvent[];
  readonly migrated: number;
  constructor(
    private aliases: Record<string, string> = {},
    private key = EVENTS_KEY,
    private legacyKeys = LEGACY_EVENTS_KEYS,
    private store: KeyValueStore | undefined = typeof localStorage === "undefined" ? undefined : localStorage,
  ) {
    const { events, changed } = this.load();
    this.cache = events;
    this.migrated = changed;
  }
  private read(key: string): TutorEvent[] | undefined {
    try {
      const raw = this.store?.getItem(key);
      return raw ? (JSON.parse(raw) as TutorEvent[]) : undefined;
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
  private save(events: TutorEvent[]) {
    try {
      this.store?.setItem(this.key, JSON.stringify(events));
    } catch {
      // storage full or blocked: keep in memory for this session
    }
  }
  append(body: TutorEventBody, at: number): TutorEvent {
    const e = { ...body, id: newId(), at } as TutorEvent;
    this.cache.push(e);
    this.save(this.cache);
    return e;
  }
  all() {
    return [...this.cache];
  }
  /** Clears the current log. Legacy logs are cleared too, so they can't be re-imported. */
  clear() {
    this.cache = [];
    try {
      this.store?.removeItem(this.key);
      for (const k of this.legacyKeys) this.store?.removeItem(k);
    } catch {
      /* ignore */
    }
  }
}
