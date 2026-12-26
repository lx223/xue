// Runtime schema for every Visual kind (see the Visual union in ./types.ts and src/visuals/).
// A visual is valid here exactly when VisualView can draw it.
import { LENGTH_OBJECTS, MEASURE_UNITS } from "./measure-units";
import { MathError, parseExpression } from "../grader/algebra";
import { INPUTS_SCHEMA, PROGRAM_SCHEMA, WORLD_SCHEMA } from "../code/schema";
import { check, s, type Schema } from "../schema";
import { SOLID_NAMES } from "../solids/solids";
import { ICON_NAMES } from "./icon-names";
import { COLOUR_NAMES, PICTURE_NAMES } from "./picture-names";
import { lineObject, lineValue } from "./line-values";
import { WRITTEN_METHODS, writtenProblems } from "../items/written";

const place = s.opt(s.str(["hundreds", "tens", "ones"]));
const count = (max = 999) => s.int(0, max);
const optText = () => s.opt(s.str());

/** Lazily refers to VISUAL_SCHEMA itself (rows of visuals, options with pictures). */
export const visualRef: Schema = s.custom("visual", (v, p) => check(VISUAL_SCHEMA, v, p));

export const CLOCK_FACE_PROPS = {
  style: s.opt(s.str(["analogue", "digital", "both"])),
  hour24: s.opt(s.bool()),
  ampm: s.opt(s.bool()),
  numerals: s.opt(s.str(["arabic", "roman", "none"])),
  ticks: s.opt(s.str(["minutes", "fives", "none"])),
};

export const UK_COINS = [1, 2, 5, 10, 20, 50, 100, 200] as const;
export const UK_NOTES = [500, 1000, 2000, 5000] as const;
const money = s.custom("a UK coin or note in pence (1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000)", (v, p) =>
  typeof v === "number" && ([...UK_COINS, ...UK_NOTES] as number[]).includes(v) ? [] : [`${p}: ${JSON.stringify(v)} is not a UK coin or note in pence`],
);
export const COIN_SCHEMA = money;

const gauge = (kind: string) =>
  s.obj({
    kind: s.lit(kind),
    min: s.opt(s.num()),
    max: s.num(),
    major: s.opt(s.num({ min: 0 })),
    minor: s.opt(s.num({ min: 0 })),
    value: s.opt(s.num()),
    start: s.opt(s.num()),
    unit: optText(),
    numbers: s.opt(s.bool()),
  });

const chartProps = {
  categories: s.arr(s.text(), 1, 24),
  values: s.opt(s.arr(s.num(), 1, 24)),
  series: s.opt(s.arr(s.obj({ name: s.text(), values: s.arr(s.num(), 1, 24) }), 1, 6)),
  title: optText(),
  xLabel: optText(),
  yLabel: optText(),
  max: s.opt(s.num()),
  step: s.opt(s.num({ min: 0 })),
};
const chart = (kind: string, extra: Record<string, Schema> = {}) => s.obj({ kind: s.lit(kind), ...chartProps, ...extra });

