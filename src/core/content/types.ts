// Content layer: what a content pack looks like. Packs are data (drafted by an agent, reviewed by a person).
// Runtime shapes are checked by ./schemas.ts when packs load; these types are for TS authors.
import type { LengthObject, UnitMeasureProps } from "./measure-units";
import type { IconName } from "./icon-names";
import type { ColourName, PictureName } from "./picture-names";
import type { CodeBlock, ProgramCheck, World } from "../code/program";
import type { Circuit, CircuitGoal, TrayPiece } from "../circuit/circuit";
import type { DocGoal, DocRow } from "../doc/doc";
import type { DataGoal, DataWork, Table } from "../database/database";
import type { DataTool } from "../database/schema";
import type { DeskGoal, DeskWork } from "../files/files";
import type { Made, MakerSpec } from "../making/making";
import type { LightGoal, LightLab, LightWork } from "../light/light";
import type { MagnetGoal, MagnetWork, Other } from "../magnets/magnets";
import type { Cells, SheetGoal, SheetWork } from "../sheet/sheet";
import type { Thing } from "../things";
import type { DocTool } from "../doc/schema";
import type { Box, Plan, Scoop } from "../solids/cubes";
import type { NetName } from "../solids/nets";
import type { Part, SolidName } from "../solids/solids";
import type { Phase } from "../space/phases";
import type { Env } from "../items/expr";
import type { MasteryRule, Rep, UnitId } from "../curriculum/types";
import type { WrittenMethod } from "../items/written";

export type ThemeId = "marbles" | "dinosaurs" | "football" | "space" | "unicorns";

export interface Theme {
  id: ThemeId;
  label: string; // shown to the parent at setup
  item: string; // singular, e.g. "bone"
  items: string; // plural
  setting: string; // "the dino museum"
  shape: ThemeShape;
}
export type ThemeShape = "marble" | "bone" | "ball" | "star" | "gem";

/** Something drawn beside a question or inside a widget. Same visuals as the episodes. */
export type Visual =
  | { kind: "none" }
  | { kind: "blocks"; tens: number; ones: number; hundreds?: number }
  | { kind: "chart"; tens: number; ones: number; hundreds?: number; digits?: boolean; highlight?: PlaceName }
  | { kind: "part_whole"; whole: number | null; parts: (number | null)[] }
  | { kind: "equation"; parts: (number | string | null)[] } // null = the blank
  | { kind: "number"; n: number; highlight?: PlaceName }
  | { kind: "words"; text: string }
  | { kind: "text"; text: string } // plain text, no quotes (statements, passages)
  | { kind: "number_line"; min: number; max: number; step?: number; labelEvery?: number; marks?: (number | string)[]; arrow?: number | string; denominator?: number; mixed?: boolean; unmarked?: boolean; intervals?: NumberLineInterval[] } // marks/arrow may be fractions "3/4" (round 8)
  | { kind: "ten_frame"; filled: number; frames?: number }
  | { kind: "objects"; count: number; shape?: ThemeShape | "dot"; groups?: number }
  | { kind: "array"; rows: number; cols: number }
  | MoreVisual;

// ---- representation visuals added with the widget set (src/visuals/*.tsx) ----------------------------

