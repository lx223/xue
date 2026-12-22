import { loadCatalog } from "../src/catalog";
import { widgetProblems } from "../src/core/content/schemas";
import { GENERATOR_DEFS, generate } from "../src/core/items/registry";
import { grade } from "../src/core/grader/grade";
import { check } from "../src/core/schema";
import { numberToWords } from "../src/core/items/words";
import { makeRng } from "../src/core/util/rng";

const { packs: PACKS } = await loadCatalog(["MA", "EN", "SC", "CO"]);

const make = (name: string, params: Record<string, unknown> = {}, seed = 7) =>
  generate(name, { rng: makeRng(seed), unit: "MA.Y2.NPV.2.k1", params, seq: 0 });

describe("number words", () => {
  it.each([
    [0, "zero"],
    [7, "seven"],
    [14, "fourteen"],
    [40, "forty"],
    [47, "forty-seven"],
    [99, "ninety-nine"],
    [100, "one hundred"],
    [101, "one hundred and one"],
    [350, "three hundred and fifty"],
    [999, "nine hundred and ninety-nine"],
    [1000, "one thousand"],
    [1005, "one thousand and five"],
    [2024, "two thousand and twenty-four"],
    [12345, "twelve thousand three hundred and forty-five"],
    [1000000, "one million"],
    [-3, "minus three"],
  ])("%i → %s", (n, w) => expect(numberToWords(n)).toBe(w));
});

// Every registered generator with the params it accepts by default, plus every params set packs use.
const cases: { name: string; params: Record<string, unknown>; band?: number }[] = [
  ...Object.values(GENERATOR_DEFS)
    .filter((d) => check(d.params, {}).length === 0)
    .map((d) => ({ name: d.name, params: {} })),
  ...Object.values(PACKS).flatMap((p) => p.items.map((s) => ({ name: s.generator, params: s.params ?? {}, band: s.band }))),
];

describe("generators: answers are computed, and consistent with what is shown", () => {
  for (const { name, params, band } of cases) {
    it(`${name} ${JSON.stringify(params).slice(0, 60)}: 200 samples grade their own answer as correct`, () => {
      const rng = makeRng(42);
      for (let i = 0; i < 200; i++) {
        const item = generate(name, { rng, unit: "U", params, seq: i, band });
        expect(grade(item, item.answer).correct).toBe(true);
        expect(item.say.length).toBeGreaterThan(0);
        expect(widgetProblems(item.widget, "widget", item.answer)).toEqual([]);
        const w = item.widget;
        if (w.type === "single-choice") {
          const values = w.options.map((o) => o.value);
          expect(values).toContain(item.answer);
          expect(new Set(values).size).toBe(values.length);
        }
        if (w.type === "number-entry" && w.show?.kind === "blocks") {
          const shown = (w.show.hundreds ?? 0) * 100 + w.show.tens * 10 + w.show.ones;
          // The blocks show the answer, or the number the question starts from and names ("Share 351 into 3 equal
          // groups"). With a flat as one whole, 220 is named as 2.2.
          const named = (item.prompt.match(/\d+(\.\d+)?/g) ?? []).map(Number);
          if (!named.includes(shown) && !named.includes(shown / 100)) expect(item.answer).toBe(shown);
        }
        if (w.type === "tens-ones" && w.show && "tens" in w.show) {
          expect(item.answer).toEqual({ tens: w.show.tens, ones: w.show.ones });
        }
        if (w.type === "bundle-tens") {
          expect(item.answer).toEqual({ tens: Math.floor(w.count / 10), ones: w.count % 10 });
        }
      }
    });
  }
});

describe("grader diagnoses common misconceptions", () => {
  it("bundle_count: swapped tens and ones", () => {
    const item = make("bundle_count");
    const a = item.answer as { tens: number; ones: number };
    expect(grade(item, { tens: a.ones, ones: a.tens }).misconception).toBe("swap_tens_ones");
  });
  it("read_number: adding digits and swapping", () => {
    const item = make("read_number", { visual: "blocks" });
    const n = item.answer as number;
    const t = Math.floor(n / 10);
    const o = n % 10;
    expect(grade(item, t + o).misconception).toBe("add_digits");
    expect(grade(item, o * 10 + t).misconception).toBe("swap_tens_ones");
  });
  it("read_number with zero ones: dropping the zero", () => {
    const item = make("read_number", { zeroOnes: true });
    expect(grade(item, (item.answer as number) / 10).misconception).toBe("drop_zero");
  });
  it("digit_value: face value on a tens digit", () => {
    const rng = makeRng(3);
    let tensItems = 0;
    for (let i = 0; i < 50; i++) {
      const item = generate("digit_value", { rng, unit: "U", params: {}, seq: i });
      const n = Number(item.prompt.match(/In (\d+)/)![1]);
      const d = Number(item.prompt.match(/the (\d) worth/)![1]);
      if (Number(item.answer) === d * 10 && d === Math.floor(n / 10)) {
        tensItems++;
        expect(grade(item, String(d)).misconception).toBe("face_value");
      }
    }
    expect(tensItems).toBeGreaterThan(0);
  });
  it("partition (tens blank): face value", () => {
    const item = make("partition", { blank: "tens" });
    expect(grade(item, (item.answer as number) / 10).misconception).toBe("face_value");
  });
  it("flexible_partition: rigid partition", () => {
    const item = make("flexible_partition");
    const show = item.widget.type === "number-entry" && item.widget.show?.kind === "part_whole" ? item.widget.show : undefined;
    expect(show).toBeDefined();
    expect(grade(item, show!.whole! % 10).misconception).toBe("rigid_partition");
  });
  it("zero_choice: teen/ty confusion", () => {
    const item = make("zero_choice", { target: "ty" });
    const target = Number(item.answer);
    expect(grade(item, String(10 + target / 10)).misconception).toBe("teen_ty");
    expect(grade(item, String(target / 10)).misconception).toBe("drop_zero");
  });
  it("near miss is flagged", () => {
    const item = make("read_number", { visual: "blocks" });
    expect(grade(item, (item.answer as number) + 1).nearMiss).toBe(true);
  });
});
