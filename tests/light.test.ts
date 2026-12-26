// The light lab (src/core/light): what can be seen in a box, how shadows change, where a beam goes, and how it is marked.
import { defaultCheck, widgetProblems } from "../src/core/content/schemas";
import type { Answer, WidgetSpec } from "../src/core/content/types";
import { answersEqual } from "../src/core/grader/grade";
import { boardProblems, cast, hits, look, meets, sameBoard, shadowSize, startOf, trace, turnAt, view } from "../src/core/light/light";

describe("the box", () => {
  it("nothing can be seen without light, however shiny it is", () => {
    expect(view({ thing: "gold crown", lid: "open" })).toBe("clear");
    expect(view({ thing: "gold crown", lid: "crack" })).toBe("faint");
    expect(view({ thing: "gold crown", lid: "shut" })).toBe("nothing");
    expect(view({ thing: "gold crown", lid: "shut", torch: true })).toBe("clear");
    expect(view({ thing: "torch", lid: "shut" })).toBe("clear");
  });
  it("remembers what was looked for in the dark, and only then", () => {
    const start = startOf({ box: ["apple", "torch"], torch: true });
    expect(start).toEqual({ thing: "apple", lid: "open" });
    const lit = look(look(start, { torch: true }), { lid: "shut" });
    expect(lit.dark).toBeUndefined();
    expect(look(look(lit, { torch: false }), { thing: "torch" }).dark).toEqual(["apple", "torch"]);
  });
});

describe("shadows", () => {
  it("are bigger nearer the torch", () => {
    expect([10, 20, 30, 40].map(shadowSize)).toEqual([48, 24, 16, 12]);
  });
  it("nothing in the light, no shadow to measure", () => {
    expect(startOf({ shadow: ["card dragon"] })).toEqual({ cm: 30 });
    expect(cast(cast({ cm: 30 }, { thing: "card dragon" }), { cm: 10 })).toEqual({ thing: "card dragon", cm: 10, shadows: ["card dragon"], sizes: [30, 10] });
  });
});

describe("a beam", () => {
  it("goes straight, and turns at mirrors", () => {
    const board = [">.\\", "...", "E./"];
    expect(trace(board).rays.map((r) => [r.to, r.end])).toEqual([
      [[2, 0], "turns"],
      [[2, 2], "turns"],
      [[0, 2], "stops"],
    ]);
    expect(hits({ beam: board })).toBe(true);
    expect(hits({ beam: turnAt(board, 2, 2) })).toBe(false);
  });
  it("never goes round for ever", () => {
    expect(trace(["./.\\", ">...", ".\\./"]).rays.length).toBeLessThan(10);
    expect(trace(["/.\\", ">./", "\\./"]).rays.length).toBeLessThan(20);
  });
  it("gets through a card only at its hole", () => {
    const board = ["...|.|.", ">..|.|E", "...|.|."];
    expect(hits({ beam: board, holes: [1, 1] })).toBe(true);
    expect(hits({ beam: board, holes: [1, 2] })).toBe(false);
  });
  it("bounces every way off something rough, but only once", () => {
    const board = [">.B", "...", "E.R"];
    expect(trace(board).reached).toEqual(new Set(["2,0", "2,2"]));
    expect(hits({ beam: [">.B", "...", "..E"] })).toBe(true);
  });
  it("is the same board when only what may be turned has turned", () => {
    expect(sameBoard([">./"], [">.\\"])).toBe(true);
    expect(sameBoard([">./"], ["v./"])).toBe(false);
    expect(sameBoard([">./"], ["v./"], true)).toBe(true);
    expect(sameBoard([">./"], [">/."])).toBe(false);
  });
  it("boards that can't work are caught", () => {
    expect(boardProblems([">.G"])).toEqual([]);
    expect(boardProblems([">.G", ".."]).join()).toMatch(/as long as/);
    expect(boardProblems(["..."]).join()).toMatch(/one torch.*an eye or a gem/);
    expect(boardProblems([">|G", "..."], [0]).join()).toMatch(/whole column/);
    expect(boardProblems([">|G", ".|."]).join()).toMatch(/1 cards/);
  });
});

describe("marking what was done", () => {
  it("each kind of goal", () => {
    const w = { thing: "apple", lid: "shut", dark: ["apple", "torch"], cm: 10, sizes: [10, 20], shadows: ["card dragon"] } as const;
    const work = { ...w, dark: [...w.dark], sizes: [...w.sizes], shadows: [...w.shadows] };
    for (const g of [{ thing: "apple" }, { lid: "shut" }, { torch: false }, { dark: ["torch"] }, { cm: 10 }, { sizes: [20] }, { shadows: ["card dragon"] }, { hits: false }] as const)
      expect(meets(work, g as object), JSON.stringify(g)).toBe(true);
    for (const g of [{ thing: "torch" }, { lid: "crack" }, { torch: true }, { dark: ["book"] }, { cm: 20 }, { sizes: [40] }, { shadows: ["glass cup"] }, { hits: true }] as const)
      expect(meets(work, g as object), JSON.stringify(g)).toBe(false);
  });

  const maze: WidgetSpec = { type: "light-lab", beam: [">./", "..G"], goals: [{ hits: true }] };
  it("grades by the goals, and refuses anything else", () => {
    const right: Answer = { beam: [">.\\", "..G"] };
    expect(answersEqual(right, right, defaultCheck(maze))).toBe(true);
    for (const odd of ["x", 3, [], {}, { beam: [">./", "..G"] }] as Answer[]) expect(answersEqual(right, odd, defaultCheck(maze))).toBe(false);
  });
  it("content check catches what can't happen", () => {
    expect(widgetProblems(maze, "w", { beam: [">.\\", "..G"] })).toEqual([]);
    expect(widgetProblems(maze, "w", { beam: [">..", "..G"] }).join()).toMatch(/only mirrors turned/);
    expect(widgetProblems({ ...maze, beam: [">.\\", "..G"] }, "w", { beam: [">.\\", "..G"] }).join()).toMatch(/already meets/);
    expect(widgetProblems({ ...maze, box: ["apple"] }, "w", { beam: [">.\\", "..G"] }).join()).toMatch(/one of box, shadow or beam/);
    const box: WidgetSpec = { type: "light-lab", box: ["apple"], goals: [{ dark: ["apple"] }] };
    expect(widgetProblems(box, "w", { thing: "apple", lid: "shut", dark: ["apple"] })).toEqual([]);
    expect(widgetProblems(box, "w", { thing: "apple", lid: "shut", dark: ["apple", "book"] }).join()).toMatch(/isn't one of the things/);
  });
});
