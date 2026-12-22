// Round 9: review lints (answer sets, band-3 traps, early-years speech, yes/no lines, near-right angles), text
// normalisation, spoken tiles and ends, the jump scene's caption options, and the early-years tools (plot-point
// without coordinates, unmarked lines, place-objects towers/two frames/object rows, non-standard units, picture
// sizes and labels, audio-choice alt, the hoop), plus content:coverage over every year.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import demoPack from "./fixtures/demo-pack.json";
import { interiorAngles, nearRightAngles, rotatePts, type Pt } from "../src/core/content/angles";
import { answerSetIssues, answersYesNo, isEarlyYears, isYesNoQuestion, plainNumber, REVIEW_CODES, unspokenChoices, yesNoMismatch } from "../src/core/content/lint-review";
import { PICTURE_NAMES } from "../src/core/content/picture-names";
import { VISUAL_SCHEMA, widgetProblems } from "../src/core/content/schemas";
import { SHAPE_FACTS } from "../src/core/content/shape-facts";
import type { ContentPack, Visual, WidgetSpec } from "../src/core/content/types";
import { normalisePack, validatePack } from "../src/core/content/validate";
import { zoneCapacity } from "../src/core/content/widget-specs";
import { loadKnowledgePoints } from "../src/core/curriculum/kp";
import { answersEqual, grade, normaliseText } from "../src/core/grader/grade";
import { generateFromTemplate, TEMPLATE_PARAMS } from "../src/core/items/generators/template";
import { GENERATOR_DEFS } from "../src/core/items/registry";
import type { Item } from "../src/core/items/types";
import { check } from "../src/core/schema";
import { makeRng } from "../src/core/util/rng";
import { ShowContent } from "../src/scenes/library/generic";
import { SCENE_DEFS } from "../src/scenes/registry";
import { POLY } from "../src/visuals/shapes2d";
import { NumberLineSVG } from "../src/visuals/views";
import { Widget } from "../src/widgets/Widget";
import { demoItem } from "../src/widgets/Gallery";
import { ALL_DEMOS, FEATURE_DEMOS } from "../src/widgets/gallery-demos";

const item = (widget: object, answer: unknown, extra: Partial<Item> = {}) => ({ unit: "MA.Y4.F.1.k1", prompt: "Q", say: "Q", widget, answer, ...extra }) as unknown as Item;
const opts = (...labels: string[]) => labels.map((l) => ({ label: l, value: l }));
const render = (spec: object) => renderToStaticMarkup(h(Widget, { spec: spec as WidgetSpec, onAnswer: () => {}, onSkip: () => {} }));
const show = (v: object) => renderToStaticMarkup(h(ShowContent, { visual: v as Visual, t: 1 }));

