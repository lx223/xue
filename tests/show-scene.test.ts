// Every representation visual in src/visuals must render in the Show scene (episodes rendered blank for the
// newer visuals before round 3). Samples are harvested from the packs, with hand-written ones for the rest.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { VISUAL_SCHEMA } from "../src/core/content/schemas";
import type { Visual } from "../src/core/content/types";
import { check, type Schema } from "../src/core/schema";
import { ShowContent } from "../src/scenes/library/generic";

const KINDS = Object.keys((VISUAL_SCHEMA as Extract<Schema, { t: "tagged" }>).cases);

const EXTRA: Visual[] = [
  { kind: "pictures", pic: "apple", count: 5, crossed: 2, layout: "scatter" },
  { kind: "picture_scene", items: [{ pic: "table", x: 50, y: 59, size: 56 }, { pic: "cat", x: 50, y: 59, size: 16 }] },
  { kind: "balance", left: [{ pic: "teddy", count: 1 }], right: [{ pic: "cube", count: 3 }], down: "left" },
  { kind: "fingers", n: 7 },
  { kind: "flash", ms: 1500, start: "auto", visual: { kind: "pictures", pic: "counter", count: 4, layout: "dice" } },
  { kind: "protractor", angle: 60 },
  { kind: "dot_plot", categories: ["1", "2", "3"], values: [2, 4, 1] },
  { kind: "pie_chart", categories: ["red", "blue"], values: [3, 1] },
  { kind: "line_graph", x: [1, 2, 3], series: [{ values: [2, 5, 3] }] },
  { kind: "stem_leaf", values: [12, 15, 23, 27, 31] },
  { kind: "carroll", cols: ["even", "not even"], rows: ["> 10", "≤ 10"], cells: [[[12], [13]], [[4], [7]]] },
  { kind: "picture", src: "/icon.svg", alt: "Pip" },
  { kind: "icon", icon: "hedgehog", label: "hedgehog" },
  { kind: "audio", say: "cat" },
  { kind: "marked", text: "un[happy]" },
  { kind: "passage", title: "The fox", text: "A fox ran. It hid.", read: true },
  { kind: "bar_chart", categories: ["a", "b"], values: [3, 5] },
  { kind: "venn", sets: ["even", "> 5"], regions: { "0": [2, 4], "1": [7], "01": [6, 8] } },
  // Round 9 (early years): non-standard units, picture labels, sizes, unmarked lines
  { kind: "unit_measure", object: "pencil", length: 5, unit: "cube" },
  { kind: "unit_measure", object: "plant", length: 4, unit: "cube", gaps: true },
  { kind: "pictures", pic: "hoop", count: 1, colour: "red", size: "large" },
  { kind: "table", header: ["Fruit", "How many"], rows: [["apples", 3], ["pears", 2]], rowPics: ["apple", "pear"] },
  { kind: "pictogram", key: 1, categories: ["cats", "dogs"], values: [3, 2], pics: ["cat", "dog"] },
  { kind: "number_line", min: 0, max: 20, unmarked: true, arrow: 13 },
  { kind: "jug", max: 5, major: 1, value: 3, numbers: false },
  // Round 8 (KS2): written methods, fraction number lines
  { kind: "written", method: "long-div", a: 432, b: 15 },
  { kind: "written", method: "add", a: 347, b: 285, show: "question" },
  { kind: "number_line", min: 0, max: 2, denominator: 4, marks: ["3/4", "1 1/2"], mixed: true },
  // Computing: block programs and pretend screens
  { kind: "code", code: [{ do: "repeat", times: 2, body: [{ do: "move" }] }], world: { cols: 4, rows: 2, start: [0, 0] }, ran: true },
  { kind: "screen", app: "chat", rows: [{ t: "Hello!", as: "them", from: "Mei" }] },
  // Round 6 (secondary maths)
  { kind: "tree", branches: [{ label: "H", p: "1/2", children: [{ label: "H", p: "1/2" }, { label: "T", p: null }] }, { label: "T", p: "1/2" }] },
  { kind: "box_plot", min: 0, max: 20, rows: [{ min: 2, q1: 5, med: 8, q3: 12, max: 18 }] },
  { kind: "histogram", bins: [{ from: 0, to: 10, f: 20 }, { from: 10, to: 30, f: 60 }] },
  { kind: "figure", points: { A: [0, 0], B: [4, 0], C: [0, 3] }, polygons: [{ points: ["A", "B", "C"], sides: ["4", "5", "3"] }], angles: [{ at: "A", from: "B", to: "C", right: true }] },
] as unknown as Visual[];

// Concrete visuals (no template expressions) found anywhere in the packs.
const packs = import.meta.glob("../src/content/packs/**/*.json", { eager: true, import: "default" });
const harvested: Visual[] = [];
const walk = (x: unknown) => {
  if (Array.isArray(x)) return x.forEach(walk);
  if (x && typeof x === "object") {
    const k = (x as { kind?: unknown }).kind;
    if (typeof k === "string" && KINDS.includes(k) && !check(VISUAL_SCHEMA, x).length) harvested.push(x as Visual);
    Object.values(x).forEach(walk);
  }
};
walk(Object.values(packs));

const sampleFor = (kind: string) =>
  [...EXTRA, ...harvested].filter((v) => v.kind === kind && !check(VISUAL_SCHEMA, v).length);

const render = (v: Visual, t = 1) => renderToStaticMarkup(h(ShowContent, { visual: v, t }));
const BLANK = render({ kind: "none" }).length;

describe("Show scene draws every visual", () => {
  it("has a valid sample for every visual kind in VISUAL_SCHEMA", () => {
    expect(KINDS.filter((k) => !sampleFor(k).length)).toEqual([]);
  });
  for (const kind of KINDS.filter((k) => k !== "none")) {
    it(`${kind} is not blank`, () => {
      for (const v of sampleFor(kind).slice(0, 5)) {
        const html = render(v);
        expect(html.length, JSON.stringify(v).slice(0, 80)).toBeGreaterThan(BLANK + 60);
        expect(html).not.toContain("picture not available");
      }
    });
  }

  it("things in groups appear one by one, in groups that are there from the start", () => {
    const groups: Visual = { kind: "objects", count: 12, groups: 3 };
    const [start, half, end] = [0, 1 / 3, 1].map((t) => render(groups, t));
    const boxes = (html: string) => html.match(/viewBox="[^"]*"|<rect[^>]*>/g);
    expect(boxes(start)).toEqual(boxes(end));
    expect([start, half, end].map((html) => html.match(/<circle/g)?.length ?? 0)).toEqual([0, 6, 12]);
  });
});