export type ClockStyle = "analogue" | "digital" | "both";
export interface ClockFace {
  style?: ClockStyle; // default analogue
  hour24?: boolean; // digital shows 00:00–23:59 (else 1–12 with am/pm only if `ampm`)
  ampm?: boolean;
  numerals?: "arabic" | "roman" | "none";
  ticks?: "minutes" | "fives" | "none";
}
export type Instrument = "ruler" | "scale" | "jug" | "thermometer";
/** Shared scale for ruler / weighing scale / measuring jug / thermometer: labelled every `major`, ticks every `minor`. */
export interface Gauge {
  min?: number; // default 0
  max: number;
  major?: number; // labelled interval (default: a tenth of the range, rounded)
  minor?: number; // unlabelled interval (default: major)
  value?: number; // the reading shown (pointer, liquid level, end of object)
  start?: number; // ruler only: where the object starts (not at 0)
  unit?: string; // "cm", "g", "ml", "°C"
  numbers?: boolean; // round 9: false draws the marks without numbers (KS1: "up to the third line", cups)
}
export interface ChartData {
  categories: string[];
  values?: number[]; // one series
  series?: { name: string; values: number[] }[]; // or several (dual bar chart, legend)
  title?: string;
  xLabel?: string;
  yLabel?: string;
  max?: number; // axis top (default: nice value above the data)
  step?: number; // axis interval
}
export interface BarPart {
  value: number | string | null; // null = a blank for the child (bar-model widget) or "?" in a picture
  size?: number; // drawn width (default: the value when numeric, else 1)
  label?: string;
}
export interface BarSpec {
  parts: BarPart[];
  total?: number | string | null; // bracket over the bar; null = blank
  label?: string; // row label on the left ("Sam", "Ben")
}
export interface GridPoint {
  x: number;
  y: number;
  label?: string;
}
export interface GridSpec {
  x: [number, number];
  y: [number, number];
  step?: number; // grid line interval (default 1)
  labelEvery?: number; // axis labels (default: step, or wider when crowded)
  axes?: boolean; // default true; false = plain square/dot grid (shape drawing)
  dots?: boolean; // dot grid instead of lines
  xLabel?: string;
  yLabel?: string;
  points?: GridPoint[];
  lines?: { from: { x: number; y: number }; to: { x: number; y: number }; dashed?: boolean; extend?: boolean; label?: string; arrow?: boolean }[];
  polygons?: { points: { x: number; y: number }[]; label?: string; closed?: boolean; tone?: "a" | "b" | "c" }[];
  // ---- Round 6: function plots (src/visuals/plot.ts) ----
  /** Scale x and y separately to fill a 4:3 plot (default: equal units, square cells). */
  fit?: boolean;
  /** y grid-line interval and label interval when they differ from x (with fit). */
  yStep?: number;
  yLabelEvery?: number;
  /** y = fn(x), typed like algebra-entry ("x^2 - 3x + 2", "sin(x)", "1/(x - 2)"); broken at poles and gaps. */
  curves?: GridCurve[];
  /** Dashed asymptotes: {x: 2} is the line x = 2, {y: 0} is y = 0. */
  asymptotes?: { x?: number; y?: number }[];
  /** Shade under a curve (to the x-axis) or between two curves, from x = from to x = to. */
  shade?: { fn: string; fn2?: string; from: number; to: number; tone?: "a" | "b" | "c"; angle?: "deg" | "rad" }[];
  /** Rectangles or trapezia under a curve (area estimates). */
  strips?: { fn: string; from: number; to: number; n: number; rule?: "left" | "right" | "mid" | "trapezium"; angle?: "deg" | "rad" }[];
  circles?: { centre: { x: number; y: number }; r: number; dashed?: boolean; label?: string }[];
}
export interface GridCurve {
  fn: string;
  domain?: [number, number];
  dashed?: boolean;
  label?: string;
  tone?: "a" | "b" | "c";
  /** Trig in degrees (x from 0 to 360). Default radians. */
  angle?: "deg" | "rad";
}
/** A branch of a probability tree: label, probability (null = a blank to work out), and the branches after it. */
export interface TreeBranch {
  label: string;
  p?: string | number | null;
  children?: TreeBranch[];
}
/** A shaded stretch of a number line with open (○) or closed (●) ends; a missing end runs off the line. */
export interface NumberLineInterval {
  from?: number;
  to?: number;
  closedFrom?: boolean;
  closedTo?: boolean;
}
/** A point in a figure: [x, y] or {x, y} (what pt(), polar() and rotate() return). Maths coordinates, y up. */
export type FigurePoint = [number, number] | { x: number; y: number };
type FigRef = string | FigurePoint; // a point name, or coordinates
type Tone = "a" | "b" | "c" | "none";
/** A geometry figure drawn from data (src/visuals/figure.tsx). Point references are names in `points` or coordinates. */
export interface FigureSpec {
  points: Record<string, FigurePoint>;
  /** [x0, y0, x1, y1] in figure units; default: fit everything with a margin. */
  view?: [number, number, number, number];
  segments?: { a: FigRef; b: FigRef; label?: string; ticks?: number; arrows?: number; dashed?: boolean; extend?: boolean; arrow?: boolean; tone?: Tone }[];
  /** Polygons with optional side labels and equal-length ticks, one entry per side (side i joins point i to i + 1). */
  polygons?: { points: FigRef[]; tone?: Tone; sides?: (string | null)[]; ticks?: number[] }[];
  circles?: { centre: FigRef; r?: number; through?: FigRef; dashed?: boolean; label?: string; tone?: Tone }[];
  /** Arcs (or sectors) anticlockwise from `from` to `to`: angles in degrees or point names. */
  arcs?: { centre: FigRef; r?: number; through?: FigRef; from: number | FigRef; to: number | FigRef; sector?: boolean; tone?: Tone }[];
  /** Angle at `at` between rays to `from` and `to`: the smaller one unless reflex. */
  angles?: { at: FigRef; from: FigRef; to: FigRef; label?: string; right?: boolean; reflex?: boolean; arcs?: number; tone?: Tone }[];
  labels?: { at: FigRef; text: string; dir?: "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw" | "c" }[];
  /** North lines (bearings) at these points. */
  north?: FigRef[];
  /** Which point names to write (default all; false = none). */
  names?: boolean | string[];
  /** Which points get a dot (default: the named ones). */
  dots?: boolean | string[];
  /** Caption under the figure, e.g. "Not drawn to scale". */
  label?: string;
  /** Spoken/alt description. */
  alt?: string;
}

export type ShapeName =
  | "circle" | "semicircle" | "oval" | "triangle" | "right-triangle" | "isosceles-triangle" | "scalene-triangle" | "square"
  | "rectangle" | "rhombus" | "parallelogram" | "trapezium" | "kite" | "pentagon" | "hexagon" | "heptagon" | "octagon"
  | "decagon" | "star" | "heart" | "cross" | "arrow"
  | "cube" | "cuboid" | "sphere" | "cylinder" | "cone" | "square-pyramid" | "triangular-pyramid" | "triangular-prism"
  | "hexagonal-prism" | "hemisphere";