describe("answer sets", () => {
  it("finds a second right answer, equal options and collapsed options", () => {
    expect(answerSetIssues(item({ type: "single-choice", options: opts("12", "21", "3") }, "12"))).toEqual([]);
    expect(answerSetIssues(item({ type: "single-choice", options: [...opts("12", "21"), { label: "12", value: "twelve" }] }, "12")).join()).toMatch(/same as the answer/);
    expect(answerSetIssues(item({ type: "single-choice", options: opts("0.5", "1", ".5") }, "1")).join()).toMatch(/"0.5" and ".5" are the same/);
    expect(answerSetIssues(item({ type: "single-choice", options: opts("4", "5") }, "4", { optionsAuthored: 3 })).join()).toMatch(/collapse to 2 of 3/);
    // forms are the point: 5 vs 5p, 1/2 vs 2/4 are not "the same"
    expect(answerSetIssues(item({ type: "single-choice", options: opts("5p", "5", "£5") }, "5p"))).toEqual([]);
    expect(answerSetIssues(item({ type: "single-choice", options: opts("1/2", "2/4", "1/4") }, "1/2"))).toEqual([]);
    // a capital letter can be the point of an English question, but not of a maths one
    const capital = { type: "single-choice", options: opts("We had fun.", "we had fun.") };
    expect(answerSetIssues(item(capital, "We had fun.", { unit: "EN.Y1.GRM.3.k3" }))).toEqual([]);
    expect(answerSetIssues(item(capital, "We had fun.")).join()).toMatch(/same as the answer/);
    expect(plainNumber("1,000")).toBe(1000);
    expect(plainNumber("5p")).toBeUndefined();
  });

  it("isRight: exactly the answer must satisfy the KP's rule", () => {
    const days: Record<string, number> = { January: 31, April: 30, June: 30, May: 31 };
    const it = item({ type: "single-choice", options: opts("January", "April", "June", "May") }, "January", { vars: { days } as never });
    const rule = "days[label] == 31";
    expect(answerSetIssues(it, rule).join()).toMatch(/isRight holds for \[January \| May\] but the answer is \[January\]/);
    const ok = item({ type: "single-choice", options: opts("January", "April", "June") }, "January", { vars: { days } as never });
    expect(answerSetIssues(ok, rule)).toEqual([]);
  });

  it("templates record their vars and how many options they listed", () => {
    const params = {
      vars: { a: 3 },
      rep: "symbols",
      prompt: "Pick {a}",
      widget: { type: "single-choice", options: ["{a}", "{a + 1}", "{a}"] },
      answer: "a",
      explain: "{a}",
      isRight: "option == a",
      band3Trap: { reason: "none", when: "a > 2", rules: ["x"] },
    };
    expect(check(TEMPLATE_PARAMS, params, "t")).toEqual([]);
    const it = generateFromTemplate({ rng: makeRng(1), unit: "MA.Y2.AS.3a.k1", params: params as never, seq: 1 });
    expect(it.vars).toMatchObject({ a: 3 });
    expect(it.optionsAuthored).toBe(3);
    expect((it.widget as { options: unknown[] }).options).toHaveLength(2);
    expect(check(TEMPLATE_PARAMS, { ...params, band3Trap: { when: "a" } }, "t").length).toBeGreaterThan(0);
  });
});

