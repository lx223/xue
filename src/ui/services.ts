// App wiring: which implementations the engine uses in the browser. Swap here, not in the engine.
import { LINES } from "../core/buddy/lines";
import type { ContentPack, ThemeId } from "../core/content/types";
import type { Curriculum, UnitId } from "../core/curriculum/types";
import { LocalStorageEventLog } from "../core/events/store";
import { rulesPicker } from "../core/planner/picker";
import { DEFAULT_YEAR, type LearnerScope } from "../core/planner/scope";
import type { Reward, SessionDeps } from "../core/session/session";
import { OffsetClock } from "../core/util/clock";
import { makeRng } from "../core/util/rng";
import { canRender } from "../widgets/registry";
import { THEMES } from "../content";
import { sessionSeed } from "./checks";
import { loadCatalog, type LoadReport } from "../catalog";
import { ALIASES } from "../curriculum";

export interface Profile {
  name: string;
  theme: ThemeId;
  reward?: Reward;
  /** School year ("R", "Y1" … "Y13"). Missing on profiles made before 2026-11-28: treated as Y2 until set. */
  year?: string;
  /** Extra subjects shown in the child flow (maths is always on). Grown-ups toggle, off by default. */
  extraSubjects?: string[];
}

const PROFILE_KEY = "tutor.profile.v1";

/** Subjects in the child flow: maths first; English/science only when the Grown-ups toggle is on. */
export const subjectsFor = (p: Profile | null) => ["MA", ...(p?.extraSubjects ?? [])];
export const scopeFor = (p: Profile): LearnerScope => ({ year: p.year ?? DEFAULT_YEAR, subjects: subjectsFor(p) });

const fresh = () => ({
  curriculum: { objectives: [], units: [] } as Curriculum,
  packs: {} as Record<UnitId, ContentPack>,
  report: undefined as unknown as LoadReport,
  // Migrates stored progress (old unit ids such as "NPV.2-u1") through the curriculum's aliases on load.
  log: new LocalStorageEventLog(ALIASES),
  clock: new OffsetClock(),
  picker: rulesPicker,
  lines: LINES,
});

// Kept on globalThis so a hot-reloaded copy of this module (dev) reuses the loaded catalog instead of an empty one.
const g = globalThis as { __pipServices?: ReturnType<typeof fresh> };
export const services = (g.__pipServices ??= fresh());

/** Load the curriculum and packs for the profile's subjects (lazy per subject) into `services`. */
export async function loadServices(p: Profile | null): Promise<void> {
  const cat = await loadCatalog(subjectsFor(p));
  services.curriculum = cat.curriculum;
  services.packs = cat.packs;
  services.report = cat.report;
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

export function sessionDeps(p: Profile): SessionDeps {
  return {
    ...services,
    rng: makeRng(sessionSeed()),
    child: { name: p.name, theme: THEMES[p.theme] },
    reward: p.reward,
    canRender,
    scope: scopeFor(p),
  };
}
