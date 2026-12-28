// Content packs, found automatically: every src/content/packs/**/*.json is a ContentPack (JSON-only for content;
// put new packs under packs/<SUBJECT>/<YEAR>/<knowledge-point id>.json, e.g. packs/MA/Y2/MA.Y2.NPV.4.k1.json).
// No list to keep in sync. Packs are validated in src/catalog.ts; invalid ones are dropped and reported, never
// crash a session. Check them with `npm run content:check`.
import type { ContentPack } from "../core/content/types";
import { yearRank } from "../core/curriculum/ids";
import type { Journey, Storyline } from "../core/journeys/types";

const lazyPacks = import.meta.glob<ContentPack>("./packs/**/*.json", { import: "default" });

/** Subject and year from a pack's folder: packs/EN/Y2/… (packs/npv2 holds the original six, Year 2 maths). */
function folderOf(file: string): { subject: string; year: string } {
  const [, subject, year] = /packs\/([A-Z]{2})\/([^/]+)\//.exec(file) ?? [];
  return subject ? { subject, year } : { subject: "MA", year: "Y2" };
}

/**
 * Pack files keyed by file path (before validation), for these subjects and up to and including a school year (all of
 * them when omitted). Loaded on demand, so a phone doesn't download megabytes of lessons its child won't meet;
 * vite.config.ts bundles them into one chunk per subject and year.
 */
export async function loadPackFiles(subjects?: string[], upToYear?: string): Promise<Record<string, ContentPack>> {
  const wanted = Object.entries(lazyPacks).filter(([file]) => {
    const { subject, year } = folderOf(file);
    return (!subjects || subjects.includes(subject)) && (!upToYear || yearRank(year) <= yearRank(upToYear));
  });
  return Object.fromEntries(await Promise.all(wanted.map(async ([file, load]) => [file, await load()] as const)));
}

const lazyJourneys = import.meta.glob<Journey[]>("./journeys/*/*.json", { import: "default" });

/** Journeys by "<SUBJECT>.<YEAR>" (journeys/MA/Y2.json → "MA.Y2"), before validation, for the same subjects and years as the packs. */
export async function loadJourneyFiles(subjects?: string[], upToYear?: string): Promise<Record<string, Journey[]>> {
  const wanted = Object.entries(lazyJourneys).flatMap(([file, load]) => {
    const [, subject, year] = /journeys\/([A-Z]{2})\/([^/]+)\.json$/.exec(file)!;
    return (!subjects || subjects.includes(subject)) && (!upToYear || yearRank(year) <= yearRank(upToYear)) ? [{ folder: `${subject}.${year}`, load }] : [];
  });
  return Object.fromEntries(await Promise.all(wanted.map(async ({ folder, load }) => [folder, await load()] as const)));
}

const lazyStorylines = import.meta.glob<Storyline[]>("./storylines/*.json", { import: "default" });

/** Storylines by school year (storylines/Y2.json → "Y2"), before validation. */
export async function loadStorylineFiles(upToYear?: string): Promise<Record<string, Storyline[]>> {
  const wanted = Object.entries(lazyStorylines).flatMap(([file, load]) => {
    const [, year] = /storylines\/([^/]+)\.json$/.exec(file)!;
    return !upToYear || yearRank(year) <= yearRank(upToYear) ? [{ year, load }] : [];
  });
  return Object.fromEntries(await Promise.all(wanted.map(async ({ year, load }) => [year, await load()] as const)));
}

export { THEMES } from "./themes";