describe("validatePack review findings (content:check)", () => {
  const curriculum = loadKnowledgePoints([
    {
      subject: "MA",
      year: "Y2",
      objectives: [{ id: "MA.Y2.AS.3a", strand: "AS", statement_text: "x", knowledge_points: [{ id: "MA.Y2.AS.3a.k1", title: "Add ones", description: "x", difficulty_band: 2 }] }],
    },
  ]).curriculum;
  const ctx = { curriculum, generators: GENERATOR_DEFS, scenes: SCENE_DEFS, samples: 30, lint: true };
  const run = (mut: (p: ContentPack) => void) => {
    const p = JSON.parse(JSON.stringify(demoPack)) as ContentPack;
    mut(p);
    const r = validatePack(normalisePack(p), ctx);
    return { review: (r.review ?? []).join("\n"), warnings: r.warnings };
  };
  const spec = (params: object) => ({ generator: "template", params: { rep: "symbols", explain: "x", ...params } }) as never;

  it("are review findings, not warnings (content:check passes unless --strict-review)", () => {
    const r = run((p) => {
      p.items.push(spec({ vars: { a: { int: [2, 9] } }, prompt: "Pick", widget: { type: "single-choice", options: ["{a}", "{a}", "{a + 1}"] }, answer: "a" }));
    });
    expect(r.review).toMatch(/^review:answer-set: .*collapse to 2 of 3/m);
    expect(r.warnings.join()).not.toMatch(/review:/);
  });

  it("checks band-3 trap claims by sampling", () => {
    const base = { vars: { a: { int: [2, 9] } }, bands: { "3": { a: { int: [2, 3] } } }, prompt: "{a} + 1", widget: { type: "number-entry" }, answer: "a + 1" };
    expect(run((p) => p.items.push(spec({ ...base, band3Trap: "small numbers" }))).review).toMatch(/band3-unchecked: .*reason only/);
    expect(run((p) => p.items.push(spec({ ...base, band3Trap: { reason: "big", when: "a > 5" } }))).review).toMatch(/band3-trap: .*holds in only 0% of band 3/);
    expect(run((p) => p.items.push(spec({ ...base, band3Trap: { reason: "small", when: "a < 4" } }))).review).not.toMatch(/band3-trap/);
    const rule = { ...base, misconceptions: [{ id: "subtracted", when: "a > 5 && response == a - 1", example: "a - 1" }] };
    expect(run((p) => p.items.push(spec({ ...rule, band3Trap: { reason: "small", when: "a < 4", rules: ["subtracted"] } }))).review).toMatch(/names rule "subtracted", which never fires in band 3/);
    expect(run((p) => p.items.push(spec({ ...rule, band3Trap: "small" }))).review).toMatch(/band 3 \(with a trap\) never fires rule "subtracted"/);
  });

  it("flags yes/no lines before other widgets, and near-right angles in drawings", () => {
    const r = run((p) => {
      p.items.push(spec({ vars: { a: 4 }, prompt: "Is it 4?", say: "I think it's 4. Am I right?", widget: { type: "number-entry" }, answer: "a" }));
      p.items.push(
        spec({
          vars: { a: 0 },
          prompt: "How many right angles?",
          widget: { type: "number-entry", show: { kind: "grid", x: [0, 6], y: [0, 6], axes: false, polygons: [{ points: [{ x: 1, y: 0 }, { x: 6, y: 1 }, { x: 5, y: 5 }, { x: 0, y: 4 }] }] } },
          answer: "a",
        }),
      );
    });
    expect(r.review).toMatch(/review:yes-no: .*"Am I right\?" is a yes\/no question, then a number-entry/);
    expect(r.review).toMatch(/review:near-right-angle: .*92\.7° at corner 1 of show\.polygons\[0\]/);
  });

  it("lists the codes the lint report shows", () => {
    expect(REVIEW_CODES).toEqual(["answer-set", "band3-trap", "band3-unchecked", "early-unspoken", "yes-no", "near-right-angle"]);
  });
});

describe("early years: spoken choices and yes/no questions", () => {
  it("knows Reception and Year 1", () => {
    expect(isEarlyYears("MA.R.N.1.k1")).toBe(true);
    expect(isEarlyYears("MA.Y1.GS.1a.k2")).toBe(true);
    expect(isEarlyYears("MA.Y2.GS.1.k1")).toBe(false);
  });

  it("flags unspoken text options in any widget, and letter labels", () => {
    expect(unspokenChoices({ type: "single-choice", options: opts("half", "quarter") } as WidgetSpec)).toMatch(/never spoken/);
    expect(unspokenChoices({ type: "single-choice", options: opts("half", "quarter"), readOptions: true } as WidgetSpec)).toBeUndefined();
    expect(unspokenChoices({ type: "single-choice", options: opts("half", "quarter").map((o) => ({ ...o, say: o.label })) } as WidgetSpec)).toBeUndefined();
    expect(unspokenChoices({ type: "clock-read", time: { h: 3, m: 0 }, options: opts("3 o'clock", "half past 3") } as WidgetSpec)).toMatch(/never spoken/);
    expect(unspokenChoices({ type: "measure-read", instrument: { kind: "jug", max: 5 }, options: opts("3 cups", "4 cups") } as WidgetSpec)).toMatch(/never spoken/);
    expect(unspokenChoices({ type: "single-choice", options: [{ label: "A", value: "a", visual: { kind: "number", n: 1 } }, { label: "B", value: "b", visual: { kind: "number", n: 2 } }] } as WidgetSpec)).toMatch(/A\/B/);
    expect(unspokenChoices({ type: "number-entry" } as WidgetSpec)).toBeUndefined();
  });

  it("tells yes/no questions from either/or questions and requests", () => {
    for (const q of ["So it's 7. Am I right?", "Am I right, {name}?", "Right?", "Is that fair?", "Does it roll?", "I said 6. Is that right?"]) expect(isYesNoQuestion(q), q).toBe(true);
    for (const q of ["Is it flat or solid?", "Can you find the circle?", "How many sides?", "Which one is 2?", "Am I right? How many sides does it have?"]) expect(isYesNoQuestion(q), q).toBe(false);
    expect(answersYesNo({ type: "true-false" } as WidgetSpec)).toBe(true);
    expect(answersYesNo({ type: "single-choice", options: opts("Yes, a half", "No, not a half") } as WidgetSpec)).toBe(true);
    expect(yesNoMismatch("Am I right?", { type: "single-choice", options: opts("yes", "no") } as WidgetSpec)).toBeUndefined();
    expect(yesNoMismatch("Am I right?", { type: "drag-order", items: [] } as unknown as WidgetSpec)).toMatch(/drag-order/);
  });

  it("respond widgets and clock-read take readOptions; audio-choice options take alt", () => {
    expect(widgetProblems({ type: "measure-read", instrument: { kind: "jug", max: 5 }, options: opts("3", "4"), readOptions: true }, "w", "3")).toEqual([]);
    expect(widgetProblems({ type: "clock-read", time: { h: 3, m: 0 }, options: opts("3", "4"), readOptions: true }, "w", "3")).toEqual([]);
    const pic = (v: string) => ({ value: v, visual: { kind: "pictures", pic: "cat", count: 1 }, alt: `a ${v}` });
    expect(widgetProblems({ type: "audio-choice", say: "Which is the cat?", options: [pic("cat"), pic("dog")] }, "w", "cat")).toEqual([]);
    expect(widgetProblems({ type: "audio-choice", say: "x", options: [{ value: "a", visual: { kind: "number", n: 1 } }, pic("dog")] }, "w", "a").join()).toMatch(/alt/);
    expect(render({ type: "audio-choice", say: "Which?", autoplay: false, options: [pic("cat"), pic("dog")] })).toContain('aria-label="a cat"');
  });
});

