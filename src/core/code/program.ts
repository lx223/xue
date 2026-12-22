// Block programs (computing): what a program is, what it says on its blocks, and what happens when it runs.
// Pure and tested (tests/code.test.ts). Used by the grader (a child's program is right when it does the right thing),
// the template functions codeRun() / codeEnd(), the `code` visual, the CodeRun scene and the code-* widgets.
//
// Numbers and conditions may be expressions in the template language (src/core/items/expr.ts): "score + 1",
// "temperature < 18". They read the program's variables, its inputs (sensors), and the robot's own senses:
// wall_ahead, at_goal.
import { evaluate, type Env, type Value } from "../items/expr";

export type Dir = "up" | "right" | "down" | "left";
export type Cell = [number, number]; // [column, row], from 0 at the top left

export type CodeBlock =
  | { do: "when"; event: string } // a hat: what starts the program ("the green flag is tapped"); does nothing itself
  | { do: "move"; steps?: number | string } // forward, the way the robot faces
  | { do: "back"; steps?: number | string }
  | { do: "left" } // quarter turns on the spot
  | { do: "right" }
  | { do: "go"; dir: Dir; steps?: number | string } // arrow blocks: no turning (Reception and Year 1)
  | { do: "say"; text: string } // text with {expressions}
  | { do: "act"; text: string } // any other output: "turn the red light on", "play a drum"
  | { do: "set"; var: string; to: number | string }
  | { do: "change"; var: string; by: number | string }
  | { do: "ask"; text: string; var: string } // the next answer goes into the variable
  | { do: "repeat"; times: number | string; body: CodeBlock[] }
  | { do: "until"; cond: string; body: CodeBlock[] }
  | { do: "if"; cond: string; then: CodeBlock[]; else?: CodeBlock[] };

export interface World {
  cols: number;
  rows: number;
  start: Cell;
  dir?: Dir; // the way the robot faces at the start (default right)
  goal?: Cell;
  walls?: Cell[];
  stars?: Cell[]; // picked up by moving onto them
  pen?: boolean; // the robot draws a line as it goes
}

/** What the program is given: sensor readings (inputs) and what is typed at each `ask` (answers). */
export interface RunOptions {
  world?: World;
  inputs?: Env;
  answers?: (number | string)[];
}

export interface RobotState {
  x: number;
  y: number;
  dir: Dir;
  vars: Env;
  out: string[]; // everything said or done, in order
  stars: Cell[]; // stars picked up
  bumped: boolean; // tried to move into a wall or off the edge
}

export interface TraceStep extends RobotState {
  path: string; // the block that ran, e.g. "1.0" (see codeRows)
  trail: Cell[]; // squares visited so far, start first
}

export interface RunResult extends RobotState {
  trace: TraceStep[]; // one entry per block run; the state after it
  trail: Cell[];
  endless: boolean; // stopped because it ran too long
}

const DIRS: Dir[] = ["up", "right", "down", "left"];
const STEP: Record<Dir, Cell> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const turn = (d: Dir, by: number) => DIRS[(DIRS.indexOf(d) + by + 4) % 4];

/** Longest run, in blocks: far more than any lesson needs, so a run that reaches it never ends. */
const MAX_STEPS = 300;

class TooLong extends Error {}

const value = (v: number | string, env: Env): Value => (typeof v === "number" ? v : evaluate(v, env));
/** "Score: {score}" with the program's variables filled in. */
const fill = (text: string, env: Env) => text.replace(/\{([^{}]+)\}/g, (_, e: string) => String(evaluate(e, env)));

