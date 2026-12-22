// Round 5: base-10 starting blocks and exchange, the Regroup scene, time in words, fill-blanks in either order,
// lint fixes (layout numbers, word/picture traps, misplaced bands), the misconception registry, the coverage script.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import demoPack from "./fixtures/demo-pack.json";
import { loadKnowledgePoints } from "../src/core/curriculum/kp";
import type { ContentPack, WidgetSpec } from "../src/core/content/types";
import { defaultCheck, widgetProblems } from "../src/core/content/schemas";
import { difficulty, difficultyParts, harderOnSomePart, parseMisconceptionRegistry, shownNumbers, similarity } from "../src/core/content/lint";
import { validatePack } from "../src/core/content/validate";
import { answersEqual, grade } from "../src/core/grader/grade";
import { evaluate } from "../src/core/items/expr";
import { GENERATOR_DEFS } from "../src/core/items/registry";
import type { Item } from "../src/core/items/types";
import { time12, time24, timeInWords } from "../src/core/items/words";
import { check } from "../src/core/schema";
import { SCENE_DEFS } from "../src/scenes/registry";
import { regroupStates } from "../src/scenes/library/regroup";
import { exchange, toBlocks } from "../src/widgets/BuildWidget";

const C = loadKnowledgePoints([
  {
    subject: "MA",
    year: "Y2",
    objectives: [{ id: "MA.Y2.AS.3a", strand: "AS", statement_text: "x", knowledge_points: [{ id: "MA.Y2.AS.3a.k1", title: "t", description: "d", difficulty_band: 2 }] }],
  },
]).curriculum;
const base = JSON.parse(JSON.stringify(demoPack)) as ContentPack;
const ctx = { curriculum: C, generators: GENERATOR_DEFS, scenes: SCENE_DEFS, samples: 10 };
const wp = (w: unknown, a: unknown) => widgetProblems(w, "w", a);
const problems = (p: ContentPack) => validatePack(p, ctx).problems;
const add = {
  vars: { a: { int: [21, 59] }, b: { int: [2, 9] } },
  where: ["ones(a) + b < 10"],
  rep: "symbols",
  prompt: "{a} + {b} = ?",
  widget: { type: "number-entry" },
  answer: "a + b",
  explain: "{a + b}",
};
const withSpec = (spec: Record<string, unknown>): ContentPack => ({ ...base, items: [spec as never, base.items[1]] });

describe("base-10-build: starting blocks and exchange", () => {
  const w = (x: Partial<Extract<WidgetSpec, { type: "base-10-build" }>>) => ({ type: "base-10-build", target: 25, ...x }) as WidgetSpec;
  it("accepts start / exchange / only / answer and checks they fit the target", () => {
    expect(wp(w({ start: 42, only: "remove" }), 25)).toEqual([]);
    expect(wp(w({ start: { tens: 3, ones: 12 }, only: "remove", answer: "blocks" }), { tens: 2, ones: 5 })).toEqual([]);
    expect(wp(w({ start: 12, only: "remove" }), 25).join()).toMatch(/more than the start/);
    expect(wp(w({ start: 42, only: "add" }), 25).join()).toMatch(/less than the start/);
    expect(wp(w({ only: "remove" }), 25).join()).toMatch(/needs start blocks/);
    expect(wp(w({ answer: "blocks" }), { tens: 1, ones: 5 }).join()).toMatch(/must make target 25/);
  });
  it('grades the total by default, the exact blocks with answer: "blocks"', () => {
    expect(defaultCheck(w({ start: 42 }))).toEqual({ kind: "number" });
    const blocks = defaultCheck(w({ answer: "blocks" }))!;
    expect(blocks).toEqual({ kind: "tens_ones" });
    // 63 as 6 tens 3 ones, not 5 tens 13 ones: "make a ten" is the skill
    expect(answersEqual({ tens: 6, ones: 3 }, { hundreds: 0, tens: 6, ones: 3 }, blocks)).toBe(true);
    expect(answersEqual({ tens: 6, ones: 3 }, { hundreds: 0, tens: 5, ones: 13 }, blocks)).toBe(false);
  });
  it("exchanges keep the value and stay on the mat", () => {
    const b = toBlocks(42);
    expect(b).toEqual({ hundreds: 0, tens: 4, ones: 2 });
    expect(exchange(b, "break-ten")).toEqual({ hundreds: 0, tens: 3, ones: 12 });
    expect(exchange(b, "make-ten")).toBeUndefined(); // only 2 ones
    expect(exchange({ hundreds: 0, tens: 3, ones: 12 }, "make-ten")).toEqual({ hundreds: 0, tens: 4, ones: 2 });
    expect(exchange({ hundreds: 0, tens: 1, ones: 12 }, "break-ten")).toBeUndefined(); // 22 ones won't fit
    expect(exchange(toBlocks(205), "break-hundred")).toEqual({ hundreds: 1, tens: 10, ones: 5 });
  });
});

