// question-bank, sort-bank and match-bank (src/core/items/generators/banks.ts), icons, and the Animate scene.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ICON_NAMES } from "../src/core/content/icon-names";
import { VISUAL_SCHEMA, widgetProblems } from "../src/core/content/schemas";
import type { ContentPack, WidgetSpec } from "../src/core/content/types";
import { grade } from "../src/core/grader/grade";
import { fill } from "../src/core/buddy/lines";
import { selectItems } from "../src/core/items/select";
import { GENERATOR_DEFS } from "../src/core/items/registry";
import type { Item } from "../src/core/items/types";
import { check } from "../src/core/schema";
import { makeRng } from "../src/core/util/rng";
import { offsetAt } from "../src/scenes/library/animate";
import { SCENE_DEFS } from "../src/scenes/registry";
import { VisualView } from "../src/visuals/views";

const make = (name: string, params: Record<string, unknown>, band: number, n = 60, unit = "SC.Y4.LIV.1.k2"): Item[] => {
  const g = GENERATOR_DEFS[name];
  expect(check(g.params, params, "params")).toEqual([]);
  const rng = makeRng(5);
  return Array.from({ length: n }, (_, seq) => g.generate({ rng, unit, params, seq, band }));
};
const problems = (name: string, params: unknown) => check(GENERATOR_DEFS[name].params, params, "params").join("\n");
const sound = (items: Item[]) => {
  for (const it of items) {
    expect(widgetProblems(it.widget, "w", it.answer)).toEqual([]);
    expect(grade(it, it.answer).correct).toBe(true);
    for (const [id, wrong] of Object.entries(it.examples ?? {})) expect(grade(it, wrong)).toMatchObject({ correct: false, misconception: id });
  }
};
const two = (band: number, extra = {}) => [
  { band, prompt: `Tap the frog ${band}`, options: ["frog", "newt", "toad"], answer: "frog", explain: "It hops.", ...extra },
  { band, prompt: `Is it wet ${band}?`, statement: "Frogs lay eggs in water.", answer: true, explain: "They do." },
];

describe("question-bank", () => {
  const params = {
    rep: "picture",
    questions: [
      ...two(1),
      ...two(2, { wrong: [{ answer: "newt", id: "newt_mixup" }] }),
      { band: 3, prompt: "Which lay eggs?", options: ["frog", "hen", { label: "a cat", value: "cat", icon: "cat" }], answer: ["frog", "hen"], explain: "Both do." },
      { band: 3, prompt: "Put them in order.", order: ["egg", "tadpole", "froglet", "frog"], explain: "Egg first." },
      { band: 3, rep: "sentence", prompt: "Fill the gap.", widget: { type: "fill-blanks", text: "A frog is an {0}.", blanks: [{ input: "text" }] }, answer: ["amphibian"], explain: "It is." },
    ],
  };
  it("asks each band's own questions, soundly", () => {
    for (const band of [1, 2, 3]) sound(make("question-bank", params, band));
    expect(new Set(make("question-bank", params, 3).map((i) => i.widget.type))).toEqual(new Set(["multi-choice", "drag-order", "fill-blanks"]));
    expect(make("question-bank", params, 1).every((i) => i.prompt.includes("1"))).toBe(true);
  });
  it("moves the right option about, and never starts an order question solved", () => {
    const items = make("question-bank", params, 1).filter((i) => i.widget.type === "single-choice");
    const at = items.map((i) => (i.widget as Extract<WidgetSpec, { type: "single-choice" }>).options.findIndex((o) => o.value === i.answer));
    expect(new Set(at).size).toBe(3);
    for (const i of make("question-bank", params, 3)) if (i.widget.type === "drag-order") expect(i.widget.items.map((c) => c.value)).not.toEqual(i.answer);
  });
  it("reads the options aloud for Reception and Year 1", () => {
    const read = (unit: string) => (make("question-bank", params, 1, 20, unit).find((i) => i.widget.type === "single-choice")!.widget as { readOptions?: boolean }).readOptions;
    expect(read("SC.Y1.ANM.1.k1")).toBe(true);
    expect(read("SC.Y4.LIV.1.k2")).toBeUndefined();
  });
  it("rejects a bank that can't work", () => {
    expect(GENERATOR_DEFS["question-bank"].packProblems!({ rep: "picture", questions: two(1) }).join()).toMatch(/band 2 needs at least 2/);
    const q = (x: object) => ({ rep: "picture", questions: [{ prompt: "?", explain: "x", ...x }, { prompt: "!", explain: "x", statement: "A", answer: true }] });
    expect(problems("question-bank", q({ options: ["a", "b"], answer: "c" }))).toMatch(/"c" is not one of the options/);
    expect(problems("question-bank", q({ options: ["a", "b"], statement: "x", answer: true }))).toMatch(/exactly one of/);
    expect(problems("question-bank", q({ statement: "x", answer: "yes" }))).toMatch(/true or false/);
    expect(problems("question-bank", q({ options: ["a", { icon: "not-an-icon" }], answer: "a" }))).toMatch(/icon/);
  });
});

