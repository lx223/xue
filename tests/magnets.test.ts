// The magnet lab (src/core/magnets): what sticks, what two bars do, and how it is marked.
import { defaultCheck, widgetProblems } from "../src/core/content/schemas";
import type { Answer, WidgetSpec } from "../src/core/content/types";
import { answersEqual } from "../src/core/grader/grade";
import { type MagnetWork, meets, near, pushTogether, putBack, reaction, turned, turnedOther } from "../src/core/magnets/magnets";

describe("a magnet on a table", () => {
  it("steel sticks, and other things, metals too, only get tried", () => {
    const w = ["steel key", "gold ring", "copper coin", "wooden log"].reduce((x, t) => near(x, t as "steel key"), {} as MagnetWork);
    expect(w).toEqual({ tried: ["steel key", "gold ring", "copper coin", "wooden log"], stuck: ["steel key"] });
    expect(near(w, "steel key")).toEqual(w);
    expect(putBack(w)).toEqual({ ...w, stuck: [] });
  });
});

describe("two bars on a track", () => {
  it("the same poles repel, and different poles attract", () => {
    expect(reaction("NS", "NS")).toBe("attract"); // S faces N
    expect(reaction("SN", "SN")).toBe("attract");
    expect(reaction("SN", "NS")).toBe("repel");
    expect(reaction("NS", "SN")).toBe("repel");
  });
  it("plain steel is pulled whichever end comes near", () => {
    expect([reaction("NS", "steel"), reaction("SN", "steel"), turnedOther("steel")]).toEqual(["attract", "attract", "steel"]);
  });
  it("remembers what each end did", () => {
    const one = pushTogether({ mine: "NS", other: "NS" });
    expect(one).toMatchObject({ touching: true, seen: ["S attract"] });
    const two = pushTogether({ ...one, mine: turned("NS") });
    expect(two).toMatchObject({ touching: false, seen: ["S attract", "N repel"] });
    expect(pushTogether(two).seen).toHaveLength(2);
  });
});

describe("marking what was done", () => {
  it("each kind of goal", () => {
    const w: MagnetWork = { tried: ["steel key", "gold ring"], stuck: ["steel key"], seen: ["S repel"], touching: false };
    expect(meets(w, { tried: ["gold ring"], stuck: ["steel key"] })).toBe(true);
    expect(meets(w, { stuck: ["steel key", "steel can"] })).toBe(false);
    expect(meets(w, { saw: "repel", end: "S" })).toBe(true);
    expect(meets(w, { saw: "repel", end: "N" })).toBe(false);
    expect(meets(w, { bothEnds: true })).toBe(false);
    expect(meets({ seen: ["S repel", "N attract"] }, { bothEnds: true })).toBe(true);
    expect(meets(w, { touching: false })).toBe(true);
  });

  const table: WidgetSpec = { type: "magnet-lab", things: ["steel key", "gold ring"], goals: [{ stuck: ["steel key"] }] };
  const track: WidgetSpec = { type: "magnet-lab", other: "steel", goals: [{ bothEnds: true }] };
  it("grades by the goals, and refuses anything else", () => {
    const right: Answer = { stuck: ["steel key"] };
    expect(answersEqual(right, { tried: ["steel key", "gold ring"], stuck: ["steel key"] }, defaultCheck(table))).toBe(true);
    for (const odd of ["x", 3, [], {}, { tried: ["steel key"], stuck: [] }] as Answer[]) expect(answersEqual(right, odd, defaultCheck(table))).toBe(false);
  });
  it("content check catches what can't happen", () => {
    expect(widgetProblems(table, "w", { stuck: ["steel key"] })).toEqual([]);
    expect(widgetProblems(table, "w", { stuck: ["steel key", "gold ring"] }).join()).toMatch(/doesn't pull "gold ring"/);
    expect(widgetProblems(table, "w", { stuck: ["steel key"], tried: ["steel can"] }).join()).toMatch(/isn't on the table/);
    expect(widgetProblems(table, "w", { tried: ["steel key"] }).join()).toMatch(/doesn't meet the goal/);
    expect(widgetProblems(track, "w", { seen: ["S attract", "N attract"] })).toEqual([]);
    expect(widgetProblems(track, "w", { seen: ["S attract", "N repel"] }).join()).toMatch(/can't happen/);
    expect(widgetProblems({ ...table, other: "NS" }, "w", { stuck: ["steel key"] }).join()).toMatch(/things for a table, or other for a track/);
    expect(widgetProblems({ ...table, start: { stuck: ["steel key"] } }, "w", { stuck: ["steel key"] }).join()).toMatch(/already meets/);
  });
});
