// The app's content catalog: curriculum (knowledge-point map, loaded per subject) + validated packs + a load report.
// Engine code takes these as plain data; this is the one place that wires the discovered registries together.
import { CURRICULUM_FILES, loadCurriculum } from "./curriculum";
import { loadPackFiles } from "./content";
import { findUnit, validateCurriculum } from "./core/curriculum/graph";
import { parseId } from "./core/curriculum/ids";
import type { Curriculum, UnitId } from "./core/curriculum/types";
import type { ContentPack } from "./core/content/types";
import { normalisePack, validatePack, type PackReport } from "./core/content/validate";
import { GENERATOR_DEFS } from "./core/items/registry";
import { SCENE_DEFS } from "./scenes/registry";

export interface LoadReport {
  subjects: string[];
  curriculumFiles: string[];
  allCurriculumFiles: string[];
  curriculumProblems: string[];
  curriculumWarnings: string[];
  packs: PackReport[];
  /** Pack files dropped because of problems (their units count as "no content"). */
  rejected: PackReport[];
  /** Pack files whose unit belongs to a subject that wasn't loaded: the file is in the wrong folder (not checked, not used). */
  skipped: string[];
  /** Units (knowledge points) with a valid pack. */
  taught: UnitId[];
  /** How many loaded knowledge points have no pack yet. */
  untaughtCount: number;
}

export interface Catalog {
  curriculum: Curriculum;
  packs: Record<UnitId, ContentPack>;
  report: LoadReport;
}

/** Child-facing title, school step and mastery overrides from packs, applied on top of the map. */
export function applyPackMeta(c: Curriculum, packs: Record<UnitId, ContentPack>): Curriculum {
  return {
    ...c,
    units: c.units.map((u) => {
      const m = packs[u.id]?.meta;
      return m ? { ...u, title: m.title ?? u.title, schoolStep: m.schoolStep ?? u.schoolStep, mastery: m.mastery ?? u.mastery } : u;
    }),
  };
}

/** Loading and checking options. The extra checks are for content:check (lints are off at app start-up). */
export interface CheckOptions {
  lint?: boolean;
  blockedPhrases?: string[];
  misconceptionIds?: ReadonlySet<string>;
  /** Load years up to and including this one only (default: every year). */
  upToYear?: string;
}

/**
 * Validate pack files against a curriculum. Packs for subjects outside `subjects` are skipped (not rejected),
 * so loading maths alone doesn't report English packs as broken.
 */
export function buildCatalog(files: Record<string, ContentPack>, base: Curriculum, samples?: number, subjects?: string[], check: CheckOptions = {}) {
  const reports: PackReport[] = [];
  const skipped: string[] = [];
  const packs: Record<UnitId, ContentPack> = {};
  for (const [file, raw] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    if (!raw || typeof raw !== "object") {
      reports.push({ unit: "?", file, problems: ["file has no `pack` export"], warnings: [], unbuilt: [], reps: [] });
      continue;
    }
    const subject = parseId(findUnit(base, raw.unit)?.id ?? raw.unit)?.subject;
    if (subjects && subject && !subjects.includes(subject)) {
      skipped.push(file);
      continue;
    }
    const pack = normalisePack(raw);
    const r = validatePack(pack, { curriculum: base, generators: GENERATOR_DEFS, scenes: SCENE_DEFS, samples, ...check }, file);
    const unit = findUnit(base, pack.unit)?.id;
    if (unit && packs[unit]) r.problems.push(`second pack for ${unit} (first wins)`);
    reports.push(r);
    if (!r.problems.length && unit) packs[unit] = { ...pack, unit };
  }
  const curriculum = applyPackMeta(base, packs);
  return { curriculum, packs, reports, skipped };
}

const cache = new Map<string, Promise<Catalog>>();

/**
 * Load the catalog for some subjects (default: maths only). Curriculum and pack files load lazily per
 * subject and year.
 * `samples` = items generated per item spec and band while validating packs. The app uses 0: a cheap structural
 * check (schemas, generators, params, scenes, widget specs), so it never drops a pack that content:check passed —
 * sampling (items grade their own answers, rules fire on their examples) is content:check's job.
 */
export function loadCatalog(subjects: string[] = ["MA"], samples = 0, check: CheckOptions = {}): Promise<Catalog> {
  const key = `${[...subjects].sort().join(",")}|${samples}|${check.lint ? "lint" : ""}|${check.upToYear ?? ""}`;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      const [load, packFiles] = await Promise.all([loadCurriculum(subjects, check.upToYear), loadPackFiles(subjects, check.upToYear)]);
      const built = buildCatalog(packFiles, load.curriculum, samples, subjects, check);
      const report: LoadReport = {
        subjects,
        curriculumFiles: load.files,
        allCurriculumFiles: CURRICULUM_FILES,
        curriculumProblems: [...load.problems, ...validateCurriculum(built.curriculum)],
        curriculumWarnings: load.warnings,
        packs: built.reports,
        rejected: built.reports.filter((r) => r.problems.length),
        skipped: built.skipped,
        taught: Object.keys(built.packs),
        untaughtCount: built.curriculum.units.filter((u) => !built.packs[u.id]).length,
      };
      if (import.meta.env?.DEV && typeof window !== "undefined") {
        for (const r of report.rejected) console.warn(`[content] pack ${r.file} rejected:`, r.problems);
        if (report.curriculumProblems.length) console.warn("[curriculum] problems:", report.curriculumProblems);
      }
      return { curriculum: built.curriculum, packs: built.packs, report };
    })();
    cache.set(key, p);
  }
  return p;
}
