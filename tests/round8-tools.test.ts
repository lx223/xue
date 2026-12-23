// Round 8: KS2 tools — written methods (layouts, slips, digit-by-digit marks, widget, visual, scene), fraction
// number lines, pounds-and-pence entry and money styles, exact-block your-turns, opt-out reason strings, and the
// KS2 gallery demos.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultCheck, VISUAL_SCHEMA, widgetProblems } from "../src/core/content/schemas";
import { asFraction, fractionText, lineNum } from "../src/core/content/line-values";
import { blocksProblems, expectedAnswer, standardBlocks } from "../src/core/content/your-turn";
import type { Answer, AnswerCheck, Visual, WidgetSpec, YourTurn } from "../src/core/content/types";
import { answersEqual, grade } from "../src/core/grader/grade";
import { formatPence, totalStyle } from "../src/core/grader/money";
import { generateFromTemplate, TEMPLATE_PARAMS } from "../src/core/items/generators/template";
import {
  answerBoxes,
  digitMarks,
  inputLayout,
  readAnswer,
  WRITTEN_METHODS,
  WRITTEN_SLIPS,
  writtenExchanges,
  writtenLayout,
  writtenProblems,
  writtenSlip,
  type WrittenLayout,
  type WrittenMethod,
} from "../src/core/items/written";
import { check } from "../src/core/schema";
import { makeRng } from "../src/core/util/rng";
import { ShowContent } from "../src/scenes/library/generic";
import { SCENE_DEFS } from "../src/scenes/registry";
import { NumberLineSVG } from "../src/visuals/views";
import { WrittenSVG } from "../src/visuals/written";
import { ALL_DEMOS, FEATURE_DEMOS } from "../src/widgets/gallery-demos";
import { demoItem } from "../src/widgets/Gallery";
import { poundsAndPence } from "../src/widgets/kinds/money-entry";
import { Widget } from "../src/widgets/Widget";

const L = writtenLayout;
/** Type the right digits into every box (what a child who gets it all right does). */
const allRight = (layout: WrittenLayout, working = false) =>
  Object.fromEntries(answerBoxes(layout, working).map((b) => [`${b.r}:${b.c}`, b.want]));
const text = (layout: WrittenLayout, kind: string) =>
  layout.cells
    .filter((x) => x.kind === kind && !x.small)
    .sort((p, q) => p.r - q.r || p.c - q.c)
    .map((x) => x.t)
    .join("");
const widgetCheck = (spec: WidgetSpec): AnswerCheck => defaultCheck(spec)!;