describe("text answers", () => {
  const text = (extra: object = {}) => ({ kind: "text", ...extra }) as never;
  it("ignore a final full stop even with keepPunctuation; hyphens strict there unless hyphens: any", () => {
    expect(answersEqual("ninety-three", "Ninety-three.", text({ keepPunctuation: true }))).toBe(true);
    expect(answersEqual("ninety-three", "ninety three", text({ keepPunctuation: true }))).toBe(false);
    expect(answersEqual("ninety-three", "ninety three", text({ keepPunctuation: true, hyphens: "any" }))).toBe(true);
    expect(answersEqual("ninety-three", "ninety - three", text({ keepPunctuation: true, hyphens: "any" }))).toBe(true);
    expect(answersEqual("ninety-three", "ninety-three.", text({ keepPunctuation: true, keepFinalPunctuation: true }))).toBe(false);
    // the default was already lenient: case, hyphens, punctuation
    expect(answersEqual("ninety-three", "NINETY THREE!", text())).toBe(true);
    expect(normaliseText("It's mine.", { keepPunctuation: true, finalPunctuation: "ignore" })).toBe("it's mine");
  });
});

describe("spoken tiles and ends", () => {
  it("drag-order ends are buttons that speak", () => {
    const html = render({ type: "drag-order", items: opts("3", "1", "2"), ends: ["smallest", { label: "largest", say: "the largest" }] });
    expect(html).toContain('aria-label="smallest (plays sound)"');
    expect(html).toContain('aria-label="largest (plays sound)"');
    expect(widgetProblems({ type: "drag-order", items: opts("3", "1"), ends: ["smallest", { label: "largest" }] }, "w", ["1", "3"])).toEqual([]);
  });
});

describe("jump scene without symbols", () => {
  it("takes caption and hopLabels", () => {
    const p = SCENE_DEFS.NumberLineJump.params;
    expect(check(p, { min: 15, max: 25, start: 17, jumps: [1, 1, 1], caption: "none", hopLabels: false }, "p")).toEqual([]);
    expect(check(p, { min: 15, max: 25, start: 17, jumps: [1], caption: "land" }, "p")).toEqual([]);
    expect(check(p, { min: 15, max: 25, start: 17, jumps: [1], caption: "words" }, "p").length).toBeGreaterThan(0);
  });
});

