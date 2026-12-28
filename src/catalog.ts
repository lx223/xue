// The app's content catalog: curriculum (knowledge-point map, loaded per subject) + validated packs + a load report.
// Engine code takes these as plain data; this is the one place that wires the discovered registries together.
import { CURRICULUM_FILES, loadCurriculum } from "./curriculum";
import { loadJourneyFiles, loadPackFiles, loadStorylineFiles } from "./content";
import { findUnit, validateCurriculum } from "./core/curriculum/graph";
import { parseId } from "./core/curriculum/ids";
import type { Curriculum, UnitId } from "./core/curriculum/types";
import type { ContentPack } from "./core/content/types";
import { normalisePack, validatePack, type PackReport } from "./core/content/validate";
import { GENERATOR_DEFS } from "./core/items/registry";
import { subjectOf, withJourneys } from "./core/journeys/journeys";
import type { Journey, Storyline } from "./core/journeys/types";
import { journeyProblems, orderProblems, storylineProblems } from "./core/journeys/validate";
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
  /** Journeys and storylines dropped because of problems: their lessons are taught without one. */
  rejectedJourneys: { journey: string; problems: string[] }[];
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

/** Put the journeys without problems on the curriculum. `files`: by "<SUBJECT>.<YEAR>", each in teaching order. */
export function addJourneys(files: Record<string, Journey[]>, base: Curriculum, packs: Record<UnitId, ContentPack>, samples = 0) {
  const rejected: LoadReport["rejectedJourneys"] = [];
  const good: Journey[] = [];
  for (const [folder, journeys] of Object.entries(files)) {
    const ctx = { curriculum: base, packs, generators: GENERATOR_DEFS, samples };
    const fine = journeys.filter((j) => {
      const problems = journeyProblems(j, folder, ctx);
      if (problems.length) rejected.push({ journey: j?.id ?? folder, problems });
      return !problems.length;
    });
    const between = orderProblems(fine, base);
    for (const [journey, problems] of between) rejected.push({ journey, problems });
    good.push(...fine.filter((j) => !between.has(j.id)));
  }
  return { curriculum: good.length ? withJourneys(base, good) : base, rejected };
}

/** Put the storylines without problems on the curriculum. `files`: by school year. One with a subject that isn't loaded is left out. */
export function addStorylines(files: Record<string, Storyline[]>, base: Curriculum, packs: Record<UnitId, ContentPack>, subjects: string[], samples = 0) {
  const rejected: LoadReport["rejectedJourneys"] = [];
  const storylines: Storyline[] = [];
  const ctx = { curriculum: base, packs, generators: GENERATOR_DEFS, samples };
  for (const [year, stories] of Object.entries(files))
    for (const story of stories) {
      if (story?.lessons?.some((l) => !subjects.includes(subjectOf(l.unit)))) continue;
      const problems = storylineProblems(story, year, ctx);
      if (problems.length) rejected.push({ journey: story?.id ?? year, problems });
      else storylines.push(story);
    }
  return { curriculum: { ...base, storylines }, rejected };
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
      const [load, packFiles, journeyFiles, storylineFiles] = await Promise.all([
        loadCurriculum(subjects, check.upToYear),
        loadPackFiles(subjects, check.upToYear),
        loadJourneyFiles(subjects, check.upToYear),
        loadStorylineFiles(check.upToYear),
      ]);
      const built = buildCatalog(packFiles, load.curriculum, samples, subjects, check);
      const journeys = addJourneys(journeyFiles, built.curriculum, built.packs, samples);
      const { curriculum, rejected } = addStorylines(storylineFiles, journeys.curriculum, built.packs, subjects, samples);
      const report: LoadReport = {
        subjects,
        curriculumFiles: load.files,
        allCurriculumFiles: CURRICULUM_FILES,
        curriculumProblems: [...load.problems, ...validateCurriculum(curriculum)],
        curriculumWarnings: load.warnings,
        packs: built.reports,
        rejected: built.reports.filter((r) => r.problems.length),
        skipped: built.skipped,
        taught: Object.keys(built.packs),
        untaughtCount: curriculum.units.filter((u) => !built.packs[u.id]).length,
        rejectedJourneys: [...journeys.rejected, ...rejected],
      };
      if (import.meta.env?.DEV && typeof window !== "undefined") {
        for (const r of report.rejected) console.warn(`[content] pack ${r.file} rejected:`, r.problems);
        for (const r of report.rejectedJourneys) console.warn(`[content] journey ${r.journey} rejected:`, r.problems);
        if (report.curriculumProblems.length) console.warn("[curriculum] problems:", report.curriculumProblems);
      }
      return { curriculum, packs: built.packs, report };
    })();
    cache.set(key, p);
  }
  return p;
}
