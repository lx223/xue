// Answer kinds added with the widget set: time, total (coins), fraction, array, points, line, polygon,
// expression, equation, joined; and list alternatives.
import type { Answer, AnswerCheck } from "../src/core/content/types";
import { equationsMatch, expressionsMatch, formProblems, parseExpression, sameValue } from "../src/core/grader/algebra";
import { area, polygonsMatch, simplifyPolygon } from "../src/core/grader/geometry";
import { answersEqual, grade, inferCheck } from "../src/core/grader/grade";
import { canMake, fewestCoins, formatPence } from "../src/core/grader/money";

const eq = (e: Answer, r: Answer, c?: AnswerCheck) => answersEqual(e, r, c);
const P = (...xs: number[]) => xs.reduce<{ x: number; y: number }[]>((out, v, i) => (i % 2 ? [...out.slice(0, -1), { x: out[out.length - 1].x, y: v }] : [...out, { x: v, y: 0 }]), []);

describe("time", () => {
  it("12-hour by default: 3:15 = 15:15; minutes must match", () => {
    expect(eq({ h: 3, m: 15 }, { h: 15, m: 15 })).toBe(true);
    expect(eq({ h: 12, m: 0 }, { h: 0, m: 0 })).toBe(true);
    expect(eq({ h: 3, m: 15 }, { h: 3, m: 20 })).toBe(false);
  });
  it("24-hour when asked; tolerance in minutes wraps round the dial", () => {
    expect(eq({ h: 3, m: 15 }, { h: 15, m: 15 }, { kind: "time", hour24: true })).toBe(false);
    expect(eq({ h: 11, m: 58 }, { h: 12, m: 2 }, { kind: "time", tolerance: 5 })).toBe(true);
    expect(inferCheck({ h: 1, m: 2 })).toEqual({ kind: "time" });
  });
  it("an hour out is a near miss (hands swapped or misread)", () => {
    const item = { answer: { h: 4, m: 30 } as Answer, check: { kind: "time" } as AnswerCheck, diagnose: () => undefined };
    expect(grade(item, { h: 5, m: 30 }).nearMiss).toBe(true);
    expect(grade(item, { h: 9, m: 30 }).nearMiss).toBe(false);
  });
});

describe("money", () => {
  it("total: any coins that add up; numbers also accepted", () => {
    const c: AnswerCheck = { kind: "total" };
    expect(eq(35, [20, 10, 5], c)).toBe(true);
    expect(eq(35, [10, 10, 10, 5], c)).toBe(true);
    expect(eq(35, [20, 10, 2], c)).toBe(false);
    expect(eq(35, 35, c)).toBe(true);
  });
  it("fewest: only the minimum number of coins", () => {
    const c: AnswerCheck = { kind: "total", fewest: true };
    expect(eq(35, [20, 10, 5], c)).toBe(true);
    expect(eq(35, [10, 10, 10, 5], c)).toBe(false);
    expect(fewestCoins(388)).toEqual([200, 100, 50, 20, 10, 5, 2, 1]);
    expect(fewestCoins(6, [1, 3, 4])).toEqual([3, 3]); // not greedy
    expect(fewestCoins(3, [2])).toBeUndefined();
  });
  it("purse reachability and UK formatting", () => {
    expect(canMake(35, [20, 10, 5, 5])).toBe(true);
    expect(canMake(36, [20, 10, 5])).toBe(false);
    expect(formatPence(45)).toBe("45p");
    expect(formatPence(345)).toBe("£3.45");
    expect(formatPence(200)).toBe("£2");
    expect(formatPence(350)).toBe("£3.50");
  });
});

describe("fraction", () => {
  it("by value unless exact", () => {
    expect(eq({ n: 3, d: 4 }, { n: 6, d: 8 })).toBe(true);
    expect(eq({ n: 3, d: 4 }, { n: 2, d: 4 })).toBe(false);
    expect(eq({ n: 3, d: 4 }, { n: 6, d: 8 }, { kind: "fraction", exact: true })).toBe(false);
    expect(eq({ n: 0, d: 4 }, { n: 0, d: 8 })).toBe(true);
  });
});

describe("array", () => {
  it("either orientation by default", () => {
    expect(eq({ rows: 3, cols: 4 }, { rows: 4, cols: 3 })).toBe(true);
    expect(eq({ rows: 3, cols: 4 }, { rows: 4, cols: 3 }, { kind: "array", orientation: "exact" })).toBe(false);
    expect(eq({ rows: 3, cols: 4 }, { rows: 2, cols: 6 })).toBe(false); // same product, different array
  });
});

