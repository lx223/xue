// The circuit kit (src/core/circuit): what a circuit does, what counts as a fair test, and how it is marked.
import { type Circuit, flip, flowIn, meets, place, type Slot, slotFor, TRAY, whatHappens, withLoop } from "../src/core/circuit/circuit";
import { defaultCheck, takesStart, widgetProblems } from "../src/core/content/schemas";
import type { Answer, WidgetSpec, YourTurn } from "../src/core/content/types";
import { answersEqual } from "../src/core/grader/grade";
import { reactionKey } from "../src/ui/Together";
import { placesFor } from "../src/visuals/circuit";

const loop = (s: string) => s.split(", ") as Slot[];
const circuit = (s: string): Circuit => ({ loop: loop(s) });

describe("what a circuit does", () => {
  it.each([
    ["wire, bulb, wire, cell", 1],
    ["wire, bulb, gap, cell", 0],
    ["wire, bulb, wire, wire", 0],
    ["bulb, bulb, wire, cell", 0.5],
    ["wire, bulb, cell, cell", 2],
    ["wire, bulb, cell, cell-back", 0],
    ["cell, bulb, cell, cell-back", 1],
    ["wire, bulb, switch-open, cell", 0],
    ["wire, bulb, switch-closed, cell", 1],
    ["wire, bulb, steel key, cell", 1],
    ["wire, bulb, shiny plastic spoon, cell", 0],
    ["wire, bulb, pencil lead, cell", 0.4],
  ])("%s gives each part a share of %d", (s, share) => {
    expect(flowIn(loop(s)).share).toBeCloseTo(share);
  });
  it("a cell with nothing to push is a hot wire, not a lit bulb", () => {
    expect(flowIn(loop("wire, wire, wire, cell"))).toEqual({ complete: true, share: 0, hot: true });
    expect(whatHappens(loop("wire, wire, wire, cell"))).toMatch(/hot/);
  });
  it("says what anyone would see", () => {
    expect(whatHappens(loop("wire, bulb, gap, cell"))).toBe("The bulb is off.");
    expect(whatHappens(loop("wire, bulb, buzzer, cell"))).toBe("The bulb glows a little. The buzzer buzzes quietly.");
    expect(whatHappens(loop("wire, motor, cell, cell"))).toBe("The motor spins fast.");
    expect(whatHappens(loop("bulb, bulb, wire, cell"))).toBe("The bulbs glow a little.");
    expect(whatHappens(loop("wire, wire, gap, cell"))).toBe("");
  });
});

describe("changing it", () => {
  it("a switch goes in open, and flips; a cell turns round; a bulb stays as it is", () => {
    expect(slotFor("switch")).toBe("switch-open");
    expect(TRAY.filter((p) => p !== "switch").every((p) => slotFor(p) === p)).toBe(true);
    const c = circuit("switch-open, bulb, wire, cell");
    expect(flip(c, 0).loop[0]).toBe("switch-closed");
    expect(flip(flip(c, 3), 3).loop).toEqual(c.loop);
    expect(flip(c, 1).loop).toEqual(c.loop);
  });
  it("writes down a thing only when the rest of the circuit gives it a fair try", () => {
    const works = place(circuit("wire, bulb, gap, cell"), 2, "wooden log");
    expect(works.tested).toEqual(["wooden log"]);
    expect(place(works, 2, "steel key").tested).toEqual(["wooden log", "steel key"]);
    expect(place(place(works, 2, "steel key"), 2, "wooden log").tested).toHaveLength(2);
    expect(place(circuit("gap, bulb, gap, cell"), 2, "wooden log").tested).toEqual([]); // off for another reason
    expect(place(withLoop(circuit("steel key, bulb, gap, cell"), loop("steel key, bulb, gap, cell")), 2, "wooden log").tested).toEqual([]); // which one is it?
  });
  it.each([4, 5, 6, 7, 8])("%d places fit round the board without touching", (n) => {
    const at = placesFor(n);
    expect(at).toHaveLength(n);
    for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(70);
  });
});