describe("written methods: layouts", () => {
  it("each method gives the right answer", () => {
    const cases: [WrittenMethod, number, number, number | string][] = [
      ["add", 347, 285, 632],
      ["add", 47, 6, 53],
      ["add", 999, 1, 1000],
      ["sub", 403, 127, 276],
      ["sub", 52, 17, 35],
      ["sub", 1000, 1, 999],
      ["short-mul", 46, 3, 138],
      ["short-mul", 9, 12, 108],
      ["long-mul", 23, 14, 322],
      ["long-mul", 81, 41, 3321],
      ["short-div", 74, 2, 37],
      ["short-div", 75, 2, "37 r 1"],
      ["short-div", 432, 5, "86 r 2"],
      ["short-div", 758, 7, "108 r 2"],
      ["long-div", 432, 15, "28 r 12"],
      ["long-div", 7350, 25, 294],
      ["long-div", 432, 24, 18],
    ];
    for (const [m, a, b, want] of cases) expect(L(m, a, b).answer, `${m} ${a} ${b}`).toBe(want);
  });

  it("answers agree with arithmetic over many random calculations", () => {
    const rng = makeRng(8);
    const r = (lo: number, hi: number) => rng.int(lo, hi);
    for (let i = 0; i < 400; i++) {
      const a = r(0, 99999);
      const b = r(0, a);
      expect(L("add", a, b).answer).toBe(a + b);
      expect(L("sub", a, b).answer).toBe(a - b);
      const m = r(0, 12);
      expect(L("short-mul", a, m).answer).toBe(a * m);
      const t = r(10, 99);
      const x = r(0, 9999);
      expect(L("long-mul", x, t).answer).toBe(x * t);
      const d = r(2, 99);
      const want = a % d ? `${Math.floor(a / d)} r ${a % d}` : Math.floor(a / d);
      expect(L("short-div", a, d).answer).toBe(want);
      expect(L("long-div", a, d).answer).toBe(want);
    }
  });

  it("addition: digits line up by place, exchanges written small under the answer line", () => {
    const l = L("add", 347, 285);
    const ones = l.cols - 1;
    expect(l.cells.find((x) => x.r === 0 && x.c === ones)!.t).toBe("7");
    expect(l.cells.find((x) => x.r === 1 && x.c === ones)!.t).toBe("5");
    expect(l.cells.find((x) => x.r === 1 && x.c === 0)!.t).toBe("+");
    const marks = l.cells.filter((x) => x.kind === "mark");
    expect(marks.map((x) => x.t)).toEqual(["1", "1"]);
    expect(marks.every((x) => x.small === "below")).toBe(true);
    expect(writtenExchanges("add", 347, 285)).toBe(2);
    // the short number lines up on the right
    const s = L("add", 47, 6);
    expect(s.cells.find((x) => x.r === 1 && x.c === s.cols - 1)!.t).toBe("6");
  });

  it("subtraction: crossed digits with the new value above, a small 1 before the digit that gains ten", () => {
    const l = L("sub", 403, 127); // exchange across the zero: 4 → 3, 0 → 9, 3 → 13
    expect(l.cells.filter((x) => x.cross).map((x) => x.t)).toEqual(["4", "0"]);
    expect(l.cells.filter((x) => x.small === "above").map((x) => x.t)).toEqual(["3", "9"]);
    expect(l.cells.filter((x) => x.small === "before").map((x) => x.t)).toEqual(["1"]);
    expect(L("sub", 58, 23).exchanges).toBe(0);
  });

  it("long multiplication: the tens row starts with a placeholder 0", () => {
    const l = L("long-mul", 23, 14);
    const ph = l.cells.filter((x) => x.kind === "placeholder");
    expect(ph.map((x) => x.t)).toEqual(["0"]);
    expect(ph[0].c).toBe(l.cols - 1);
    expect(text(l, "work")).toContain("92");
  });

  it("short division: bus stop, remainders carried before the next digit, r n at the end", () => {
    const l = L("short-div", 758, 7);
    expect(l.bracket).toBeDefined();
    expect(l.cells.filter((x) => x.small === "before").map((x) => x.t)).toEqual(["5"]);
    expect(text(l, "answer")).toBe("108");
    expect(text(l, "rem")).toBe("2");
    // no remainder, no r
    expect(L("short-div", 74, 2).cells.some((x) => x.t === "r")).toBe(false);
  });

  it("long division: the multiple taken away under each step, the next digit brought down", () => {
    const l = L("long-div", 432, 15);
    expect(text(l, "answer")).toBe("28");
    expect(l.cells.filter((x) => x.kind === "work").length).toBeGreaterThan(4);
    expect(l.lines.length).toBe(2);
  });

  it("writtenProblems rejects what a method can't do", () => {
    expect(writtenProblems("add", 3, 4)).toEqual([]);
    expect(writtenProblems("times", 3, 4)[0]).toMatch(/method/);
    expect(writtenProblems("sub", 3, 4)[0]).toMatch(/more than/);
    expect(writtenProblems("short-mul", 3, 14)[0]).toMatch(/long-mul/);
    expect(writtenProblems("long-mul", 3, 4)[0]).toMatch(/two digits/);
    expect(writtenProblems("short-div", 3, 1)[0]).toMatch(/2–99/);
    expect(writtenProblems("add", 1.5, 4)[0]).toMatch(/whole/);
  });
});

