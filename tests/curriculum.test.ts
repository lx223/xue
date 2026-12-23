import spec from "../research/knowledge-points/SPEC.md?raw";
import { loadKnowledgePoints, type KnowledgePointFile } from "../src/core/curriculum/kp";
import { effectivePrereqs, findUnit, unitsInOrder, validateCurriculum } from "../src/core/curriculum/graph";
import { parseId } from "../src/core/curriculum/ids";
import { INTERACTIONS, REPRESENTATIONS } from "../src/core/curriculum/vocab";
import { computeMastery } from "../src/core/learner/mastery";
import { eligible } from "../src/core/planner/planner";
import { MemoryEventLog } from "../src/core/events/store";
import { runSession } from "../src/core/session/session";
import { rulesPicker } from "../src/core/planner/picker";
import { LINES } from "../src/core/buddy/lines";
import { FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { THEMES } from "../src/content";
import { loadCatalog } from "../src/catalog";
import { alwaysRight, alwaysWrong, drive } from "./helpers";

const { curriculum: CURRICULUM, packs: PACKS } = await loadCatalog(["MA"]);

const kp = (id: string, prerequisites: string[] = [], extra: Record<string, unknown> = {}) => ({
  id,
  title: `KP ${id}`,
  description: `Can do ${id}.`,
  prerequisites,
  interactions: ["number-entry"],
  representations: ["symbols"],
  difficulty_band: 1,
  ...extra,
});
const file = (subject: string, year: string, objectives: { id: string; kps: ReturnType<typeof kp>[] }[]): KnowledgePointFile => ({
  subject,
  year,
  source: "test",
  objectives: objectives.map((o) => ({
    id: o.id,
    strand: o.id.split(".")[2],
    statement_text: `Statement ${o.id}`,
    statutory: true,
    knowledge_points: o.kps,
  })),
  unmapped_refs: [],
});

describe("SPEC vocabularies", () => {
  const listAfter = (heading: string) => {
    const at = spec.indexOf(heading);
    const line = spec.slice(at).split("\n").find((l, i) => i > 0 && l.trim() && !l.startsWith("#"))!;
    return line.split(",").map((s) => s.trim());
  };
  it("interaction names match research/knowledge-points/SPEC.md", () => {
    expect([...INTERACTIONS]).toEqual(listAfter("## Interaction vocabulary"));
  });
  it("representation names match research/knowledge-points/SPEC.md", () => {
    expect([...REPRESENTATIONS]).toEqual(listAfter("## Representations vocabulary"));
  });
});

describe("ids", () => {
  it("parses objective and knowledge-point ids", () => {
    expect(parseId("MA.Y2.NPV.2.k3")).toEqual({ subject: "MA", year: "Y2", strand: "NPV", n: "2", k: 3 });
    expect(parseId("EN.R.RD.1")).toEqual({ subject: "EN", year: "R", strand: "RD", n: "1" });
    expect(parseId("MA.Y2.AS.3a.k1")?.n).toBe("3a");
    expect(parseId("NPV.2-u1")).toBeUndefined();
  });
});

describe("knowledge-point loader", () => {
  const files = [
    file("MA", "Y3", [{ id: "MA.Y3.NPV.1", kps: [kp("MA.Y3.NPV.1.k1", ["MA.Y2.NPV.1.k2"])] }]),
    file("EN", "Y2", [{ id: "EN.Y2.RD.1", kps: [kp("EN.Y2.RD.1.k1")] }]),
    file("MA", "Y2", [
      { id: "MA.Y2.NPV.1", kps: [kp("MA.Y2.NPV.1.k1", ["MA.Y1.NPV.4.k2"]), kp("MA.Y2.NPV.1.k2", ["MA.Y2.NPV.1.k1"])] },
    ]),
  ];
  const res = loadKnowledgePoints(files);

  it("builds units = knowledge points, ordered by year, then subject, then file order", () => {
    expect(res.problems).toEqual([]);
    expect(unitsInOrder(res.curriculum).map((u) => u.id)).toEqual([
      "MA.Y2.NPV.1.k1",
      "MA.Y2.NPV.1.k2",
      "EN.Y2.RD.1.k1",
      "MA.Y3.NPV.1.k1",
    ]);
    const u = findUnit(res.curriculum, "MA.Y3.NPV.1.k1")!;
    expect(u).toMatchObject({ subject: "MA", year: "Y3", strand: "NPV", objective: "MA.Y3.NPV.1", prereqs: ["MA.Y2.NPV.1.k2"] });
    expect(validateCurriculum(res.curriculum)).toEqual([]);
  });

  it("keeps prerequisites into unloaded files as external (warning, not error)", () => {
    expect(findUnit(res.curriculum, "MA.Y2.NPV.1.k1")!.externalPrereqs).toEqual(["MA.Y1.NPV.4.k2"]);
    expect(res.warnings.some((w) => w.includes("MA.Y1.NPV.4.k2"))).toBe(true);
  });

  it("reports SPEC problems: bad ids, mismatched year, duplicates, unknown vocabulary, bad bands", () => {
    const bad = loadKnowledgePoints([
      file("MA", "Y2", [
        { id: "MA.Y3.NPV.1", kps: [kp("MA.Y3.NPV.1.k1")] },
        { id: "MA.Y2.NPV.2", kps: [kp("MA.Y2.NPV.2.k1"), kp("MA.Y2.NPV.2.k1"), kp("MA.Y2.NPV.2.kx")] },
        { id: "MA.Y2.NPV.3", kps: [kp("MA.Y2.NPV.3.k1", [], { interactions: ["wiggle"], representations: ["other:abacus"], difficulty_band: 5 })] },
      ]),
    ]);
    const text = bad.problems.join("\n");
    expect(text).toContain("id says MA.Y3 but file is MA.Y2");
    expect(text).toContain("duplicate id MA.Y2.NPV.2.k1");
    expect(text).toContain('bad knowledge-point id "MA.Y2.NPV.2.kx"');
    expect(text).toContain('unknown interaction "wiggle"');
    expect(text).not.toContain("other:abacus"); // other:<name> is allowed by the SPEC
    expect(text).toContain("difficulty_band 5");
  });

  it("accepts nc-only knowledge points, other:<plain name>, and same_as_year reference files", () => {
    const r = loadKnowledgePoints([
      file("EN", "Y12", [{ id: "EN.Y12.RC.1", kps: [kp("EN.Y12.RC.1.k1", [], { source: "nc-only", refs: [], interactions: ["other:bundle-tens"] })] }]),
      { subject: "EN", year: "Y13", source: "same as Y12", same_as_year: "Y12", knowledge_point_refs: ["EN.Y12.RC.1.k1", "EN.Y12.RC.9.k9"], objectives: [] },
    ]);
    expect(r.problems).toEqual([]);
    expect(findUnit(r.curriculum, "EN.Y12.RC.1.k1")).toMatchObject({ ncOnly: true, interactions: ["bundle-tens"] });
    expect(r.curriculum.yearRefs).toEqual([{ subject: "EN", year: "Y13", sameAsYear: "Y12", refs: ["EN.Y12.RC.1.k1", "EN.Y12.RC.9.k9"] }]);
    expect(r.warnings.join()).toContain("1 knowledge_point_refs not loaded");
  });

  it("follows aliases for renamed prerequisites and validates alias targets", () => {
    const r = loadKnowledgePoints(
      [file("MA", "Y2", [{ id: "MA.Y2.NPV.1", kps: [kp("MA.Y2.NPV.1.k1"), kp("MA.Y2.NPV.1.k2", ["OLD-ID"])] }])],
      { "OLD-ID": "MA.Y2.NPV.1.k1", "NPV.2-u9": "MA.Y2.NPV.9.k1" },
    );
    expect(findUnit(r.curriculum, "MA.Y2.NPV.1.k2")!.prereqs).toEqual(["MA.Y2.NPV.1.k1"]);
    expect(findUnit(r.curriculum, "OLD-ID")!.id).toBe("MA.Y2.NPV.1.k1");
    expect(validateCurriculum(r.curriculum)).toEqual(["alias NPV.2-u9 → MA.Y2.NPV.9.k1: target not in curriculum"]);
  });

  it("scales: 4,000 knowledge points across 14 years load and plan quickly", () => {
    const years = ["R", "Y1", "Y2", "Y3", "Y4", "Y5", "Y6", "Y7", "Y8", "Y9", "Y10", "Y11", "Y12", "Y13"];
    const big = years.flatMap((y, yi) =>
      ["MA", "EN", "SC"].map((subj) =>
        file(
          subj,
          y,
          Array.from({ length: 24 }, (_, o) => ({
            id: `${subj}.${y}.ST.${o + 1}`,
            kps: Array.from({ length: 4 }, (_, k) =>
              kp(`${subj}.${y}.ST.${o + 1}.k${k + 1}`, k ? [`${subj}.${y}.ST.${o + 1}.k${k}`] : yi ? [`${subj}.${years[yi - 1]}.ST.${o + 1}.k4`] : []),
            ),
          })),
        ),
      ),
    );
    const t0 = performance.now();
    const r = loadKnowledgePoints(big);
    expect(r.problems).toEqual([]);
    expect(r.curriculum.units.length).toBe(14 * 3 * 24 * 4);
    expect(validateCurriculum(r.curriculum)).toEqual([]);
    const m = computeMastery([], r.curriculum);
    const e = eligible(r.curriculum, m, 0, { teachable: (id) => id.endsWith(".k1") && id.includes(".Y2.") });
    expect(performance.now() - t0).toBeLessThan(3000);
    expect(e.learn.length).toBeGreaterThan(0);
  });
});

describe("lazy loading per subject", () => {
  it("maths alone loads only maths files; packs of other subjects aren't downloaded", async () => {
    const ma = await loadCatalog(["MA"]);
    expect(ma.report.curriculumFiles.every((f) => f.includes("/maths/"))).toBe(true);
    expect(ma.curriculum.units.every((u) => u.subject === "MA")).toBe(true);
    expect(ma.report.packs.every((p) => p.unit.startsWith("MA."))).toBe(true);
    expect(ma.report.rejected).toEqual([]);
    const all = await loadCatalog(["MA", "EN", "SC", "CO"]);
    expect(all.report.curriculumFiles.length).toBeGreaterThan(ma.report.curriculumFiles.length);
    expect(all.report.curriculumProblems).toEqual([]);
  }, 30_000); // reads every lesson there is: 3 s when alone, over the usual 5 s limit on a busy machine

  it("stops at a school year when asked, with no problems from renames or prerequisites left out", async () => {
    const r = await loadCatalog(["MA"], 0, { upToYear: "Y1" });
    expect(new Set(r.curriculum.units.map((u) => u.year))).toEqual(new Set(["R", "Y1"]));
    expect(new Set(r.report.taught.map((u) => u.split(".")[1]))).toEqual(new Set(["R", "Y1"]));
    expect(r.report.curriculumProblems).toEqual([]);
    expect(r.report.rejected).toEqual([]);
  });
});

describe("planner with content gaps", () => {
  const c = loadKnowledgePoints([
    file("MA", "Y2", [
      {
        id: "MA.Y2.NPV.1",
        kps: [kp("MA.Y2.NPV.1.k1"), kp("MA.Y2.NPV.1.k2", ["MA.Y2.NPV.1.k1"]), kp("MA.Y2.NPV.1.k3", ["MA.Y2.NPV.1.k2"])],
      },
    ]),
  ]).curriculum;
  // k2 has no content: it is skipped and reported, and k3 depends (through it) on k1.
  const teachable = (id: string) => id !== "MA.Y2.NPV.1.k2";

  it("skips units without content and reports them", () => {
    const e = eligible(c, computeMastery([], c), 0, { teachable });
    expect(e.learn.map((x) => x.unit)).toEqual(["MA.Y2.NPV.1.k1"]);
    expect(e.noContent).toEqual([]); // k2 isn't due yet (k1 not secure)
    const k1Known = [{ id: "x", at: 1, type: "stage_result" as const, unit: "MA.Y2.NPV.1.k1", stage: "check" as const, outcome: "known" }];
    const e2 = eligible(c, computeMastery(k1Known, c), 2, { teachable });
    expect(e2.noContent).toEqual(["MA.Y2.NPV.1.k2"]); // would be next, but has no content: skipped and reported
    expect(e2.learn.map((x) => x.unit)).toEqual(["MA.Y2.NPV.1.k3"]); // …and k3 is reachable through it
  });

  it("sees through a prerequisite that has no content", () => {
    expect(effectivePrereqs(c, findUnit(c, "MA.Y2.NPV.1.k3")!, teachable)).toEqual(["MA.Y2.NPV.1.k1"]);
  });

  it("doesn't 'step back' to a prerequisite that has no content (it teaches instead)", () => {
    const withGap = loadKnowledgePoints([
      file("MA", "Y1", [{ id: "MA.Y1.NPV.4", kps: [kp("MA.Y1.NPV.4.k5")] }]),
      file("MA", "Y2", [{ id: "MA.Y2.NPV.2", kps: [kp("MA.Y2.NPV.2.k1", ["MA.Y1.NPV.4.k5"])] }]),
    ]).curriculum;
    const deps = {
      curriculum: withGap,
      packs: { "MA.Y2.NPV.2.k1": PACKS["MA.Y2.NPV.2.k1"] },
      log: new MemoryEventLog(),
      clock: new FixedClock(0),
      rng: makeRng(1),
      picker: rulesPicker,
      lines: LINES,
      child: { name: "Sam", theme: THEMES.space },
    };
    const { result, steps } = drive(runSession(deps), alwaysWrong);
    expect(result.learnt).toBe("MA.Y2.NPV.2.k1");
    expect(result.result).toBe("struggling");
    expect(steps.some((s) => s.kind === "episode")).toBe(true);
  });

  it("a session over a curriculum where most units have no pack runs and doesn't crash", () => {
    const log = new MemoryEventLog();
    const deps = {
      curriculum: CURRICULUM,
      packs: { [Object.keys(PACKS)[0]]: Object.values(PACKS)[0] },
      log,
      clock: new FixedClock(0),
      rng: makeRng(5),
      picker: rulesPicker,
      lines: LINES,
      child: { name: "Sam", theme: THEMES.space },
    };
    const { result } = drive(runSession(deps), alwaysRight);
    expect(result.learnt).toBe(Object.keys(PACKS)[0]);
    // A picker that names a unit with no pack is caught: the session still ends cleanly.
    const rogue = { plan: () => ({ reviews: [], main: { unit: "MA.Y2.NPV.1.k9", flow: "learn" as const, reason: "x" }, options: [] }) };
    const { result: r2 } = drive(runSession({ ...deps, picker: rogue, rng: makeRng(6) }), alwaysRight);
    expect(r2.reviewed).toEqual([]);
  });
});
