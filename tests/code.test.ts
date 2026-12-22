// Block programs (src/core/code): running them, comparing them by what they do, editing them, and checking them.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { bump, insertAt, moveBlock, removeAt, slotOf } from "../src/core/code/edit";
import { blockText, codeRows, countBlocks, exprText, inputsText, programProblem, programText, runProgram, type CodeBlock, type World } from "../src/core/code/program";
import { PROGRAM_SCHEMA, WORLD_SCHEMA } from "../src/core/code/schema";
import { widgetProblems, VISUAL_SCHEMA } from "../src/core/content/schemas";
import { grade } from "../src/core/grader/grade";
import { evaluate } from "../src/core/items/expr";
import { check } from "../src/core/schema";
import { stepAt, statusLine } from "../src/scenes/library/code";
import { VisualView } from "../src/visuals/views";

const W: World = { cols: 5, rows: 4, start: [0, 3], dir: "right", goal: [2, 1], walls: [[3, 3]], stars: [[2, 3]] };
const move = (steps = 1): CodeBlock => ({ do: "move", steps });
const left: CodeBlock = { do: "left" };
const right: CodeBlock = { do: "right" };

describe("running a program", () => {
  it("moves, turns and picks up stars", () => {
    const r = runProgram([move(2), left, move(2)], { world: W });
    expect(r).toMatchObject({ x: 2, y: 1, dir: "up", bumped: false, stars: [[2, 3]] });
    expect(r.trace.map((t) => t.path)).toEqual(["0", "1", "2"]);
    expect(r.trail).toEqual([[0, 3], [1, 3], [2, 3], [2, 2], [2, 1]]);
  });
  it("stops at a wall and at the edge", () => {
    expect(runProgram([move(4)], { world: W })).toMatchObject({ x: 2, y: 3, bumped: true });
    expect(runProgram([{ do: "back" }], { world: W })).toMatchObject({ x: 0, bumped: true });
  });
  it("follows arrow blocks without turning first", () => {
    expect(runProgram([{ do: "go", dir: "up" }, { do: "go", dir: "right", steps: 2 }], { world: W })).toMatchObject({ x: 2, y: 2 });
  });
  it("repeats, chooses and keeps variables", () => {
    const code: CodeBlock[] = [
      { do: "set", var: "score", to: 1 },
      { do: "repeat", times: 3, body: [{ do: "change", var: "score", by: 2 }] },
      { do: "if", cond: "score > 6", then: [{ do: "say", text: "You win with {score}" }], else: [{ do: "say", text: "Try again" }] },
    ];
    const r = runProgram(code);
    expect(r.vars.score).toBe(7);
    expect(r.out).toEqual(["You win with 7"]);
    expect(r.trace.at(-1)!.path).toBe("2.0");
    expect(codeRows(code).map((x) => x.path)).toEqual(["0", "1", "1.0", "2", "2.0", "2.e", "2.e0"]);
  });
  it("reads sensors and typed answers", () => {
    const heater: CodeBlock[] = [{ do: "if", cond: "temperature < 18", then: [{ do: "act", text: "heater on" }], else: [{ do: "act", text: "heater off" }] }];
    expect(runProgram(heater, { inputs: { temperature: 17 } }).out).toEqual(["heater on"]);
    expect(runProgram(heater, { inputs: { temperature: 18 } }).out).toEqual(["heater off"]);
    expect(runProgram([{ do: "ask", text: "Name?", var: "name" }, { do: "say", text: "Hi {name}" }], { answers: ["Mei"] }).out).toEqual(["Hi Mei"]);
  });
  it("goes until something is true, and gives up on a program that never ends", () => {
    expect(runProgram([{ do: "until", cond: "wall_ahead", body: [move()] }], { world: W })).toMatchObject({ x: 2, bumped: false, endless: false });
    expect(runProgram([{ do: "until", cond: "at_goal", body: [left] }], { world: W }).endless).toBe(true);
  });
});

describe("what a program is given", () => {
  it("is written in words", () => {
    expect(inputsText({ temperature: 25, button_pressed: true, dark: false })).toBe("temperature is 25, button pressed: yes, dark: no");
    expect(inputsText({ temperature: -4 })).toBe("temperature is −4");
    expect(inputsText()).toBe("");
  });
});