describe("written methods: slips (for misconception rules)", () => {
  it("each slip gives the answer of that mistake", () => {
    expect(writtenSlip("add", 47, 36, "no_exchange")).toBe(73);
    expect(writtenSlip("add", 47, 36, "exchange_written")).toBe(713);
    expect(writtenSlip("add", 345, 21, "misaligned")).toBe(555);
    expect(writtenSlip("sub", 41, 17, "smaller_from_larger")).toBe(36);
    expect(writtenSlip("sub", 41, 17, "exchange_not_taken")).toBe(34);
    expect(writtenSlip("sub", 345, 21, "misaligned")).toBe(135);
    expect(writtenSlip("short-mul", 26, 3, "no_exchange")).toBe(68);
    expect(writtenSlip("short-mul", 26, 3, "exchange_added_first")).toBe(98);
    expect(writtenSlip("long-mul", 23, 14, "no_placeholder")).toBe(115);
    expect(writtenSlip("long-mul", 23, 14, "tens_row_missing")).toBe(92);
    expect(writtenSlip("short-div", 74, 2, "remainder_dropped")).toBe(32);
    expect(writtenSlip("short-div", 75, 2, "remainder_ignored")).toBe(37);
    expect(writtenSlip("short-div", 74, 2, "remainder_ignored")).toBeNull();
    expect(writtenSlip("add", 47, 36, "no_placeholder")).toBeNull();
  });

  it("every listed slip is modelled for some calculation", () => {
    const sample: Record<WrittenMethod, [number, number]> = {
      add: [478, 56],
      sub: [412, 37],
      "short-mul": [47, 6],
      "long-mul": [47, 36],
      "short-div": [97, 4],
      "long-div": [977, 14],
    };
    for (const m of WRITTEN_METHODS) for (const slip of WRITTEN_SLIPS[m]) expect(writtenSlip(m, ...sample[m], slip), `${m} ${slip}`).not.toBeNull();
  });

  it("expressions expose written, writtenSlip and exchanges to templates", () => {
    const params = {
        vars: { a: 47, b: 36 },
        rep: "symbols",
        prompt: "Add {a} and {b}.",
        widget: { type: "written-method", method: "add", a: "{a}", b: "{b}" },
        answer: "written('add', a, b)",
        misconceptions: [{ id: "no_regroup", equals: "{writtenSlip('add', a, b, 'no_exchange')}" }],
        explain: "{exchanges('add', a, b)} exchange.",
      };
    expect(check(TEMPLATE_PARAMS, params, "t")).toEqual([]);
    const item = generateFromTemplate({ rng: makeRng(1), unit: "MA.Y3.AS.2.k6", params: params as never, seq: 1 });
    expect(item.answer).toBe(83);
    expect(item.explain).toBe("1 exchange.");
    expect(item.widget).toMatchObject({ a: 47, b: 36 });
    expect(grade(item, 73).misconception).toBe("no_regroup");
  });
});

