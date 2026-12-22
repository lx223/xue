// Editing a block program by tapping (code-build). Every function returns a new program; none changes its input.
// A list of blocks is named by the path in front of its blocks: "" the program, "1." inside block 1, "1.e" its else.
import type { CodeBlock } from "./program";

export interface Slot {
  list: string;
  index: number;
}

/** "1.0" → {list: "1.", index: 0}; "1.e2" → {list: "1.e", index: 2}. */
export function slotOf(path: string): Slot {
  const m = /^(.*?)(\d+)$/.exec(path)!;
  return { list: m[1], index: Number(m[2]) };
}
export const slotAfter = (path: string): Slot => {
  const s = slotOf(path);
  return { list: s.list, index: s.index + 1 };
};

/** The program with one of its lists replaced by `f(list)`. */
function edit(code: CodeBlock[], list: string, f: (xs: CodeBlock[]) => CodeBlock[]): CodeBlock[] {
  if (list === "") return f(code);
  const m = /^(\d+)\.(e?)(.*)$/.exec(list)!;
  const [, i, inElse, rest] = m;
  return code.map((b, k) => {
    if (k !== Number(i)) return b;
    if (b.do === "repeat" || b.do === "until") return { ...b, body: edit(b.body, rest, f) };
    if (b.do === "if") return inElse ? { ...b, else: edit(b.else ?? [], rest, f) } : { ...b, then: edit(b.then, rest, f) };
    return b;
  });
}

/** Adds a block and says where the next one goes: inside it when it holds blocks, else just after it. */
export function insertAt(code: CodeBlock[], slot: Slot, block: CodeBlock): { code: CodeBlock[]; slot: Slot } {
  const next = edit(code, slot.list, (xs) => [...xs.slice(0, slot.index), block, ...xs.slice(slot.index)]);
  const empty = ((block.do === "repeat" || block.do === "until") && !block.body.length) || (block.do === "if" && !block.then.length);
  return { code: next, slot: empty ? { list: `${slot.list}${slot.index}.`, index: 0 } : { list: slot.list, index: slot.index + 1 } };
}

export function removeAt(code: CodeBlock[], path: string): { code: CodeBlock[]; slot: Slot } {
  const slot = slotOf(path);
  return { code: edit(code, slot.list, (xs) => xs.filter((_, i) => i !== slot.index)), slot };
}

/** Swaps a block with its neighbour in the same list. Undefined at the end of the list. */
export function moveBlock(code: CodeBlock[], path: string, by: -1 | 1): { code: CodeBlock[]; path: string } | undefined {
  const { list, index } = slotOf(path);
  const to = index + by;
  let ok = false;
  const next = edit(code, list, (xs) => {
    if (to < 0 || to >= xs.length) return xs;
    ok = true;
    const out = [...xs];
    [out[index], out[to]] = [out[to], out[index]];
    return out;
  });
  return ok ? { code: next, path: `${list}${to}` } : undefined;
}

const NUMBER = { move: "steps", back: "steps", go: "steps", repeat: "times", change: "by", set: "to" } as const;

/** Changes a block's number by one (1 to 12; `set` from 0). Undefined when it has none to change that way. */
export function bump(code: CodeBlock[], path: string, by: -1 | 1): CodeBlock[] | undefined {
  const { list, index } = slotOf(path);
  let ok = false;
  const next = edit(code, list, (xs) =>
    xs.map((b, i) => {
      if (i !== index || !(b.do in NUMBER)) return b;
      const key = NUMBER[b.do as keyof typeof NUMBER];
      const now = (b as unknown as Record<string, unknown>)[key] ?? 1;
      if (typeof now !== "number") return b;
      const to = now + by;
      if (to < (b.do === "set" ? 0 : 1) || to > 12) return b;
      ok = true;
      return { ...b, [key]: to } as CodeBlock;
    }),
  );
  return ok ? next : undefined;
}