describe("marking a program by what it does", () => {
  const model = [move(2), left, move(2)];
  it("accepts another way of doing the same thing", () => {
    expect(programProblem(model, [move(), move(), left, move(), move()], { world: W })).toBeUndefined();
    expect(programProblem(model, [move(2), right, right, right, move(2)], { world: W })).toBeUndefined();
  });
  it("rejects a wrong square, a missed star, a bump and an empty program", () => {
    expect(programProblem(model, [move(2), left, move(1)], { world: W })).toBeDefined();
    expect(programProblem(model, [left, move(2), right, move(2)], { world: W })).toBeDefined();
    expect(programProblem(model, [{ do: "back" }, ...model], { world: W })).toBeDefined();
    expect(programProblem(model, [], { world: W })).toBe("empty");
  });
  it("can ask for a block, a length or a direction", () => {
    const square: World = { cols: 4, rows: 4, start: [0, 0], dir: "right", pen: true };
    const loop: CodeBlock[] = [{ do: "repeat", times: 4, body: [move(2), right] }];
    const long = [move(2), right, move(2), right, move(2), right, move(2), right];
    expect(programProblem(loop, long, { world: square })).toBeUndefined();
    expect(programProblem(loop, long, { world: square, uses: ["repeat"] })).toBe("needs repeat");
    expect(programProblem(loop, long, { world: square, maxBlocks: 4 })).toBe("too many blocks");
    expect(programProblem(loop, long.slice(0, -1), { world: square, facing: true })).toBeDefined();
    expect(countBlocks(loop)).toBe(3);
  });
  it("needs the right event, when the program starts with one", () => {
    const tapped: CodeBlock[] = [{ do: "when", event: "robot tapped" }, { do: "say", text: "Hi" }];
    const flag: CodeBlock[] = [{ do: "when", event: "green flag tapped" }, { do: "say", text: "Hi" }];
    expect(programProblem(tapped, tapped)).toBeUndefined();
    expect(programProblem(tapped, flag)).toBe("starts at the wrong time");
    expect(programProblem(tapped, tapped.slice(1))).toBe("starts at the wrong time");
  });
  it("tries every case, so half an answer isn't enough", () => {
    const on: CodeBlock = { do: "act", text: "on" };
    const model2: CodeBlock[] = [{ do: "if", cond: "t < 5", then: [on], else: [{ do: "act", text: "off" }] }];
    expect(programProblem(model2, [on], { cases: [{ inputs: { t: 1 } }] })).toBeUndefined();
    expect(programProblem(model2, [on], { cases: [{ inputs: { t: 1 } }, { inputs: { t: 5 } }] })).toBeDefined();
  });
  it("a block that needs a variable nobody set is wrong, not a crash", () => {
    expect(programProblem([{ do: "say", text: "a" }], [{ do: "say", text: "{score}" }])).toBe("can't run");
  });
  it("grades code-build answers", () => {
    const widget = { type: "code-build" as const, world: W, palette: [move(), left, right] };
    const item = { widget, answer: model, diagnose: () => undefined };
    expect(grade(item, [move(1), move(1), left, move(2)]).correct).toBe(true);
    expect(grade(item, [move(1)]).correct).toBe(false);
    expect(grade(item, "nope").correct).toBe(false);
  });
});

describe("words", () => {
  it("reads conditions and blocks as a child would", () => {
    expect(exprText("at_goal")).toBe("at goal");
    expect(exprText("age >= 7 && answer == 'cat'")).toBe("age ≥ 7 and answer = “cat”");
    expect(blockText({ do: "change", var: "lives", by: -1 })).toBe("change lives by −1");
    expect(blockText({ do: "say", text: "Score: {score}" })).toBe("say “Score: [score]”");
    expect(programText([{ do: "repeat", times: 2, body: [move(), left] }])).toBe("repeat 2 times: move 1, then turn left, end repeat");
  });
});