describe("written methods: reading and marking what the child types", () => {
  it("all boxes right reads as the answer, every digit ✓", () => {
    for (const [m, a, b] of [
      ["add", 347, 285],
      ["sub", 403, 127],
      ["long-mul", 23, 14],
      ["short-div", 758, 7],
      ["long-div", 432, 15],
      ["long-div", 432, 24],
    ] as [WrittenMethod, number, number][]) {
      for (const working of [false, true]) {
        const l = inputLayout(L(m, a, b));
        const typed = allRight(l, working);
        expect(readAnswer(l, typed), `${m} ${a} ${b}`).toBe(l.answer);
        expect(Object.values(digitMarks(l, typed, working)).every(Boolean)).toBe(true);
      }
    }
  });

  it("the number of answer boxes doesn't give the answer's length or whether there is a remainder away", () => {
    const n = (l: WrittenLayout, kind: string) => answerBoxes(inputLayout(l)).filter((b) => b.kind === kind).length;
    expect(n(L("add", 347, 285), "answer")).toBe(n(L("add", 647, 385), "answer")); // 632 vs 1032
    expect(n(L("short-div", 74, 2), "rem")).toBe(n(L("short-div", 75, 2), "rem"));
    expect(n(L("long-div", 432, 24), "rem")).toBe(2); // up to 23
    expect(inputLayout(L("short-div", 74, 2)).cells.some((x) => x.t === "r")).toBe(true);
  });

  it("marks show which column went wrong", () => {
    const l = L("add", 347, 285); // 632
    const typed = allRight(l);
    const tens = answerBoxes(l).find((b) => b.want === "3")!;
    typed[`${tens.r}:${tens.c}`] = "2"; // forgot the exchange into the tens
    const marks = digitMarks(l, typed);
    expect(marks[`${tens.r}:${tens.c}`]).toBe(false);
    expect(Object.values(marks).filter((x) => !x)).toHaveLength(1);
    expect(readAnswer(l, typed)).toBe(622);
  });

  it("a leading 0 is fine, a gap is not an answer, remainder 0 is no remainder", () => {
    const l = L("add", 12, 34); // 46
    const bs = answerBoxes(l);
    const typed = allRight(l);
    typed[`${bs[0].r}:${bs[0].c}`] = "0";
    expect(readAnswer(l, typed)).toBe(46);
    expect(digitMarks(l, typed)[`${bs[0].r}:${bs[0].c}`]).toBe(true);
    const gap = allRight(l);
    const ones = bs[bs.length - 1];
    gap[`${ones.r}:${ones.c}`] = "";
    expect(readAnswer(l, gap)).toBeUndefined();
    const d = inputLayout(L("short-div", 74, 2));
    const t2 = allRight(d);
    const rem = answerBoxes(d).find((b) => b.kind === "rem")!;
    t2[`${rem.r}:${rem.c}`] = "0";
    expect(readAnswer(d, t2)).toBe(37);
    t2[`${rem.r}:${rem.c}`] = "1";
    expect(readAnswer(d, t2)).toBe("37 r 1");
  });
});

describe("written methods: widget, visual, scene", () => {
  const spec = (m: WrittenMethod, a: number, b: number, working?: boolean) => ({ type: "written-method", method: m, a, b, ...(working ? { working } : {}) }) as WidgetSpec;

  it("the spec checks numbers, a remainder answer as text, and the answer against the layout", () => {
    expect(widgetProblems(spec("add", 347, 285), "w", 632)).toEqual([]);
    expect(widgetProblems(spec("add", 347, 285), "w", 633).join()).toMatch(/632/);
    expect(widgetProblems(spec("short-div", 75, 2), "w", "37 r 1")).toEqual([]);
    expect(widgetProblems(spec("sub", 3, 4), "w", 0).length).toBeGreaterThan(0);
    expect(widgetCheck(spec("add", 1, 2)).kind).toBe("number");
    expect(widgetCheck(spec("short-div", 75, 2)).kind).toBe("text");
    expect(answersEqual("37 r 1", "37 r 1", widgetCheck(spec("short-div", 75, 2)))).toBe(true);
  });

  it("the widget renders boxes over the layout (and working rows with working)", () => {
    const html = renderToStaticMarkup(h(Widget, { spec: spec("long-mul", 23, 14, true), onAnswer: () => {}, onSkip: () => {} }));
    expect(html).toContain("wm-box");
    expect(html).toContain("working row");
    expect(html).toContain("ones column");
    const div = renderToStaticMarkup(h(Widget, { spec: spec("short-div", 74, 2), onAnswer: () => {}, onSkip: () => {} }));
    expect(div).toContain("remainder");
  });

  it("the written visual validates and draws the question or the worked answer", () => {
    const v = { kind: "written", method: "sub", a: 403, b: 127 } as Visual;
    expect(check(VISUAL_SCHEMA, v, "v")).toEqual([]);
    expect(check(VISUAL_SCHEMA, { ...v, method: "sub", a: 1, b: 4 }, "v").length).toBeGreaterThan(0);
    const worked = renderToStaticMarkup(h(ShowContent, { visual: v, t: 1 }));
    expect(worked).toMatch(/>6<\/text>/); // the answer's ones digit is drawn
    const q = renderToStaticMarkup(h(WrittenSVG, { layout: L("sub", 403, 127), upTo: 0 }));
    expect(q).toContain("403 − 127, written method");
  });

  it("the Written scene's params are checked", () => {
    const def = SCENE_DEFS.Written;
    expect(def).toBeDefined();
    expect(check(def.params, { method: "long-div", a: 432, b: 15 }, "p")).toEqual([]);
    expect(check(def.params, { method: "long-div", a: 432, b: 15, caption: "none" }, "p")).toEqual([]);
    expect(check(def.params, { method: "long-mul", a: 432, b: 5 }, "p").length).toBeGreaterThan(0);
    expect(check(def.params, { method: "add", a: 4, b: 5, colour: "red" }, "p").join()).toMatch(/unknown colour/);
  });
});

