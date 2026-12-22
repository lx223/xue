// Content packs, found automatically: every src/content/packs/**/*.json is a ContentPack (JSON-only for content;
// put new packs under packs/<SUBJECT>/<YEAR>/<knowledge-point id>.json, e.g. packs/MA/Y2/MA.Y2.NPV.4.k1.json).
// No list to keep in sync. Packs are validated in src/catalog.ts; invalid ones are dropped and reported, never
// crash a session. Check them with `npm run content:check`.
import type { ContentPack } from "../core/content/types";
import { yearRank } from "../core/curriculum/ids";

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

export { THEMES } from "./themes";