export type DiagramElement =
  | { el: "rect"; x: number; y: number; w: number; h: number; r?: number; fill?: string; stroke?: string }
  | { el: "circle"; x: number; y: number; r: number; fill?: string; stroke?: string }
  | { el: "ellipse"; x: number; y: number; rx: number; ry: number; fill?: string; stroke?: string }
  | { el: "line"; x1: number; y1: number; x2: number; y2: number; stroke?: string; arrow?: boolean; dashed?: boolean; width?: number }
  | { el: "path"; d: string; fill?: string; stroke?: string; width?: number }
  | { el: "icon"; icon: IconName; x: number; y: number; size: number; flip?: boolean; rotate?: number } // x, y: the centre
  | { el: "polygon"; points: [number, number][]; fill?: string; stroke?: string }
  | { el: "text"; x: number; y: number; text: string; size?: number; anchor?: "start" | "middle" | "end" };

export type MoreVisual =
  | ({ kind: "clock"; h: number; m: number } & ClockFace)
  | { kind: "coins"; coins: number[]; total?: boolean | "decimal" | "and" } // pence: 1 2 5 10 20 50 100 200 (notes 500 1000 2000 5000)
  | { kind: "fraction"; shape?: "rect" | "circle" | "bar" | "grid"; parts: number; rows?: number; shaded: number | number[]; label?: string }
  | { kind: "fraction_wall"; rows: number[]; shaded?: number[]; labels?: boolean } // rows: denominators; shaded: count per row
  | { kind: "bar_model"; bars: BarSpec[] }
  | ({ kind: Instrument } & Gauge)
  | { kind: "protractor"; angle: number; from?: number }
  | ({ kind: "bar_chart"; horizontal?: boolean } & ChartData)
  | ({ kind: "pictogram"; key: number; symbol?: "circle" | "star" | "square" | "smile"; pics?: (PictureName | null)[] } & ChartData) // pics (round 9): a picture beside each category name
  | ({ kind: "tally_chart"; totals?: boolean } & ChartData)
  | ({ kind: "block_diagram" } & ChartData)
  | ({ kind: "dot_plot" } & ChartData)
  | ({ kind: "pie_chart"; percent?: boolean } & ChartData)
  | { kind: "line_graph"; x: (number | string)[]; series: { name?: string; values: (number | null)[] }[]; title?: string; xLabel?: string; yLabel?: string; min?: number; max?: number; step?: number }
  | { kind: "stem_leaf"; values: number[]; stem?: number; key?: string }
  | { kind: "table"; header?: (string | number)[]; rows: (string | number | null)[][]; caption?: string; rowPics?: (PictureName | null)[]; headerPics?: (PictureName | null)[] } // round 9: pictures beside row / column names
  | { kind: "venn"; sets: string[]; regions: Record<string, (string | number)[]> } // regions: A, B, AB (C, AC, BC, ABC), outside
  | { kind: "carroll"; cols: [string, string]; rows: [string, string]; cells: (string | number)[][][] }
  | ({ kind: "grid" } & GridSpec)
  /** A solid (`solid`), or a model made of cubes (`plan`: cubes stacked on each square, back row first), that the child can turn. `lift`: a button lifts the layers apart. */
  | { kind: "solid"; solid?: SolidName; plan?: Plan; lift?: boolean }
  | { kind: "shape"; shape: ShapeName; label?: string; rotate?: number; tone?: "a" | "b" | "c" | "none"; marks?: boolean }
  /** `read` (inside a widget): Pip reads it aloud after the question, showing which sentence he is on, and again on a tap. */
  | { kind: "passage"; text: string; title?: string; read?: boolean }
  /** Words with parts picked out: "un[happy]" colours happy; "<The dog> [ran]" uses two colours. "/" starts a new line. */
  | { kind: "marked"; text: string; label?: string }
  | { kind: "diagram"; w: number; h: number; elements: DiagramElement[]; label?: string }
  | ({ kind: "figure" } & FigureSpec)
  | { kind: "tree"; branches: TreeBranch[]; outcomes?: (string | null)[] }
  | { kind: "box_plot"; rows: { label?: string; min: number; q1: number; med: number; q3: number; max: number; outliers?: number[] }[]; min: number; max: number; step?: number; label?: string }
  | { kind: "histogram"; bins: { from: number; to: number; f: number }[]; density?: boolean; xLabel?: string; yLabel?: string; yMax?: number; yStep?: number }
  | { kind: "picture"; src: string; alt: string }
  /** One flat picture from public/icons (see icon-names.ts). `label` is written under it; `alt` is its accessible name. */
  | { kind: "icon"; icon: IconName; label?: string; alt?: string }
  | { kind: "audio"; say: string; label?: string; auto?: boolean } // auto (inside a widget): also said once, after the question
  | { kind: "row"; items: Visual[] } // several visuals side by side
  // ---- Round 7: early-years pictures (src/visuals/pictures.tsx, early.tsx) ----
  /** Counted pictures: one kind (`pic` + `count`) or several `sets`, laid out; `crossed` = the last n crossed out. Or a `sequence` (patterns; null = "?"). */
  | {
      kind: "pictures";
      pic?: PictureName;
      count?: number;
      colour?: ColourName;
      crossed?: number;
      sets?: PictureSetSpec[];
      sequence?: ({ pic: PictureName; colour?: ColourName } | null)[];
      layout?: "row" | "grid" | "scatter" | "dice" | "ring";
      seed?: number;
      /** Write each colour's name under its picture (colour work: colour is never the only cue). */
      named?: boolean;
      hoop?: boolean; // round 9: drawn inside a sorting hoop
      label?: string;
      /** Round 9: how big the picture is drawn (default "medium"): "small" beside text, "large" for a single object. */
      size?: "small" | "medium" | "large";
    }
  /** Pictures placed in a w × h box (y down; x = centre, y = where it stands): position words, big and small. */
  | { kind: "picture_scene"; items: { pic: PictureName; x: number; y: number; size?: number; colour?: ColourName; flip?: boolean }[]; w?: number; h?: number; ground?: boolean; label?: string }
  /** A two-pan balance with pictures on each pan; `down` = the heavier side. */
  | { kind: "balance"; left: PictureSetSpec[]; right: PictureSetSpec[]; down?: "left" | "right" | "level"; label?: string }
  /** A written method laid out the UK way (round 8): "question" shows just the sum; "answer" (default) the working,
   * exchange marks and answer; `upTo` stops after that many steps. */
  | { kind: "written"; method: WrittenMethod; a: number; b: number; show?: "question" | "answer"; upTo?: number }
  // round 9: an object measured with non-standard units (cubes, paperclips, hands, straws); plant = height, a tower
  | ({ kind: "unit_measure" } & UnitMeasureProps)
  /** A block program, the robot's grid, or both side by side. `ran`: the robot where the program leaves it, with its
   * path; `highlight`: the row to pick out (a path from codeRows, "1.0"). */
  | { kind: "code"; code?: CodeBlock[]; world?: World; ran?: boolean; inputs?: Env; highlight?: string; label?: string }
  /** A pretend screen: a web page, search results, a chat, a message box. Rows are read top to bottom. */
  | { kind: "screen"; app?: "web" | "chat" | "popup" | "plain"; title?: string; address?: string; rows: ScreenRow[] }
  /** Two hands showing 0–10 fingers. */
  | { kind: "fingers"; n: number }
  /** Show a visual briefly, then hide it (subitising: "how many, without counting"). */
  | { kind: "flash"; visual: Visual; ms: number; start?: "tap" | "auto"; again?: boolean };