describe("points and lines", () => {
  it("points: a set, with tolerance, or in order", () => {
    expect(eq([{ x: 1, y: 2 }, { x: 3, y: 4 }], [{ x: 3, y: 4 }, { x: 1, y: 2 }])).toBe(true);
    expect(eq([{ x: 1, y: 2 }, { x: 3, y: 4 }], [{ x: 3, y: 4 }, { x: 1, y: 2 }], { kind: "points", ordered: true })).toBe(false);
    expect(eq([{ x: 1, y: 2 }], [{ x: 1.2, y: 2 }], { kind: "points", tolerance: 0.25 })).toBe(true);
    expect(eq([{ x: 1, y: 2 }], [{ x: 1, y: 2 }, { x: 2, y: 2 }])).toBe(false);
  });
  it("line: any two or more points on y = 2x + 1", () => {
    const c: AnswerCheck = { kind: "line" };
    const e = [{ x: 0, y: 1 }, { x: 1, y: 3 }];
    expect(eq(e, [{ x: -2, y: -3 }, { x: 3, y: 7 }], c)).toBe(true);
    expect(eq(e, [{ x: -2, y: -3 }, { x: 3, y: 7 }, { x: 2, y: 5 }], c)).toBe(true);
    expect(eq(e, [{ x: -2, y: -3 }, { x: 3, y: 8 }], c)).toBe(false);
    expect(eq(e, [{ x: 1, y: 3 }, { x: 1, y: 3 }], c)).toBe(false); // needs two distinct points
  });
});

describe("polygon", () => {
  const sq = P(0, 0, 2, 0, 2, 2, 0, 2);
  it("exact: any start corner, either direction; extra points on an edge don't matter", () => {
    expect(polygonsMatch(sq, P(2, 2, 2, 0, 0, 0, 0, 2))).toBe(true);
    expect(polygonsMatch(sq, P(0, 0, 1, 0, 2, 0, 2, 2, 0, 2))).toBe(true);
    expect(simplifyPolygon(P(0, 0, 1, 0, 2, 0, 2, 2, 0, 2))).toHaveLength(4);
    expect(polygonsMatch(sq, P(1, 0, 3, 0, 3, 2, 1, 2))).toBe(false);
  });
  it("translate and congruent", () => {
    expect(polygonsMatch(sq, P(1, 0, 3, 0, 3, 2, 1, 2), { match: "translate" })).toBe(true);
    const tri = P(0, 0, 3, 0, 0, 4);
    expect(polygonsMatch(tri, P(5, 5, 5, 8, 9, 5), { match: "congruent" })).toBe(true); // rotated + reflected
    expect(polygonsMatch(tri, P(0, 0, 3, 0, 0, 5), { match: "congruent" })).toBe(false);
    // same side lengths, one reflex turn: an arrowhead is not congruent to a kite
    const kite = P(0, 0, 2, 3, 0, 5, -2, 3);
    const dart = P(0, 0, 2, 3, 0, 1, -2, 3);
    expect(polygonsMatch(kite, dart, { match: "congruent" })).toBe(false);
  });
  it("properties only: any rectangle of area 12", () => {
    const c: AnswerCheck = { kind: "polygon", sides: 4, area: 12 };
    expect(eq(P(1, 1, 5, 1, 5, 4, 1, 4), P(0, 0, 6, 0, 6, 2, 0, 2), c)).toBe(true);
    expect(eq(P(1, 1, 5, 1, 5, 4, 1, 4), P(0, 0, 5, 0, 5, 2, 0, 2), c)).toBe(false);
    expect(area(P(0, 0, 4, 0, 4, 3, 0, 3))).toBe(12);
  });
  it("open paths compare forwards or backwards", () => {
    expect(polygonsMatch(P(0, 0, 4, 4), P(4, 4, 0, 0), { closed: false })).toBe(true);
  });
});

