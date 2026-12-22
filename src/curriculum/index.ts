// The app's curriculum: knowledge-point files under ./data/<subject>/<year>.json (SPEC format), found
// automatically and loaded lazily per subject and year (each file is its own chunk).
// Fill ./data with `npm run curriculum:import` (copies research/knowledge-points/*/*.json, strips the `refs` arrays).
import { loadKnowledgePoints, type KnowledgePointFile, type LoadResult } from "../core/curriculum/kp";
import { parseId, resolveAlias, yearFromFile, yearRank } from "../core/curriculum/ids";
import aliases from "./aliases.json";

/** Subject code → data folder. */
export const SUBJECT_DIRS: Record<string, string> = { MA: "maths", EN: "english", SC: "science", CO: "computing" };

const lazy = import.meta.glob<KnowledgePointFile>("./data/*/*.json", { import: "default" });

export const CURRICULUM_FILES = Object.keys(lazy).sort();
export const ALIASES = aliases as Record<string, string>;

const dirOf = (file: string) => file.split("/").at(-2)!;

const yearOf = (file: string) => yearFromFile(file.split("/").at(-1)!.replace(".json", ""));

/** Files for these subjects (all subjects when omitted), up to and including a school year (all years when omitted). */
export function filesFor(subjects?: string[], upToYear?: string): string[] {
  const dirs = subjects?.map((s) => SUBJECT_DIRS[s] ?? s.toLowerCase());
  return CURRICULUM_FILES.filter((f) => (!dirs || dirs.includes(dirOf(f))) && (!upToYear || yearRank(yearOf(f)) <= yearRank(upToYear)));
}

/** Load and build the graph for these subjects. Prerequisites into unloaded subjects stay external. */
export async function loadCurriculum(subjects?: string[], upToYear?: string): Promise<LoadResult & { files: string[] }> {
  const files = filesFor(subjects, upToYear);
  const data = await Promise.all(files.map((f) => lazy[f]()));
  // Leave out renames whose lesson is in a file that isn't loaded.
  const loaded = new Set(data.map((d) => `${d.subject}.${d.year}`));
  const known = Object.entries(ALIASES).filter(([old]) => {
    const now = parseId(resolveAlias(ALIASES, old));
    return !now || loaded.has(`${now.subject}.${now.year}`);
  });
  return { ...loadKnowledgePoints(data, Object.fromEntries(known)), files };
}
