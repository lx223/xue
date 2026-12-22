// Round 3 platform changes: start-up validation agrees with content:check, band progression, equation-entry
// structure checks, expression language additions, picture cards.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import demoPack from "./fixtures/demo-pack.json";
import { buildCatalog } from "../src/catalog";
import { loadKnowledgePoints } from "../src/core/curriculum/kp";
import type { ContentPack, WidgetSpec } from "../src/core/content/types";
import { widgetProblems } from "../src/core/content/schemas";
import { validatePack } from "../src/core/content/validate";
import { answersEqual } from "../src/core/grader/grade";
import { evaluate, fillValue } from "../src/core/items/expr";
import { GENERATOR_DEFS } from "../src/core/items/registry";
import { selectItems } from "../src/core/items/select";
import { BAND_PLAN } from "../src/core/stages/stages";
import { makeRng } from "../src/core/util/rng";
import { SCENE_DEFS } from "../src/scenes/registry";
import { Widget } from "../src/widgets/Widget";

const C = loadKnowledgePoints([
  {
    subject: "MA",
    year: "Y2",
    objectives: [
      { id: "MA.Y2.AS.3a", strand: "AS", statement_text: "x", knowledge_points: [{ id: "MA.Y2.AS.3a.k1", title: "t", description: "d", difficulty_band: 3 }] },
    ],
  },
]).curriculum;
const pack = JSON.parse(JSON.stringify(demoPack)) as ContentPack;

// A template whose misconception case is rare: only when a == 47 (1 in 80 numbers).
const rare: ContentPack = {
  ...pack,
  items: [
    {
      generator: "template",
      params: {
        vars: { a: { int: [20, 99] } },
        rep: "symbols",
        prompt: "{a} + 1?",
        widget: { type: "number-entry" },
        answer: "a + 1",
        explain: "{a + 1}",
        misconceptions: [{ id: "subtracted", when: "a == 47 && response == a - 1", example: "a - 1" }],
      },
    },
    pack.items[1],
  ],
};

describe("start-up validation agrees with content:check", () => {
  it("a pack whose rule only meets its case rarely passes content:check (keeps sampling) and loads at start-up", () => {
    const strict = validatePack(rare, { curriculum: C, generators: GENERATOR_DEFS, scenes: SCENE_DEFS, samples: 5 });
    expect(strict.problems).toEqual([]);
    const app = buildCatalog({ "rare.json": rare }, C, 0);
    expect(Object.keys(app.packs)).toEqual(["MA.Y2.AS.3a.k1"]);
  });
  it("a rule that never fires on its example still fails content:check", () => {
    const bad = JSON.parse(JSON.stringify(rare)) as ContentPack;
    (bad.items[0].params as { misconceptions: { example: string }[] }).misconceptions[0].example = "a + 5";
    const r = validatePack(bad, { curriculum: C, generators: GENERATOR_DEFS, scenes: SCENE_DEFS, samples: 5, extraSamples: 300 });
    expect(r.problems.join()).toMatch(/never fires on its example/);
  });
  it("start-up still rejects structurally broken packs", () => {
    const broken = { ...pack, items: [{ generator: "nope" }] } as ContentPack;
    expect(buildCatalog({ "b.json": broken }, C, 0).reports[0].problems.join()).toMatch(/unknown generator/);
  });
});

describe("difficulty bands progress through a session", () => {
  it("practise climbs 1 → 2, the quiz mixes 2 and 3, the re-check asks band 3", () => {
    expect([0, 1, 2, 3].map((i) => BAND_PLAN.practise(i, 4))).toEqual([1, 1, 2, 2]);
    expect([0, 1, 2, 3, 4].map((i) => BAND_PLAN.quiz(i, 5))).toEqual([2, 3, 2, 3, 2]);
    expect(BAND_PLAN.revisit(0, 3)).toBe(3);
  });
  it("items are generated at the planned band (demo item 0: band 1 uses 11–19)", () => {
    const one = { ...pack, items: [pack.items[0]] };
    const items = selectItems(one, 4, makeRng(3), new Set(), { band: 3, bandFor: (i) => BAND_PLAN.practise(i, 4) });
    const firstNumber = (p: string) => Number(p.split(" ")[0]);
    expect(items.slice(0, 2).every((i) => firstNumber(i.prompt) < 20)).toBe(true);
    expect(items.slice(2).every((i) => firstNumber(i.prompt) >= 21)).toBe(true);
  });
});

