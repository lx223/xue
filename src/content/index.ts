// Content packs, found automatically: every src/content/packs/**/*.json is a ContentPack (JSON-only for content;
// put new packs under packs/<SUBJECT>/<YEAR>/<knowledge-point id>.json, e.g. packs/MA/Y2/MA.Y2.NPV.4.k1.json).
// No list to keep in sync. Packs are validated in src/catalog.ts; invalid ones are dropped and reported, never
// crash a session. Check them with `npm run content:check`.
import type { ContentPack } from "../core/content/types";

const jsonPacks = import.meta.glob<ContentPack>("./packs/**/*.json", { eager: true, import: "default" });

/** Every pack file found, keyed by file path (before validation). */
export const PACK_FILES: Record<string, ContentPack> = jsonPacks;

export { THEMES } from "./themes";