describe("editing", () => {
  const loop: CodeBlock = { do: "repeat", times: 2, body: [] };
  it("puts the next block inside a new loop, then after the last one", () => {
    const a = insertAt([], { list: "", index: 0 }, loop);
    expect(a.slot).toEqual({ list: "0.", index: 0 });
    const b = insertAt(a.code, a.slot, move());
    expect(b.code).toEqual([{ ...loop, body: [move()] }]);
    expect(b.slot).toEqual({ list: "0.", index: 1 });
  });
  it("moves, changes and removes blocks, also inside an else", () => {
    const code: CodeBlock[] = [{ do: "if", cond: "a", then: [left], else: [right, move()] }, move(3)];
    expect(slotOf("0.e1")).toEqual({ list: "0.e", index: 1 });
    expect(moveBlock(code, "0.e1", -1)!.code[0]).toMatchObject({ else: [move(), right] });
    expect(moveBlock(code, "1", 1)).toBeUndefined();
    expect(bump(code, "1", 1)![1]).toEqual(move(4));
    expect(bump(code, "0.0", 1)).toBeUndefined();
    expect(removeAt(code, "0.e0").code[0]).toMatchObject({ else: [move()] });
    expect(code[1]).toEqual(move(3));
  });
});

describe("checking programs in packs", () => {
  it("rejects unknown blocks, broken conditions and impossible worlds", () => {
    expect(check(PROGRAM_SCHEMA, [{ do: "fly" }]).join()).toMatch(/do: expected/);
    expect(check(PROGRAM_SCHEMA, [{ do: "if", cond: "a <", then: [] }]).length).toBeGreaterThan(0);
    expect(check(PROGRAM_SCHEMA, [{ do: "repeat", times: 2, body: [{ do: "fly" }] }]).length).toBeGreaterThan(0);
    expect(check(WORLD_SCHEMA, W)).toEqual([]);
    expect(check(WORLD_SCHEMA, { ...W, goal: [5, 0] }).join()).toMatch(/off the/);
    expect(check(WORLD_SCHEMA, { ...W, goal: [3, 3] }).join()).toMatch(/already/);
  });
  it("works out a code-read answer itself", () => {
    const w = { type: "code-read", code: [move(2)], world: W, tap: "cell" };
    expect(widgetProblems(w, "w", { x: 2, y: 3 })).toEqual([]);
    expect(widgetProblems(w, "w", { x: 1, y: 3 }).join()).toMatch(/stops at/);
    expect(widgetProblems({ type: "code-read", code: [move(2)], tap: "block" }, "w", "4").join()).toMatch(/path/);
  });
  it("rejects a model answer that breaks its own rules or a start that is already right", () => {
    const w = { type: "code-build", world: W, palette: [move()] };
    expect(widgetProblems({ ...w, uses: ["repeat"] }, "w", [move(2)]).join()).toMatch(/needs repeat/);
    expect(widgetProblems({ ...w, start: [move(), move()] }, "w", [move(2)]).join()).toMatch(/already right/);
    expect(widgetProblems(w, "w", [move(4)]).join()).toMatch(/bumps/);
  });
  it("gives templates what a program does", () => {
    expect(evaluate("codeEnd([{do: 'move', steps: 2}], {cols: 4, rows: 1, start: [0, 0]})", {})).toEqual({ x: 2, y: 0 });
    expect(evaluate("codeRun([{do: 'say', text: 'Hi {n}'}], null, {n: 3}).out[0]", {})).toBe("Hi 3");
  });
});

describe("drawing", () => {
  const html = (v: object) => renderToStaticMarkup(h(VisualView, { visual: v as never }));
  it("draws programs, grids and pretend screens", () => {
    const out = html({ kind: "code", code: [move(2), left], world: W, ran: true });
    expect(out).toContain("turn left");
    expect(out).toContain("the flag is at column 3, row 2");
    expect(out).not.toContain("NaN");
    const screen = { kind: "screen", app: "chat", title: "Chat", rows: [{ t: "Hi", as: "them", from: "Kofi" }, { t: "Shoes", as: "ad" }] };
    expect(check(VISUAL_SCHEMA, screen)).toEqual([]);
    expect(html(screen)).toContain(">Ad<");
    expect(check(VISUAL_SCHEMA, { kind: "code" }).join()).toMatch(/needs code/);
  });
  it("CodeRun starts before the first block and ends on the last", () => {
    expect(stepAt(0, 150, 4)).toBe(0);
    expect(stepAt(150, 150, 4)).toBe(4);
    const run = runProgram([{ do: "set", var: "lives", to: 3 }, { do: "say", text: "Go" }]);
    expect(statusLine(run, 0)).toBe("");
    expect(statusLine(run, 2)).toBe("lives: 3   → Go");
  });
});