describe("equation-entry structure", () => {
  const eq = (expected: string, response: string, extra: Record<string, unknown>) =>
    answersEqual(expected, response, { kind: "equation", ...extra } as never);
  it("turnaround: same numbers in the written order of the expected sentence (sides may swap)", () => {
    expect(eq("4 + 3 = 7", "4 + 3 = 7", { sameOrder: true })).toBe(true);
    expect(eq("4 + 3 = 7", "7 = 4 + 3", { sameOrder: true })).toBe(true);
    expect(eq("4 + 3 = 7", "3 + 4 = 7", { sameOrder: true })).toBe(false);
  });
  it("inverse fact: must use the named operation; the given fact can be excluded", () => {
    expect(eq("7 - 4 = 3", "7 − 3 = 4", { operation: "-" })).toBe(true);
    expect(eq("7 - 4 = 3", "3 + 4 = 7", { operation: "-" })).toBe(false);
    expect(eq("4 + 3 = 7", "3 + 4 = 7", { operation: "+", notSameAs: ["3 + 4 = 7"] })).toBe(false);
  });
  it("uses × not +", () => {
    expect(eq("3 × 5 = 15", "5 × 3 = 15", { operation: "×" })).toBe(true);
    expect(eq("3 × 5 = 15", "5 + 5 + 5 = 15", { operation: "×", sameNumbers: false })).toBe(false);
    expect(eq("6 × 2 = 12", "12 ÷ 2 = 6", { sameOperation: true })).toBe(false);
  });
  it('"1/2 of 6 = 3" parses', () => {
    expect(eq("1/2 of 6 = 3", "½ of 6 = 3", {})).toBe(true);
    expect(eq("1/2 of 6 = 3", "1/2 of 6 = 4", {})).toBe(false);
  });
});

describe("expression language additions", () => {
  const env = { a: 3, t: { h: 4, m: 30 }, xs: [5, 1, 4] };
  it("object literals, field and index access", () => {
    expect(evaluate("{kind: 'clock', h: t.h, m: t.m + 15}", env)).toEqual({ kind: "clock", h: 4, m: 45 });
    expect(evaluate("xs[0] + xs[-1]", env)).toBe(9);
    expect(fillValue("{{kind: 'objects', count: a * 2}}", env)).toEqual({ kind: "objects", count: 6 });
    expect(fillValue("{{0}} + {a}", env)).toBe("{0} + 3");
  });
  it("list concat, repeat, map/filter, indexOf, insertAt, escaped quotes", () => {
    expect(evaluate("[1, 2] + [a]", env)).toEqual([1, 2, 3]);
    expect(evaluate("repeat('x', a)", env)).toEqual(["x", "x", "x"]);
    expect(evaluate("map(xs, it * 10)", env)).toEqual([50, 10, 40]);
    expect(evaluate("filter(xs, it > 2)", env)).toEqual([5, 4]);
    expect(evaluate("count(xs, it > 2)", env)).toBe(2);
    expect(evaluate("indexOf(xs, 4)", env)).toBe(2);
    expect(evaluate("insertAt(['b', 'c'], 1, 'X')", env)).toEqual(["b", "X", "c"]);
    expect(evaluate("'it\\'s ' + a", env)).toBe("it's 3");
  });
  it("visuals built per item: a row of a varying number of clocks", () => {
    const v = fillValue("{{kind: 'row', items: map(range(1, a), {kind: 'clock', h: it, m: 0})}}", env);
    expect(v).toMatchObject({ kind: "row", items: [{ h: 1 }, { h: 2 }, { h: 3 }] });
  });
});

describe("picture cards", () => {
  const clock = (h0: number) => ({ kind: "clock" as const, h: h0, m: 0 });
  const spec: WidgetSpec = {
    type: "match-pairs",
    left: [{ value: "a", visual: clock(3) }, { value: "b", label: "half past", visual: clock(6) }],
    right: [{ label: "3 o'clock", value: "x" }, { label: "6 o'clock", value: "y" }],
  } as WidgetSpec;
  it("cards may be a picture, or text + picture; a card needs one of them", () => {
    expect(widgetProblems(spec, "w", [["a", "x"], ["b", "y"]])).toEqual([]);
    expect(widgetProblems({ ...spec, left: [{ value: "a" }, { value: "b", label: "B" }] }, "w").join()).toMatch(/needs a label or a visual/);
  });
  it("drag-order, drag-sort and match-pairs draw card pictures", () => {
    const html = renderToStaticMarkup(h(Widget, { spec, onAnswer: () => {} }));
    expect((html.match(/card-visual/g) ?? []).length).toBe(2);
    const order = { type: "drag-order", items: [{ value: "1", visual: clock(1) }, { value: "2", visual: clock(2) }] } as WidgetSpec;
    expect(renderToStaticMarkup(h(Widget, { spec: order, onAnswer: () => {} }))).toContain("card-visual");
    const sort = { type: "drag-sort", items: [{ value: "1", visual: clock(1) }], buckets: [{ value: "am", label: "morning" }, { value: "pm", label: "afternoon" }] } as WidgetSpec;
    expect(renderToStaticMarkup(h(Widget, { spec: sort, onAnswer: () => {} }))).toContain("card-visual");
  });
});
