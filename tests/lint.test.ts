// content:check lints (round 4). Each lint flags its case and stays quiet on the fixed version.
import demoPack from "./fixtures/demo-pack.json";
import { loadKnowledgePoints } from "../src/core/curriculum/kp";
import type { ContentPack } from "../src/core/content/types";
import { difficulty, parseBlockedPhrases } from "../src/core/content/lint";
import { validatePack } from "../src/core/content/validate";
import { GENERATOR_DEFS, generate } from "../src/core/items/registry";
import { makeRng } from "../src/core/util/rng";
import { SCENE_DEFS } from "../src/scenes/registry";

const C = loadKnowledgePoints([
  {
    subject: "MA",
    year: "Y2",
    objectives: [{ id: "MA.Y2.AS.3a", strand: "AS", statement_text: "x", knowledge_points: [{ id: "MA.Y2.AS.3a.k1", title: "t", description: "d", difficulty_band: 2 }] }],
  },
]).curriculum;
const base = JSON.parse(JSON.stringify(demoPack)) as ContentPack;
const ctx = { curriculum: C, generators: GENERATOR_DEFS, scenes: SCENE_DEFS, samples: 20, lint: true, blockedPhrases: ["Recognise tens and ones"] };
const lints = (p: ContentPack, code: string) => validatePack(p, ctx).warnings.filter((w) => w.startsWith(`lint:${code}:`));

/** A one-item pack (plus the demo's number-line item for the 2-representation rule). */
const withItem = (params: Record<string, unknown>, extra: Partial<ContentPack> = {}): ContentPack => ({
  ...base,
  ...extra,
  items: [{ generator: "template", params }, base.items[1]],
  misconceptions: [...base.misconceptions, { id: "slip", description: "d", reaction: "r {answer}", hint: "h" }],
});
const add = {
  vars: { a: { int: [21, 59] }, b: { int: [2, 9] } },
  bands: { "3": { a: { int: [61, 89] } } },
  where: ["ones(a) + b < 10"],
  rep: "symbols",
  prompt: "{a} + {b} = ?",
  widget: { type: "number-entry" },
  answer: "a + b",
  explain: "{a + b}",
};

describe("lint: form-check", () => {
  const eq = { ...add, widget: { type: "equation-entry" }, answer: "str(a) + ' + ' + str(b) + ' = ' + str(a + b)", prompt: "Write the turnaround of {a} + {b}" };
  it("flags equation-entry with no check; quiet with a form check or anyTrueSentence", () => {
    expect(lints(withItem(eq), "form-check").join()).toMatch(/prompt names a form/);
    expect(lints(withItem({ ...eq, check: { kind: "equation", sameOrder: true } }), "form-check")).toEqual([]);
    expect(lints(withItem({ ...eq, anyTrueSentence: true }), "form-check")).toEqual([]);
  });
});

describe("lint: rule-overlap and plus-minus-one", () => {
  it("flags a rule whose wrong answer is answer ± 1 or a shown number", () => {
    const p = withItem({ ...add, misconceptions: [{ id: "subtracted", when: "response == a - b", example: "a - b" }, { id: "slip", when: "response == a", example: "a" }] });
    const w = lints(p, "rule-overlap").join("\n");
    expect(w).toMatch(/rule "slip" example \d+ is a number shown in the question/);
    expect(w).not.toMatch(/"subtracted"/);
  });
  it("overlapOk silences it when that IS the misconception", () => {
    const p = withItem({ ...add, misconceptions: [{ id: "subtracted", when: "response == a - b", example: "a - b" }, { id: "slip", when: "response == a", example: "a", overlapOk: true }] });
    expect(lints(p, "rule-overlap")).toEqual([]);
  });
  it("flags a named rule that catches both answer + 1 and answer − 1", () => {
    const p = withItem({ ...add, misconceptions: [{ id: "slip", when: "abs(response - answer) == 1", example: "answer + 1", overlapOk: false }] });
    expect(lints(p, "plus-minus-one").join()).toMatch(/"slip" fires on both/);
  });
});

describe("lint: band3-easy", () => {
  it("flags a spec whose band 3 is the same as band 2; quiet when band 3 forces bigger numbers", () => {
    const flat = { ...add, bands: undefined };
    const first = (p: ContentPack) => lints(p, "band3-easy").filter((w) => w.includes("items[0]"));
    expect(first(withItem(flat)).join()).toMatch(/exactly the same items/);
    expect(first(withItem(add))).toEqual([]);
  });
  it("the difficulty measure sees carrying, size and traps", () => {
    const item = (a: number, b: number) =>
      generate("template", { rng: makeRng(1), unit: "U", params: { ...add, vars: { a, b }, where: [] }, seq: 0 });
    expect(difficulty(item(27, 5))).toBeGreaterThan(difficulty(item(21, 5))); // crosses a ten
    expect(difficulty(item(81, 5))).toBeGreaterThan(difficulty(item(21, 5))); // bigger
  });
  it("the place-value generators are band-aware (band 3 differs and is declared)", () => {
    for (const name of ["bundle_count", "count_tens_ones", "read_number", "digit_value", "partition", "flexible_partition", "exchange_count", "zero_choice", "build_number"]) {
      const at = (band: number) => {
        const rng = makeRng(9);
        return JSON.stringify(Array.from({ length: 20 }, (_, k) => generate(name, { rng, unit: "U", params: {}, seq: k, band }).answer));
      };
      expect(at(3), name).not.toBe(at(2));
      expect(at(1), name).not.toBe(at(2));
      expect(GENERATOR_DEFS[name].band3Trap, name).toBeTruthy();
    }
  });
});

describe("lint: blocked-phrase", () => {
  it("flags a publisher small-step title copied into any text field", () => {
    const p = { ...base, meta: { schoolStep: "Recognise tens and ones" } };
    expect(lints(p, "blocked-phrase").join()).toMatch(/meta.schoolStep copies "Recognise tens and ones"/);
    expect(lints({ ...base, meta: { schoolStep: "Say how many tens and ones" } }, "blocked-phrase")).toEqual([]);
  });
  it("reads the list file format", () => {
    expect(parseBlockedPhrases("# comment\n\nOne title\n  Two  \n")).toEqual(["One title", "Two"]);
  });
});

describe("lints are off at app start-up", () => {
  it("validatePack without lint: no lint warnings", () => {
    const p = { ...base, meta: { schoolStep: "Recognise tens and ones" } };
    expect(validatePack(p, { ...ctx, lint: false }).warnings.filter((w) => w.startsWith("lint:"))).toEqual([]);
  });
});
