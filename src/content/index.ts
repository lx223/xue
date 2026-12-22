// Content packs, found automatically: every src/content/packs/**/*.json is a ContentPack (JSON-only for content;
// put new packs under packs/<SUBJECT>/<YEAR>/<knowledge-point id>.json, e.g. packs/MA/Y2/MA.Y2.NPV.4.k1.json).
// No list to keep in sync. Packs are validated in src/catalog.ts; invalid ones are dropped and reported, never
// crash a session. Check them with `npm run content:check`.
import type { ContentPack } from "../core/content/types";

const lazyPacks = import.meta.glob<ContentPack>("./packs/**/*.json", { import: "default" });

/**
 * Every pack file found, keyed by file path (before validation). Loaded on demand, so the first screen doesn't wait
 * for megabytes of lessons on a phone; vite.config.ts bundles them into one chunk per subject and year.
 */
export async function loadPackFiles(): Promise<Record<string, ContentPack>> {
  return Object.fromEntries(await Promise.all(Object.entries(lazyPacks).map(async ([file, load]) => [file, await load()] as const)));
}

export { THEMES } from "./themes";
