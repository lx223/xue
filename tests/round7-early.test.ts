// Round 7: early-years tools — spoken and picture-only options, card audio, the picture set and its layouts,
// scenes, balance, fingers, flash, touch-to-count, colour textures, shuffled shape-pick, and the gallery demos.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { COLOUR_NAMES, PICTURE_NAMES } from "../src/core/content/picture-names";
import { defaultCheck, VISUAL_SCHEMA, widgetProblems } from "../src/core/content/schemas";
import { grade } from "../src/core/grader/grade";
import { generateFromTemplate, TEMPLATE_PARAMS } from "../src/core/items/generators/template";
import { check } from "../src/core/schema";
import { makeRng } from "../src/core/util/rng";
import { readInTurn, setMuted, whenQuiet } from "../src/ui/speech";
import { COLOURS, layoutCells, PICTURES, PicturesSVG, pictureWords } from "../src/visuals/pictures";
import { ShowContent } from "../src/scenes/library/generic";
import { ALL_DEMOS, FEATURE_DEMOS } from "../src/widgets/gallery-demos";
import { demoItem } from "../src/widgets/Gallery";
import { listensFor, optionName, spokenText } from "../src/widgets/parts";
import { Widget } from "../src/widgets/Widget";
import type { Answer, Beat, Visual } from "../src/core/content/types";
import { FLASH_PLACEHOLDER, playProps } from "../src/core/content/flash-beat";

const ok = (v: unknown) => check(VISUAL_SCHEMA, v, "v");
const html = (v: Visual) => renderToStaticMarkup(h(ShowContent, { visual: v, t: 1 }));

describe("picture set", () => {
  it("draws every name, and every colour has a texture", () => {
    expect(Object.keys(PICTURES).sort()).toEqual([...PICTURE_NAMES].sort());
    expect(Object.keys(COLOURS).sort()).toEqual([...COLOUR_NAMES].sort());
    const out = renderToStaticMarkup(h(PicturesSVG, { sets: PICTURE_NAMES.map((pic) => ({ pic, count: 1 })).slice(0, 4) }));
    expect(out).not.toContain("NaN");
    for (const pic of PICTURE_NAMES) expect(renderToStaticMarkup(h(PicturesSVG, { sets: [{ pic, count: 2, colour: "red" }] }))).not.toContain("NaN");
    const textures = new Set(Object.values(COLOURS).map((c) => c.texture));
    expect(textures.size).toBeGreaterThanOrEqual(9); // yellow and white are both plain but never confused (light vs light)
    expect(pictureWords("cherry", 2)).toBe("2 cherries");
    expect(pictureWords("apple", 1)).toBe("1 apple");
  });
  it("lays out: rows, dice patterns, rings and non-overlapping scatters (stable for a seed)", () => {
    expect(layoutCells(4, "row")).toEqual([0, 1, 2, 3].map((x) => ({ x, y: 0 })));
    expect(layoutCells(7, "grid").map((c) => c.y)).toEqual([0, 0, 0, 0, 0, 1, 1]);
    for (let n = 1; n <= 10; n++) expect(layoutCells(n, "dice")).toHaveLength(n);
    for (let n = 1; n <= 20; n++) {
      const a = layoutCells(n, "scatter", 3);
      expect(a).toEqual(layoutCells(n, "scatter", 3));
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) expect(Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y)).toBeGreaterThan(0.95);
      const r = layoutCells(n, "ring");
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) expect(Math.hypot(r[i].x - r[j].x, r[i].y - r[j].y)).toBeGreaterThan(0.95);
    }
  });
  it("validates picture visuals", () => {
    expect(ok({ kind: "pictures", pic: "apple", count: 5, crossed: 2 })).toEqual([]);
    expect(ok({ kind: "pictures", pic: "apple", count: 2, crossed: 3 }).join()).toMatch(/more than the count/);
    expect(ok({ kind: "pictures", pic: "unicorn", count: 2 }).join()).toMatch(/pic/);
    expect(ok({ kind: "pictures", pic: "apple" }).join()).toMatch(/count: needed/);
    expect(ok({ kind: "pictures", pic: "apple", count: 2, sets: [{ pic: "pear", count: 1 }] }).join()).toMatch(/exactly one/);
    expect(ok({ kind: "pictures", sequence: [{ pic: "cube", colour: "red" }, null] })).toEqual([]);
    expect(ok({ kind: "pictures", sequence: [{ pic: "cube", colour: "teal" }] }).join()).toMatch(/colour/);
    expect(ok({ kind: "picture_scene", items: [{ pic: "cat", x: 10, y: 50 }] })).toEqual([]);
    expect(ok({ kind: "balance", left: [{ pic: "cube", count: 2 }], right: [], down: "left" })).toEqual([]);
    expect(ok({ kind: "fingers", n: 11 }).join()).toMatch(/n/);
    expect(ok({ kind: "flash", ms: 100, visual: { kind: "fingers", n: 3 } }).join()).toMatch(/ms/);
  });
  it("draws crossed-out pictures, colour names, scenes, balances, fingers and flash", () => {
    const crossed = html({ kind: "pictures", pic: "egg", count: 5, crossed: 2 });
    expect(crossed).toContain("5 eggs, 2 crossed out");
    const named = html({ kind: "pictures", named: true, sequence: [{ pic: "cube", colour: "red" }, { pic: "cube", colour: "blue" }, null] });
    expect(named).toContain(">red<");
    expect(named).toContain(">blue<");
    expect(named).toContain(">?<");
    expect(named).toMatch(/<pattern[^>]+-c-red/);
    expect(html({ kind: "balance", left: [{ pic: "teddy", count: 1 }], right: [{ pic: "cube", count: 3 }], down: "left" })).toContain("left side down");
    expect(html({ kind: "fingers", n: 7 })).toContain("7 fingers");
    expect(html({ kind: "flash", ms: 1500, visual: { kind: "fingers", n: 3 } })).toContain("Look!");
    expect(html({ kind: "flash", ms: 1500, start: "auto", visual: { kind: "fingers", n: 3 } })).toContain("3 fingers");
  });
});