describe("fraction number lines", () => {
  it("reads fraction strings", () => {
    expect(lineNum("3/4")).toBe(0.75);
    expect(lineNum("1 1/2")).toBe(1.5);
    expect(lineNum("-2/5")).toBe(-0.4);
    expect(lineNum(2)).toBe(2);
    expect(lineNum("x")).toBeNaN();
    expect(lineNum("1/0")).toBeNaN();
  });

  it("labels over the line's denominator, mixed when asked", () => {
    expect(fractionText(0.75, 4)).toBe("3/4");
    expect(fractionText(6 / 8, 8)).toBe("6/8");
    expect(fractionText(1.25, 4)).toBe("5/4");
    expect(fractionText(1.25, 4, true)).toBe("1 1/4");
    expect(fractionText(2, 4, true)).toBe("2");
    expect(asFraction(0.5, 4)).toEqual({ n: 2, d: 4 });
  });

  it("number-line-place in fraction mode: checked as a fraction, equivalent answers right", () => {
    const w = { type: "number-line-place", min: 0, max: 1, denominator: 4 } as WidgetSpec;
    const c = widgetCheck(w);
    expect(c.kind).toBe("fraction");
    expect(answersEqual({ n: 1, d: 2 }, { n: 2, d: 4 }, c)).toBe(true);
    expect(answersEqual({ n: 1, d: 2 }, { n: 3, d: 4 }, c)).toBe(false);
    const mixed = { type: "number-line-place", min: 0, max: 3, denominator: 4, mixed: true } as WidgetSpec;
    expect(answersEqual({ n: 9, d: 4 }, { n: 9, d: 4 }, widgetCheck(mixed))).toBe(true);
    expect(widgetProblems(w, "w", { n: 3, d: 4 })).toEqual([]);
    expect(widgetProblems(w, "w", { n: 1, d: 3 }).join()).toMatch(/tick/);
    expect(widgetProblems(w, "w", { n: 5, d: 4 }).join()).toMatch(/line/);
    // whole-number lines are unchanged
    expect(widgetCheck({ type: "number-line-place", min: 0, max: 20 } as WidgetSpec).kind).toBe("number");
  });

  it("the number_line visual takes fraction marks and draws fraction labels", () => {
    const v = { kind: "number_line", min: 0, max: 2, denominator: 3, marks: ["2/3", "1 1/3"], arrow: "4/3", mixed: true } as Visual;
    expect(check(VISUAL_SCHEMA, v, "v")).toEqual([]);
    expect(check(VISUAL_SCHEMA, { ...v, arrow: "four thirds" }, "v").length).toBeGreaterThan(0);
    const html = renderToStaticMarkup(h(NumberLineSVG, { min: 0, max: 2, denominator: 3, mixed: true, arrow: "4/3" }));
    expect(html).toContain("in steps of 1/3");
  });

  it("NumberLineJump takes fraction starts and jumps", () => {
    const p = SCENE_DEFS.NumberLineJump.params;
    expect(check(p, { min: 0, max: 1, start: "1/7", jumps: ["2/7", "3/7"], denominator: 7 }, "p")).toEqual([]);
    expect(check(p, { min: 0, max: 20, start: 3, jumps: [4, 5] }, "p")).toEqual([]);
  });
});