const xy = s.obj({ x: s.num(), y: s.num() });
/** A function of x for a plot, checked by parsing it as algebra-entry would. */
const fnOfX = s.custom('a function of x, e.g. "x^2 - 3x + 2"', (v, p) => {
  if (typeof v !== "string" || !v.trim()) return [`${p}: expected a function of x`];
  try {
    parseExpression(v, ["x"]);
    return [];
  } catch (e) {
    return [`${p}: can't read ${JSON.stringify(v)}: ${e instanceof MathError ? e.message : String(e)}`];
  }
});
const angleMode = s.opt(s.str(["deg", "rad"]));
const gridTone = s.opt(s.str(["a", "b", "c"]));
export const GRID_PROPS = {
  x: s.tuple(s.num(), s.num()),
  y: s.tuple(s.num(), s.num()),
  step: s.opt(s.num({ min: 0 })),
  labelEvery: s.opt(s.num({ min: 0 })),
  axes: s.opt(s.bool()),
  dots: s.opt(s.bool()),
  xLabel: optText(),
  yLabel: optText(),
  points: s.opt(s.arr(s.obj({ x: s.num(), y: s.num(), label: optText() }))),
  lines: s.opt(s.arr(s.obj({ from: xy, to: xy, dashed: s.opt(s.bool()), extend: s.opt(s.bool()), label: optText(), arrow: s.opt(s.bool()) }))),
  polygons: s.opt(
    s.arr(s.obj({ points: s.arr(xy, 2), label: optText(), closed: s.opt(s.bool()), tone: s.opt(s.str(["a", "b", "c"])) })),
  ),
  fit: s.opt(s.bool()),
  yStep: s.opt(s.num({ min: 0 })),
  yLabelEvery: s.opt(s.num({ min: 0 })),
  curves: s.opt(
    s.arr(s.obj({ fn: fnOfX, domain: s.opt(s.tuple(s.num(), s.num())), dashed: s.opt(s.bool()), label: optText(), tone: gridTone, angle: angleMode }), 0, 6),
  ),
  asymptotes: s.opt(s.arr(s.obj({ x: s.opt(s.num()), y: s.opt(s.num()) }), 0, 6)),
  shade: s.opt(s.arr(s.obj({ fn: fnOfX, fn2: s.opt(fnOfX), from: s.num(), to: s.num(), tone: gridTone, angle: angleMode }), 0, 4)),
  strips: s.opt(
    s.arr(s.obj({ fn: fnOfX, from: s.num(), to: s.num(), n: s.int(1, 50), rule: s.opt(s.str(["left", "right", "mid", "trapezium"])), angle: angleMode }), 0, 2),
  ),
  circles: s.opt(s.arr(s.obj({ centre: xy, r: s.num({ min: 0 }), dashed: s.opt(s.bool()), label: optText() }), 0, 6)),
};
export const GRID_SCHEMA = s.obj(GRID_PROPS);

export const SHAPE_NAMES = [
  "circle", "semicircle", "oval", "triangle", "right-triangle", "isosceles-triangle", "scalene-triangle", "square",
  "rectangle", "rhombus", "parallelogram", "trapezium", "kite", "pentagon", "hexagon", "heptagon", "octagon", "decagon",
  "star", "heart", "cross", "arrow",
  "cube", "cuboid", "sphere", "cylinder", "cone", "square-pyramid", "triangular-pyramid", "triangular-prism",
  "hexagonal-prism", "hemisphere",
] as const;