export function runProgram(code: CodeBlock[], { world, inputs = {}, answers = [] }: RunOptions = {}): RunResult {
  let [x, y] = world?.start ?? [0, 0];
  let dir: Dir = world?.dir ?? "right";
  let bumped = false;
  let vars: Env = {};
  let stars: Cell[] = [];
  let ran = 0;
  const out: string[] = [];
  const trail: Cell[] = [[x, y]];
  const trace: TraceStep[] = [];
  const typed = [...answers];

  const blocked = ([cx, cy]: Cell) =>
    !!world && (cx < 0 || cy < 0 || cx >= world.cols || cy >= world.rows || !!world.walls?.some((w) => same(w, [cx, cy])));
  const env = (): Env => ({
    ...inputs,
    ...vars,
    wall_ahead: blocked([x + STEP[dir][0], y + STEP[dir][1]]),
    at_goal: !!world?.goal && same(world.goal, [x, y]),
  });
  const note = (path: string) => trace.push({ path, x, y, dir, vars, out: [...out], stars, bumped, trail: [...trail] });
  const walk = (d: Dir, steps: number) => {
    for (let k = 0; k < steps; k++) {
      const to: Cell = [x + STEP[d][0], y + STEP[d][1]];
      if (blocked(to)) {
        bumped = true;
        return;
      }
      [x, y] = to;
      trail.push(to);
      if (world?.stars?.some((s) => same(s, to)) && !stars.some((s) => same(s, to))) stars = [...stars, to];
    }
  };
  const count = (v: number | string | undefined) => (v === undefined ? 1 : Math.max(0, Math.round(Number(value(v, env())))));

  const run = (blocks: CodeBlock[], at: string) => {
    blocks.forEach((b, i) => {
      const path = `${at}${i}`;
      if (++ran > MAX_STEPS) throw new TooLong();
      switch (b.do) {
        case "when":
          return note(path);
        case "move":
          walk(dir, count(b.steps));
          return note(path);
        case "back":
          walk(turn(dir, 2), count(b.steps));
          return note(path);
        case "left":
        case "right":
          dir = turn(dir, b.do === "left" ? -1 : 1);
          return note(path);
        case "go":
          dir = b.dir;
          walk(b.dir, count(b.steps));
          return note(path);
        case "say":
        case "act":
          out.push(fill(b.text, env()));
          return note(path);
        case "set":
          vars = { ...vars, [b.var]: value(b.to, env()) };
          return note(path);
        case "change":
          vars = { ...vars, [b.var]: Number(vars[b.var] ?? 0) + Number(value(b.by, env())) };
          return note(path);
        case "ask":
          vars = { ...vars, [b.var]: typed.shift() ?? "" };
          return note(path);
        case "repeat": {
          const n = count(b.times);
          for (let k = 0; k < n; k++) {
            if (++ran > MAX_STEPS) throw new TooLong();
            note(path);
            run(b.body, `${path}.`);
          }
          return;
        }
        case "until":
          while (!evaluate(b.cond, env())) {
            if (++ran > MAX_STEPS) throw new TooLong();
            note(path);
            run(b.body, `${path}.`);
          }
          return;
        case "if":
          note(path);
          if (evaluate(b.cond, env())) run(b.then, `${path}.`);
          else if (b.else) run(b.else, `${path}.e`);
      }
    });
  };

  let endless = false;
  try {
    run(code, "");
  } catch (e) {
    if (!(e instanceof TooLong)) throw e;
    endless = true;
  }
  return { x, y, dir, vars, out, stars, bumped, trail, trace, endless };
}

// ---- comparing programs by what they do ----------------------------------------------------------------------

export interface ProgramCheck {
  world?: World;
  /** Run it once for each of these (default: once with nothing). */
  cases?: { inputs?: Env; answers?: (number | string)[] }[];
  /** Blocks the program must use, e.g. ["repeat"]. */
  uses?: CodeBlock["do"][];
  /** The most blocks allowed (blocks inside others count too). */
  maxBlocks?: number;
  /** The robot must also finish facing the same way. */
  facing?: boolean;
}

export const childLists = (b: CodeBlock): CodeBlock[][] =>
  b.do === "repeat" || b.do === "until" ? [b.body] : b.do === "if" ? [b.then, ...(b.else ? [b.else] : [])] : [];
export const allBlocks = (code: CodeBlock[]): CodeBlock[] => code.flatMap((b) => [b, ...childLists(b).flatMap(allBlocks)]);
export const countBlocks = (code: CodeBlock[]) => allBlocks(code).filter((b) => b.do !== "when").length;

/** Each line drawn once, whichever way it was drawn. */
const lines = (trail: Cell[]) =>
  [...new Set(trail.slice(1).map((c, i) => [trail[i], c].map((p) => p.join(",")).sort().join("-")))].sort().join(" ");

/** What a run did, as text: equal for two programs that do the same thing. */
function outcome(r: RunResult, check: ProgramCheck): string {
  const w = check.world;
  return JSON.stringify([
    w ? [r.x, r.y] : 0,
    w && check.facing ? r.dir : 0,
    w ? r.stars.map((s) => s.join(",")).sort() : 0,
    w?.pen ? lines(r.trail) : 0,
    r.bumped,
    r.out,
    !w && !r.out.length ? Object.entries(r.vars).sort(([a], [b]) => a.localeCompare(b)) : 0,
  ]);
}

/** Why a program isn't right, or undefined when it does what the model program does. */
export function programProblem(expected: CodeBlock[], response: unknown, check: ProgramCheck = {}): string | undefined {
  if (!isProgram(response) || !response.length) return "empty";
  const blocks = allBlocks(response);
  for (const u of check.uses ?? []) if (!blocks.some((b) => b.do === u)) return `needs ${u}`;
  const starts = (code: CodeBlock[]) => code.flatMap((b) => (b.do === "when" ? [b.event] : [])).join("|");
  if (starts(expected) && starts(expected) !== starts(response)) return "starts at the wrong time";
  if (check.maxBlocks !== undefined && countBlocks(response) > check.maxBlocks) return "too many blocks";
  for (const c of check.cases ?? [{}]) {
    try {
      const got = runProgram(response, { world: check.world, ...c });
      if (got.endless) return "never stops";
      if (outcome(runProgram(expected, { world: check.world, ...c }), check) !== outcome(got, check)) return "does something else";
    } catch {
      return "can't run";
    }
  }
  return undefined;
}

