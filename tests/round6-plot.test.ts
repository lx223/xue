// Round 6: function plots on the grid (curves, asymptotes, shading, strips, circles, arrows, fit scaling).
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { VISUAL_SCHEMA } from "../src/core/content/schemas";
import { check } from "../src/core/schema";
import { compileFn, samplePieces, strips } from "../src/visuals/plot";
import { GridSVG } from "../src/visuals/grid";
import type { GridSpec } from "../src/core/content/types";

describe("function plots", () => {
  it("compiles typed functions, in degrees when asked", () => {
    expect(compileFn("x^2 - 3x + 2")(1)).toBe(0);
    expect(compileFn("sin(x)", "deg")(30)).toBe(0.5);
    expect(Number.isNaN(compileFn("q + 1")(1))).toBe(true); // only x
  });
  it("breaks curves at poles and gaps", () => {
    expect(samplePieces(compileFn("1/x"), -5, 5, { y0: -5, y1: 5 }).length).toBe(2);
    expect(samplePieces(compileFn("tan(x)", "deg"), 0, 360, { y0: -5, y1: 5 }).length).toBe(3);
    expect(samplePieces(compileFn("sqrt(x)"), -4, 4, { y0: -1, y1: 3 }).length).toBe(1);
    expect(samplePieces(compileFn("x^2"), -3, 3, { y0: 0, y1: 9 }).length).toBe(1);
  });
  it("makes strips for area estimates", () => {
    const t = strips(compileFn("x^2"), 0, 2, 2, "trapezium");
    expect(t).toHaveLength(2);
    expect(t[1].map((p) => p.y)).toEqual([0, 1, 4, 0]);
    expect(strips(compileFn("x"), 0, 2, 2, "mid")[0][1].y).toBe(0.5);
  });
  it("validates functions and new grid fields", () => {
    const g = { kind: "grid", x: [-5, 5], y: [-5, 5] };
    expect(check(VISUAL_SCHEMA, { ...g, curves: [{ fn: "x^2 - 1", label: "y" }], asymptotes: [{ x: 1 }], shade: [{ fn: "x", from: 0, to: 2 }] })).toEqual([]);
    expect(check(VISUAL_SCHEMA, { ...g, curves: [{ fn: "x^2 + y" }] }).join()).toMatch(/can't read/);
    expect(check(VISUAL_SCHEMA, { ...g, lines: [{ from: { x: 0, y: 0 }, to: { x: 2, y: 1 }, arrow: true }], circles: [{ centre: { x: 0, y: 0 }, r: 3 }] })).toEqual([]);
  });
  it("draws them", () => {
    const g = {
      x: [0, 360], y: [-2, 2], fit: true, yStep: 0.5, curves: [{ fn: "sin(x)", angle: "deg", label: "y = sin x" }],
      asymptotes: [{ y: 1 }], shade: [{ fn: "sin(x)", from: 0, to: 180, angle: "deg" }], strips: [{ fn: "sin(x)", from: 0, to: 180, n: 3, angle: "deg" }],
      lines: [{ from: { x: 0, y: 0 }, to: { x: 90, y: 1 }, arrow: true }],
    } as unknown as GridSpec;
    const html = renderToStaticMarkup(h(GridSVG, { grid: g }));
    expect(html).toContain("grid-curve");
    expect(html).toContain("y = sin x");
    expect(html).toContain("clipPath");
    expect(html).not.toContain("NaN");
  });
  it("leaves grids without the new fields exactly as before", () => {
    const g = { x: [-3, 3], y: [-3, 3], points: [{ x: 1, y: 2, label: "A" }] } as GridSpec;
    const html = renderToStaticMarkup(h(GridSVG, { grid: g }));
    expect(html).not.toContain("grid-curve");
    expect(html).toContain('viewBox="0 0 560 560"');
  });
});
