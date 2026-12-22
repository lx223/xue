// Round 6: probability trees, box plots and histograms.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { VISUAL_SCHEMA } from "../src/core/content/schemas";
import { check } from "../src/core/schema";
import { BoxPlotSVG, HistogramSVG, niceTicks, TreeSVG } from "../src/visuals/stats";

describe("statistics visuals", () => {
  it("validate their data", () => {
    const tree = { kind: "tree", branches: [{ label: "H", p: 0.5, children: [{ label: "H" }, { label: "T", p: null }] }, { label: "T", p: "1/2" }] };
    expect(check(VISUAL_SCHEMA, tree)).toEqual([]);
    expect(check(VISUAL_SCHEMA, { ...tree, branches: [{ p: 1 }] }).join()).toMatch(/label/);
    const box = { kind: "box_plot", min: 0, max: 20, rows: [{ min: 2, q1: 5, med: 8, q3: 12, max: 18 }] };
    expect(check(VISUAL_SCHEMA, box)).toEqual([]);
    expect(check(VISUAL_SCHEMA, { ...box, rows: [{ min: 2, q1: 9, med: 8, q3: 12, max: 18 }] }).join()).toMatch(/min ≤ q1/);
    expect(check(VISUAL_SCHEMA, { ...box, max: 10 }).join()).toMatch(/outside the scale/);
    expect(check(VISUAL_SCHEMA, { kind: "histogram", bins: [{ from: 0, to: 10, f: 4 }] })).toEqual([]);
    expect(check(VISUAL_SCHEMA, { kind: "histogram", bins: [{ from: 10, to: 10, f: 4 }] }).join()).toMatch(/more than from/);
  });
  it("draw: blanks as ?, density heights, box parts", () => {
    const t = renderToStaticMarkup(h(TreeSVG, { branches: [{ label: "red", p: "3/5", children: [{ label: "red", p: null }] }], outcomes: ["?"] }));
    expect(t).toContain("3/5");
    expect(t).toContain(">?<");
    const hg = renderToStaticMarkup(h(HistogramSVG, { bins: [{ from: 0, to: 10, f: 20 }, { from: 10, to: 30, f: 20 }] }));
    const heights = [...hg.matchAll(/<rect x="[^"]+" y="[^"]+" width="[^"]+" height="([^"]+)" fill="#3b82f633"/g)].map((m) => Number(m[1]));
    expect(heights[0]).toBeCloseTo(heights[1] * 2, 6); // same frequency, double width → half the height
    expect(hg).toContain("Frequency density");
    const bp = renderToStaticMarkup(h(BoxPlotSVG, { min: 0, max: 20, rows: [{ min: 2, q1: 5, med: 8, q3: 12, max: 18, outliers: [19] }] }));
    expect(bp).toContain("×");
    expect(bp).not.toContain("NaN");
  });
  it("picks nice ticks", () => {
    expect(niceTicks(0, 50, 10)).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
    expect(niceTicks(0, 1, 4)).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });
});
