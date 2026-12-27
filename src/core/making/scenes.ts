// The little theatre: a sentence that plays itself. Each word a child can swap changes something on the stage: who is there,
// how many, how big, what they do, how fast, where they are, and whether it has happened yet.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s, type Schema } from "../schema";

export const SIZES = ["tiny", "small", "big", "huge"] as const;
/** What the one on the left does. In `hit`, `chase` and `hug` it does it to the other one. */
export const ACTS = ["still", "walk", "run", "jump", "fly", "roll", "shake", "sleep", "hit", "chase", "hug"] as const;
/** Where the first one is, seen from the other. */
export const WHERES = ["on", "under", "above", "behind", "front", "beside", "in", "between", "through", "over"] as const;
export const SKIES = ["day", "night", "rain", "snow", "sea", "room"] as const;
export const WHENS = ["past", "now", "next"] as const;
/** A thing on a line of time that goes from 0 to 10. Now is at 5. */
export interface Moment {
  icon: IconName;
  at: number;
  until?: number;
}
export interface Scene {
  who?: IconName;
  many?: number;
  size?: (typeof SIZES)[number];
  /** Small pictures next to them: how they feel, or what they have. */
  with?: IconName[];
  to?: IconName;
  toMany?: number;
  toSize?: (typeof SIZES)[number];
  act?: (typeof ACTS)[number];
  pace?: "slow" | "fast";
  where?: (typeof WHERES)[number];
  sky?: (typeof SKIES)[number];
  /** Past: it is an old photo. Next: they are only thinking of it. */
  when?: (typeof WHENS)[number];
  time?: Moment[];
  says?: string;
}
/** The stage at the start, and what each word changes, for each place in the writing. */
export interface SceneProps {
  base: Scene;
  does: Record<string, Scene>[];
}

/** The stage while these words are in the sentence. Later places win. */
export const sceneOf = ({ base, does }: SceneProps, picked: string[]): Scene => Object.assign({}, base, ...picked.map((word, i) => does[i]?.[word]));

export function sceneProblems({ base, does }: SceneProps, choices: string[][]): string[] {
  const out: string[] = [];
  if (does.length > choices.length) out.push(`the scene has ${does.length} places, and the writing has ${choices.length}`);
  for (const [i, words] of does.entries()) for (const w of Object.keys(words)) if (choices[i] && !choices[i].includes(w)) out.push(`the scene has "${w}" in place ${i}, which isn't a choice there`);
  const all = [base, ...does.flatMap((d) => Object.values(d))];
  if (!all.some((x) => x.who || x.time)) out.push("there is nobody on the stage");
  if (all.some((x) => x.where) && !all.some((x) => x.to)) out.push("the scene says where, but not where from: it needs a `to`");
  for (const { at, until } of all.flatMap((x) => x.time ?? [])) if (until !== undefined && until <= at) out.push("a moment ends before it begins");
  return out;
}

const ICON = s.str(ICON_NAMES);
const SCENE: Schema = s.obj({
  who: s.opt(ICON),
  many: s.opt(s.int(1, 6)),
  size: s.opt(s.str(SIZES)),
  with: s.opt(s.arr(ICON, 0, 3)),
  to: s.opt(ICON),
  toMany: s.opt(s.int(1, 6)),
  toSize: s.opt(s.str(SIZES)),
  act: s.opt(s.str(ACTS)),
  pace: s.opt(s.str(["slow", "fast"])),
  where: s.opt(s.str(WHERES)),
  sky: s.opt(s.str(SKIES)),
  when: s.opt(s.str(WHENS)),
  time: s.opt(s.arr(s.obj({ icon: ICON, at: s.int(0, 10), until: s.opt(s.int(1, 10)) }), 1, 3)),
  says: s.opt(s.text()),
});
export const SCENE_PROPS = s.obj({ base: SCENE, does: s.arr(s.record(SCENE), 0, 12) });