describe("marking a circuit", () => {
  const start = circuit("wire, bulb, wire, cell");
  it("each kind of goal", () => {
    const c = (s: string, tested?: Circuit["tested"]) => ({ ...circuit(s), tested });
    expect(meets(start, { works: true }, start)).toBe(true);
    expect(meets(c("wire, wire, gap, cell"), { works: false }, start)).toBe(false); // nothing there to be off
    expect(meets(c("cell-back, bulb, switch-closed, cell"), { parts: { cell: 2, switch: 1, wire: 0 } }, start)).toBe(true);
    expect(meets(c("bulb, bulb, wire, cell"), { push: "less" }, start)).toBe(true);
    expect(meets(c("bulb, bulb, cell, cell"), { push: "more" }, start)).toBe(false); // the same, not more
    expect(meets(c("wire, bulb, pencil lead, cell"), { holds: ["pencil lead"] }, start)).toBe(true);
    expect(meets(c("wire, bulb, wire, cell", ["steel key"]), { tested: ["steel key", "clay brick"] }, start)).toBe(false);
  });

  const spec: WidgetSpec = { type: "circuit-build", start: circuit("wire, bulb, gap, cell"), goals: [{ parts: { bulb: 1 }, key: "lost" }, { works: true }], tray: ["wire", "switch"] };
  const right: Answer = circuit("wire, bulb, wire, cell");
  it("any circuit that does the job is right", () => {
    const check = defaultCheck(spec);
    expect(answersEqual(right, circuit("wire, bulb, switch-closed, cell"), check)).toBe(true);
    expect(answersEqual(right, circuit("wire, bulb, switch-open, cell"), check)).toBe(false);
    for (const odd of ["x", 3, [], { loop: ["banana"] }] as Answer[]) expect(answersEqual(right, odd, check)).toBe(false);
  });
  it("a missed goal picks its own reaction, and the work carries on", () => {
    const yt: YourTurn = { widget: spec, answer: right, together: true, react: { correct: "Yes", other: "Fill the gap", lost: "The bulb is gone" } };
    expect(reactionKey(yt, circuit("wire, wire, gap, cell")).key).toBe("lost");
    expect(reactionKey(yt, circuit("wire, bulb, gap, cell")).key).toBe("other");
    expect(takesStart("circuit-build")).toBe(true);
  });
  it("content check catches an answer, a start or a tray that can't be right", () => {
    expect(widgetProblems(spec, "w", right)).toEqual([]);
    expect(widgetProblems(spec, "w", circuit("wire, bulb, gap, cell")).join()).toMatch(/doesn't meet the goal/);
    expect(widgetProblems(spec, "w", circuit("wire, bulb, wire, wire, cell")).join()).toMatch(/5 places/);
    expect(widgetProblems({ ...spec, start: circuit("wire, bulb, wire, cell") }, "w", right).join()).toMatch(/already meets/);
    expect(widgetProblems({ ...spec, tray: ["switch"] }, "w", right).join()).toMatch(/needs "wire" at place 3/);
    expect(widgetProblems({ ...spec, tray: ["switch"] }, "w", circuit("wire, bulb, switch-closed, cell"))).toEqual([]);
    expect(widgetProblems({ ...spec, goals: [{ tested: ["steel key"] }] }, "w", { ...circuit("wire, bulb, wire, cell"), tested: ["steel key"] }).join()).toMatch(/"steel key" tested/);
    const turned: WidgetSpec = { ...spec, start: circuit("cell, bulb, wire, cell-back"), tray: [] };
    expect(widgetProblems(turned, "w", circuit("cell, bulb, wire, cell")).join()).toMatch(/needs "cell" at place 4/);
    expect(widgetProblems({ ...turned, turn: true }, "w", circuit("cell, bulb, wire, cell"))).toEqual([]);
  });
});
