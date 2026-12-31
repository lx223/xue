// App wiring: which implementations the engine uses in the browser. Swap here, not in the engine.
import { LINES } from "../core/buddy/lines";
import type { ContentPack, ThemeId } from "../core/content/types";
import type { Curriculum, UnitId } from "../core/curriculum/types";
import { onLogEvent } from "../analytics";
import { BrowserArchive } from "../core/events/archive";
import { EVENTS_KEY, LEGACY_EVENTS_KEYS, LocalStorageEventLog, observe } from "../core/events/store";
import { rulesPicker } from "../core/planner/picker";
import { DEFAULT_YEAR, nextYear, type LearnerScope } from "../core/planner/scope";
import type { Reward } from "../core/session/session";
import { OffsetClock } from "../core/util/clock";
import type { LoadReport } from "../catalog";
import { ALIASES } from "../curriculum";
import { keepOffline } from "../offline";
import { openedAsApp } from "./install/device";
import { offeredSubjects } from "./offered";
import type { Pace } from "./voice/voices";

export interface Profile {
  name: string;
  theme: ThemeId;
  reward?: Reward;
  /** School year ("R", "Y1" … "Y13"). Missing on profiles made before 2026-11-28: treated as Y2 until set. */
  year?: string;
  /** Subjects the child learns, chosen in Grown-ups. Missing = every subject. */
  subjects?: string[];
  /** Learning time a grown-up allows each day, in minutes. 0 = no limit. Missing = not chosen yet: DEFAULT_LIMIT. */
  dailyMinutes?: number;
  /** Pip's voice, an id from voice/voices.ts. Missing = the default one. */
  voice?: string;
  /** How fast Pip speaks. Missing = normal. */
  pace?: Pace;
  /** The name respelt the way Pip should say it, when Pip gets it wrong. */
  nameSound?: string;
  /** Whether Pip shares how lessons go. Missing = yes, for a family from before sharing that hasn't seen the notice about it. */
  sharing?: boolean;
}

const PROFILE_KEY = "tutor.profile.v1";

/** Subjects in the child flow, in teaching order: all that are offered, unless a grown-up has chosen some of those. */
export function subjectsFor(p: Profile | null): string[] {
  const offered = offeredSubjects();
  const chosen = offered.filter((s) => p?.subjects?.includes(s));
  return chosen.length ? chosen : offered;
}
export const scopeFor = (p: Profile): LearnerScope => ({ year: p.year ?? DEFAULT_YEAR, subjects: subjectsFor(p) });

/** Older progress, when there is too much for localStorage. */
export const archive = new BrowserArchive();
const newLog = () => new LocalStorageEventLog(ALIASES, EVENTS_KEY, LEGACY_EVENTS_KEYS, typeof localStorage === "undefined" ? undefined : localStorage, archive);

const fresh = (saved = newLog()) => ({
  curriculum: { objectives: [], units: [] } as Curriculum,
  packs: {} as Record<UnitId, ContentPack>,
  report: undefined as unknown as LoadReport,
  // Migrates stored progress (old unit ids such as "NPV.2-u1") through the curriculum's aliases on load.
  log: observe(saved, onLogEvent),
  /** Call before showing any screen: it reads the older progress. */
  openLog: () => saved.open(),
  clock: new OffsetClock(),
  picker: rulesPicker,
  lines: LINES,
});

// Kept on globalThis so a hot-reloaded copy of this module (dev) reuses the loaded catalog instead of an empty one.
const g = globalThis as { __pipServices?: ReturnType<typeof fresh> };
export const services = (g.__pipServices ??= fresh());

/** What to load for this child. Lessons are loaded again when it changes. */
export const lessonsKey = (p: Profile | null) => (p ? [p.year ?? DEFAULT_YEAR, ...subjectsFor(p)].join(",") : "none");

let latestLoad = 0;

/**
 * Load the curriculum and packs for the profile's subjects into `services`: every year up to the one after the child's,
 * where a child who finishes their own year goes next.
 */
export async function loadServices(p: Profile | null): Promise<void> {
  const mine = ++latestLoad;
  // Imported here, not at the top: the catalog pulls in every scene and generator, which the home screen doesn't need.
  const { loadCatalog } = await import("../catalog");
  if (!p) return; // not set up yet: which lessons to download depends on the child's year
  const upToYear = nextYear(p.year ?? DEFAULT_YEAR);
  const cat = await loadCatalog(subjectsFor(p), 0, { upToYear });
  if (mine !== latestLoad) return; // the year or subjects changed meanwhile
  services.curriculum = cat.curriculum;
  services.packs = cat.packs;
  services.report = cat.report;
  void keepOffline(subjectsFor(p), upToYear); // last, so it never slows down what the child is waiting for
  if (openedAsApp()) void navigator.storage?.persist?.(); // ask the browser not to clear progress when space runs short
}

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
