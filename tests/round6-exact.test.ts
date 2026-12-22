// Round 6: exact-entry (fractions, mixed numbers, ratios, standard form, surds) and the figure visual.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultCheck, VISUAL_SCHEMA, widgetProblems } from "../src/core/content/schemas";
import { answersEqual } from "../src/core/grader/grade";
import { check } from "../src/core/schema";
import { exactAnswer, readBox } from "../src/widgets/kinds/exact-entry";
import { angleSweep, FigureSVG } from "../src/visuals/figure";
import type { AnswerCheck, FigureSpec } from "../src/core/content/types";

const eq = (e: unknown, r: unknown, c: AnswerCheck) => answersEqual(e as never, r as never, c);

describe("exact-entry grading", () => {
  it("fractions by value; simplest when asked", () => {
    const c = defaultCheck({ type: "exact-entry", format: "fraction" } as never)!;
    expect(eq({ n: 1, d: 2 }, { n: 2, d: 4 }, c)).toBe(true);
    const s = defaultCheck({ type: "exact-entry", format: "fraction", simplest: true } as never)!;
    expect(eq({ n: 1, d: 2 }, { n: 2, d: 4 }, s)).toBe(false);
    expect(eq({ n: 1, d: 2 }, { n: 1, d: 2 }, s)).toBe(true);
    expect(eq({ n: -3, d: 4 }, { n: -3, d: 4 }, s)).toBe(true);
    expect(eq({ n: 0, d: 1 }, { n: 0, d: 5 }, s)).toBe(true);
  });
  it("the old fraction check is unchanged for {n, d}", () => {
    expect(eq({ n: 1, d: 2 }, { n: 2, d: 4 }, { kind: "fraction" })).toBe(true);
    expect(eq({ n: 1, d: 2 }, { n: 2, d: 4 }, { kind: "fraction", exact: true })).toBe(false);
    expect(eq({ n: 1, d: 2 }, { n: 1, d: 0 }, { kind: "fraction" })).toBe(false);
  });
  it("mixed numbers: whole number taken out unless either", () => {
    const req = defaultCheck({ type: "exact-entry", format: "mixed" } as never)!;
    expect(req).toEqual({ kind: "fraction", mixed: "required" });
    expect(eq({ w: 2, n: 1, d: 3 }, { w: 2, n: 1, d: 3 }, req)).toBe(true);
    expect(eq({ w: 2, n: 1, d: 3 }, { w: 1, n: 4, d: 3 }, req)).toBe(false);
    expect(eq({ w: 2, n: 1, d: 3 }, { w: 0, n: 7, d: 3 }, req)).toBe(false);
    expect(eq({ w: 2, n: 1, d: 3 }, { w: 0, n: 7, d: 3 }, { kind: "fraction", mixed: "either" })).toBe(true);
    expect(eq({ w: -3, n: 1, d: 2 }, { w: -3, n: 1, d: 2 }, req)).toBe(true);
    expect(eq({ w: -3, n: 1, d: 2 }, { w: 3, n: 1, d: 2 }, req)).toBe(false);
    expect(eq({ n: 7, d: 3 }, { w: 2, n: 1, d: 3 }, req)).toBe(true); // expected may be improper
  });
  it("ratios by proportion; simplest when asked", () => {
    expect(eq([2, 3], [4, 6], { kind: "ratio" })).toBe(true);
    expect(eq([2, 3], [4, 6], { kind: "ratio", simplest: true })).toBe(false);
    expect(eq([2, 3], [3, 2], { kind: "ratio" })).toBe(false);
    expect(eq([2, 3, 5], [2, 3, 5], { kind: "ratio", simplest: true })).toBe(true);
    expect(eq([1, 2], [0.5, 1], { kind: "ratio", simplest: true })).toBe(false);
    expect(eq([1, 2], [0, 0], { kind: "ratio" })).toBe(false);
  });
  it("standard form: value and 1 ≤ |a| < 10", () => {
    expect(eq(240000, { a: 2.4, e: 5 }, { kind: "standard" })).toBe(true);
    expect(eq(240000, { a: 24, e: 4 }, { kind: "standard" })).toBe(false);
    expect(eq({ a: 3.4, e: -4 }, { a: 3.4, e: -4 }, { kind: "standard" })).toBe(true);
    expect(eq({ a: 3.4, e: -4 }, { a: 3.4, e: -3 }, { kind: "standard" })).toBe(false);
    expect(eq(-0.005, { a: -5, e: -3 }, { kind: "standard" })).toBe(true);
  });
  it("surds: value, exactly, square-free unless simplest is false", () => {
    expect(eq({ k: 6, r: 2 }, { k: 6, r: 2 }, { kind: "surd" })).toBe(true);
    expect(eq({ k: 6, r: 2 }, { k: 3, r: 8 }, { kind: "surd" })).toBe(false);
    expect(eq({ k: 6, r: 2 }, { k: 3, r: 8 }, { kind: "surd", simplest: false })).toBe(true);
    expect(eq({ k: 6, r: 2 }, { k: 1, r: 72 }, { kind: "surd", simplest: false })).toBe(true);
    expect(eq({ k: 6, r: 2 }, { k: -6, r: 2 }, { kind: "surd" })).toBe(false);
    expect(eq(5, { k: 5, r: 1 }, { kind: "surd" })).toBe(true);
  });
  it("authoring checks catch answers that would fail their own form", () => {
    const wp = (w: object, a: unknown) => widgetProblems({ type: "exact-entry", ...w }, "w", a);
    expect(wp({ format: "fraction", simplest: true }, { n: 2, d: 4 }).join()).toMatch(/lowest terms/);
    expect(wp({ format: "mixed" }, { n: 7, d: 3 }).join()).toMatch(/improper/);
    expect(wp({ format: "mixed", mixed: "either" }, { n: 7, d: 3 })).toEqual([]);
    expect(wp({ format: "ratio", parts: 3 }, [1, 2]).join()).toMatch(/3 positive numbers/);
    expect(wp({ format: "standard" }, { a: 24, e: 4 }).join()).toMatch(/1 ≤ \|a\| < 10/);
    expect(wp({ format: "surd" }, { k: 1, r: 8 }).join()).toMatch(/not simplest/);
    expect(wp({ format: "nope" }, 1).join()).toMatch(/format/);
  });
});

