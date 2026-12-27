// Params validation per widget: good specs pass, malformed specs and spec/answer mismatches are reported,
// and each widget's default answer check follows its spec.
import type { Visual } from "../src/core/content/types";
import { defaultCheck, VISUAL_SCHEMA, widgetProblems } from "../src/core/content/schemas";
import { splitText } from "../src/core/content/text";
import { check } from "../src/core/schema";

const ok = (w: unknown, a: unknown) => expect(widgetProblems(w, "w", a)).toEqual([]);
const bad = (w: unknown, a: unknown, match: RegExp) => expect(widgetProblems(w, "w", a).join("; ")).toMatch(match);
const grid = { x: [-5, 5], y: [-5, 5] };

describe("read-and-answer widgets (number-line-read, chart-read, graph-read, measure-read, audio-choice)", () => {
  const line = { min: 0, max: 20, step: 2, arrow: 8 };
  it("number pad by default, options or text when given", () => {
    ok({ type: "number-line-read", line }, 8);
    bad({ type: "number-line-read", line }, 8.5, /allowDecimal/);
    ok({ type: "number-line-read", line, allowDecimal: true }, 8.5);
    bad({ type: "number-line-read", line: { ...line, arrow: 30 } }, 30, /off the line/);
    const opts = [{ label: "8", value: "8" }, { label: "9", value: "9" }];
    ok({ type: "chart-read", chart: { kind: "pictogram", categories: ["a"], values: [4], key: 2 }, options: opts }, "8");
    bad({ type: "chart-read", chart: { kind: "pictogram", categories: ["a"], values: [4], key: 2 }, options: opts }, "7", /not one of the options/);
    ok({ type: "graph-read", graph: { kind: "grid", ...grid }, input: "text" }, "positive");
    bad({ type: "measure-read", instrument: { kind: "ruler", max: "ten" } }, 3, /instrument\.max/);
    ok({ type: "audio-choice", say: "forty-two" }, 42);
    bad({ type: "audio-choice", say: "" }, 42, /must not be empty/);
  });
  it("number-entry: the pad must have the keys for the answer", () => {
    bad({ type: "number-entry" }, 0.2, /allowDecimal/);
    bad({ type: "number-entry" }, -3, /allowNegative/);
    ok({ type: "number-entry", allowDecimal: true, allowNegative: true }, -0.2);
    ok({ type: "number-entry" }, 12);
  });
  it("default check follows the response mode", () => {
    expect(defaultCheck({ type: "chart-read", chart: { kind: "none" } } as never)).toEqual({ kind: "number" });
    expect(defaultCheck({ type: "chart-read", chart: { kind: "none" }, input: "text" } as never)).toEqual({ kind: "text" });
    expect(defaultCheck({ type: "chart-read", chart: { kind: "none" }, options: [] } as never)).toEqual({ kind: "choice" });
  });
});

describe("clock-read / clock-set", () => {
  it("validates times and faces", () => {
    ok({ type: "clock-read", time: { h: 3, m: 15 } }, { h: 3, m: 15 });
    bad({ type: "clock-read", time: { h: 25, m: 0 } }, { h: 1, m: 0 }, /time\.h/);
    bad({ type: "clock-read", time: { h: 3, m: 0 }, numerals: "greek" }, { h: 3, m: 0 }, /numerals/);
    ok({ type: "clock-set", step: 15, style: "digital", hour24: true }, { h: 15, m: 45 });
  });
  it("clock-set answers must be reachable with the minute step", () => {
    bad({ type: "clock-set" }, { h: 3, m: 7 }, /step 5/);
    ok({ type: "clock-set", step: 1 }, { h: 3, m: 7 });
  });
  it("12-hour by default, 24-hour when the face is", () => {
    expect(defaultCheck({ type: "clock-set" } as never)).toEqual({ kind: "time", hour24: undefined });
    expect(defaultCheck({ type: "clock-read", time: { h: 1, m: 0 }, hour24: true } as never)).toEqual({ kind: "time", hour24: true });
  });
});

