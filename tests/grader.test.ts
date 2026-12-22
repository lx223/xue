import type { Answer, AnswerCheck } from "../src/core/content/types";
import { answersEqual, grade, normaliseText } from "../src/core/grader/grade";

const eq = (e: Answer, r: Answer, c?: AnswerCheck) => answersEqual(e, r, c);

describe("answer types", () => {
  it("number: exact, numeric strings, tolerance", () => {
    expect(eq(47, 47)).toBe(true);
    expect(eq(47, "47")).toBe(true);
    expect(eq(47, 48)).toBe(false);
    expect(eq(3.5, 3.6, { kind: "number", tolerance: 0.1 })).toBe(true);
    expect(eq(50, 54, { kind: "number", tolerance: 5 })).toBe(true);
    expect(eq(50, 56, { kind: "number", tolerance: 5 })).toBe(false);
    expect(eq(1250, "1,250")).toBe(true);
  });
  it("choice: string values (and numbers given as strings)", () => {
    expect(eq("40", "40")).toBe(true);
    expect(eq("40", 40)).toBe(true);
    expect(eq("fix", "yes")).toBe(false);
  });
  it("text: case, spaces, hyphens, punctuation, accepted alternatives", () => {
    const c: AnswerCheck = { kind: "text", accept: ["forty seven"] };
    expect(eq("forty-seven", "Forty-Seven ", c)).toBe(true);
    expect(eq("forty-seven", "forty seven", c)).toBe(true);
    expect(eq("forty-seven", "fourty seven", c)).toBe(false);
    expect(eq("Cat", "cat.", { kind: "text" })).toBe(true);
    expect(eq("Cat", "cat", { kind: "text", caseSensitive: true })).toBe(false);
    expect(normaliseText("  It’s   OK! ")).toBe("it's ok");
  });
  it("set: order doesn't matter, nothing missing or extra", () => {
    const c: AnswerCheck = { kind: "set" };
    expect(eq(["2", "4", "6"], ["6", "2", "4"], c)).toBe(true);
    expect(eq(["2", "4", "6"], ["2", "4"], c)).toBe(false);
    expect(eq(["2", "4"], ["2", "4", "5"], c)).toBe(false);
  });
  it("list: order matters; one adjacent swap is a near miss", () => {
    const item = { answer: ["3", "12", "21"] as Answer, check: { kind: "list" } as AnswerCheck, diagnose: () => undefined };
    expect(grade(item, ["3", "12", "21"]).correct).toBe(true);
    expect(grade(item, ["12", "3", "21"])).toEqual({ correct: false, misconception: undefined, nearMiss: true });
    expect(grade(item, ["21", "12", "3"]).nearMiss).toBe(false);
  });
  it("pairs: match-pairs / drag-sort, any order of pairs", () => {
    const e: Answer = [
      ["a", "1"],
      ["b", "2"],
    ];
    expect(eq(e, [["b", "2"], ["a", "1"]])).toBe(true);
    expect(eq(e, [["a", "2"], ["b", "1"]])).toBe(false);
  });
  it("coordinates: with tolerance", () => {
    expect(eq({ x: 3, y: 4 }, { x: 3, y: 4 })).toBe(true);
    expect(eq({ x: 3, y: 4 }, { x: 3.4, y: 4 }, { kind: "point", tolerance: 0.5 })).toBe(true);
    expect(eq({ x: 3, y: 4 }, { x: 4, y: 3 })).toBe(false);
  });
  it("tens/ones: standard form only (as before)", () => {
    expect(eq({ tens: 4, ones: 7 }, { tens: 4, ones: 7 })).toBe(true);
    expect(eq({ tens: 4, ones: 7 }, { tens: 3, ones: 17 })).toBe(false);
    expect(eq({ tens: 4, ones: 7 }, 47)).toBe(false);
  });
  it("blanks: per-blank checks", () => {
    const c: AnswerCheck = { kind: "blanks", blanks: [{ kind: "number" }, { kind: "text" }] };
    expect(eq([7, "seven"], ["7", "Seven"], c)).toBe(true);
    expect(eq([7, "seven"], [7, "eight"], c)).toBe(false);
  });
});