describe("sort-bank", () => {
  const card = (label: string, bucket: string, band?: number, extra = {}) => ({ label, bucket, ...(band ? { band } : {}), ...extra });
  const params = {
    rep: "picture",
    prompt: "Sort the animals.",
    buckets: ["fish", "mammals"],
    cards: [
      card("trout", "fish"), card("cod", "fish"), card("dog", "mammals"), card("cow", "mammals"), card("eel", "fish", 2),
      card("whale", "mammals", 3, { icon: "whale", wrong: { fish: "sea_means_fish" }, why: "A whale breathes air" }),
      card("dolphin", "mammals", 3, { wrong: { fish: "sea_means_fish" } }),
    ],
  };
  it("mixes a fresh handful with every group in it, and the tricky ones at band 3", () => {
    for (const band of [1, 2, 3]) {
      const items = make("sort-bank", params, band);
      sound(items);
      for (const i of items) expect(new Set((i.answer as [string, string][]).map((x) => x[1])).size).toBe(2);
    }
    const hard = (b: number) => make("sort-bank", params, b).filter((i) => (i.answer as string[][]).some(([c]) => c === "whale" || c === "dolphin")).length;
    expect(hard(1)).toBe(0);
    expect(hard(3)).toBe(60);
    expect(make("sort-bank", params, 3)[0].explain).toMatch(/Mammals: .*A whale breathes air\./);
  });
  it("rejects cards for groups that don't exist, and banks with nothing tricky", () => {
    expect(problems("sort-bank", { ...params, cards: [...params.cards, card("ant", "insects")] })).toMatch(/"insects" is not one of the groups/);
    expect(problems("sort-bank", { ...params, cards: params.cards.slice(0, 5) })).toMatch(/at least 2 band 3 cards/);
  });
});

describe("match-bank", () => {
  const params = {
    rep: "diagram",
    prompt: "Match each part to its job.",
    pairs: [
      { left: "roots", right: "take in water" }, { left: "stem", right: "holds the plant up" }, { left: "leaves", right: "make food" },
      { left: "flower", right: "makes seeds" }, { left: "trunk", right: "holds the plant up", band: 3 as const },
    ],
  };
  it("never shows two cards with the same partner, and shows more pairs as it gets harder", () => {
    for (const [b, n] of [[1, 3], [2, 4], [3, 4]]) {
      const items = make("match-bank", params, b);
      sound(items);
      for (const i of items) {
        const pairs = i.answer as [string, string][];
        expect(pairs).toHaveLength(n);
        expect(new Set(pairs.map((x) => x[1])).size).toBe(n);
      }
    }
  });
});

