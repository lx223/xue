// The app's curriculum: knowledge-point files under ./data/<subject>/<year>.json (SPEC format), found
// automatically and loaded lazily per subject (each file is its own chunk; maths loads without English/science).
// Fill ./data with `npm run curriculum:import` (copies research/knowledge-points/*/*.json, strips the `refs` arrays).
import { loadKnowledgePoints, type KnowledgePointFile, type LoadResult } from "../core/curriculum/kp";
import aliases from "./aliases.json";

/** Subject code → data folder. */
export const SUBJECT_DIRS: Record<string, string> = { MA: "maths", EN: "english", SC: "science" };

const lazy = import.meta.glob<KnowledgePointFile>("./data/*/*.json", { import: "default" });

export const CURRICULUM_FILES = Object.keys(lazy).sort();
export const ALIASES = aliases as Record<string, string>;

const dirOf = (file: string) => file.split("/").at(-2)!;

/** Files for these subjects (all subjects when omitted). */
export function filesFor(subjects?: string[]): string[] {
  const dirs = subjects?.map((s) => SUBJECT_DIRS[s] ?? s.toLowerCase());
  return CURRICULUM_FILES.filter((f) => !dirs || dirs.includes(dirOf(f)));
}

/** Load and build the graph for these subjects. Prerequisites into unloaded subjects stay external. */
export async function loadCurriculum(subjects?: string[]): Promise<LoadResult & { files: string[] }> {
  const files = filesFor(subjects);
  const data = await Promise.all(files.map((f) => lazy[f]()));
  return { ...loadKnowledgePoints(data, ALIASES), files };
}