describe("spoken and picture-only options", () => {
  it("picture-only options need an accessible name; cards and options may say themselves", () => {
    const pic = { kind: "pictures", pic: "apple", count: 2 };
    const w = (options: unknown[]) => ({ type: "single-choice", options });
    expect(widgetProblems(w([{ value: "a", visual: pic, alt: "two apples" }, { value: "b", label: "B" }]), "w", "a")).toEqual([]);
    expect(widgetProblems(w([{ value: "a", visual: pic }, { value: "b", label: "B" }]), "w", "a").join()).toMatch(/needs alt/);
    expect(widgetProblems(w([{ value: "a" }, { value: "b", label: "B" }]), "w", "a").join()).toMatch(/label or a visual/);
    expect(widgetProblems({ type: "drag-order", items: [{ label: "Mon", value: "m", say: "Monday" }, { label: "Tue", value: "t", say: "Tuesday" }] }, "w", ["m", "t"])).toEqual([]);
    expect(widgetProblems({ type: "clock-read", time: { h: 3, m: 0 }, options: [{ value: "3", visual: { kind: "clock", h: 3, m: 0 }, say: "three o'clock" }, { value: "4", label: "4" }] }, "w", "3")).toEqual([]);
  });
  it("listen mode: on when an option has say, or readOptions; off with readOptions false", () => {
    expect(listensFor([{ value: "a", label: "a" }])).toBe(false);
    expect(listensFor([{ value: "a", label: "a", say: "a" }])).toBe(true);
    expect(listensFor([{ value: "a", label: "a" }], true)).toBe(true);
    expect(listensFor([{ value: "a", label: "a", say: "a" }], false)).toBe(false);
    expect(spokenText({ value: "a", label: "on" })).toBeUndefined();
    expect(spokenText({ value: "a", label: "on" }, true)).toBe("on");
    expect(optionName({ value: "x", alt: "three apples" })).toBe("three apples");
  });
  it("renders picture-only tiles without letters, and a Check button only in listen mode", () => {
    const pic = { kind: "pictures" as const, pic: "apple" as const, count: 2 };
    const quiet = renderToStaticMarkup(h(Widget, { spec: { type: "single-choice", options: [{ value: "a", visual: pic, alt: "apples" }, { value: "b", visual: pic, alt: "pears" }] }, onAnswer: () => {} }));
    expect(quiet).toContain('aria-label="apples"');
    expect(quiet).toContain("picture-only");
    expect(quiet).not.toContain("Check");
    const spoken = renderToStaticMarkup(h(Widget, { spec: { type: "single-choice", options: [{ value: "on", label: "on", say: "on" }, { value: "under", label: "under", say: "under" }] }, onAnswer: () => {} }));
    expect(spoken).toContain("Check");
    expect(spoken).toContain('aria-pressed="false"');
  });
  it("reads options in turn after the question, and stops when someone speaks over it", async () => {
    vi.useFakeTimers();
    setMuted(true); // a line takes as long as it would to say: about a second for a word
    const seen: number[] = [];
    readInTurn(["on", "under", "next to"], (i) => seen.push(i));
    await vi.advanceTimersByTimeAsync(4000);
    expect(seen).toEqual([0, 1, 2, -1]);
    const seen2: number[] = [];
    const stop = readInTurn(["a", "b", "c"], (i) => seen2.push(i));
    await vi.advanceTimersByTimeAsync(400);
    stop();
    await vi.advanceTimersByTimeAsync(2000);
    await whenQuiet();
    expect(seen2.length).toBeLessThan(4);
    expect(seen2).not.toContain(-1);
    vi.useRealTimers();
    setMuted(false);
  });
});