export interface ScreenRow {
  t: string;
  /** How it looks (default "text"). me / them: chat bubbles; result: a search result; ad: one marked as an advert. */
  as?: "heading" | "text" | "small" | "button" | "link" | "input" | "result" | "ad" | "me" | "them" | "image";
  from?: string; // them: who it is from
  sub?: string; // result, ad: the line under the title
}

export interface PictureSetSpec {
  pic: PictureName;
  count: number;
  colour?: ColourName;
  crossed?: number;
}

export type PlaceName = "hundreds" | "tens" | "ones";

/** A drag-order end label: its text, or {label, say} to say it differently (round 9). */
export type OrderEnd = string | { label: string; say?: string };

export interface ChoiceOption {
  /** Shown text. May be left out when there's a picture (then give `alt`, or `say`). */
  label?: string;
  value: string;
  visual?: Visual;
  /** Spoken when tapped or focused, and read after the question (pre-readers). */
  say?: string;
  /** Accessible name of a picture-only option (not spoken: it may give the answer away). */
  alt?: string;
}

/** A card in drag-order / drag-sort / match-pairs: text, a picture (any Visual), or both. Needs a label or a visual. */
export interface Card {
  label?: string;
  value: string;
  visual?: Visual;
  /** Spoken when the card is tapped (pre-readers can't read word cards). */
  say?: string;
  /** Accessible name of a picture-only card. */
  alt?: string;
}

/**
 * Widget specs are keyed by the SPEC interaction vocabulary ("number-entry", "single-choice", …).
 * Old names ("number", "choice", "build", "bundle", "tens_ones") are accepted and normalised on load.
 */
export type WidgetSpec =
  | { type: "number-entry"; show?: Visual; maxDigits?: number; allowNegative?: boolean; allowDecimal?: boolean; unit?: string }
  | { type: "single-choice"; show?: Visual; options: ChoiceOption[]; readOptions?: boolean }
  | { type: "multi-choice"; show?: Visual; options: ChoiceOption[]; readOptions?: boolean }
  | { type: "true-false"; show?: Visual; statement?: string }
  | { type: "text-entry"; show?: Visual; placeholder?: string; maxLength?: number }
  | { type: "fill-blanks"; show?: Visual; text: string; blanks: { input: "number" | "text" }[]; anyOrder?: true | number[][] } // text: "{0} + {1} = 10"; anyOrder [[0,1]]: those blanks may swap
  | { type: "drag-order"; show?: Visual; items: Card[]; ends?: [OrderEnd, OrderEnd] } // ends: ["smallest", "largest"], spoken on tap (round 9)
  | { type: "drag-sort"; show?: Visual; items: Card[]; buckets: Card[] }
  | { type: "match-pairs"; show?: Visual; left: Card[]; right: Card[] }
  | { type: "number-line-place"; show?: Visual; min: number; max: number; step?: number; labelEvery?: number; denominator?: number; mixed?: boolean; readout?: boolean; unmarked?: boolean } // denominator: fraction mode, answer {n, d}
  | {
      // add hundreds/tens/ones to make a number; with `start`, act out a calculation on blocks already on the mat
      type: "base-10-build";
      target: number;
      hundreds?: boolean;
      start?: number | TensOnes; // blocks on the mat at the start (a number = its usual tens and ones)
      exchange?: boolean; // show "break a ten into ones" / "make a ten from ones" buttons (default: on when start is set)
      only?: "add" | "remove"; // the steppers can only add blocks, or only take them away (default: both)
      answer?: "value" | "blocks"; // grade the total (default) or the exact blocks left on the mat ({hundreds?, tens, ones})
    }
  | { type: "bundle-tens"; count: number; ask: boolean } // tap ones into tens; ask=true → then say how many
  | { type: "tens-ones"; show?: Visual } // type tens and ones
  | MoreWidgetSpec;

