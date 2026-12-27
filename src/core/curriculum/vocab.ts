// Interaction and representation vocabularies from research/knowledge-points/SPEC.md.
// tests/curriculum.test.ts checks these lists still match the SPEC, so they can't drift silently.

export const INTERACTIONS = [
  "number-entry", "text-entry", "single-choice", "multi-choice", "true-false", "drag-order", "drag-sort",
  "match-pairs", "fill-blanks", "number-line-place", "number-line-read", "clock-read", "clock-set", "coin-select",
  "money-entry", "shade-fraction", "array-build", "base-10-build", "bar-model", "shape-pick", "shape-draw",
  "measure-read", "plot-point", "graph-read", "graph-draw", "table-fill", "chart-read", "chart-build", "tally",
  "label-diagram", "highlight-text", "sentence-build", "word-build", "audio-choice", "equation-entry", "algebra-entry",
  "place-objects", "bundle-tens", "tens-ones", "exact-entry", "touch-count", "written-method",
  "code-read", "code-build", "text-editor", "circuit-build", "magnet-lab", "light-lab", "spreadsheet", "database", "file-desk", "typing", "photo-editor", "stop-motion", "sound-editor", "shape-drawing", "website", "punctuate", "word-swap", "pegboard", "lucky-dip", "shape-moves", "balance-scale", "sentence-train", "pretend-screen", "network-build", "search-engine", "video-editor", "photo-tricks", "material-lab", "test-bench", "sorting-game", "food-web", "who-survives", "living-lab", "word-machine", "word-cut", "word-squash", "clue-hunt", "on-stage", "conversation", "word-homes", "cut-stick", "spell-shop", "side-by-side", "space-lab", "fold-and-cut", "hide-and-seek", "pattern-maker", "time-machine", "true-size", "number-machine", "pack-it", "try-device", "guess-number", "moon-orbit",
  "solid-count", "net-fold", "net-build", "cube-fill",
] as const;

export const REPRESENTATIONS = [
  "objects", "base-10", "place-value-chart", "ten-frame", "number-line", "part-whole", "bar-model", "array", "clock",
  "coins", "fraction-shape", "fraction-wall", "pictogram", "tally-chart", "block-diagram", "bar-chart", "line-graph",
  "pie-chart", "table", "venn", "carroll", "grid", "coordinates", "shape-2d", "shape-3d", "ruler", "scale",
  "thermometer", "jug", "symbols", "text-passage", "picture", "diagram", "audio", "dot-plot", "stem-and-leaf", "sentence",
  "word-card", "dictionary-entry", "box-plot", "normal-curve", "code-blocks", "screen",
] as const;

export type Interaction = (typeof INTERACTIONS)[number] | `other:${string}`;
export type Representation = (typeof REPRESENTATIONS)[number] | `other:${string}`;

const interactionSet = new Set<string>(INTERACTIONS);
const representationSet = new Set<string>(REPRESENTATIONS);
const isOther = (s: string) => /^other:[a-z0-9-]+$/.test(s);

export const isInteraction = (s: string): s is Interaction => interactionSet.has(s) || isOther(s);
export const isRepresentation = (s: string): s is Representation => representationSet.has(s) || isOther(s);

/** SPEC: "other:" + a plain vocabulary name is accepted and means the plain name ("other:bundle-tens" → "bundle-tens"). */
export const plainInteraction = (s: string) => (s.startsWith("other:") && interactionSet.has(s.slice(6)) ? s.slice(6) : s);
export const plainRepresentation = (s: string) => (s.startsWith("other:") && representationSet.has(s.slice(6)) ? s.slice(6) : s);

/** Old app rep tags (events logged before 2026-11-28) → SPEC vocabulary. */
export const LEGACY_REPS: Record<string, Representation> = {
  base10: "base-10",
  ten_frame: "ten-frame",
  number_line: "number-line",
  part_whole: "part-whole",
  bar_model: "bar-model",
  place_value_chart: "place-value-chart",
  array: "array",
  clock: "clock",
  coins: "coins",
  fraction_shape: "fraction-shape",
  pictogram: "pictogram",
  symbolic: "symbols",
};