describe("expressions", () => {
  it("parses what people type: implicit ×, unicode symbols, powers, roots", () => {
    expect(sameValue(parseExpression("2x+3"), parseExpression("3 + x·2"))).toBe(true);
    expect(sameValue(parseExpression("2(x − 1)²"), parseExpression("2x^2 - 4x + 2"))).toBe(true);
    expect(sameValue(parseExpression("x ÷ 2"), parseExpression("0.5x"))).toBe(true);
    expect(sameValue(parseExpression("√(x²)"), parseExpression("abs(x)"))).toBe(true);
    expect(sameValue(parseExpression("xy"), parseExpression("y × x"))).toBe(true);
    expect(sameValue(parseExpression("3x+2"), parseExpression("3x+3"))).toBe(false);
    expect(() => parseExpression("3x +")).toThrow();
    expect(() => parseExpression("(x + 1")).toThrow();
  });
  it("form: expanded, factorised, simplified", () => {
    expect(expressionsMatch("x^2 + 5x + 6", "(x+2)(x+3)", { form: "factorised" })).toBe(true);
    expect(expressionsMatch("x^2 + 5x + 6", "x^2 + 5x + 6", { form: "factorised" })).toBe(false);
    expect(expressionsMatch("x^2 + 5x + 6", "(x+2)(x+3)", { form: "expanded" })).toBe(false);
    expect(expressionsMatch("6x + 6", "6x + 6", { form: "expanded" })).toBe(true);
    expect(expressionsMatch("5a + 3", "3a + 2a + 3", { form: "simplified" })).toBe(false);
    expect(expressionsMatch("5a + 3", "3 + 5a", { form: "simplified" })).toBe(true);
    expect(expressionsMatch("x^2", "x × x", { form: "simplified" })).toBe(false);
    expect(expressionsMatch("6x", "2 × 3x", { form: "simplified" })).toBe(false);
    expect(formProblems(parseExpression("3(x + 2) + 2x"), "simplified")).toEqual(["expand the brackets"]);
  });
  it("e is Euler's number only when it isn't a variable", () => {
    expect(expressionsMatch("e^x", "exp(x)", { vars: ["x"] })).toBe(true);
    expect(expressionsMatch("2e", "e + e", { vars: ["e"] })).toBe(true);
  });
  it("grades through the expression check", () => {
    expect(eq("2(x + 3)", "2x + 6", { kind: "expression" })).toBe(true);
    expect(eq("2(x + 3)", "2x + 6", { kind: "expression", form: "factorised" })).toBe(false);
  });
});

describe("equations", () => {
  it("number sentences: true, with the same numbers", () => {
    expect(equationsMatch("7 - 2 = 5", "7−2=5")).toBe(true);
    expect(equationsMatch("7 - 2 = 5", "5 = 7 - 2")).toBe(true);
    expect(equationsMatch("7 - 2 = 5", "7 - 5 = 2")).toBe(true); // same fact family
    expect(equationsMatch("7 - 2 = 5", "5 = 5")).toBe(false);
    expect(equationsMatch("7 - 2 = 5", "7 - 2 = 4")).toBe(false);
    expect(equationsMatch("7 - 2 = 5", "6 - 1 = 5")).toBe(false);
    expect(equationsMatch("7 - 2 = 5", "6 - 1 = 5", { sameNumbers: false })).toBe(true);
  });
  it("with letters: same solutions", () => {
    expect(equationsMatch("x = 3", "2x = 6")).toBe(true);
    expect(equationsMatch("x = 3", "2x + 1 = 7")).toBe(true);
    expect(equationsMatch("x = 3", "x = 4")).toBe(false);
    expect(equationsMatch("y = 2x + 1", "y - 1 = 2x")).toBe(true);
    expect(equationsMatch("y = 2x + 1", "x = (y - 1)/2")).toBe(true);
    expect(equationsMatch("x/y = 2", "x = 2y")).toBe(true); // not a constant multiple, same solutions
    expect(equationsMatch("y = 2x + 1", "y = 2x - 1")).toBe(false);
    expect(equationsMatch("x^2 = 9", "x = 3")).toBe(false); // loses a root
    expect(equationsMatch("x^2 = 9", "(x - 3)(x + 3) = 0")).toBe(true);
  });
  it("solvedFor: the letter alone on one side", () => {
    expect(equationsMatch("x = 3", "2x = 6", { solvedFor: "x" })).toBe(false);
    expect(equationsMatch("x = 3", "3 = x", { solvedFor: "x" })).toBe(true);
    expect(equationsMatch("v = d/t", "v = d/t", { solvedFor: "v" })).toBe(true);
  });
});

describe("joined tiles and list alternatives", () => {
  it("word-build: tiles spell the word; graphemes don't matter unless the check is a list", () => {
    const c: AnswerCheck = { kind: "joined", sep: "" };
    expect(eq("ship", ["sh", "i", "p"], c)).toBe(true);
    expect(eq("ship", ["s", "h", "i", "p"], c)).toBe(true);
    expect(eq("ship", ["ch", "i", "p"], c)).toBe(false);
    expect(eq(["sh", "i", "p"], ["s", "h", "i", "p"], { kind: "list" })).toBe(false);
  });
  it("sentence-build: punctuation attaches; case and punctuation checked when asked; accept other orders", () => {
    const c: AnswerCheck = { kind: "joined", sep: " ", caseSensitive: true, keepPunctuation: true, accept: ["Yesterday I went home."] };
    expect(eq(["I", "went", "home", "yesterday", "."], ["I", "went", "home", "yesterday", "."], c)).toBe(true);
    expect(eq(["I", "went", "home", "yesterday", "."], ["Yesterday", "I", "went", "home", "."], c)).toBe(true);
    expect(eq(["I", "went", "home", "yesterday", "."], ["i", "went", "home", "yesterday", "."], c)).toBe(false);
    expect(eq(["a", "b", "c"], ["b", "a", "c"], { kind: "list", accept: [["b", "a", "c"]] })).toBe(true);
  });
});
