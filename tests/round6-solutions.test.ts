// Round 6: several solutions, inequalities, the rule check, rounding checks and shape-draw snap.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultCheck, VISUAL_SCHEMA, widgetProblems } from "../src/core/content/schemas";
import { answersEqual } from "../src/core/grader/grade";
import { parseInequality, parseSolutions, sameInequality, sameSolutions } from "../src/core/grader/solutions";
import { check } from "../src/core/schema";
import { NumberLineSVG } from "../src/visuals/views";
import type { AnswerCheck } from "../src/core/content/types";

const eq = (e: unknown, r: unknown, c: AnswerCheck) => answersEqual(e as never, r as never, c);

describe("several solutions", () => {
  it("reads lists, ±, roots and none", () => {
    expect(parseSolutions("x = 3 or x = −2")).toEqual([3, -2]);
    expect(parseSolutions("3, -2")).toEqual([3, -2]);
    expect(parseSolutions("x = ±√5").map((v) => +v.toFixed(6))).toEqual([2.236068, -2.236068]);
    expect(parseSolutions("x = 1 ± √2").length).toBe(2);
    expect(parseSolutions("no real solutions")).toEqual([]);
    expect(parseSolutions("none")).toEqual([]);
    expect(() => parseSolutions("x = 2x")).toThrow();
    expect(() => parseSolutions("x = q")).toThrow();
  });
  it("grades as sets: order and repeats don't matter, the count does", () => {
    expect(sameSolutions([3, -2], "x = -2 or x = 3")).toBe(true);
    expect(sameSolutions("x = ±2", "x = 2, x = -2")).toBe(true);
    expect(sameSolutions([3, -2], "x = 3")).toBe(false);
    expect(sameSolutions([3], "x = 3 or x = 3")).toBe(true);
    expect(sameSolutions([], "none")).toBe(true);
    expect(sameSolutions([], "x = 0")).toBe(false);
    expect(sameSolutions([Math.sqrt(5), -Math.sqrt(5)], "x = ±√5")).toBe(true);
    expect(sameSolutions([1.414], "x = √2", { tolerance: 0.001 })).toBe(true);
    expect(sameSolutions([30, 150], "x = 30 or x = 150", { angle: "deg" })).toBe(true);
  });
  it("is an algebra-entry mode", () => {
    const w = { type: "algebra-entry", vars: ["x"], mode: "solutions" };
    expect(defaultCheck(w as never)).toEqual({ kind: "roots", var: "x" });
    expect(widgetProblems(w, "w", "x = 3 or x = -2")).toEqual([]);
    expect(widgetProblems(w, "w", [3, -2])).toEqual([]);
    expect(widgetProblems(w, "w", "x = banana").join()).toMatch(/can't be read/);
  });
});

describe("inequalities", () => {
  it("reads chains, or, and, all, none", () => {
    expect(parseInequality("x < 3")).toEqual([{ lo: -Infinity, hi: 3, loIn: false, hiIn: false }]);
    expect(parseInequality("-2 ≤ x < 5")).toEqual([{ lo: -2, hi: 5, loIn: true, hiIn: false }]);
    expect(parseInequality("5 > x >= -2")).toEqual([{ lo: -2, hi: 5, loIn: true, hiIn: false }]);
    expect(parseInequality("x ≤ -1 or x > 4")).toEqual([
      { lo: -Infinity, hi: -1, loIn: false, hiIn: true },
      { lo: 4, hi: Infinity, loIn: false, hiIn: false },
    ]);
    expect(parseInequality("x > 2 and x < 5")).toEqual([{ lo: 2, hi: 5, loIn: false, hiIn: false }]);
    expect(parseInequality("x > 5 and x < 2")).toEqual([]);
    expect(parseInequality("all real numbers")).toEqual([{ lo: -Infinity, hi: Infinity, loIn: false, hiIn: false }]);
    expect(() => parseInequality("x + 1 < 3")).toThrow(/on its own/);
  });
  it("grades the solution set, including open/closed ends", () => {
    expect(sameInequality("x < 3", "3 > x")).toBe(true);
    expect(sameInequality("x < 3", "x ≤ 3")).toBe(false);
    expect(sameInequality("x < 3", "x > 3")).toBe(false);
    expect(sameInequality("-2 <= x < 5", "x >= -2 and x < 5")).toBe(true);
    expect(sameInequality("x < 1 or x > 4", "x > 4 or x < 1")).toBe(true);
    expect(sameInequality("x <= 2 or x >= 2", "all")).toBe(true);
    expect(sameInequality("x < 7/2", "x < 3.5")).toBe(true);
  });
  it("is an algebra-entry mode", () => {
    const w = { type: "algebra-entry", vars: ["x"], mode: "inequality" };
    expect(defaultCheck(w as never)).toEqual({ kind: "inequality", var: "x" });
    expect(widgetProblems(w, "w", "x > 4")).toEqual([]);
    expect(widgetProblems(w, "w", "x 4").join()).toMatch(/can't be read/);
  });
  it("number lines draw open and closed intervals", () => {
    const v = { kind: "number_line", min: -5, max: 5, intervals: [{ from: -2, closedFrom: true, to: 3 }, { from: 4 }] };
    expect(check(VISUAL_SCHEMA, v)).toEqual([]);
    const html = renderToStaticMarkup(h(NumberLineSVG, v as never));
    expect(html.match(/nl-interval/g)).toHaveLength(2);
    expect(html).toContain('fill="#fff"'); // the open circle
  });
});

describe("rule, rounding and snap", () => {
  it("rule: any response that makes the rule true", () => {
    const c: AnswerCheck = { kind: "rule", when: "response > 1 && !isPrime(2 ** response - 1)" };
    expect(eq(4, 4, c)).toBe(true);
    expect(eq(4, 11, c)).toBe(true);
    expect(eq(4, 5, c)).toBe(false);
    expect(eq(4, "x", { kind: "rule", when: "response.nope.bad(" })).toBe(false); // unreadable rule never passes
  });
  it("number dp / sf: the rounded value is required", () => {
    expect(eq(2.3456, 2.35, { kind: "number", dp: 2 })).toBe(true);
    expect(eq(2.3456, 2.3456, { kind: "number", dp: 2 })).toBe(false);
    expect(eq(2.345, 2.35, { kind: "number", dp: 2 })).toBe(true); // float-safe half-up
    expect(eq(45678, 45700, { kind: "number", sf: 3 })).toBe(true);
    expect(eq(0.004567, 0.0046, { kind: "number", sf: 2 })).toBe(true);
    expect(eq(12, 12, { kind: "number" })).toBe(true); // unchanged without dp/sf
  });
  it("shape-draw snap is validated", () => {
    const w = { type: "shape-draw", grid: { x: [0, 6], y: [0, 6] }, snap: 0.5 };
    expect(widgetProblems(w, "w", [{ x: 0.5, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1.5 }])).toEqual([]);
    expect(widgetProblems(w, "w", [{ x: 0.25, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1.5 }]).join()).toMatch(/snap/);
  });
});