describe("shape-pick shuffles; touch-count", () => {
  it("template shuffles shape-pick tiles (unless shuffle: false)", () => {
    const params = {
      vars: {},
      rep: "shape-2d",
      prompt: "Tap the circle.",
      widget: { type: "shape-pick", shapes: ["circle", "square", "triangle", "oval", "star"].map((v) => ({ value: v, visual: { kind: "pictures", pic: v, count: 1 } })) },
      answer: "'circle'",
      explain: "It is round.",
    };
    const orders = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const it = generateFromTemplate({ rng: makeRng(seed), unit: "MA.R.GS.1.k1", params: params as never, seq: seed });
      orders.add((it.widget as { shapes: { value: string }[] }).shapes.map((s) => s.value).join());
    }
    expect(orders.size).toBeGreaterThan(5);
    const fixed = generateFromTemplate({ rng: makeRng(1), unit: "MA.R.GS.1.k1", params: { ...params, shuffle: false } as never, seq: 1 });
    expect((fixed.widget as { shapes: { value: string }[] }).shapes.map((s) => s.value).join()).toBe("circle,square,triangle,oval,star");
  });
  it("touch-count: schema, default number check, tap targets", () => {
    const w = { type: "touch-count", pic: "duck", count: 5 };
    expect(widgetProblems(w, "w", 5)).toEqual([]);
    expect(widgetProblems({ ...w, pic: "dragon" }, "w", 5).join()).toMatch(/pic/);
    expect(defaultCheck(w as never)).toEqual({ kind: "number" });
    expect(widgetProblems({ ...w, options: [{ label: "4", value: "4" }, { label: "5", value: "5" }] }, "w", "5")).toEqual([]);
    const out = renderToStaticMarkup(h(Widget, { spec: w as never, onAnswer: () => {} }));
    expect(out.match(/class="tc-target/g)).toHaveLength(5);
    expect(out).toContain('tabindex="0"');
    expect(out).toContain("Start again");
  });
});

describe("Round 7 early-years demos", () => {
  const early = FEATURE_DEMOS.filter((d) => d.section === "early");
  it("exist and have unique keys", () => {
    expect(early.length).toBeGreaterThanOrEqual(10);
    expect(new Set(FEATURE_DEMOS.map((d) => d.key)).size).toBe(FEATURE_DEMOS.length);
  });
  for (const d of early) {
    const i = ALL_DEMOS.indexOf(d);
    it(`${d.key}: valid, self-grading over 40 seeds, renders at the primary level`, () => {
      expect(check(TEMPLATE_PARAMS, d.params, "params")).toEqual([]);
      for (let seed = 1; seed <= 40; seed++) {
        const item = demoItem(i, seed);
        expect(widgetProblems(item.widget, "widget", item.answer)).toEqual([]);
        const show = (item.widget as { show?: unknown }).show;
        if (show) expect(check(VISUAL_SCHEMA, show, "show")).toEqual([]);
        expect(grade(item, item.answer).correct).toBe(true);
        const a = item.answer as unknown;
        const wrong = (typeof a === "number" ? a + 1 : Array.isArray(a) ? [...a].reverse() : (item.widget as { options?: { value: string }[]; shapes?: { value: string }[] }).options?.concat([]).concat((item.widget as { shapes?: { value: string }[] }).shapes ?? []).find((o) => o.value !== a)?.value ?? ((item.widget as { shapes?: { value: string }[] }).shapes ?? []).find((o) => o.value !== a)?.value) as Answer;
        expect(grade(item, wrong).correct, JSON.stringify(wrong)).toBe(false);
        for (const [id, ex] of Object.entries(item.examples ?? {})) expect(item.diagnose(ex), id).toBe(id);
      }
      const html = renderToStaticMarkup(h(Widget, { spec: demoItem(i, 1).widget, onAnswer: () => {} }));
      expect(html).toContain('data-level="primary"');
      expect(html).not.toContain("NaN");
    });
  }
});

describe("flash in an episode your-turn", () => {
  const ten = { kind: "ten_frame", filled: 2 };
  const beat = (show: unknown): Beat =>
    ({ scene: "Show", props: { visual: ten, caption: "2" }, say: "Look.", yourTurn: { widget: { type: "number-entry", show }, answer: 2, react: {} } }) as unknown as Beat;
  it("the beat's own picture is held back so the flash isn't given away", () => {
    expect(playProps(beat({ kind: "flash", ms: 1500, visual: ten }))).toEqual({ visual: FLASH_PLACEHOLDER, caption: "2" });
    expect(check(VISUAL_SCHEMA, FLASH_PLACEHOLDER, "v")).toEqual([]);
  });
  it("beats without a flash are untouched", () => {
    const b = beat(ten);
    expect(playProps(b)).toBe(b.props);
  });
});
