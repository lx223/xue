// Checks block programs and robot worlds when packs load: known blocks only, expressions that parse, and a world
// whose robot, flag, stars and walls are on the grid and don't share a square.
import { check, s, type Schema } from "../schema";
import { parse } from "../items/expr";
import type { Cell, CodeBlock, World } from "./program";

const expr = s.custom("an expression", (v, p) => {
  if (typeof v !== "string" || !v.trim()) return [`${p}: expected an expression`];
  try {
    parse(v);
    return [];
  } catch (e) {
    return [`${p}: ${(e as Error).message}`];
  }
});
const amount = s.union(s.num({ min: 0 }), expr);
const anyValue = s.union(s.num(), expr);
const varName = s.custom("a variable name (letters, digits, _)", (v, p) => (typeof v === "string" && /^[A-Za-z][A-Za-z0-9_]*$/.test(v) ? [] : [`${p}: not a variable name: ${JSON.stringify(v)}`]));

const body: Schema = s.custom("a list of blocks", (v, p) => check(PROGRAM_SCHEMA, v, p));
const DIR = s.str(["up", "right", "down", "left"]);

export const BLOCK_SCHEMA = s.tagged("do", {
  when: s.obj({ do: s.lit("when"), event: s.text() }),
  move: s.obj({ do: s.lit("move"), steps: s.opt(amount) }),
  back: s.obj({ do: s.lit("back"), steps: s.opt(amount) }),
  left: s.obj({ do: s.lit("left") }),
  right: s.obj({ do: s.lit("right") }),
  go: s.obj({ do: s.lit("go"), dir: DIR, steps: s.opt(amount) }),
  say: s.obj({ do: s.lit("say"), text: s.text() }),
  act: s.obj({ do: s.lit("act"), text: s.text() }),
  set: s.obj({ do: s.lit("set"), var: varName, to: anyValue }),
  change: s.obj({ do: s.lit("change"), var: varName, by: anyValue }),
  ask: s.obj({ do: s.lit("ask"), text: s.text(), var: varName }),
  repeat: s.obj({ do: s.lit("repeat"), times: amount, body }),
  until: s.obj({ do: s.lit("until"), cond: expr, body }),
  if: s.obj({ do: s.lit("if"), cond: expr, then: body, else: s.opt(body) }),
} satisfies Record<CodeBlock["do"], Schema>);

export const PROGRAM_SCHEMA = s.arr(BLOCK_SCHEMA, 0, 24);

const cell = s.tuple(s.int(0, 11), s.int(0, 11));
const WORLD_SHAPE = s.obj({
  cols: s.int(1, 12),
  rows: s.int(1, 12),
  start: cell,
  dir: s.opt(DIR),
  goal: s.opt(cell),
  walls: s.opt(s.arr(cell, 0, 40)),
  stars: s.opt(s.arr(cell, 0, 12)),
  pen: s.opt(s.bool()),
});
export const WORLD_SCHEMA = s.custom("a robot world {cols, rows, start, …}", (v, p) => {
  const out = check(WORLD_SHAPE, v, p);
  if (out.length) return out;
  const w = v as World;
  const named: [string, Cell][] = [["start", w.start], ...(w.goal ? [["goal", w.goal] as [string, Cell]] : [])];
  for (const [k, xs] of [["walls", w.walls], ["stars", w.stars]] as const) for (const c of xs ?? []) named.push([k, c]);
  for (const [k, c] of named) if (c[0] >= w.cols || c[1] >= w.rows) out.push(`${p}.${k}: [${c}] is off the ${w.cols} × ${w.rows} grid`);
  const taken = new Map<string, string>();
  for (const [k, c] of named) {
    const at = c.join(",");
    if (taken.has(at)) out.push(`${p}.${k}: [${c}] is already the square of ${taken.get(at)}`);
    taken.set(at, k);
  }
  return out;
});

export const INPUTS_SCHEMA = s.record(s.union(s.num(), s.str(), s.bool()));
export const ANSWERS_SCHEMA = s.arr(s.union(s.num(), s.str()), 0, 10);
export const BLOCK_NAMES = ["when", "move", "back", "left", "right", "go", "say", "act", "set", "change", "ask", "repeat", "until", "if"] as const;