describe("Regroup scene", () => {
  const P = SCENE_DEFS.Regroup.params;
  it("validates each step against the blocks on the mat", () => {
    expect(check(P, { tens: 4, ones: 2, steps: [{ do: "break-ten" }, { do: "remove", tens: 1, ones: 7 }] })).toEqual([]);
    expect(check(P, { tens: 4, ones: 2, steps: [{ do: "remove", ones: 7 }] }).join()).toMatch(/leaves -5 ones/);
    expect(check(P, { tens: 3, ones: 8, steps: [{ do: "add", ones: 5 }, { do: "make-ten" }] })).toEqual([]);
    expect(check(P, { tens: 3, ones: 8, steps: [{ do: "make-ten" }] }).join()).toMatch(/leaves -2 ones/);
    expect(check(P, { tens: 3, ones: 8, steps: [{ do: "jump" }] }).join()).toMatch(/do/);
    expect(check(P, { tens: 3, ones: 8, steps: [] }).join()).toMatch(/steps/);
  });
  it("tracks the mat: 38 + 25 with a new ten", () => {
    const { states } = regroupStates({ tens: 3, ones: 8, steps: [{ do: "add", tens: 2, ones: 5 }, { do: "make-ten" }] });
    expect(states.at(-1)).toEqual({ hundreds: 0, tens: 6, ones: 3 });
  });
  it("renders at every stage of the animation", async () => {
    const { Thumbnail } = await import("@remotion/player");
    const props = { tens: 4, ones: 2, steps: [{ do: "break-ten" }, { do: "remove", tens: 1, ones: 7 }] };
    for (const frame of [0, 30, 60, 149]) {
      const html = renderToStaticMarkup(
        h(Thumbnail, {
          component: SCENE_DEFS.Regroup.component as never,
          inputProps: { props, shape: "star" },
          compositionWidth: 1280,
          compositionHeight: 720,
          durationInFrames: 150,
          frameToDisplay: frame,
          fps: 30,
        }),
      );
      expect(html).toMatch(/<svg/);
    }
  });
});

describe("time in words (UK school phrasing)", () => {
  it.each([
    [7, 0, "seven o'clock"],
    [7, 15, "quarter past seven"],
    [7, 30, "half past seven"],
    [7, 45, "quarter to eight"],
    [6, 35, "twenty-five to seven"],
    [7, 5, "five past seven"],
    [7, 13, "thirteen minutes past seven"],
    [7, 59, "one minute to eight"],
    [7, 1, "one minute past seven"],
    [12, 50, "ten to one"],
    [19, 20, "twenty past seven"],
    [0, 40, "twenty to one"],
  ])("%i:%i → %s", (hh, mm, words) => expect(timeInWords(hh, mm)).toBe(words));
  it("digital times", () => {
    expect(time12(19, 5)).toBe("7:05");
    expect(time12(19, 5, true)).toBe("7:05 pm");
    expect(time12(0, 15, true)).toBe("12:15 am");
    expect(time12(12, 0, true)).toBe("12:00 pm");
    expect(time24(7, 5)).toBe("07:05");
    expect(time24(19, 30)).toBe("19:30");
  });
  it("is available to templates, with (h, m) or a time object", () => {
    expect(evaluate("timeWords(6, 35)", {})).toBe("twenty-five to seven");
    expect(evaluate("timeWords(t)", { t: { h: 3, m: 45 } })).toBe("quarter to four");
    expect(evaluate("timeDigital(14, 5)", {})).toBe("2:05");
    expect(evaluate("timeDigital(14, 5, 'ampm')", {})).toBe("2:05 pm");
    expect(evaluate("timeDigital(t, '24')", { t: { h: 14, m: 5 } })).toBe("14:05");
    expect(evaluate("time24(9, 0)", {})).toBe("09:00");
  });
});

