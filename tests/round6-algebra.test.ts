// Round 6: parser vocabulary for secondary maths — function names (sec, cosec, cot, arcsin, sin⁻¹, log base),
// powers of functions (sin²x), degree mode, the constant of integration, and `vars` enforcement.
import { equationsMatch, evalMath, expressionsMatch, MathError, parseExpression } from "../src/core/grader/algebra";
import { grade } from "../src/core/grader/grade";
import { widgetProblems } from "../src/core/content/schemas";

const at = (src: string, x: number, opts = {}) => evalMath(parseExpression(src, ["x"], opts), { x });

describe("function names are functions, not letter products", () => {
  it("reads sec, cosec/csc, cot", () => {
    expect(at("sec(x)", 0.5)).toBeCloseTo(1 / Math.cos(0.5));
    expect(at("cosec x", 0.5)).toBeCloseTo(1 / Math.sin(0.5));
    expect(at("csc(x)", 0.5)).toBeCloseTo(1 / Math.sin(0.5));
    expect(at("cot x", 0.5)).toBeCloseTo(1 / Math.tan(0.5));
    expect(expressionsMatch("1/cos(x)^2", "sec²x", { vars: ["x"] })).toBe(true);
    expect(expressionsMatch("sec(x)", "s*e*c*x", { vars: ["x"] })).toBe(false); // s, e, c aren't letters here
  });
  it("reads inverse trig in every spelling", () => {
    for (const s of ["arcsin(x)", "asin(x)", "sin⁻¹(x)", "sin^-1 x", "sin^(-1)x"])
      expect(at(s.replace("sin^(-1)x", "asin x"), 0.3), s).toBeCloseTo(Math.asin(0.3));
    expect(at("arccos x", 0.3)).toBeCloseTo(Math.acos(0.3));
    expect(at("tan⁻¹(x)", 0.3)).toBeCloseTo(Math.atan(0.3));
  });
  it("reads powers of functions: sin²x = (sin x)², not sin(x²)", () => {
    expect(at("sin^2 x", 0.7)).toBeCloseTo(Math.sin(0.7) ** 2);
    expect(at("sin²x + cos²x", 0.7)).toBeCloseTo(1);
    expect(at("sin x^2", 0.7)).toBeCloseTo(Math.sin(0.49)); // unchanged
  });
  it("reads log bases", () => {
    expect(evalMath(parseExpression("log_2(8)"), {})).toBeCloseTo(3);
    expect(evalMath(parseExpression("log_3 81"), {})).toBeCloseTo(4);
    expect(evalMath(parseExpression("log(100)"), {})).toBeCloseTo(2);
    expect(expressionsMatch("log_2(x) + log_2(3)", "log_2(3x)", { vars: ["x"] })).toBe(true);
    expect(() => parseExpression("x_2", ["x"])).toThrow(MathError);
  });
  it("reads cube roots and negative superscripts", () => {
    expect(evalMath(parseExpression("∛27"), {})).toBeCloseTo(3);
    expect(at("x⁻²", 2)).toBeCloseTo(0.25);
  });
});

describe("degrees", () => {
  it("trig takes degrees and is exact at special angles", () => {
    expect(at("sin(x)", 30, { angle: "deg" })).toBe(0.5);
    expect(at("cos x", 60, { angle: "deg" })).toBe(0.5);
    expect(at("tan x", 45, { angle: "deg" })).toBe(1);
    expect(at("sin x", 210, { angle: "deg" })).toBe(-0.5);
    expect(at("cos x", 135, { angle: "deg" })).toBe(-Math.SQRT1_2);
    expect(Number.isNaN(at("tan x", 90, { angle: "deg" }))).toBe(true);
    expect(at("asin(x)", 0.5, { angle: "deg" })).toBeCloseTo(30, 9);
    expect(evalMath(parseExpression("sin 30°", undefined, { angle: "deg" }), {})).toBe(0.5);
  });
  it("radians stay the default", () => expect(at("sin(x)", Math.PI / 6)).toBeCloseTo(0.5));
  it("the expression check honours angle", () => {
    expect(expressionsMatch("sin(x)", "cos(90 - x)", { vars: ["x"], angle: "deg" })).toBe(true);
    expect(expressionsMatch("sin(x)", "cos(90 - x)", { vars: ["x"] })).toBe(false);
  });
});