/** Pre-SPEC names still accepted in packs and normalised on load (see LEGACY_WIDGET_TYPES). */
export type LegacyWidgetSpec =
  | { type: "other:bundle-tens"; count: number; ask: boolean }
  | { type: "other:tens-ones"; show?: Visual };

/**
 * How "read and answer" widgets take the answer: `options` → tap one (choice); else `input` "text" → type;
 * else a number pad (with `unit`, decimals, negatives). Default check follows.
 */
export interface Respond {
  options?: ChoiceOption[];
  /** Round 9: read the options aloud as single-choice does (also on when any option has a say). */
  readOptions?: boolean;
  input?: "number" | "text";
  unit?: string;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  maxDigits?: number;
  placeholder?: string;
}
export interface AudioOption extends ChoiceOption {
  say?: string; // spoken when the option's speaker is tapped
}

export type MoreWidgetSpec =
  | ({ type: "number-line-read"; show?: Visual; line: { min: number; max: number; step?: number; labelEvery?: number; arrow: number | string; marks?: (number | string)[]; denominator?: number; mixed?: boolean; unmarked?: boolean } } & Respond)
  | ({ type: "clock-read"; show?: Visual; time: Time; options?: ChoiceOption[]; readOptions?: boolean } & ClockFace)
  | ({ type: "clock-set"; show?: Visual; step?: number; start?: Time } & ClockFace)
  | { type: "coin-select"; show?: Visual; coins: number[]; unlimited?: boolean; showTotal?: boolean | "decimal" | "and"; fewest?: boolean }
  | { type: "money-entry"; show?: Visual; unit?: "£" | "p" | "£p" } // "£p": two boxes, £ [ ] and [ ] p
  | { type: "shade-fraction"; show?: Visual; shape?: "rect" | "circle" | "bar" | "grid"; parts: number; rows?: number; preset?: number[]; exact?: boolean }
  | ({ type: "chart-read"; show?: Visual; chart: Visual } & Respond)
  | ({ type: "graph-read"; show?: Visual; graph: Visual } & Respond)
  | { type: "table-fill"; show?: Visual; header?: (string | number)[]; rows: (string | number | null)[][]; input?: "number" | "text"; start?: (string | number)[]; caption?: string }
  | { type: "shape-pick"; show?: Visual; shapes: { value: string; label?: string; visual: Visual; say?: string; alt?: string }[]; multiple?: boolean; readOptions?: boolean }
  | { type: "array-build"; show?: Visual; maxRows?: number; maxCols?: number; orientation?: "either" | "exact" }
  | { type: "bar-model"; show?: Visual; bars: BarSpec[]; input?: "number" | "text" }
  | ({ type: "measure-read"; show?: Visual; instrument: Visual } & Respond)
  | { type: "tally"; show?: Visual; rows: { label: string; start?: number }[] }
  | { type: "chart-build"; show?: Visual; chart: "bar" | "pictogram" | "block" | "dot"; categories: string[]; max: number; step?: number; key?: number; start?: number[]; title?: string; yLabel?: string }
  | { type: "plot-point"; show?: Visual; grid: GridSpec; count?: number; labels?: string[]; snap?: number; readout?: boolean }
  | { type: "graph-draw"; show?: Visual; grid: GridSpec; mode?: "line" | "points"; count?: number; snap?: number; snapY?: number; join?: boolean; start?: { x: number; y: number }[] }
  | { type: "equation-entry"; show?: Visual; keys?: string[]; vars?: string[]; placeholder?: string; angle?: "deg" | "rad" }
  | {
      type: "algebra-entry";
      show?: Visual;
      vars: string[];
      keys?: string[];
      prefix?: string;
      placeholder?: string;
      form?: ExpressionForm;
      /** Trig in degrees (sin 30 = 0.5). Default radians. */
      angle?: "deg" | "rad";
      /** Arbitrary constants, e.g. ["c"] for "+ c": the answer must use one and may differ from the expected by a constant. */
      constants?: string[];
      /** The expression in the question: typing it back is not an answer (simplify, factorise, complete the square). */
      notSameAs?: string[];
      /** What is typed: an expression (default), a list of solutions ("x = 3 or x = −2"), or an inequality ("x ≤ 4"). */
      mode?: "expression" | "solutions" | "inequality";
    }
  | { type: "highlight-text"; show?: Visual; text: string; unit?: "word" | "sentence" | "segment"; multiple?: boolean; punctuation?: boolean }
  | { type: "sentence-build"; show?: Visual; cards: string[] }
  | { type: "word-build"; show?: Visual; tiles: string[]; slots?: number }
  | { type: "label-diagram"; show?: Visual; base: Visual; targets: { value: string; x: number; y: number }[]; labels: Card[]; start?: [string, string][] }
  | ({ type: "audio-choice"; show?: Visual; say: string; autoplay?: boolean; options?: AudioOption[] } & Omit<Respond, "options">)
  | { type: "shape-draw"; show?: Visual; grid: GridSpec; closed?: boolean; maxPoints?: number; match?: "exact" | "translate" | "congruent"; snap?: number }
  | {
      type: "place-objects";
      show?: Visual;
      // round 9: "two-frames" (two ten frames, any split), "tower" (cubes stacked up), `object` (a row lined up under a
      // drawn object, one slot per unit: measuring with cubes; a tower beside a plant)
      zones: { label?: string; kind?: "ten-frame" | "plate" | "box" | "row" | "two-frames" | "tower"; start?: number; capacity?: number; object?: { object: LengthObject; length: number } }[];
      pool?: number;
      shape?: ThemeShape | "dot" | "cube";
    }
  | {
      type: "written-method";
      show?: Visual;
      /** A written method, UK layout (round 8); the child fills the answer digits, graded per digit on screen. */
      method: WrittenMethod;
      a: number;
      b: number;
      /** Also fill the working rows (long-mul partial products, long-div take-aways). */
      working?: boolean;
    }
  /** Read a program and answer: tap the square where the robot stops, tap a block, or respond as chart-read does. */
  | ({ type: "code-read"; show?: Visual; code: CodeBlock[]; world?: World; inputs?: Env; tap?: "cell" | "block" } & Respond)
  /** Put a program together from the blocks given, run it, and hand it in. Right when it does what the answer does. */
  | ({
      type: "code-build";
      show?: Visual;
      palette: CodeBlock[];
      /** Blocks already in place (to finish or to debug). */
      start?: CodeBlock[];
    } & ProgramCheck)
  /** Turn a solid and tap each of its faces, edges or vertices. */
  | { type: "solid-count"; show?: Visual; solid: SolidName; part: Part }
  /** Fold a net up or open it out. A net is a solid's name, or rows of squares for a cube (letters are written on them). */
  | {
      type: "net-fold";
      show?: Visual;
      net: NetName | string[];
      /** Where the slider begins: "flat" (default) or "folded". */
      start?: string;
      /** Ask which square ends up opposite this letter instead. */
      opposite?: string;
    }
  /** Make a net for a cube from squares. `squares`: rows of "#" and ".", which also set how much table there is. */
  | { type: "net-build"; show?: Visual; squares: string[] }
  /** Fill a box with cubes. */
  | {
      type: "cube-fill";
      show?: Visual;
      /** How many cubes wide, deep and high. */
      box: Box;
      /** How many cubes are in it already. */
      start?: number;
      /** What can be put in at once: all three, if left out. */
      scoops?: Scoop[];
    }
  /** Move the Moon round the Earth until Pip sees a phase. */
  | {
      type: "moon-orbit";
      show?: Visual;
      /** Where the Moon begins. */
      start?: Phase;
      /** Show the phase's name as the Moon moves. */
      names?: boolean;
      /** Pip's window is steamed up until the child checks. */
      covered?: boolean;
      /** Show the Earth's shadow. */
      shadow?: boolean;
    }
  /** Write and style a page. Right when the page has everything in `goals`; with none, any page the child is happy with. */
  | {
      type: "text-editor";
      show?: Visual;
      start: DocRow[];
      goals: DocGoal[];
      tools: DocTool[];
      /** What the picture button offers. */
      pictures?: IconName[];
    }
  /** Build and change a series circuit that works as a real one would. Right when it meets every goal. */
  | {
      type: "circuit-build";
      show?: Visual;
      start: Circuit;
      goals: CircuitGoal[];
      /** The parts and things the child can put in. With none, only the switches (and cells, with `turn`) can be changed. */
      tray: TrayPiece[];
      /** Draw it as a circuit diagram, with symbols and no names. */
      symbols?: boolean;
      /** Tapping a cell turns it round. */
      turn?: boolean;
    }
  /** Try out a magnet: on a table of `things`, or on a track with another bar (`other`). Right when it meets every goal. */
  | {
      type: "magnet-lab";
      show?: Visual;
      goals: MagnetGoal[];
      /** What lies on the table. */
      things?: Thing[];
      /** Lay a sheet of card between the things and the magnet. */
      card?: boolean;
      /** On a track instead: the bar at the far end. */
      other?: Other;
      /** Don't say what the bar is, or which end is which. */
      hide?: boolean;
      /** What the child has done already. */
      start?: MagnetWork;
    }
  /** Try out light, in one of three labs: a dark `box`, a `shadow` on a sheet, or a `beam` round mirrors. Right when it meets every goal. */
  | ({ type: "light-lab"; show?: Visual; goals: LightGoal[] } & LightLab)
  /** A small spreadsheet that really works things out. Right when it meets every goal. */
  | {
      type: "spreadsheet";
      show?: Visual;
      /** What is in each cell at the start, row by row. A formula starts with "=". */
      start: SheetWork;
      goals: SheetGoal[];
      /** The cells the child can change. The others can only be looked at. */
      edit: string[];
    }
  /** Tools to make things with: a keyboard, a camera, a stop-motion film. Right when the work meets every goal. */
  | ({ show?: Visual } & MakerSpec)
  /** Files and folders: open them, rename them, file them away, and save a picture. Right when it meets every goal. */
  | {
      type: "file-desk";
      show?: Visual;
      start: DeskWork;
      goals: DeskGoal[];
      /** The folders on the desk. */
      folders?: string[];
      /** Names to choose from, for renaming a file or saving a picture. */
      names?: string[];
      /** Pictures to put on the page that is open. */
      stamps?: IconName[];
      /** False: there is no Save button. */
      saving?: boolean;
    }
  /** A small database to sort, filter, add to or point at. Right when it meets every goal. */
  | ({ type: "database"; show?: Visual; goals: DataGoal[]; can: DataTool[]; start?: DataWork } & Table)
  | ({
      type: "touch-count";
      show?: Visual;
      /** The pictures to count: one kind, laid out (scatter by default). */
      pic: PictureName;
      count: number;
      colour?: ColourName;
      layout?: "row" | "grid" | "scatter" | "ring";
      seed?: number;
      /** Pip says each number as it's tapped (default true). */
      sayNumbers?: boolean;
    } & Respond)
  | {
      type: "exact-entry";
      show?: Visual;
      format: ExactFormat;
      /** ratio: how many parts (default 2). */
      parts?: number;
      /** Must be in lowest terms (fraction, mixed, ratio, surd). */
      simplest?: boolean;
      /** mixed: "required" (default) — the whole number must be taken out; "either" — an improper fraction counts too. */
      mixed?: "required" | "either";
      /** ratio: names over the boxes, e.g. ["red", "blue"]. */
      names?: string[];
      prefix?: string;
      unit?: string;
    };