describe("coin-select / money-entry", () => {
  it("coins are UK coins in pence", () => {
    ok({ type: "coin-select", coins: [50, 20, 10, 5] }, 35);
    bad({ type: "coin-select", coins: [50, 25] }, 25, /not a UK coin/);
  });
  it("the amount must be makeable from the purse", () => {
    bad({ type: "coin-select", coins: [20, 10] }, 35, /can't be made/);
    ok({ type: "coin-select", coins: [5], unlimited: true }, 35);
    ok({ type: "coin-select", coins: [20, 10, 10, 5], fewest: true }, 30); // 20p + 10p is in the purse
    bad({ type: "coin-select", coins: [10, 10, 5, 5, 5, 5], fewest: true }, 30, /fewest/); // fewest is 3 × 10p, purse has 2
  });
  it("money-entry answers are whole pence", () => {
    ok({ type: "money-entry", unit: "£" }, 345);
    bad({ type: "money-entry" }, 3.45, /whole number of pence/);
    bad({ type: "money-entry", unit: "$" }, 345, /unit/);
  });
});

describe("shade-fraction", () => {
  it("the fraction must be showable on the parts", () => {
    ok({ type: "shade-fraction", parts: 8 }, { n: 3, d: 4 });
    bad({ type: "shade-fraction", parts: 6 }, { n: 1, d: 4 }, /can't be shaded/);
    bad({ type: "shade-fraction", parts: 8, exact: true }, { n: 3, d: 4 }, /exact/);
    bad({ type: "shade-fraction", parts: 4, preset: [5] }, { n: 1, d: 4 }, /preset/);
    ok({ type: "shade-fraction", parts: 100, shape: "grid", rows: 10 }, { n: 35, d: 100 });
  });
});

describe("table-fill / bar-model", () => {
  it("one answer per blank", () => {
    ok({ type: "table-fill", header: ["x", 1, 2], rows: [["y", 3, null]] }, [5]);
    bad({ type: "table-fill", rows: [["y", 3, null]] }, [5, 6], /one entry per blank cell \(1\)/);
    bad({ type: "table-fill", rows: [["y", 3, 4]] }, [], /at least one blank/);
    ok({ type: "bar-model", bars: [{ total: null, parts: [{ value: 3 }, { value: null }] }] }, [10, 7]);
    bad({ type: "bar-model", bars: [{ parts: [{ value: 3 }, { value: 4 }] }] }, [], /at least one blank/);
  });
});

describe("shape-pick / array-build / tally / place-objects / chart-build", () => {
  const shapes = [{ value: "a", visual: { kind: "shape", shape: "hexagon" } }, { value: "b", visual: { kind: "shape", shape: "cube" } }];
  it("shape-pick", () => {
    ok({ type: "shape-pick", shapes }, "a");
    ok({ type: "shape-pick", shapes, multiple: true }, ["a", "b"]);
    bad({ type: "shape-pick", shapes: [{ value: "a", visual: { kind: "shape", shape: "blob" } }, shapes[1]] }, "a", /shape/);
    expect(defaultCheck({ type: "shape-pick", shapes, multiple: true } as never)).toEqual({ kind: "set" });
  });
  it("array-build", () => {
    ok({ type: "array-build" }, { rows: 3, cols: 4 });
    bad({ type: "array-build", maxCols: 3 }, { rows: 3, cols: 4 }, /doesn't fit/);
  });
  it("tally: a count for one row, a list for several", () => {
    ok({ type: "tally", rows: [{ label: "cats" }] }, 7);
    ok({ type: "tally", rows: [{ label: "cats" }, { label: "dogs", start: 2 }] }, [7, 3]);
    bad({ type: "tally", rows: [{ label: "cats" }, { label: "dogs", start: 2 }] }, [7, 1], /below the tally/);
    expect(defaultCheck({ type: "tally", rows: [{ label: "x" }] } as never)).toEqual({ kind: "number" });
  });
  it("place-objects: capacity and pool", () => {
    ok({ type: "place-objects", zones: [{ kind: "ten-frame" }, { kind: "ten-frame" }] }, [10, 4]);
    bad({ type: "place-objects", zones: [{ kind: "ten-frame" }] }, 11, /more than its zone holds/);
    bad({ type: "place-objects", zones: [{ kind: "plate" }, { kind: "plate" }], pool: 6 }, [4, 4], /more objects than the pool/);
  });
  it("chart-build: one value per category, on the step, pictograms need a key", () => {
    ok({ type: "chart-build", chart: "bar", categories: ["a", "b"], max: 10 }, [3, 4]);
    bad({ type: "chart-build", chart: "bar", categories: ["a", "b"], max: 10, step: 2 }, [3, 4], /multiple of 2/);
    bad({ type: "chart-build", chart: "pictogram", categories: ["a"], max: 10 }, [4], /needs a key/);
    ok({ type: "chart-build", chart: "pictogram", categories: ["a"], max: 10, key: 2, step: 1 }, [3]);
  });
});

describe("grids: plot-point / graph-draw / shape-draw", () => {
  it("points on the grid and on the snap", () => {
    ok({ type: "plot-point", grid }, { x: 2, y: -3 });
    bad({ type: "plot-point", grid }, { x: 7, y: 0 }, /off the grid/);
    bad({ type: "plot-point", grid }, { x: 0.5, y: 0 }, /between grid steps/);
    ok({ type: "plot-point", grid, snap: 0.5 }, { x: 0.5, y: 0 });
    ok({ type: "plot-point", grid, count: 2 }, [{ x: 1, y: 1 }, { x: 2, y: 2 }]);
    expect(defaultCheck({ type: "plot-point", grid, count: 2 } as never)).toEqual({ kind: "points" });
  });
  it("graph-draw and shape-draw", () => {
    ok({ type: "graph-draw", grid }, [{ x: 0, y: 1 }, { x: 1, y: 3 }]);
    bad({ type: "graph-draw", grid }, [{ x: 0, y: 1 }], /at least two/);
    expect(defaultCheck({ type: "graph-draw", grid } as never)).toEqual({ kind: "line" });
    ok({ type: "shape-draw", grid, match: "congruent" }, [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 2 }]);
    bad({ type: "shape-draw", grid }, [{ x: 0, y: 0 }, { x: 2, y: 0 }], /corners/);
    bad({ type: "shape-draw", grid: { x: [0, 5] } }, [], /grid\.y/);
  });
});

describe("maths entry", () => {
  it("answers must be readable maths", () => {
    ok({ type: "equation-entry" }, "3 + 4 = 7");
    bad({ type: "equation-entry" }, "3 + 4", /needs an "="/);
    ok({ type: "algebra-entry", vars: ["x"], form: "factorised" }, "(x + 2)(x + 3)");
    bad({ type: "algebra-entry", vars: ["x"] }, "3x +", /can't be read/);
    bad({ type: "algebra-entry", vars: ["xy"] }, "x", /single letters/);
    bad({ type: "algebra-entry", vars: ["x"], form: "neat" }, "x", /form/);
  });
});

describe("text widgets", () => {
  it("highlight-text: answers are unit indices", () => {
    ok({ type: "highlight-text", text: "The cat sat." }, "1");
    bad({ type: "highlight-text", text: "The cat sat." }, "3", /"0"–"2"/);
    ok({ type: "highlight-text", text: "One. Two! Three?", unit: "sentence", multiple: true }, ["0", "2"]);
  });
  it("splits words, punctuation, sentences and author segments", () => {
    expect(splitText("Don't stop, Sam!").units).toEqual(["Don't", "stop", "Sam"]);
    expect(splitText("Don't stop, Sam!", "word", true).units).toEqual(["Don't", "stop", ",", "Sam", "!"]);
    expect(splitText("It rained. We stayed in! Why?", "sentence").units).toEqual(["It rained.", "We stayed in!", "Why?"]);
    expect(splitText("When it rained, | we stayed in.", "segment").units).toEqual(["When it rained,", "we stayed in."]);
    expect(splitText("“Hi,” said Mo.").units).toEqual(["Hi", "said", "Mo"]);
    expect(splitText("a well-known fact").units).toEqual(["a", "well-known", "fact"]);
  });
  it("sentence-build / word-build answers must be makeable from the tiles", () => {
    ok({ type: "sentence-build", cards: ["the", "dog", "ran"] }, "the dog ran");
    bad({ type: "sentence-build", cards: ["the", "dog", "ran"] }, "the cat ran", /can't be built/);
    ok({ type: "word-build", tiles: ["sh", "i", "p"] }, "ship");
    ok({ type: "word-build", tiles: ["sh", "i", "p"] }, ["sh", "i", "p"]);
    bad({ type: "word-build", tiles: ["sh", "i", "p"] }, "shop", /can't be built/);
  });
  it("label-diagram: targets in %, one pair per target, enough labels", () => {
    const base = { kind: "picture", src: "/pictures/plant.svg", alt: "a plant" };
    const targets = [{ value: "a", x: 10, y: 20 }, { value: "b", x: 50, y: 90 }];
    const labels = [{ label: "leaf", value: "leaf" }, { label: "root", value: "root" }];
    ok({ type: "label-diagram", base, targets, labels }, [["a", "leaf"], ["b", "root"]]);
    bad({ type: "label-diagram", base, targets, labels: labels.slice(0, 1) }, [["a", "leaf"], ["b", "leaf"]], /one label per target/);
    bad({ type: "label-diagram", base, targets: [{ value: "a", x: 120, y: 0 }], labels }, [["a", "leaf"]], /above 100/);
    bad({ type: "label-diagram", base: { kind: "picture", src: "https://example.com/x.png", alt: "x" }, targets, labels }, [], /same-origin/);
  });
});

describe("visuals", () => {
  const v = (x: unknown) => check(VISUAL_SCHEMA, x, "v");
  it("accepts each new visual kind", () => {
    const good: Visual[] = [
      { kind: "clock", h: 9, m: 45, style: "both", hour24: true },
      { kind: "coins", coins: [200, 100, 50, 1], total: true },
      { kind: "fraction", shape: "circle", parts: 8, shaded: [0, 2] },
      { kind: "fraction_wall", rows: [1, 2, 3, 4], shaded: [0, 1] },
      { kind: "bar_model", bars: [{ total: 10, parts: [{ value: 4 }, { value: null }] }] },
      { kind: "thermometer", min: -10, max: 30, major: 10, minor: 2, value: -4, unit: "°C" },
      { kind: "protractor", angle: 65 },
      { kind: "bar_chart", categories: ["a", "b"], series: [{ name: "Y5", values: [1, 2] }, { name: "Y6", values: [2, 3] }] },
      { kind: "pie_chart", categories: ["a", "b"], values: [1, 3], percent: true },
      { kind: "line_graph", x: [0, 1, 2], series: [{ values: [1, null, 3] }] },
      { kind: "stem_leaf", values: [12, 15, 21], key: "1 | 2 means 12" },
      { kind: "venn", sets: ["even", "multiple of 3"], regions: { A: [2, 4], AB: [6], B: [3], outside: [1] } },
      { kind: "carroll", cols: ["even", "not even"], rows: ["> 10", "not > 10"], cells: [[[12], [13]], [[4], [5]]] },
      { kind: "grid", x: [0, 10], y: [0, 10], polygons: [{ points: [{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 1, y: 4 }], label: "A" }] },
      { kind: "diagram", w: 100, h: 100, elements: [{ el: "circle", x: 50, y: 50, r: 20, fill: "#fde047" }, { el: "text", x: 50, y: 90, text: "Sun" }] },
      { kind: "row", items: [{ kind: "shape", shape: "cone" }, { kind: "audio", say: "cone" }] },
    ];
    for (const g of good) expect(v(g), g.kind).toEqual([]);
  });
  it("rejects bad ones", () => {
    expect(v({ kind: "venn", sets: ["a", "b"], regions: { D: [1] } }).join()).toMatch(/unknown region/);
    expect(v({ kind: "diagram", w: 10, h: 10, elements: [{ el: "path", d: "M 0 0 <script>" }] }).join()).toMatch(/path data/);
    expect(v({ kind: "diagram", w: 10, h: 10, elements: [{ el: "rect", x: 0, y: 0, w: 1, h: 1, fill: "url(x)" }] }).join()).toMatch(/colour/);
    expect(v({ kind: "row", items: [{ kind: "nope" }] }).join()).toMatch(/kind/);
    expect(v({ kind: "picture", src: "//evil.example/x.png", alt: "x" }).join()).toMatch(/same-origin/);
  });
});