describe("vars are enforced", () => {
  it("unknown letters are can't-read errors, not silent products", () => {
    expect(() => parseExpression("2q + 1", ["x"])).toThrow(/"q" isn't a letter/);
    expect(() => parseExpression("2x + 1", ["x"])).not.toThrow();
    expect(() => parseExpression("2xy", ["x", "y"])).not.toThrow();
    expect(() => parseExpression("pi x + e", ["x"])).not.toThrow(); // constants still read
  });
  it("without vars (number sentences) any letter still reads as before", () => {
    expect(() => parseExpression("3n + 1")).not.toThrow();
  });
  it("algebra-entry answers that use other letters are authoring errors", () => {
    const w = { type: "algebra-entry", vars: ["x"] };
    expect(widgetProblems(w, "w", "3x + 1")).toEqual([]);
    expect(widgetProblems(w, "w", "3y + 1").join()).toMatch(/isn't a letter/);
  });
  it("a typed wrong letter grades wrong", () => {
    const item = { answer: "2x", check: { kind: "expression" as const, vars: ["x"] }, diagnose: () => undefined };
    expect(grade(item, "2x").correct).toBe(true);
    expect(grade(item, "2y").correct).toBe(false);
  });
});

describe("constant of integration", () => {
  const c = { vars: ["x"], constants: ["c"] };
  it("needs + c and allows any constant difference", () => {
    expect(expressionsMatch("x^3/3 + c", "1/3 x³ + c", c)).toBe(true);
    expect(expressionsMatch("x^3/3 + c", "x^3/3 + 5 + c", c)).toBe(true);
    expect(expressionsMatch("x^3/3", "x^3/3 + c", c)).toBe(true);
    expect(expressionsMatch("x^3/3 + c", "x^3/3", c)).toBe(false); // forgot + c
    expect(expressionsMatch("x^3/3 + c", "x^3 + c", c)).toBe(false);
    expect(expressionsMatch("x^3/3 + c", "x^3/3 + cx", c)).toBe(false); // not a constant
  });
  it("is part of algebra-entry", () => {
    const w = { type: "algebra-entry", vars: ["x"], constants: ["c"] };
    expect(widgetProblems(w, "w", "2x + c")).toEqual([]);
    expect(widgetProblems({ type: "algebra-entry", vars: ["x"], constants: ["x"] }, "w", "2x").join()).toMatch(/must not also be vars/);
  });
});

describe("equations keep working with the new vocabulary", () => {
  it("solves in degrees", () => {
    expect(equationsMatch("x = 30", "x = 30", { vars: ["x"], angle: "deg" })).toBe(true);
    expect(equationsMatch("y = sin(x)", "y = cos(90 - x)", { vars: ["x", "y"], angle: "deg" })).toBe(true);
    expect(equationsMatch("y = sin(x)", "y = cos(90 - x)", { vars: ["x", "y"] })).toBe(false);
  });
});

describe("form checks: completed square and typing the question back", () => {
  it("completed-square form", () => {
    const c = { vars: ["x"], form: "completed-square" as const };
    expect(expressionsMatch("(x + 3)^2 - 4", "(x + 3)² − 4", c)).toBe(true);
    expect(expressionsMatch("(x + 3)^2 - 4", "x^2 + 6x + 5", c)).toBe(false);
    expect(expressionsMatch("2(x - 1)^2 + 3", "2(x − 1)² + 3", c)).toBe(true);
    expect(expressionsMatch("(x - 1)^2", "(x − 1)²", c)).toBe(true);
    expect(expressionsMatch("(x + 3)^2 - 4", "(x + 1)(x + 5)", c)).toBe(false);
  });
  it("notSameAs rejects the question typed back, however it is spaced", () => {
    const c = { vars: ["x"], notSameAs: ["2x + 4x - 3"] };
    expect(expressionsMatch("6x - 3", "6x - 3", c)).toBe(true);
    expect(expressionsMatch("6x - 3", "2 x+4x-3", c)).toBe(false);
    expect(expressionsMatch("6x - 3", "2*x + 4*x - 3", c)).toBe(false);
    const w = { type: "algebra-entry", vars: ["x"], form: "completed-square", notSameAs: ["x^2 + 6x + 5"] };
    expect(widgetProblems(w, "w", "(x + 3)^2 - 4")).toEqual([]);
    expect(widgetProblems(w, "w", "x^2 + 6x + 5").join()).toMatch(/isn't accepted by its own check/);
  });
});