const colour = s.opt(s.custom("a colour (#rgb, #rrggbb or a CSS name)", (v, p) =>
  typeof v === "string" && /^(#[0-9a-f]{3}|#[0-9a-f]{6}|[a-z]{3,20}|none)$/i.test(v) ? [] : [`${p}: not a colour: ${JSON.stringify(v)}`],
));
const iconName = s.str(ICON_NAMES);
export const DIAGRAM_ELEMENT = s.tagged("el", {
  rect: s.obj({ el: s.lit("rect"), x: s.num(), y: s.num(), w: s.num(), h: s.num(), r: s.opt(s.num()), fill: colour, stroke: colour }),
  circle: s.obj({ el: s.lit("circle"), x: s.num(), y: s.num(), r: s.num({ min: 0 }), fill: colour, stroke: colour }),
  ellipse: s.obj({ el: s.lit("ellipse"), x: s.num(), y: s.num(), rx: s.num({ min: 0 }), ry: s.num({ min: 0 }), fill: colour, stroke: colour }),
  line: s.obj({ el: s.lit("line"), x1: s.num(), y1: s.num(), x2: s.num(), y2: s.num(), stroke: colour, arrow: s.opt(s.bool()), dashed: s.opt(s.bool()), width: s.opt(s.num({ min: 0.5, max: 60 })) }),
  icon: s.obj({ el: s.lit("icon"), icon: iconName, x: s.num(), y: s.num(), size: s.num({ min: 1 }), flip: s.opt(s.bool()), rotate: s.opt(s.num()) }),
  path: s.obj({
    el: s.lit("path"),
    d: s.custom("SVG path data", (v, p) => (typeof v === "string" && /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/.test(v) ? [] : [`${p}: not SVG path data`])),
    fill: colour,
    stroke: colour,
    width: s.opt(s.num({ min: 0.5, max: 60 })),
  }),
  polygon: s.obj({ el: s.lit("polygon"), points: s.arr(s.tuple(s.num(), s.num()), 3), fill: colour, stroke: colour }),
  text: s.obj({ el: s.lit("text"), x: s.num(), y: s.num(), text: s.text(), size: s.opt(s.num({ min: 6, max: 120 })), anchor: s.opt(s.str(["start", "middle", "end"])) }),
});

// ---- figure: geometry drawn from data (src/visuals/figure.tsx) ----------------------------------------
const figPoint = s.union(s.tuple(s.num(), s.num()), s.obj({ x: s.num(), y: s.num() }));
const figRef = s.union(s.text(), s.tuple(s.num(), s.num()), s.obj({ x: s.num(), y: s.num() }));
const tone = s.opt(s.str(["a", "b", "c", "none"]));
const FIGURE_BASE = s.obj({
  kind: s.lit("figure"),
  points: s.record(figPoint),
  view: s.opt(s.tuple(s.num(), s.num(), s.num(), s.num())),
  segments: s.opt(
    s.arr(
      s.obj({
        a: figRef,
        b: figRef,
        label: optText(),
        ticks: s.opt(s.int(0, 3)),
        arrows: s.opt(s.int(0, 3)),
        dashed: s.opt(s.bool()),
        extend: s.opt(s.bool()),
        arrow: s.opt(s.bool()),
        tone,
      }),
      0,
      60,
    ),
  ),
  polygons: s.opt(s.arr(s.obj({ points: s.arr(figRef, 3, 20), tone, sides: s.opt(s.arr(s.nullable(s.str()), 0, 20)), ticks: s.opt(s.arr(s.int(0, 3), 0, 20)) }), 0, 12)),
  circles: s.opt(s.arr(s.obj({ centre: figRef, r: s.opt(s.num({ min: 0 })), through: s.opt(figRef), dashed: s.opt(s.bool()), label: optText(), tone }), 0, 12)),
  arcs: s.opt(
    s.arr(
      s.obj({
        centre: figRef,
        r: s.opt(s.num({ min: 0 })),
        through: s.opt(figRef),
        from: s.union(s.num(), figRef),
        to: s.union(s.num(), figRef),
        sector: s.opt(s.bool()),
        tone,
      }),
      0,
      12,
    ),
  ),
  angles: s.opt(
    s.arr(
      s.obj({ at: figRef, from: figRef, to: figRef, label: optText(), right: s.opt(s.bool()), reflex: s.opt(s.bool()), arcs: s.opt(s.int(1, 3)), tone }),
      0,
      20,
    ),
  ),
  labels: s.opt(s.arr(s.obj({ at: figRef, text: s.text(), dir: s.opt(s.str(["n", "s", "e", "w", "ne", "nw", "se", "sw", "c"])) }), 0, 30)),
  north: s.opt(s.arr(figRef, 0, 6)),
  names: s.opt(s.union(s.bool(), s.arr(s.text()))),
  dots: s.opt(s.union(s.bool(), s.arr(s.text()))),
  label: optText(),
  alt: optText(),
});
const FIGURE_SCHEMA = s.custom("figure", (v, p) => {
  const out = check(FIGURE_BASE, v, p);
  if (out.length) return out;
  type R = unknown;
  const f = v as {
    points: Record<string, unknown>;
    view?: number[];
    segments?: { a: R; b: R }[];
    polygons?: { points: R[] }[];
    circles?: { centre: R; r?: number; through?: R }[];
    arcs?: { centre: R; r?: number; through?: R; from: R; to: R }[];
    angles?: { at: R; from: R; to: R }[];
    labels?: { at: R }[];
    north?: R[];
  };
  const refs = [
    ...(f.segments ?? []).flatMap((x) => [x.a, x.b]),
    ...(f.polygons ?? []).flatMap((x) => x.points),
    ...(f.circles ?? []).flatMap((x) => [x.centre, x.through]),
    ...(f.arcs ?? []).flatMap((x) => [x.centre, x.through, x.from, x.to]),
    ...(f.angles ?? []).flatMap((x) => [x.at, x.from, x.to]),
    ...(f.labels ?? []).map((x) => x.at),
    ...(f.north ?? []),
  ];
  for (const r of new Set(refs.filter((x): x is string => typeof x === "string")))
    if (!Object.hasOwn(f.points, r)) out.push(`${p}: "${r}" is not one of its points (${Object.keys(f.points).join(", ")})`);
  for (const [i, c] of [...(f.circles ?? []), ...(f.arcs ?? [])].entries())
    if (c.r === undefined && c.through === undefined) out.push(`${p}: circle/arc ${i} needs r or through`);
  if (f.view && (f.view[2] <= f.view[0] || f.view[3] <= f.view[1])) out.push(`${p}.view: expected [x0, y0, x1, y1] with x1 > x0 and y1 > y0`);
  return out;
});

// ---- statistics and probability (src/visuals/stats.tsx) ----
const treeBranch: Schema = s.custom("tree branch {label, p?, children?}", (v, p) =>
  check(s.obj({ label: s.str(), p: s.opt(s.union(s.str(), s.num(), s.nul())), children: s.opt(s.arr(treeBranch, 1, 6)) }), v, p),
);
const TREE_SCHEMA = s.obj({ kind: s.lit("tree"), branches: s.arr(treeBranch, 1, 6), outcomes: s.opt(s.arr(s.nullable(s.str()), 1, 40)) });
const BOX_PLOT_SCHEMA = s.custom("box plot", (v, p) => {
  const out = check(
    s.obj({
      kind: s.lit("box_plot"),
      rows: s.arr(s.obj({ label: optText(), min: s.num(), q1: s.num(), med: s.num(), q3: s.num(), max: s.num(), outliers: s.opt(s.arr(s.num(), 0, 10)) }), 1, 4),
      min: s.num(),
      max: s.num(),
      step: s.opt(s.num({ min: 0 })),
      label: optText(),
    }),
    v,
    p,
  );
  if (out.length) return out;
  const b = v as { rows: { min: number; q1: number; med: number; q3: number; max: number }[]; min: number; max: number };
  b.rows.forEach((r, i) => {
    if (!(r.min <= r.q1 && r.q1 <= r.med && r.med <= r.q3 && r.q3 <= r.max)) out.push(`${p}.rows[${i}]: needs min ≤ q1 ≤ med ≤ q3 ≤ max`);
    if (r.min < b.min || r.max > b.max) out.push(`${p}.rows[${i}]: outside the scale ${b.min}–${b.max}`);
  });
  return out;
});
const HISTOGRAM_SCHEMA = s.custom("histogram", (v, p) => {
  const out = check(
    s.obj({
      kind: s.lit("histogram"),
      bins: s.arr(s.obj({ from: s.num(), to: s.num(), f: s.num({ min: 0 }) }), 1, 20),
      density: s.opt(s.bool()),
      xLabel: optText(),
      yLabel: optText(),
      yMax: s.opt(s.num({ min: 0 })),
      yStep: s.opt(s.num({ min: 0 })),
    }),
    v,
    p,
  );
  if (!out.length) (v as { bins: { from: number; to: number }[] }).bins.forEach((b, i) => b.to <= b.from && out.push(`${p}.bins[${i}]: to must be more than from`));
  return out;
});

/** Same-origin pictures only (files in public/ or data: URIs), so content can't load from other sites. */
const pictureSrc = s.custom("a same-origin path (/pictures/x.svg) or data: URI", (v, p) =>
  typeof v === "string" && (/^\/(?!\/)[\w\-./]+$/.test(v) || /^data:image\/(png|jpeg|gif|webp|svg\+xml);/.test(v))
    ? []
    : [`${p}: picture src must be a same-origin path or a data: image, got ${JSON.stringify(v)?.slice(0, 60)}`],
);

const VENN_REGIONS = ["A", "B", "C", "AB", "AC", "BC", "ABC", "outside"];

// ---- early-years pictures (src/visuals/pictures.tsx) ----
const picName = s.str(PICTURE_NAMES);
const colourName = s.opt(s.str(COLOUR_NAMES));
const pictureSet = s.custom("picture set {pic, count, colour?, crossed?}", (v, p) => {
  const out = check(s.obj({ pic: picName, count: s.int(0, 30), colour: colourName, crossed: s.opt(s.int(0, 30)) }), v, p);
  const x = v as { count: number; crossed?: number };
  if (!out.length && (x.crossed ?? 0) > x.count) out.push(`${p}.crossed: more than the count`);
  return out;
});
const PICTURES_SCHEMA = s.custom("pictures {pic + count | sets | sequence}", (v, p) => {
  const out = check(
    s.obj({
      kind: s.lit("pictures"),
      pic: s.opt(picName),
      count: s.opt(s.int(0, 30)),
      colour: colourName,
      crossed: s.opt(s.int(0, 30)),
      sets: s.opt(s.arr(pictureSet, 1, 4)),
      sequence: s.opt(s.arr(s.nullable(s.obj({ pic: picName, colour: colourName })), 1, 12)),
      layout: s.opt(s.str(["row", "grid", "scatter", "dice", "ring"])),
      seed: s.opt(s.int(0, 1000000)),
      hoop: s.opt(s.bool()), // round 9: the pictures sit inside a sorting hoop
      named: s.opt(s.bool()),
      label: optText(),
      size: s.opt(s.str(["small", "medium", "large"])),
    }),
    v,
    p,
  );
  if (out.length) return out;
  const x = v as { pic?: string; count?: number; crossed?: number; sets?: unknown[]; sequence?: unknown[]; layout?: string };
  const ways = [x.pic !== undefined, x.sets !== undefined, x.sequence !== undefined].filter(Boolean).length;
  if (ways !== 1) out.push(`${p}: give exactly one of pic (+ count), sets or sequence`);
  if (x.pic !== undefined && x.count === undefined) out.push(`${p}.count: needed with pic`);
  if ((x.crossed ?? 0) > (x.count ?? 0)) out.push(`${p}.crossed: more than the count`);
  if (x.layout === "dice" && (x.count ?? 0) > 10) out.push(`${p}.layout: dice patterns go up to 10`);
  return out;
});

/** Cubes stacked on each square of the floor, back row first. */
const PLAN_SCHEMA = s.arr(s.arr(s.int(0, 6), 1, 7), 1, 6);

export const VISUAL_SCHEMA: Schema = s.tagged("kind", {
  none: s.obj({ kind: s.lit("none") }),
  blocks: s.obj({ kind: s.lit("blocks"), tens: count(30), ones: count(30), hundreds: s.opt(count(9)) }),
  chart: s.obj({
    kind: s.lit("chart"),
    tens: count(30),
    ones: count(30),
    hundreds: s.opt(count(9)),
    digits: s.opt(s.bool()),
    highlight: place,
  }),
  part_whole: s.obj({ kind: s.lit("part_whole"), whole: s.nullable(s.num()), parts: s.arr(s.nullable(s.num()), 2, 4) }),
  equation: s.obj({ kind: s.lit("equation"), parts: s.arr(s.union(s.num(), s.str(), s.nul()), 1) }),
  number: s.obj({ kind: s.lit("number"), n: s.num(), highlight: place }),
  words: s.obj({ kind: s.lit("words"), text: s.text() }),
  text: s.obj({ kind: s.lit("text"), text: s.text() }),
  number_line: lineObject({
    kind: s.lit("number_line"),
    min: s.num(),
    max: s.num(),
    step: s.opt(s.num({ min: 0 })),
    labelEvery: s.opt(s.num({ min: 0 })),
    marks: s.opt(s.arr(lineValue)),
    arrow: s.opt(lineValue),
    denominator: s.opt(s.int(2, 24)),
    mixed: s.opt(s.bool()),
    unmarked: s.opt(s.bool()), // round 9: only the two ends are marked (estimating)
    intervals: s.opt(s.arr(s.obj({ from: s.opt(s.num()), to: s.opt(s.num()), closedFrom: s.opt(s.bool()), closedTo: s.opt(s.bool()) }), 0, 4)),
  }),
  ten_frame: s.obj({ kind: s.lit("ten_frame"), filled: count(40), frames: s.opt(s.int(1, 4)) }),
  objects: s.obj({
    kind: s.lit("objects"),
    count: count(100),
    shape: s.opt(s.str(["marble", "bone", "ball", "star", "gem", "dot"])),
    groups: s.opt(s.int(1, 12)),
  }),
  array: s.obj({ kind: s.lit("array"), rows: s.int(1, 12), cols: s.int(1, 12) }),

  // ---- added with the widget set ----
  clock: s.obj({ kind: s.lit("clock"), h: s.int(0, 23), m: s.int(0, 59), ...CLOCK_FACE_PROPS }),
  coins: s.obj({ kind: s.lit("coins"), coins: s.arr(money, 0, 30), total: s.opt(s.union(s.bool(), s.str(["decimal", "and"]))) }),
  fraction: s.obj({
    kind: s.lit("fraction"),
    shape: s.opt(s.str(["rect", "circle", "bar", "grid"])),
    parts: s.int(1, 100),
    rows: s.opt(s.int(1, 10)),
    shaded: s.union(s.int(0, 100), s.arr(s.int(0, 99))),
    label: optText(),
  }),
  fraction_wall: s.obj({ kind: s.lit("fraction_wall"), rows: s.arr(s.int(1, 24), 1, 12), shaded: s.opt(s.arr(s.int(0, 24))), labels: s.opt(s.bool()) }),
  bar_model: s.obj({
    kind: s.lit("bar_model"),
    bars: s.arr(
      s.obj({
        parts: s.arr(s.obj({ value: s.union(s.num(), s.str(), s.nul()), size: s.opt(s.num({ min: 0 })), label: optText() }), 1, 12),
        total: s.opt(s.union(s.num(), s.str(), s.nul())),
        label: optText(),
      }),
      1,
      4,
    ),
  }),
  ruler: gauge("ruler"),
  unit_measure: s.obj({
    kind: s.lit("unit_measure"),
    object: s.str([...LENGTH_OBJECTS]),
    length: s.num({ min: 0.5, max: 20 }),
    unit: s.str([...MEASURE_UNITS]),
    units: s.opt(s.int(0, 20)),
    gaps: s.opt(s.bool()),
    offset: s.opt(s.num({ min: 0, max: 5 })),
  }),
  scale: gauge("scale"),
  jug: gauge("jug"),
  thermometer: gauge("thermometer"),
  protractor: s.obj({ kind: s.lit("protractor"), angle: s.num({ min: 0, max: 180 }), from: s.opt(s.num({ min: 0, max: 180 })) }),
  bar_chart: chart("bar_chart", { horizontal: s.opt(s.bool()) }),
  pictogram: chart("pictogram", { key: s.num({ min: 0 }), symbol: s.opt(s.str(["circle", "star", "square", "smile"])), pics: s.opt(s.arr(s.nullable(picName), 1, 12)) }),
  tally_chart: chart("tally_chart", { totals: s.opt(s.bool()) }),
  block_diagram: chart("block_diagram"),
  dot_plot: chart("dot_plot"),
  pie_chart: chart("pie_chart", { percent: s.opt(s.bool()) }),
  line_graph: s.obj({
    kind: s.lit("line_graph"),
    x: s.arr(s.union(s.num(), s.str()), 2, 40),
    series: s.arr(s.obj({ name: optText(), values: s.arr(s.nullable(s.num()), 2, 40) }), 1, 4),
    title: optText(),
    xLabel: optText(),
    yLabel: optText(),
    min: s.opt(s.num()),
    max: s.opt(s.num()),
    step: s.opt(s.num({ min: 0 })),
  }),
  stem_leaf: s.obj({ kind: s.lit("stem_leaf"), values: s.arr(s.num(), 1, 80), stem: s.opt(s.num({ min: 1 })), key: optText() }),
  table: s.obj({
    kind: s.lit("table"),
    header: s.opt(s.arr(s.union(s.str(), s.num()), 1, 12)),
    rows: s.arr(s.arr(s.union(s.str(), s.num(), s.nul()), 1, 12), 1, 30),
    caption: optText(),
    rowPics: s.opt(s.arr(s.nullable(picName), 1, 30)),
    headerPics: s.opt(s.arr(s.nullable(picName), 1, 12)),
  }),
  venn: s.obj({
    kind: s.lit("venn"),
    sets: s.arr(s.text(), 2, 3),
    regions: s.custom(`regions keyed ${VENN_REGIONS.join(", ")}`, (v, p) => {
      if (typeof v !== "object" || v === null || Array.isArray(v)) return [`${p}: expected an object of regions`];
      return Object.entries(v).flatMap(([k, xs]) =>
        !VENN_REGIONS.includes(k) ? [`${p}.${k}: unknown region (use ${VENN_REGIONS.join(", ")})`] : check(s.arr(s.union(s.str(), s.num())), xs, `${p}.${k}`),
      );
    }),
  }),
  carroll: s.obj({
    kind: s.lit("carroll"),
    cols: s.tuple(s.text(), s.text()),
    rows: s.tuple(s.text(), s.text()),
    cells: s.tuple(s.tuple(s.arr(s.union(s.str(), s.num())), s.arr(s.union(s.str(), s.num()))), s.tuple(s.arr(s.union(s.str(), s.num())), s.arr(s.union(s.str(), s.num())))),
  }),
  grid: s.obj({ kind: s.lit("grid"), ...GRID_PROPS }),
  solid: s.custom("solid", (v, p) => {
    const out = check(s.obj({ kind: s.lit("solid"), solid: s.opt(s.str(SOLID_NAMES)), plan: s.opt(PLAN_SCHEMA), lift: s.opt(s.bool()) }), v, p);
    const { solid, plan, lift } = v as { solid?: unknown; plan?: unknown; lift?: unknown };
    if (!out.length && (solid === undefined) === (plan === undefined)) out.push(`${p}: give a solid or a plan of cubes`);
    if (!out.length && lift && !plan) out.push(`${p}: only a plan of cubes has layers to lift`);
    return out;
  }),
  shape: s.obj({
    kind: s.lit("shape"),
    shape: s.str(SHAPE_NAMES),
    label: optText(),
    rotate: s.opt(s.num()),
    tone: s.opt(s.str(["a", "b", "c", "none"])),
    marks: s.opt(s.bool()),
  }),
  passage: s.obj({ kind: s.lit("passage"), text: s.text(), title: optText(), read: s.opt(s.bool()) }),
  marked: s.obj({ kind: s.lit("marked"), text: s.text(), label: optText() }),
  diagram: s.obj({ kind: s.lit("diagram"), w: s.num({ min: 10, max: 2000 }), h: s.num({ min: 10, max: 2000 }), elements: s.arr(DIAGRAM_ELEMENT, 1, 200), label: optText() }),
  picture: s.obj({ kind: s.lit("picture"), src: pictureSrc, alt: s.text() }),
  icon: s.obj({ kind: s.lit("icon"), icon: iconName, label: optText(), alt: optText() }),
  figure: FIGURE_SCHEMA,
  tree: TREE_SCHEMA,
  box_plot: BOX_PLOT_SCHEMA,
  histogram: HISTOGRAM_SCHEMA,
  audio: s.obj({ kind: s.lit("audio"), say: s.text(), label: optText(), auto: s.opt(s.bool()) }),
  row: s.obj({ kind: s.lit("row"), items: s.arr(visualRef, 1, 6) }),
  pictures: PICTURES_SCHEMA,
  picture_scene: s.obj({
    kind: s.lit("picture_scene"),
    items: s.arr(s.obj({ pic: picName, x: s.num(), y: s.num(), size: s.opt(s.num({ min: 1 })), colour: colourName, flip: s.opt(s.bool()) }), 1, 16),
    w: s.opt(s.num({ min: 10 })),
    h: s.opt(s.num({ min: 10 })),
    ground: s.opt(s.bool()),
    label: optText(),
  }),
  balance: s.obj({
    kind: s.lit("balance"),
    left: s.arr(pictureSet, 0, 3),
    right: s.arr(pictureSet, 0, 3),
    down: s.opt(s.str(["left", "right", "level"])),
    label: optText(),
  }),
  code: s.custom("a program, a robot's grid, or both", (v, p) => {
    const out = check(
      s.obj({ kind: s.lit("code"), code: s.opt(PROGRAM_SCHEMA), world: s.opt(WORLD_SCHEMA), ran: s.opt(s.bool()), inputs: s.opt(INPUTS_SCHEMA), highlight: optText(), label: optText() }),
      v,
      p,
    );
    const c = v as { code?: unknown; world?: unknown };
    return out.length || c.code || c.world ? out : [`${p}: needs code, a world, or both`];
  }),
  screen: s.obj({
    kind: s.lit("screen"),
    app: s.opt(s.str(["web", "chat", "popup", "plain"])),
    title: optText(),
    address: optText(),
    rows: s.arr(
      s.obj({ t: s.text(), as: s.opt(s.str(["heading", "text", "small", "button", "link", "input", "result", "ad", "me", "them", "image"])), from: optText(), sub: optText() }),
      1,
      10,
    ),
  }),
  fingers: s.obj({ kind: s.lit("fingers"), n: s.int(0, 10) }),
  written: s.custom("written method", (v, p) => {
    const out = check(s.obj({ kind: s.lit("written"), method: s.str(WRITTEN_METHODS), a: s.int(0), b: s.int(0), show: s.opt(s.str(["question", "answer"])), upTo: s.opt(s.int(0)) }), v, p);
    const w = v as { method: string; a: number; b: number };
    return out.length ? out : writtenProblems(w.method, w.a, w.b).map((m) => `${p}: ${m}`);
  }),
  flash: s.obj({ kind: s.lit("flash"), visual: visualRef, ms: s.int(300, 10000), start: s.opt(s.str(["tap", "auto"])), again: s.opt(s.bool()) }),
});
