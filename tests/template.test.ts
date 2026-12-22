import demoPack from "./fixtures/demo-pack.json";
import { loadKnowledgePoints } from "../src/core/curriculum/kp";
import type { ContentPack } from "../src/core/content/types";
import { normalisePack, validatePack } from "../src/core/content/validate";
import { evaluate, interpolate } from "../src/core/items/expr";
import { GENERATOR_DEFS, generate } from "../src/core/items/registry";
import { grade } from "../src/core/grader/grade";
import { makeRng } from "../src/core/util/rng";
import { SCENE_DEFS } from "../src/scenes/registry";
import { buildCatalog } from "../src/catalog";
import { MemoryEventLog } from "../src/core/events/store";
import { runSession } from "../src/core/session/session";
import { rulesPicker } from "../src/core/planner/picker";
import { LINES } from "../src/core/buddy/lines";
import { FixedClock } from "../src/core/util/clock";
import { computeMastery } from "../src/core/learner/mastery";
import { THEMES } from "../src/content";
import { alwaysRight, alwaysWrong, drive } from "./helpers";
import { INTERACTIONS } from "../src/core/curriculum/vocab";
import { isBuiltWidget } from "../src/core/content/schemas";

// A tiny curriculum with one knowledge point for the demo pack (test fixture only).
const demoCurriculum = loadKnowledgePoints([
  {
    subject: "MA",
    year: "Y2",
    objectives: [
      {
        id: "MA.Y2.AS.3a",
        strand: "AS",
        statement_text: "Add and subtract a two-digit number and ones",
        knowledge_points: [{ id: "MA.Y2.AS.3a.k1", title: "Add ones", description: "Add ones to a two-digit number.", difficulty_band: 2 }],
      },
    ],
  },
]).curriculum;
const ctx = { curriculum: demoCurriculum, generators: GENERATOR_DEFS, scenes: SCENE_DEFS, samples: 60 };
const pack = demoPack as unknown as ContentPack;

describe("expressions", () => {
  it("evaluates arithmetic, comparisons, lists and helpers safely", () => {
    const env = { a: 47, b: 5 };
    expect(evaluate("a + b * 2", env)).toBe(57);
    expect(evaluate("tens(a) * 10 + ones(a)", env)).toBe(47);
    expect(evaluate("a > 40 && b < 10 ? 'big' : 'small'", env)).toBe("big");
    expect(evaluate("sorted([b, a, 3])", env)).toEqual([3, 5, 47]);
    expect(evaluate("words(a)", env)).toBe("forty-seven");
    expect(evaluate("hundreds(347)", {})).toBe(3);
    expect(interpolate("{a} + {b} = {a + b}", env)).toBe("47 + 5 = 52");
    expect(interpolate("{{0}} stays", env)).toBe("{0} stays");
  });
  it("rejects unknown names and functions instead of running arbitrary code", () => {
    expect(() => evaluate("constructor", {})).toThrow(/unknown name/);
    expect(() => evaluate("alert(1)", {})).toThrow(/unknown function/);
    expect(() => evaluate("a; b", { a: 1, b: 2 })).toThrow();
  });
});

describe("template generator (items as data)", () => {
  const spec = pack.items[0];
  it("respects ranges, bands and constraints, and computes the answer", () => {
    const rng = makeRng(9);
    for (let i = 0; i < 100; i++) {
      for (const band of [1, 2]) {
        const item = generate("template", { rng, unit: pack.unit, params: spec.params!, seq: i, band });
        const [a, , b] = (item.widget as unknown as { show: { parts: number[] } }).show.parts;
        expect((a % 10) + b).toBeLessThan(10);
        if (band === 1) expect(a).toBeLessThan(20);
        else expect(a).toBeGreaterThanOrEqual(21);
        expect(item.answer).toBe(a + b);
        expect(item.prompt).toBe(`${a} + ${b} = ?`);
        expect(grade(item, a - b).misconception).toBe("subtracted");
        expect(grade(item, a + 10 * b).misconception).toBe("added_to_tens");
        expect(grade(item, a + b + 1).nearMiss).toBe(true);
      }
    }
  });
});

