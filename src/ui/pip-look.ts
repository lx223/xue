// What Pip is wearing, shared by every screen and kept on this device, and the 3D stage that draws it.
import { useSyncExternalStore } from "react";
import { bodyOf, colourOf, findDecoration, type Look, PLAIN } from "../core/pip/decorations";
import type { Stage } from "../pip3d/stage";

/** A value that components can follow. */
function shared<T>(value: T) {
  const listeners = new Set<() => void>();
  const subscribe = (f: () => void) => {
    listeners.add(f);
    return () => void listeners.delete(f);
  };
  const get = () => value;
  return {
    get,
    set(next: T) {
      value = next;
      for (const f of listeners) f();
    },
    // The third argument is for the tests, which render to a string.
    use: () => useSyncExternalStore(subscribe, get, get),
  };
}

const LOOK_KEY = "tutor.pip.v1";

/** What was saved, without anything this version doesn't know. */
export function parseLook(raw: string | null): Look {
  try {
    const saved = JSON.parse(raw ?? "null") as Look | null;
    if (!saved) return PLAIN;
    const worn = Object.entries(saved.worn ?? {}).filter(([slot, id]) => findDecoration(id)?.slot === slot);
    return { body: bodyOf(saved.body).id, colour: colourOf(saved.colour).id, worn: Object.fromEntries(worn) };
  } catch {
    return PLAIN;
  }
}

const read = () => {
  try {
    return localStorage.getItem(LOOK_KEY);
  } catch {
    return null; // storage blocked, or no browser
  }
};

const look = shared<Look>(parseLook(read()));
export const useLook = look.use;

export function setLook(next: Look) {
  look.set(next);
  try {
    localStorage.setItem(LOOK_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: kept until the page closes */
  }
}

/** undefined while it downloads; null if this browser can't draw 3D. */
const stage = shared<Stage | null | undefined>(undefined);
export const useStage = stage.use;
export const canDressUp = () => !!stage.get();

let loading: Promise<void> | undefined;
/** Download the 3D code and get it ready, once. Everything works without it, with a flat Pip. */
export const loadStage = () => (loading ??= startStage());
async function startStage() {
  try {
    const { Stage } = await import("../pip3d/stage");
    stage.set(Stage.create(matchMedia("(prefers-reduced-motion: reduce)").matches, () => stage.set(null)));
  } catch (e) {
    console.warn("Pip's 3D code didn't download", e);
    stage.set(null);
  }
}