describe("pounds and pence", () => {
  it("formats in UK style, decimal or 'and'", () => {
    expect(formatPence(150)).toBe("£1.50");
    expect(formatPence(150, "and")).toBe("£1 and 50p");
    expect(formatPence(305, "and")).toBe("£3 and 5p");
    expect(formatPence(200, "and")).toBe("£2");
    expect(formatPence(45, "and")).toBe("45p");
    expect(totalStyle(true)).toBe("decimal");
    expect(totalStyle("and")).toBe("and");
    expect(totalStyle(false)).toBeUndefined();
  });

  it("the £ and p boxes read as pence", () => {
    expect(poundsAndPence("3", "45")).toBe(345);
    expect(poundsAndPence("3", "")).toBe(300);
    expect(poundsAndPence("", "7")).toBe(7);
    expect(poundsAndPence("", "")).toBeUndefined();
    expect(poundsAndPence("1", "150")).toBeUndefined();
  });

  it("money-entry accepts unit £p, coins totals accept a style", () => {
    expect(widgetProblems({ type: "money-entry", unit: "£p" }, "w", 345)).toEqual([]);
    const html = renderToStaticMarkup(h(Widget, { spec: { type: "money-entry", unit: "£p" } as WidgetSpec, onAnswer: () => {}, onSkip: () => {} }));
    expect(html).toContain("w-money-and");
    const coins = { kind: "coins", coins: [100, 50], total: "and" } as Visual;
    expect(check(VISUAL_SCHEMA, coins, "v")).toEqual([]);
    expect(renderToStaticMarkup(h(ShowContent, { visual: coins, t: 1 }))).toContain("£1 and 50p");
    expect(renderToStaticMarkup(h(ShowContent, { visual: { ...coins, total: "decimal" } as Visual, t: 1 }))).toContain("£1.50");
    expect(check(VISUAL_SCHEMA, { ...coins, total: "pounds" }, "v").length).toBeGreaterThan(0);
  });
});

describe("exact-block your-turns", () => {
  const yt = (answer: Answer, extra: Partial<YourTurn> = {}) =>
    ({ prompt: "Build it", widget: { type: "base-10-build", target: 34, answer: "blocks" }, answer, react: { correct: "Yes" }, ...extra }) as YourTurn;

  it("answer stays the target; the expected blocks are the standard ones unless blocks says otherwise", () => {
    expect(expectedAnswer(yt(34))).toEqual({ tens: 3, ones: 4 });
    expect(expectedAnswer(yt(34, { blocks: { tens: 2, ones: 14 } }))).toEqual({ tens: 2, ones: 14 });
    expect(standardBlocks(234, true)).toEqual({ hundreds: 2, tens: 3, ones: 4 });
    // value-graded your-turns are untouched
    const plain = { ...yt(34), widget: { type: "base-10-build", target: 34 } } as YourTurn;
    expect(expectedAnswer(plain)).toBe(34);
  });

  it("grades the blocks, not just the value", () => {
    const c = defaultCheck({ type: "base-10-build", target: 34, answer: "blocks" } as WidgetSpec)!;
    const want = expectedAnswer(yt(34, { blocks: { tens: 2, ones: 14 } }));
    expect(answersEqual(want, { tens: 2, ones: 14 } as unknown as Answer, c)).toBe(true);
    expect(answersEqual(want, { tens: 3, ones: 4 } as unknown as Answer, c)).toBe(false);
  });

  it("blocks must make the answer", () => {
    expect(blocksProblems(yt(34, { blocks: { tens: 2, ones: 14 } }))).toEqual([]);
    expect(blocksProblems(yt(34, { blocks: { tens: 2, ones: 4 } })).join()).toMatch(/make 24/);
    expect(blocksProblems({ ...yt(34), widget: { type: "number-entry" }, blocks: { tens: 3, ones: 4 } } as YourTurn).length).toBe(1);
  });
});