describe("fill-blanks: blanks in either order", () => {
  const spec = { type: "fill-blanks", text: "{0} + {1} = 10", blanks: [{ input: "number" }, { input: "number" }], anyOrder: [[0, 1]] } as WidgetSpec;
  it("anyOrder on the widget makes the default check order-free within the group", () => {
    const c = defaultCheck(spec)!;
    expect(c).toEqual({ kind: "list", anyOrder: [[0, 1]] });
    expect(answersEqual([3, 7], [7, 3], c)).toBe(true);
    expect(answersEqual([3, 7], [3, 7], c)).toBe(true);
    expect(answersEqual([3, 7], [4, 6], c)).toBe(false);
    expect(answersEqual([3, 7], [3, 7], { kind: "list" })).toBe(true);
    expect(answersEqual([3, 7], [7, 3], { kind: "list" })).toBe(false);
  });
  it("only the grouped blanks may move", () => {
    const c = { kind: "list" as const, anyOrder: [[1, 2]] };
    expect(answersEqual([10, 3, 7], [10, 7, 3], c)).toBe(true);
    expect(answersEqual([10, 3, 7], [3, 10, 7], c)).toBe(false);
    expect(answersEqual(["a", "b"], ["B", "A"], { kind: "list", anyOrder: true })).toBe(true);
  });
  it("rejects groups naming missing or shared blanks", () => {
    expect(wp({ ...spec, anyOrder: [[0, 2]] } as WidgetSpec, [3, 7]).join()).toMatch(/doesn't exist/);
    expect(wp({ ...spec, anyOrder: [[0, 1], [1, 0]] } as WidgetSpec, [3, 7]).join()).toMatch(/share/);
  });
});

describe("lint fixes", () => {
  const item = (widget: Record<string, unknown>, prompt = "How many?"): Item =>
    ({ prompt, widget, answer: 7, diagnose: () => undefined, check: { kind: "number" } }) as unknown as Item;
  it("rule-overlap's shown numbers skip layout, coordinates and colours", () => {
    const shown = shownNumbers(
      item({
        type: "number-entry",
        show: {
          kind: "diagram",
          w: 300,
          h: 200,
          elements: [
            { el: "rect", x: 10, y: 20, w: 30, h: 40, fill: "#ff0033" },
            { el: "text", x: 5, y: 6, text: "12 cm" },
          ],
        },
      }),
    );
    expect(shown).toEqual([12]);
    expect(shownNumbers(item({ type: "number-line-place", min: 0, max: 100, step: 10, labelEvery: 50, show: { kind: "ten_frame", filled: 7, frames: 2 } }))).toEqual([7]);
    expect(shownNumbers(item({ type: "number-entry", show: { kind: "array", rows: 3, cols: 4 } }))).toEqual([3, 4]);
  });
  it("the difficulty measure sees reading traps, a missing start and turned or similar pictures", () => {
    const plain = difficulty(item({ type: "number-entry" }, "5 + 4 = ?"));
    expect(difficulty(item({ type: "number-entry" }, "? + 4 = 9"))).toBeGreaterThan(plain);
    expect(difficulty(item({ type: "number-entry" }, "Which is not 9?"))).toBeGreaterThan(difficulty(item({ type: "number-entry" }, "Which is 9?")));
    const shapes = (rotate: number) => item({ type: "shape-pick", options: [{ value: "a", label: "A", visual: { kind: "shape", shape: "square", rotate } }, { value: "b", label: "B", visual: { kind: "shape", shape: "kite" } }] });
    expect(difficulty(shapes(45))).toBeGreaterThan(difficulty(shapes(0)));
    expect(similarity("twelve", "twenty")).toBeCloseTo(0.5);
    expect(difficulty(item({ type: "number-entry" }, "80, 70, 60, 50. What comes next?"))).toBeGreaterThan(difficulty(item({ type: "number-entry" }, "50, 60, 70, 80. What comes next?")));
    const coins = (answer: number) => ({ ...item({ type: "coin-select", coins: [50, 20, 10, 5, 2, 1], fewest: true }), answer }) as Item;
    expect(difficultyParts(coins(99)).steps).toBeGreaterThan(difficultyParts(coins(70)).steps ?? 0);
    const picto = (values: number[]) => item({ type: "chart-read", chart: { kind: "pictogram", categories: ["a", "b"], values, key: 10 } });
    expect(difficultyParts(picto([35, 50])).pictures).toBe(0.5);
    expect(difficultyParts(picto([30, 50])).pictures).toBeUndefined();
  });
  it("band 3 passes when it is harder in total or on any one part", () => {
    expect(harderOnSomePart([{ size: 2 }], [{ size: 1.9, zero: 0.5 }]).harder).toBe(true); // smaller numbers, forced zero trap
    expect(harderOnSomePart([{ size: 2, zero: 0.5 }], [{ size: 2, zero: 0.5 }]).harder).toBe(false);
  });
  it("a misplaced or invalid band fails instead of silently skipping tests", () => {
    expect(problems(withSpec({ generator: "template", params: add, band: 3 }))).toEqual([]);
    expect(problems(withSpec({ generator: "template", params: add, band: 4 })).join()).toMatch(/band/);
    expect(problems(withSpec({ generator: "template", params: add, band: "3" })).join()).toMatch(/band/);
    expect(problems(withSpec({ generator: "template", params: add, bnad: 3 })).join()).toMatch(/bnad: unknown field/);
    expect(problems(withSpec({ generator: "template", params: { ...add, band: 3 } })).join()).toMatch(/band belongs on the item spec/);
    expect(problems(withSpec({ generator: "template", params: { ...add, bands: { "4": { a: { int: [61, 89] } } } } })).join()).toMatch(/band must be "1", "2" or "3"/);
    expect(problems(withSpec({ generator: "template", params: { ...add, bands: { "3": { aa: { int: [61, 89] } } } } })).join()).toMatch(/overrides a var that vars doesn't define/);
  });
});

describe("misconception registry", () => {
  const md = `# x

| id | packs | meaning (first pack's description) | used in |
|---|---:|---|---|
| \`added\` | 3 | Adds instead | AS.1 |

## Y3

| id | meaning |
|---|---|
| \`new_one\` | Something new |
`;
  it("reads ids and meanings from every table", () => {
    const r = parseMisconceptionRegistry(md);
    expect(r.problems).toEqual([]);
    expect([...r.meanings]).toEqual([
      ["added", "Adds instead"],
      ["new_one", "Something new"],
    ]);
  });
  it("an id listed twice is a problem", () => {
    expect(parseMisconceptionRegistry(md + "| `added` | Something else |\n").problems.join()).toMatch(/"added" is listed twice/);
  });
  it("content:check warns on an unregistered id", () => {
    const w = validatePack(base, { ...ctx, lint: true, misconceptionIds: new Set(["nothing"]) }).warnings;
    expect(w.some((x) => x.startsWith("lint:misconception-id:"))).toBe(true);
    const ids = new Set(base.misconceptions.map((m) => m.id));
    expect(validatePack(base, { ...ctx, lint: true, misconceptionIds: ids }).warnings.filter((x) => x.startsWith("lint:misconception-id:"))).toEqual([]);
  });
});

describe("content:coverage", () => {
  // no @types/node here: load node modules the way tests/content.test.ts does
  type Node = {
    cp: { execFileSync(cmd: string, args: string[], o: { encoding: "utf8" }): string };
    fs: { writeFileSync(p: string, s: string): void; unlinkSync(p: string): void };
    os: { tmpdir(): string };
  };
  const node = async (): Promise<Node> => ({
    cp: await import(/* @vite-ignore */ "node:" + "child_process"),
    fs: await import(/* @vite-ignore */ "node:" + "fs"),
    os: await import(/* @vite-ignore */ "node:" + "os"),
  });
  const run = async (...args: string[]) => {
    const { cp } = await node();
    try {
      return { code: 0, out: cp.execFileSync("node", ["scripts/content-coverage.mjs", ...args], { encoding: "utf8" }) };
    } catch (e) {
      const x = e as { status: number; stdout: string };
      return { code: x.status, out: x.stdout };
    }
  };
  it("reports have / missing as JSON, and exits 1 when something is missing", async () => {
    const r = await run("--year", "Y3", "--json");
    const j = JSON.parse(r.out);
    expect(j.scope).toBeGreaterThan(100);
    expect(j.have + j.missing.length).toBe(j.scope);
    expect(r.code).toBe(j.missing.length || j.extras.length ? 1 : 0);
  });
  it("checks a --kps list against the year", async () => {
    const { fs, os } = await node();
    const tmp = `${os.tmpdir()}/kps-${Date.now()}.txt`;
    fs.writeFileSync(tmp, "MA.Y2.NPV.2.k1\nMA.Y2.NPV.2.k2\nMA.Y9.NUM.2.k1\n");
    const j = JSON.parse((await run("--year", "Y2", "--kps", tmp, "--json")).out);
    fs.unlinkSync(tmp);
    expect(j.scope).toBe(3);
    expect(j.have).toBe(2);
    expect(j.notInYear).toEqual(["MA.Y9.NUM.2.k1"]);
  });
});

describe("grading a base-10 subtraction item end to end", () => {
  it("number answer from the blocks left", () => {
    const it0 = { answer: 25, check: defaultCheck({ type: "base-10-build", target: 25, start: 42, only: "remove" } as WidgetSpec), diagnose: () => undefined } as unknown as Item;
    expect(grade(it0, 25).correct).toBe(true);
    expect(grade(it0, 23).correct).toBe(false);
  });
});
