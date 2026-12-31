// Where a long history goes: localStorage holds about 5 million characters, which a child fills in about 320 days of learning.
// IndexedDB has far more room, but answers later, so only the older events are kept there (see LocalStorageEventLog).
import type { TutorEvent } from "./types";

/** Old events, kept under the id of the child's first event, so what is left of a deleted history is never read again. */
export interface EventArchive {
  read(key: string): Promise<TutorEvent[]>;
  /** Adds the events that aren't there yet. Done only once they are safely on the disk. */
  add(key: string, events: TutorEvent[]): Promise<void>;
  clear(): Promise<void>;
}

/** Both lists, with each event once. The first list stays as it is, at the front. */
export function join(older: TutorEvent[], newer: TutorEvent[]): TutorEvent[] {
  const have = new Set(older.map((e) => e.id));
  return [...older, ...newer.filter((e) => !have.has(e.id))];
}

const STORE = "events";
const PATIENCE = 5000; // Safari has sometimes never answered: better to say so than to wait for ever

export class BrowserArchive implements EventArchive {
  constructor(private name = "tutor.history") {}

  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const asked = indexedDB.open(this.name, 1);
      const late = setTimeout(() => reject(new Error("The browser's database didn't answer")), PATIENCE);
      asked.onupgradeneeded = () => asked.result.createObjectStore(STORE);
      asked.onsuccess = () => {
        clearTimeout(late);
        resolve(asked.result);
      };
      asked.onerror = () => {
        clearTimeout(late);
        reject(asked.error ?? new Error("The browser's database didn't open"));
      };
    });
  }

  /** Runs `work` in one transaction, which other tabs wait for. Resolves when all of it is saved. */
  private async run(mode: IDBTransactionMode, work: (store: IDBObjectStore) => void): Promise<void> {
    const db = await this.open();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, mode, { durability: "strict" });
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error ?? new Error("The browser's database stopped"));
        work(tx.objectStore(STORE));
      });
    } finally {
      db.close();
    }
  }

  async read(key: string) {
    let found: TutorEvent[] = [];
    await this.run("readonly", (store) => {
      const got = store.get(key);
      got.onsuccess = () => (found = (got.result as TutorEvent[] | undefined) ?? []);
    });
    return found;
  }

  add(key: string, events: TutorEvent[]) {
    return this.run("readwrite", (store) => {
      const got = store.get(key);
      got.onsuccess = () => store.put(join((got.result as TutorEvent[] | undefined) ?? [], events), key);
    });
  }

  clear() {
    return this.run("readwrite", (store) => store.clear());
  }
}