describe("icons", () => {
  const files = Object.keys(import.meta.glob("../public/icons/*.svg", { query: "?url" })).map((f) => /([^/]+)\.svg$/.exec(f)![1]);
  it("every name has a file and every file a name", () => {
    expect([...ICON_NAMES].sort()).toEqual(files.sort());
  });
  it("draws alone and inside a diagram", () => {
    const icon = { kind: "icon", icon: "hedgehog", label: "a hedgehog" } as const;
    const diagram = { kind: "diagram", w: 100, h: 60, elements: [{ el: "icon", icon: "ant", x: 50, y: 30, size: 40 }] } as const;
    expect(check(VISUAL_SCHEMA, icon, "v")).toEqual([]);
    expect(check(VISUAL_SCHEMA, diagram, "v")).toEqual([]);
    expect(renderToStaticMarkup(h(VisualView, { visual: icon }))).toMatch(/icons\/hedgehog\.svg.*a hedgehog/);
    expect(renderToStaticMarkup(h(VisualView, { visual: { ...diagram, elements: [...diagram.elements] } }))).toMatch(/icons\/ant\.svg/);
  });
});

describe("Animate scene", () => {
  it("accepts moving parts and rejects unknown ones", () => {
    const moon = { el: "circle", x: 80, y: 30, r: 5, orbit: { x: 50, y: 30 }, at: 0.2 };
    expect(check(SCENE_DEFS.Animate.params, { w: 100, h: 60, elements: [moon] }, "p")).toEqual([]);
    expect(check(SCENE_DEFS.Animate.params, { w: 100, h: 60, elements: [{ ...moon, spin: 3 }] }, "p")).not.toEqual([]);
    expect(check(SCENE_DEFS.Animate.params, { w: 100, h: 60, elements: [{ el: "line", x1: 0, y1: 0, x2: 1, y2: 1, orbit: { x: 1, y: 1 } }] }, "p").join()).toMatch(/only an element with x and y/);
  });
  it("slides to the end of a move, and comes back round after a whole orbit", () => {
    const at = (e: object, p: number) => offsetAt({ el: "circle", x: 80, y: 30, r: 5, ...e }, p, 0);
    expect(at({ move: { x: 40, y: -10 } }, 0)).toEqual({ x: 0, y: 0 });
    expect(at({ move: { x: 40, y: -10 } }, 1)).toEqual({ x: 40, y: -10 });
    const quarter = at({ orbit: { x: 50, y: 30 } }, 0.25);
    expect([quarter.x, quarter.y].map(Math.round)).toEqual([-30, -30]); // to the top: anticlockwise
    expect(at({ orbit: { x: 50, y: 30 } }, 1).x).toBeCloseTo(0);
  });
});

describe("a session asks each question once while it can", () => {
  const questions = [1, 2, 3].flatMap((band) => ["a", "b", "c", "d"].map((x) => ({ band, prompt: "Which is it?", options: [x, `${x}1`, `${x}2`], answer: x, explain: "It is." })));
  const pack = { unit: "EN.Y1.WR.1.k1", items: [{ generator: "question-bank", params: { rep: "word-card", questions } }] } as unknown as ContentPack;
  const canRender = () => true;

  it("tells questions apart by what they ask, not by the order of the options", () => {
    for (let seed = 1; seed < 30; seed++) {
      const items = selectItems(pack, 4, makeRng(seed), new Set(), { band: 2, canRender });
      expect(new Set(items.map((i) => i.answer)).size).toBe(4);
    }
  });
  it("saves the unasked questions for the next stage", () => {
    const asked = new Set<string>();
    const rng = makeRng(3);
    const first = selectItems(pack, 2, rng, new Set(), { band: 2, canRender, asked });
    const second = selectItems(pack, 2, rng, new Set(), { band: 2, canRender, asked });
    expect(new Set([...first, ...second].map((i) => i.answer)).size).toBe(4);
  });
  it("repeats one rather than running short", () => {
    expect(selectItems(pack, 6, makeRng(3), new Set(), { band: 2, canRender })).toHaveLength(6);
  });
});

describe("Pip's lines", () => {
  it("end once, whatever the answer ends with", () => {
    expect(fill("Yes! {answer}!", { answer: "4 tens" })).toBe("Yes! 4 tens!");
    expect(fill("Yes! {answer}!", { answer: "He jumped." })).toBe("Yes! He jumped!");
    expect(fill("Try: {answer}.", { answer: "What is a beak?" })).toBe("Try: What is a beak?");
    expect(fill("{name} said {answer}", { answer: "Drip..." })).toBe("{name} said Drip...");
  });
});
