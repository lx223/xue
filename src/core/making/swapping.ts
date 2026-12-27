// Being the editor: a piece of writing in which some words can be swapped for others, or taken out. A child changes the
// writing one word at a time, and hears and sees what that does to it.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";
import { SCENE_PROPS, sceneProblems, type SceneProps } from "./scenes";

/** Plain writing, or the words a child can choose from in that place. `""` takes the words out. */
export type SwapPart = string | string[];
/** The words now in each place that can be changed, in order. */
export interface SwapWork {
  picked: string[];
}
/** Some places, by number from 0, and the words that may be in each of them. */
export type Places = { place: number; words: string[] }[];
/** What the writing means while these words are in it. `size` draws the pictures small or big. */
export interface SwapMeaning {
  when: Places;
  pictures: IconName[];
  size?: "small" | "big";
  says: string;
}
/** One thing the writing must be. `are`: the right words are in these places. `changed`: so many places have new words, any words. `atMost`: it has no more words than this. */
export interface SwapGoal {
  are?: Places;
  changed?: number;
  atMost?: number;
  key?: string;
}
export interface SwapProps {
  parts: SwapPart[];
  means?: SwapMeaning[];
  /** A stage above the writing that plays what it says. The pictures of `means` aren't shown then, only its words. */
  scene?: SceneProps;
}

const PLACES = s.arr(s.obj({ place: s.int(0, 11), words: s.arr(s.str(), 1) }), 1);
export const SWAP_WORK = s.obj({ picked: s.arr(s.str(), 1, 12) });
export const SWAP_GOAL = s.obj({ are: s.opt(PLACES), changed: s.opt(s.int(1, 12)), atMost: s.opt(s.int(1, 80)), key: s.opt(s.text()) });

export const choicesIn = (parts: SwapPart[]) => parts.filter((p) => typeof p !== "string");
/** The writing as it stands. Words that were taken out leave no gap behind. */
export function swapText(parts: SwapPart[], { picked }: SwapWork): string {
  let n = 0;
  return parts
    .map((p) => (typeof p === "string" ? p : picked[n++]))
    .join("")
    .replace(/\s+/g, " ")
    .replace(/ (?=[.,?!;:])/g, "")
    .trim();
}
export const countWords = (text: string) => text.split(" ").filter((w) => /[a-z0-9]/i.test(w)).length;
export const fits = ({ picked }: SwapWork, places: Places) => places.every(({ place, words }) => words.includes(picked[place]));

export function swapIs(work: SwapWork, g: SwapGoal, spec: SwapProps & { start: SwapWork }): boolean {
  if (g.are && !fits(work, g.are)) return false;
  if (g.changed && work.picked.filter((w, i) => w !== spec.start.picked[i]).length < g.changed) return false;
  return !g.atMost || countWords(swapText(spec.parts, work)) <= g.atMost;
}

/** What is wrong with the places a lesson names. */
export function swapProblems({ parts, means, scene, start, goals }: SwapProps & { start: SwapWork; goals: SwapGoal[] }, answer: SwapWork): string[] {
  const choices = choicesIn(parts);
  const out: string[] = [];
  for (const [i, words] of choices.entries()) if (new Set(words).size < Math.max(2, words.length)) out.push(`place ${i} needs two or more different choices`);
  for (const [name, { picked }] of Object.entries({ start, answer })) {
    if (picked.length !== choices.length) out.push(`the ${name} has ${picked.length} words for ${choices.length} places`);
    for (const [i, w] of picked.entries()) if (choices[i] && !choices[i].includes(w)) out.push(`the ${name} has "${w}" in place ${i}, which isn't a choice there`);
  }
  for (const { place, words } of [...goals.map((g) => g.are ?? []), ...(means ?? []).map((m) => m.when)].flat())
    for (const w of words) if (!choices[place]?.includes(w)) out.push(`"${w}" isn't a choice in place ${place}`);
  if (scene) out.push(...sceneProblems(scene, choices));
  return out;
}
export const SWAP_PROPS = {
  parts: s.arr(s.union(s.str(), s.arr(s.str(), 2, 5)), 1, 25),
  means: s.opt(s.arr(s.obj({ when: PLACES, pictures: s.arr(s.str(ICON_NAMES), 1, 5), size: s.opt(s.str(["small", "big"])), says: s.text() }), 1, 8)),
  scene: s.opt(SCENE_PROPS),
};
