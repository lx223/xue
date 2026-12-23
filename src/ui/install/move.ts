// Moving a child's name, settings and progress from the browser to the installed app, by copy and paste (see startsEmpty).
import type { KeyValueStore } from "../../core/events/store";

const OURS = "tutor."; // everything Pip saves has a name that starts with this
const PROFILE = "tutor.profile.v1";
const KIND = "pip-progress";

export type Saved = Record<string, string>;

/** Everything Pip has saved, as text to copy. */
export function pack(store: Record<string, string>): string {
  return JSON.stringify({ kind: KIND, saved: Object.fromEntries(Object.entries(store).filter(([key]) => key.startsWith(OURS))) });
}

/** What was copied, or undefined if this text is something else. */
export function unpack(text: string): Saved | undefined {
  try {
    const { kind, saved } = JSON.parse(text) as { kind?: unknown; saved?: Record<string, unknown> };
    if (kind !== KIND || !saved || !Object.entries(saved).every(([k, v]) => k.startsWith(OURS) && typeof v === "string")) return undefined;
    const profile = JSON.parse(String(saved[PROFILE])) as { name?: unknown } | null;
    return typeof profile?.name === "string" ? (saved as Saved) : undefined;
  } catch {
    return undefined;
  }
}

/** Save it here. All or nothing: half a history would look like a child who forgot things. */
export function putBack(saved: Saved, store: KeyValueStore): boolean {
  const before = Object.keys(saved).map((key) => [key, store.getItem(key)] as const);
  try {
    for (const [key, value] of Object.entries(saved)) store.setItem(key, value);
    return true;
  } catch {
    for (const [key, value] of before) {
      if (value === null) store.removeItem(key);
      else store.setItem(key, value);
    }
    return false;
  }
}