export const isProgram = (v: unknown): v is CodeBlock[] =>
  Array.isArray(v) && v.every((b) => typeof b === "object" && b !== null && !Array.isArray(b) && typeof (b as CodeBlock).do === "string");

// ---- words on the blocks ---------------------------------------------------------------------------------------

/** A condition or value as a child reads it: "temperature < 18", "answer = 7". */
export const exprText = (v: number | string) =>
  String(v)
    .replace(/==/g, "=")
    .replace(/!=/g, "is not")
    .replace(/>=/g, "≥")
    .replace(/<=/g, "≤")
    .replace(/&&/g, "and")
    .replace(/\|\|/g, "or")
    .replace(/!(?=\w|\()/g, "not ")
    .replace(/'([^']*)'/g, "“$1”")
    .replace(/_/g, " ")
    .replace(/(\s)-(\s)/g, "$1−$2")
    .replace(/(^|\s|\()-(?=\d)/g, "$1−")
    .replace(/(\s)\*(\s)/g, "$1×$2");

/** What a program is given, in words: "temperature is 25, button pressed: yes". */
export const inputsText = (inputs: Env = {}) =>
  Object.entries(inputs)
    .map(([k, v]) => (typeof v === "boolean" ? `${exprText(k)}: ${v ? "yes" : "no"}` : `${exprText(k)} is ${typeof v === "number" ? exprText(v) : v}`))
    .join(", ");

const steps = (v: number | string | undefined) => (v === undefined ? 1 : v);

export function blockText(b: CodeBlock): string {
  switch (b.do) {
    case "when":
      return `when ${b.event}`;
    case "move":
      return `move ${exprText(steps(b.steps))}`;
    case "back":
      return `back ${exprText(steps(b.steps))}`;
    case "left":
      return "turn left";
    case "right":
      return "turn right";
    case "go":
      return `${b.dir}${steps(b.steps) === 1 ? "" : ` ${exprText(steps(b.steps))}`}`;
    case "say":
      return `say “${b.text.replace(/\{([^{}]+)\}/g, (_, e: string) => `[${exprText(e)}]`)}”`;
    case "act":
      return b.text;
    case "set":
      return `set ${exprText(b.var)} to ${exprText(b.to)}`;
    case "change":
      return `change ${exprText(b.var)} by ${exprText(b.by)}`;
    case "ask":
      return `ask “${b.text}” and keep it in ${exprText(b.var)}`;
    case "repeat":
      return `repeat ${exprText(b.times)} times`;
    case "until":
      return `repeat until ${exprText(b.cond)}`;
    case "if":
      return `if ${exprText(b.cond)}`;
  }
}

export const BLOCK_ICON: Record<CodeBlock["do"], string> = {
  when: "⚑", move: "⬆", back: "⬇", left: "↺", right: "↻", go: "", say: "💬", act: "✦", set: "▣", change: "▣", ask: "❓", repeat: "⟳", until: "⟳", if: "◆",
};
export const GO_ICON: Record<Dir, string> = { up: "⬆", right: "➡", down: "⬇", left: "⬅" };
export const blockIcon = (b: CodeBlock) => (b.do === "go" ? GO_ICON[b.dir] : BLOCK_ICON[b.do]);

/** One line of a program as it is drawn: a block, or the "else" of an if. */
export interface CodeRow {
  path: string; // "2", "2.0" (inside block 2), "2.e0" (in block 2's else)
  depth: number;
  block?: CodeBlock; // absent for an "else" row
}

export function codeRows(code: CodeBlock[], at = "", depth = 0): CodeRow[] {
  return code.flatMap((block, i) => {
    const path = `${at}${i}`;
    const rows: CodeRow[] = [{ path, depth, block }];
    if (block.do === "repeat" || block.do === "until") rows.push(...codeRows(block.body, `${path}.`, depth + 1));
    if (block.do === "if") {
      rows.push(...codeRows(block.then, `${path}.`, depth + 1));
      if (block.else) rows.push({ path: `${path}.e`, depth }, ...codeRows(block.else, `${path}.e`, depth + 1));
    }
    return rows;
  });
}

/** The whole program in words, for screen readers. */
export const programText = (code: CodeBlock[]): string =>
  code
    .map((b) => {
      const t = blockText(b);
      if (b.do === "repeat" || b.do === "until") return `${t}: ${programText(b.body)}, end repeat`;
      if (b.do === "if") return `${t}, then ${programText(b.then)}${b.else ? `, else ${programText(b.else)}` : ""}, end if`;
      return t;
    })
    .join(", then ");

export function worldText(w: World): string {
  const at = ([x, y]: Cell) => `column ${x + 1}, row ${y + 1}`;
  return [
    `a grid ${w.cols} across and ${w.rows} down`,
    `the robot starts at ${at(w.start)}, facing ${w.dir ?? "right"}`,
    ...(w.goal ? [`the flag is at ${at(w.goal)}`] : []),
    ...(w.stars?.length ? [`stars at ${w.stars.map(at).join("; ")}`] : []),
    ...(w.walls?.length ? [`walls at ${w.walls.map(at).join("; ")}`] : []),
  ].join(". ");
}