export type ExpressionForm = "any" | "expanded" | "factorised" | "simplified" | "completed-square";

export type WidgetType = WidgetSpec["type"];

export interface TensOnes {
  tens: number;
  ones: number;
  hundreds?: number;
}
export interface Point {
  x: number;
  y: number;
}

/** A time of day: h 0–23 (or 1–12 on a 12-hour face), m 0–59. */
export interface Time {
  h: number;
  m: number;
}
/** n out of d equal parts (shade-fraction); compared by value unless the check is exact. */
export interface Fraction {
  n: number;
  d: number;
}
/** exact-entry answers: a mixed number w n/d (sign on w, or on n when w is 0), a × 10^e, and k√r. */
export interface MixedNumber {
  w: number;
  n: number;
  d: number;
}
export interface StdForm {
  a: number;
  e: number;
}
export interface Surd {
  k: number;
  r: number;
}
export type ExactFormat = "fraction" | "mixed" | "ratio" | "standard" | "surd";
/** An array's shape (array-build). */
export interface Dims {
  rows: number;
  cols: number;
}

/** What a child submits (and what a perfect child would submit, for `Item.answer`). */
export type Answer = number | string | TensOnes | Point | Time | Fraction | Dims | (string | number)[] | [string, string][] | Point[] | MixedNumber | StdForm | Surd | CodeBlock[] | DocRow[] | Circuit | MagnetWork | LightWork | SheetWork | DataWork | DeskWork | Made;