describe("early-years tools", () => {
  it("plot-point readout: false never writes (x, y)", () => {
    const spec = { type: "plot-point", grid: { x: [0, 4], y: [0, 4], axes: false }, readout: false };
    expect(widgetProblems(spec, "w", { x: 1, y: 2 })).toEqual([]);
    expect(render(spec)).not.toMatch(/\(\d+, \d+\)/);
  });

  it("an unmarked number line labels only its ends", () => {
    const html = renderToStaticMarkup(h(NumberLineSVG, { min: 0, max: 20, unmarked: true }));
    expect(html.match(/<text/g)).toHaveLength(2);
    expect(html).toContain("marked only at the ends");
    expect(widgetProblems({ type: "number-line-place", min: 0, max: 20, unmarked: true }, "w", 13)).toEqual([]);
    expect(check(VISUAL_SCHEMA, { kind: "number_line", min: 0, max: 10, unmarked: true }, "v")).toEqual([]);
  });

  it("place-objects: two frames, towers of cubes, rows lined up with an object", () => {
    const spec = {
      type: "place-objects",
      shape: "cube",
      zones: [{ kind: "two-frames" }, { kind: "tower" }, { kind: "row", object: { object: "pencil", length: 6 } }, { kind: "tower", object: { object: "plant", length: 4 } }],
    };
    expect(widgetProblems(spec, "w", [13, 5, 6, 4])).toEqual([]);
    expect(widgetProblems(spec, "w", [21, 5, 6, 4]).join()).toMatch(/more than its zone holds/);
    expect(zoneCapacity({ kind: "two-frames" })).toBe(20);
    expect(zoneCapacity({ object: { length: 6 } })).toBe(9);
    const html = render(spec);
    expect(html).toContain("w-zone-two-frames");
    expect(html).toContain("w-zone-tower");
    expect(html).toContain('aria-label="the pencil 3: 0. Tap to add one."');
  });

  it("unit_measure: an object measured in cubes, clips, hands or straws", () => {
    for (const unit of ["cube", "paperclip", "hand", "straw"]) expect(check(VISUAL_SCHEMA, { kind: "unit_measure", object: "snake", length: 4.5, unit }, "v")).toEqual([]);
    expect(check(VISUAL_SCHEMA, { kind: "unit_measure", object: "snake", length: 4, unit: "metre" }, "v").length).toBeGreaterThan(0);
    expect(show({ kind: "unit_measure", object: "ribbon", length: 5, unit: "paperclip", gaps: true })).toContain("ribbon measured with 5 paperclips");
    expect(widgetProblems({ type: "measure-read", instrument: { kind: "unit_measure", object: "pencil", length: 6, unit: "cube" } }, "w", 6)).toEqual([]);
  });

  it("gauges without numbers, pictures sizes, picture labels on pictograms and tables, the hoop", () => {
    expect(show({ kind: "jug", max: 5, major: 1, value: 3, numbers: false })).not.toMatch(/>[1-5]<\/text>/);
    expect(show({ kind: "jug", max: 5, major: 1, value: 3 })).toMatch(/>3<\/text>/);
    expect(show({ kind: "pictures", pic: "hoop", count: 1, size: "large" })).toContain("v-pictures-large");
    expect(PICTURE_NAMES).toContain("hoop");
    const inHoop = show({ kind: "pictures", sets: [{ pic: "circle", count: 1, colour: "yellow" }, { pic: "triangle", count: 1, colour: "blue" }], named: true, hoop: true });
    expect(inHoop).toContain('class="v-hoop"');
    expect(inHoop).toContain(", in a hoop");
    expect(check(VISUAL_SCHEMA, { kind: "pictures", pic: "apple", count: 2, size: "huge" }, "v").length).toBeGreaterThan(0);
    expect(show({ kind: "table", rows: [["apples", 3]], rowPics: ["apple"] })).toContain("v-cell-pic");
    const picto = show({ kind: "pictogram", key: 1, categories: ["cats", "dogs"], values: [3, 2], pics: ["cat", "dog"] });
    expect(picto.match(/<g transform="translate\(4 /g)?.length).toBe(2);
  });
});

describe("angles of drawn shapes", () => {
  it("interior angles, either winding", () => {
    expect(interiorAngles([[0, 0], [2, 0], [2, 1], [0, 1]])).toEqual([90, 90, 90, 90]);
    expect(interiorAngles([[0, 0], [0, 1], [2, 1], [2, 0]])).toEqual([90, 90, 90, 90]);
    expect(nearRightAngles({ kind: "diagram", w: 10, h: 10, elements: [{ el: "polygon", points: [[0, 0], [10, 0], [10, 10], [0, 10]] }] })).toEqual([]);
  });

  it("no library shape has a corner within 10° of 90° unless it is a right angle in its facts, at any rotation", () => {
    for (const [name, pts] of Object.entries(POLY)) {
      for (let rot = 0; rot < 360; rot += 15) {
        const angles = interiorAngles(rotatePts(pts as Pt[], rot));
        const near = angles.filter((a) => Math.abs(a - 90) <= 10 && Math.abs(a - 90) > 0.5);
        expect(near, `${name} at ${rot}°`).toEqual([]);
        const right = angles.filter((a) => Math.abs(a - 90) <= 0.5).length;
        expect(right, `${name} right angles`).toBe(SHAPE_FACTS[name as keyof typeof SHAPE_FACTS].rightAngles);
      }
    }
  });
});

describe("content:coverage", () => {
  it("counts every knowledge point of the year, nc-only included", async () => {
    const cp = (await import(/* @vite-ignore */ "node:" + "child_process")) as { spawnSync(c: string, a: string[], o: object): { stdout: string; status: number } };
    const r = cp.spawnSync("node", ["scripts/content-coverage.mjs", "--year", "Y1", "--json"], { encoding: "utf8" });
    const j = JSON.parse(r.stdout) as { scope: number; have: number; missing: string[] };
    expect(j.have + j.missing.length).toBe(j.scope);
    expect(r.status).toBe(j.missing.length ? 1 : 0);
  });
});

describe("Round 9 early-years demos", () => {
  const demos = FEATURE_DEMOS.filter((d) => d.section === "early2");
  it("exist and have unique keys", () => {
    expect(demos.length).toBeGreaterThanOrEqual(10);
    expect(new Set(FEATURE_DEMOS.map((d) => d.key)).size).toBe(FEATURE_DEMOS.length);
  });
  for (const d of demos) {
    const i = ALL_DEMOS.indexOf(d);
    it(`${d.key}: valid, self-grading over 40 seeds, spoken for early years, renders at the primary level`, () => {
      expect(check(TEMPLATE_PARAMS, d.params, "params")).toEqual([]);
      for (let seed = 1; seed <= 40; seed++) {
        const it = demoItem(i, seed);
        expect(widgetProblems(it.widget, "widget", it.answer)).toEqual([]);
        const shown = (it.widget as { show?: unknown }).show;
        if (shown) expect(check(VISUAL_SCHEMA, shown, "show")).toEqual([]);
        expect(grade(it, it.answer).correct).toBe(true);
        expect(answerSetIssues(it)).toEqual([]);
        expect(unspokenChoices(it.widget)).toBeUndefined();
        expect(nearRightAngles(it.widget)).toEqual([]);
        for (const [id, ex] of Object.entries(it.examples ?? {})) expect(it.diagnose(ex), id).toBe(id);
      }
      const html = renderToStaticMarkup(h(Widget, { spec: demoItem(i, 1).widget, onAnswer: () => {} }));
      expect(html).toContain('data-level="primary"');
      expect(html).not.toContain("NaN");
    });
  }
});
