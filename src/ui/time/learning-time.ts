// Counts learning time in the browser and keeps it on this device. The rules are in src/core/time/learning-time.ts.
import { useEffect, useSyncExternalStore } from "react";
import { ActiveTimer, addTime, allowMore, DEFAULT_LIMIT, type TimeLog, timeLeft } from "../../core/time/learning-time";
import { type Profile, services } from "../services";

const KEY = "tutor.time.v1";
const SAVE_EVERY = 5000;
const SIGNS = ["pointerdown", "pointermove", "keydown"] as const;

let memory: TimeLog = { days: {} }; // used when the browser won't store anything
const listeners = new Set<() => void>();

export function timeLog(): TimeLog {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as TimeLog;
  } catch {
    // blocked or unreadable: use what this visit has counted
  }
  return memory;
}

/** Reads the stored times again before each change, so two tabs add to the same total. */
function change(edit: (log: TimeLog) => TimeLog) {
  memory = edit(timeLog());
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // storage full or blocked: keep in memory for this visit
  }
  for (const changed of listeners) changed();
}

export function clearTimes() {
  memory = { days: {} };
  try {
    localStorage.removeItem(KEY);
  } catch {
    // blocked: there was nothing stored
  }
}

/** The daily limit in minutes, or 0 for none. */
export const limitOf = (p: Profile) => p.dailyMinutes ?? DEFAULT_LIMIT;

/** What is left of today's limit, in ms. Null when there is no limit. */
export const timeLeftToday = (p: Profile) => (limitOf(p) ? timeLeft(timeLog(), services.clock.now(), limitOf(p)) : null);

/** Check before starting something new, never part-way through: a child always finishes what they are on. */
export function isTimeUp(p: Profile) {
  save(); // up to this moment
  return timeLeftToday(p) === 0;
}

export function allowMoreToday(p: Profile, minutes: number) {
  if (limitOf(p)) change((log) => allowMore(log, services.clock.now(), limitOf(p), minutes));
}

let timer: ActiveTimer | null = null; // set while a child is learning and the page is showing
let timing = ""; // the area that time goes to

function save() {
  const ms = timer?.take(Date.now());
  if (ms) change((log) => addTime(log, services.clock.now(), timing, ms));
}

/** Say that the child is still there when they needn't touch the screen: an episode is playing, or they play an instrument. */
export const stillLearning = () => timer?.sign(Date.now());

/**
 * Count time towards `area` (a key of AREAS) while the calling component is on screen. Use it on lessons, practice and
 * games, not on menus. One component at a time.
 */
export function useLearningTime(area: string) {
  useEffect(() => {
    save(); // a session can move between subjects: what was counted so far belongs to the one before
    timing = area;
  }, [area]);
  useEffect(() => {
    const pause = () => {
      save();
      timer = null;
    };
    const showOrHide = () => {
      if (document.visibilityState === "hidden") pause();
      else timer ??= new ActiveTimer(Date.now());
    };
    showOrHide();
    const saving = setInterval(save, SAVE_EVERY);
    for (const s of SIGNS) window.addEventListener(s, stillLearning, { capture: true, passive: true });
    document.addEventListener("visibilitychange", showOrHide);
    window.addEventListener("pagehide", save);
    return () => {
      pause();
      clearInterval(saving);
      for (const s of SIGNS) window.removeEventListener(s, stillLearning, { capture: true });
      document.removeEventListener("visibilitychange", showOrHide);
      window.removeEventListener("pagehide", save);
    };
  }, []);
}

/** What is left of today's limit, kept up to date while a screen is left open: a new day starts with a full one. */
export const useTimeLeft = (p: Profile): number | null => useSyncExternalStore(subscribe, () => timeLeftToday(p));

function subscribe(changed: () => void) {
  listeners.add(changed);
  const every = setInterval(changed, 60_000);
  document.addEventListener("visibilitychange", changed);
  return () => {
    listeners.delete(changed);
    clearInterval(every);
    document.removeEventListener("visibilitychange", changed);
  };
}