/** How to compare a response with the expected answer. Inferred from the answer's shape when absent. */
export type AnswerCheck =
  | { kind: "number"; tolerance?: number; dp?: number; sf?: number } // dp / sf: the response must be the expected value rounded to that many decimal places / significant figures
  | { kind: "text"; caseSensitive?: boolean; keepPunctuation?: boolean; accept?: string[]; hyphens?: "any" | "strict"; keepFinalPunctuation?: boolean } // round 9: hyphens / final punctuation (§5)
  | { kind: "choice" }
  | { kind: "set" } // multi-select: order doesn't matter
  | { kind: "list"; accept?: Answer[]; anyOrder?: true | number[][] } // ordered list (accept: other correct orders; anyOrder: groups of positions whose values may come in any order, true = all)
  | { kind: "pairs" } // match-pairs / drag-sort: set of [a, b]
  | { kind: "point"; tolerance?: number }
  | { kind: "tens_ones" } // standard form only: 4 tens 7 ones, not 3 tens 17 ones
  | { kind: "blanks"; blanks: AnswerCheck[] } // fill-blanks: one check per blank
  // ---- added with the widget set (all additive; see src/core/grader) ----
  | { kind: "time"; hour24?: boolean; tolerance?: number } // {h, m}; 12-hour unless hour24 (3:00 = 15:00); tolerance in minutes
  | { kind: "total"; fewest?: boolean; coins?: number[] } // expected pence; response a number or a list of coins summed
  | { kind: "fraction"; exact?: boolean; simplest?: boolean; mixed?: "required" | "either" } // {n, d} or {w, n, d} by value (2/4 = 1/2) unless exact; simplest: lowest terms; mixed "required": a proper fraction part with the whole number taken out
  | { kind: "ratio"; simplest?: boolean } // list a : b (: c) by proportion (2 : 3 = 4 : 6) unless simplest
  | { kind: "standard" } // {a, e} = a × 10^e with 1 ≤ |a| < 10; expected a number or {a, e}
  | { kind: "surd"; simplest?: boolean } // {k, r} = k√r by value; simplest (default true): r has no square factor
  | { kind: "array"; orientation?: "either" | "exact" } // {rows, cols}; "either" accepts 4 × 3 for 3 × 4
  | { kind: "points"; tolerance?: number; ordered?: boolean } // a set of {x, y}
  | { kind: "line"; tolerance?: number } // every response point lies on the line through the first two expected points (≥ 2 distinct)
  | { kind: "polygon"; match?: "exact" | "translate" | "congruent"; closed?: boolean; sides?: number; area?: number; perimeter?: number }
  | { kind: "expression"; form?: ExpressionForm; vars?: string[]; angle?: "deg" | "rad"; constants?: string[]; notSameAs?: string[] } // algebraic equivalence (+ optional form); notSameAs: the question's own expression(s), which don't count as an answer
  | {
      kind: "equation"; // same solutions; number sentences: true and same numbers
      sameNumbers?: boolean;
      solvedFor?: string;
      vars?: string[];
      angle?: "deg" | "rad";
      /** Number sentences: the response must use this operation ("+", "-", "*", "/"; × ÷ − accepted), e.g. "uses × not +". */
      operation?: string;
      /** The response uses the same operations as the expected sentence (any order). */
      sameOperation?: boolean;
      /** Each side reads exactly like the expected side (sides may swap), e.g. "write the turnaround: 4 + 3 = 7". */
      sameOrder?: boolean;
      /** True sentences that don't count (e.g. the fact the child was given): "3 + 4 = 7". */
      notSameAs?: string[];
    }
  | { kind: "joined"; sep?: string; caseSensitive?: boolean; keepPunctuation?: boolean; accept?: string[] } // tiles joined into text
  /** A block program: right when it does what the expected program does, in every case (core/code/program.ts). */
  | ({ kind: "program" } & ProgramCheck)
  /** A page from the text editor: right when it meets every goal (core/doc/doc.ts). `start` is the page before the child's work. */
  | { kind: "document"; goals: DocGoal[]; start?: DocRow[] }
  /** A circuit: right when it meets every goal (core/circuit/circuit.ts). `start` is the circuit before the child's work. */
  | { kind: "circuit"; goals: CircuitGoal[]; start: Circuit }
  | { kind: "magnets"; goals: MagnetGoal[] }
  | { kind: "light"; goals: LightGoal[] }
  | { kind: "files"; goals: DeskGoal[] }
  /** Something made with a tool (core/making/making.ts): right when it meets every goal of the widget. */
  | { kind: "made"; spec: MakerSpec }
  | { kind: "sheet"; goals: SheetGoal[]; start: Cells }
  | { kind: "data"; goals: DataGoal[]; table: Table }
  /** Any response that makes `when` true is right ("give an example of…", counterexamples). `when` sees `response` and `answer`. */
  | { kind: "rule"; when: string }
  /** Several solutions: "x = 3 or x = −2", "x = ±√5", "none". Expected: a list of numbers or the same text. */
  | { kind: "roots"; var?: string; tolerance?: number; angle?: "deg" | "rad" }
  /** Inequalities: "−2 ≤ x < 5", "x ≤ −1 or x > 4". Same solution set on the real line. */
  | { kind: "inequality"; var?: string; tolerance?: number };