describe("pack validation", () => {
  it("the JSON demo pack (every built widget type, generic scenes) is valid", () => {
    const r = validatePack(normalisePack(pack), ctx);
    expect(r.problems).toEqual([]);
    expect(r.unbuilt).toEqual([]);
    expect(r.reps.length).toBeGreaterThanOrEqual(5);
  });

  const broken = (mut: (p: ContentPack) => void) => {
    const p = JSON.parse(JSON.stringify(pack)) as ContentPack;
    mut(p);
    return validatePack(p, ctx).problems.join("\n");
  };

  it("fails on bad scene params instead of silently using defaults", () => {
    expect(broken((p) => (p.episode.beats[1].props = { min: 30, max: 40, start: "34", jumps: [5] }))).toMatch(/props\.start: expected number/);
    expect(broken((p) => (p.episode.beats[0].props = { txt: "oops" }))).toMatch(/props\.text: missing[\s\S]*props\.txt: unknown field/);
    expect(broken((p) => (p.episode.beats[0].scene = "NoSuchScene"))).toMatch(/unknown scene "NoSuchScene"/);
  });
  it("fails on unknown generators, bad params, bad widget specs and undefined misconceptions", () => {
    expect(broken((p) => (p.items[0].generator = "nope"))).toMatch(/unknown generator/);
    expect(broken((p) => ((p.items[0].params as { rep: string }).rep = "abacus"))).toMatch(/unknown representation/);
    expect(broken((p) => (p.misconceptions = p.misconceptions.slice(1)))).toMatch(/can raise misconception "subtracted"/);
    expect(
      broken((p) => ((p.items[0].params as { widget: object }).widget = { type: "single-choice", show: { kind: "none" }, options: [] })),
    ).toMatch(/needs at least 2/);
    expect(broken((p) => ((p.items[0].params as { answer: string }).answer = "a +"))).toMatch(/unexpected end/);
  });
  it("checks misconception rules against their example wrong answers", () => {
    const withExamples = (sub: string, tens: string) => (p: ContentPack) => {
      const rules = (p.items[0].params as { misconceptions: { example?: string }[] }).misconceptions;
      rules[0].example = sub;
      rules[1].example = tens;
    };
    expect(broken(withExamples("a - b", "a + 10 * b"))).not.toMatch(/never fires/);
    expect(broken(withExamples("a + b + 2", "a + 10 * b"))).toMatch(/rule "subtracted" never fires on its example/);
    const p = JSON.parse(JSON.stringify(pack)) as ContentPack;
    expect(validatePack(p, ctx).warnings.join("\n")).toMatch(/rule "subtracted" has no example/);
  });
  it("an unbuilt interaction is a warning (placeholder), not a crash", () => {
    const p = JSON.parse(JSON.stringify(pack)) as ContentPack;
    const unbuilt = INTERACTIONS.find((i) => !isBuiltWidget(i)) ?? "other:not-built-yet";
    p.episode.beats[2].yourTurn!.widget = { type: unbuilt } as never;
    const r = validatePack(p, ctx);
    expect(r.unbuilt).toEqual([unbuilt]);
    expect(r.problems).toEqual([]);
  });
  it("a broken pack is dropped from the catalog and reported, the rest still load", () => {
    const good = pack;
    const bad = { ...pack, unit: "MA.Y2.AS.3a.k1", items: [{ generator: "nope" }] } as ContentPack;
    const built = buildCatalog({ "a/good.json": good, "b/bad.json": bad }, demoCurriculum, 5);
    expect(Object.keys(built.packs)).toEqual(["MA.Y2.AS.3a.k1"]);
    expect(built.reports.find((r) => r.file === "b/bad.json")!.problems.length).toBeGreaterThan(0);
    expect(built.curriculum.units[0].title).toBe("Add ones to a two-digit number"); // pack meta applied
  });
});

describe("a session runs on a data-only pack", () => {
  const built = buildCatalog({ "demo.json": pack }, demoCurriculum, 5);
  const deps = (log: MemoryEventLog, seed: number) => ({
    curriculum: built.curriculum,
    packs: built.packs,
    log,
    clock: new FixedClock(0),
    rng: makeRng(seed),
    picker: rulesPicker,
    lines: LINES,
    child: { name: "Sam", theme: THEMES.space },
  });
  it("a child who knows it is secure; every widget type's answer grades", () => {
    const log = new MemoryEventLog();
    const { result } = drive(runSession(deps(log, 3)), alwaysRight);
    expect(result.result).toBe("known");
    expect(computeMastery(log.all(), built.curriculum).get("MA.Y2.AS.3a.k1")!.state).toBe("secure");
  });
  it("wrong answers of every shape are graded wrong and the flow completes", () => {
    const log = new MemoryEventLog();
    const { result, steps } = drive(runSession(deps(log, 4)), alwaysWrong);
    expect(result.result).toBe("struggling");
    expect(steps.filter((s) => s.kind === "item").length).toBeGreaterThan(5);
  });
});