describe("opt-out reasons", () => {
  const base = { vars: { a: { int: [1, 9] } }, rep: "symbols", prompt: "{a}", widget: { type: "number-entry" }, answer: "a", explain: "{a}" };
  it("overlapOk and anyTrueSentence take true or a reason", () => {
    const m = (overlapOk: unknown) => ({ ...base, misconceptions: [{ id: "x", equals: "a + 1", overlapOk }] });
    expect(check(TEMPLATE_PARAMS, m(true), "t")).toEqual([]);
    expect(check(TEMPLATE_PARAMS, m("a + 1 is also the next number; fine"), "t")).toEqual([]);
    expect(check(TEMPLATE_PARAMS, m(3), "t").length).toBeGreaterThan(0);
    expect(check(TEMPLATE_PARAMS, { ...base, anyTrueSentence: "any true sentence is accepted here" }, "t")).toEqual([]);
  });
});

describe("KS2 gallery demos", () => {
  const demos = FEATURE_DEMOS.filter((d) => d.section === "ks2");
  it("there is a demo for each written method, fraction lines and pounds-and-pence", () => {
    const keys = demos.map((d) => d.key);
    for (const m of WRITTEN_METHODS) expect(keys).toContain(`written-${m}`);
    expect(keys).toEqual(expect.arrayContaining(["written-visual", "fraction-line-place", "fraction-line-mixed", "money-pounds-pence"]));
  });

  it("each demo generates valid items over many seeds, and its answer grades right", () => {
    for (const d of demos) {
      expect(check(TEMPLATE_PARAMS, d.params, d.key)).toEqual([]);
      for (let seed = 1; seed <= 40; seed++) {
        const item = demoItem(ALL_DEMOS.indexOf(d), seed);
        expect(widgetProblems(item.widget, d.key, item.answer), `${d.key} seed ${seed}`).toEqual([]);
        expect(grade(item, item.answer).correct, `${d.key} seed ${seed}`).toBe(true);
      }
    }
  });
});

describe("widget text and number lines that would look wrong", () => {
  it("labelEvery counts in the line's own units, so it can't be longer than the line", () => {
    const line = { min: 0, max: 1, step: 0.1 };
    const place = (x: object) => widgetProblems({ type: "number-line-place", ...line, ...x } as never, "w", 0.4);
    expect(place({ labelEvery: 0.5 })).toEqual([]);
    expect(place({ labelEvery: 1 })).toEqual([]);
    expect(place({ labelEvery: 5 }).join()).toMatch(/longer than the line/);
    expect(place({ labelEvery: 5, unmarked: true })).toEqual([]);
    const shown = (labelEvery: number) =>
      widgetProblems({ type: "number-entry", show: { kind: "number_line", ...line, labelEvery } } as never, "w", 4);
    expect(shown(1)).toEqual([]);
    expect(shown(10).join()).toMatch(/longer than the line/);
  });

  it("fill-blanks text has no doubled braces left in it", () => {
    const blank = (text: string) => widgetProblems({ type: "fill-blanks", text, blanks: [{ input: "number" }] } as never, "w", [4]);
    expect(blank("1/2 = {0}/8")).toEqual([]);
    expect(blank("1/2 = {{0}}/8").join()).toMatch(/stray braces/);
  });
});