/** Misconception as data: matches a wrong response by value or by expression (see core/items/expr.ts). */
export interface MisconceptionRule {
  id: string;
  equals?: Answer;
  when?: string; // e.g. "response == b * 10 + a" — vars: the template's vars plus `response`
}

export type SceneName = string; // checked against the scene registry when packs load

export interface YourTurn {
  widget: WidgetSpec | LegacyWidgetSpec;
  answer: Answer;
  check?: AnswerCheck;
  /** Reactions keyed by "correct", a misconception id, or "other". Lines may use {name}, {answer}. */
  react: Record<string, string>;
  /** Optional mapping from a specific wrong response (JSON) to a reaction key. */
  diagnose?: { response: Answer; key: string }[];
  /** base-10-build with `answer: "blocks"` only: the exact blocks expected (default: the answer in its standard
   * form, 63 → 6 tens 3 ones). `answer` stays the target number. */
  blocks?: { hundreds?: number; tens: number; ones: number };
  /** equation-entry only: any true sentence with the same numbers is right (opts out of the form-check lint). `true` or the reason. */
  anyTrueSentence?: boolean | string;
  /**
   * Pip and the child do this step together. There is no scene to watch first: the widget is there while Pip talks, a miss
   * gets a hint and another go at the same work, and the step is done when it's right. The beat has no `scene`.
   */
  together?: boolean;
  /** With `together`: the widget starts from what the child made in the beat before (it becomes the widget's `start`). */
  carry?: boolean;
}

export interface Beat {
  /** Left out only when the child does the step (`yourTurn.together`). */
  scene?: SceneName;
  props?: Record<string, unknown>; // validated against the scene's param schema
  say: string; // buddy line; slots: {name} {item} {items} {setting}
  seconds?: number; // animation length (default 5)
  yourTurn?: YourTurn;
}

export interface Episode {
  id: string;
  title: string;
  beats: Beat[];
}

export interface Misconception {
  id: string;
  description: string; // for parents and reviewers
  reaction: string; // what the buddy says when it shows up; slots {answer}
  hint: string; // what the buddy offers on a second try
}

export interface ItemSpec {
  generator: string; // key into the generator registry ("template" = items declared as data)
  params?: Record<string, unknown>;
  band?: number; // difficulty band 1–3 (template generators pick ranges by band)
}

export interface ContentPack {
  unit: UnitId; // knowledge-point id, e.g. "MA.Y2.NPV.2.k1"
  version: string;
  reviewed: boolean; // flipped by a person after review
  draftedBy: string;
  sources: string[];
  /** Child-facing overrides of the knowledge point (title), school mapping, mastery rule. */
  meta?: { title?: string; schoolStep?: string; mastery?: Partial<MasteryRule> };
  intro: string; // buddy's "today let's learn…" line
  win: string; // celebration line
  parentTip?: string; // "Try together: …" in the weekly note
  episode: Episode;
  reteach: Episode; // shorter, different representation, used after a failed quiz
  items: ItemSpec[];
  misconceptions: Misconception[];
}

export type { Rep };
