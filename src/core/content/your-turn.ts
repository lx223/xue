// What an episode your-turn is graded against. A your-turn's `answer` is the value it asks for — for
// base-10-build, the target (tests/content.test.ts keeps them equal). With the widget's `answer: "blocks"`, the
// child's exact blocks are graded instead (exchanges in episodes, round 8): the your-turn's `blocks`, or by default
// the target in its standard form (63 → 6 tens 3 ones; with a hundreds column, 125 → 1 hundred 2 tens 5 ones).
import { normaliseWidget } from "./schemas";
import type { Answer, YourTurn } from "./types";

export interface Blocks {
  hundreds?: number;
  tens: number;
  ones: number;
}

/** 63 → {tens: 6, ones: 3}; with hundreds, 125 → {hundreds: 1, tens: 2, ones: 5}. */
export function standardBlocks(n: number, hundreds: boolean): Blocks {
  return hundreds ? { hundreds: Math.floor(n / 100), tens: Math.floor(n / 10) % 10, ones: n % 10 } : { tens: Math.floor(n / 10), ones: n % 10 };
}

type B10 = { type: string; answer?: string; target?: number; hundreds?: boolean };

/** True when this your-turn grades exact blocks (base-10-build with `answer: "blocks"`, answer = the target). */
export function gradesBlocks(yt: YourTurn): boolean {
  const w = normaliseWidget(yt.widget) as B10;
  return w.type === "base-10-build" && w.answer === "blocks" && typeof yt.answer === "number";
}

/** The answer a response is compared with. */
export function expectedAnswer(yt: YourTurn): Answer {
  if (!gradesBlocks(yt)) return yt.answer;
  const w = normaliseWidget(yt.widget) as B10;
  const n = yt.answer as number;
  return (yt.blocks ?? standardBlocks(n, w.hundreds ?? n >= 100)) as unknown as Answer;
}

/** Problems with a your-turn's `blocks`. */
export function blocksProblems(yt: YourTurn): string[] {
  if (yt.blocks === undefined) return [];
  if (!gradesBlocks(yt)) return [`blocks only applies to base-10-build with answer: "blocks"`];
  const b = yt.blocks;
  const ok = (x: unknown) => typeof x === "number" && Number.isInteger(x) && x >= 0;
  if (!ok(b.tens) || !ok(b.ones) || (b.hundreds !== undefined && !ok(b.hundreds))) return [`blocks must be {hundreds?, tens, ones}, whole numbers`];
  const v = (b.hundreds ?? 0) * 100 + b.tens * 10 + b.ones;
  return v === yt.answer ? [] : [`blocks make ${v}, not the answer ${String(yt.answer)}`];
}