describe("exact-entry input", () => {
  it("reads boxes", () => {
    expect(readBox("−3", { negative: true })).toBe(-3);
    expect(readBox("-3")).toBeUndefined();
    expect(readBox("2.5")).toBeUndefined();
    expect(readBox("2.5", { decimal: true })).toBe(2.5);
  });
  it("builds answers, with blank whole = 0 and blank k = 1", () => {
    expect(exactAnswer("fraction", { n: "3", d: "4" })).toEqual({ n: 3, d: 4 });
    expect(exactAnswer("fraction", { n: "3", d: "0" })).toBeUndefined();
    expect(exactAnswer("mixed", { n: "1", d: "2" })).toEqual({ w: 0, n: 1, d: 2 });
    expect(exactAnswer("ratio", { p0: "2", p1: "3", p2: "4" }, 3)).toEqual([2, 3, 4]);
    expect(exactAnswer("ratio", { p0: "2" }, 2)).toBeUndefined();
    expect(exactAnswer("standard", { a: "2.4", e: "-3" })).toEqual({ a: 2.4, e: -3 });
    expect(exactAnswer("surd", { r: "5" })).toEqual({ k: 1, r: 5 });
    expect(exactAnswer("surd", { k: "-", r: "5" })).toEqual({ k: -1, r: 5 });
  });
});

describe("figure visual", () => {
  const tri = { kind: "figure", points: { A: [0, 0], B: [4, 0], C: [0, 3] }, polygons: [{ points: ["A", "B", "C"], sides: ["4 cm", "5 cm", "3 cm"] }], angles: [{ at: "A", from: "B", to: "C", right: true }] };
  it("validates names and sizes", () => {
    expect(check(VISUAL_SCHEMA, tri)).toEqual([]);
    expect(check(VISUAL_SCHEMA, { ...tri, segments: [{ a: "A", b: "Q" }] }).join()).toMatch(/"Q" is not one of its points/);
    expect(check(VISUAL_SCHEMA, { kind: "figure", points: { O: [0, 0] }, circles: [{ centre: "O" }] }).join()).toMatch(/needs r or through/);
    expect(check(VISUAL_SCHEMA, { kind: "figure", points: {}, view: [0, 0, -1, 1] }).join()).toMatch(/view/);
    expect(check(VISUAL_SCHEMA, { kind: "figure", points: { A: { x: 1, y: 2 } }, labels: [{ at: [1, 1], text: "hi" }] })).toEqual([]);
  });
  it("measures angles the short way round unless reflex", () => {
    expect(angleSweep({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 })).toEqual({ start: 0, sweep: 90 });
    expect(angleSweep({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toEqual({ start: 0, sweep: 90 });
    expect(angleSweep({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }, true)).toEqual({ start: 90, sweep: 270 });
  });
  it("draws labels, marks, circles, arcs and north lines", () => {
    const f = {
      points: { O: [0, 0], A: [3, 0], B: [0, 3], C: [-3, 0] },
      circles: [{ centre: "O", r: 3, label: "c" }],
      arcs: [{ centre: "O", r: 3, from: "A", to: "B", sector: true, tone: "a" }],
      segments: [{ a: "O", b: "A", ticks: 2, label: "r" }, { a: "O", b: "B", arrows: 1 }, { a: "C", b: "A", extend: true, dashed: true }],
      angles: [{ at: "O", from: "A", to: "B", label: "θ", arcs: 2 }],
      north: ["C"],
      label: "Not drawn to scale",
    } as unknown as FigureSpec;
    const html = renderToStaticMarkup(h(FigureSVG, { figure: f }));
    for (const s of [">O<", ">θ<", ">r<", ">N<", "Not drawn to scale", "<circle", "stroke-dasharray"]) expect(html).toContain(s);
    expect(html).not.toContain("NaN");
  });
});
