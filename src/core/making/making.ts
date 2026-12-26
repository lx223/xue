// The tools children make things with: a keyboard, a camera, a film, a recording, a drawing, a website. Each has its own small engine beside this
// file. All of them are marked the same way: by the first goal that the finished work doesn't meet.
import { check, s, type Schema } from "../schema";
import { DRAW_GOAL, DRAW_TOOLS, DRAW_WORK, type DrawGoal, drawingIs, type DrawTool, type DrawWork } from "./drawing";
import { FILM_GOAL, FILM_WORK, type FilmGoal, filmIs, type FilmWork } from "./film";
import { PHOTO_GOAL, PHOTO_TOOLS, PHOTO_WORK, type PhotoGoal, photoIs, type PhotoTool, type PhotoWork, SCENE, type Scene } from "./photo";
import { SOUND_GOAL, SOUND_WORK, type SoundGoal, soundIs, type SoundWork } from "./sound";
import { TYPE_GOAL, TYPE_WORK, typed, type TypeGoal, type TypeWork } from "./typing";
import { SITE_GOAL, SITE_PROPS, SITE_WORK, type SiteGoal, siteIs, siteProblems, type SiteWork, type WebPicture } from "./website";
import { ICON_NAMES, type IconName } from "../content/icon-names";

export type MakerSpec =
  /** Type words on a keyboard. A real keyboard works too. */
  | { type: "typing"; start: TypeWork; goals: TypeGoal[] }
  /** Take a photo, or make one better. `tools`: what the child may use. */
  | ({ type: "photo-editor"; start: PhotoWork; goals: PhotoGoal[]; tools: PhotoTool[] } & Scene)
  /** Make a stop-motion film with a toy. */
  | { type: "stop-motion"; start: FilmWork; goals: FilmGoal[]; toy: IconName }
  /** Cut up a recording, and mix it with music. */
  | { type: "sound-editor"; start: SoundWork; goals: SoundGoal[] }
  /** Draw with shapes that can be moved, layered, painted and grouped. */
  | { type: "shape-drawing"; start: DrawWork; goals: DrawGoal[]; tools: DrawTool[] }
  /** Visit a website, and add links (their words come from `words`) and pictures. */
  | { type: "website"; start: SiteWork; goals: SiteGoal[]; address: string; words?: string[]; pictures?: WebPicture[] };
export type Made = TypeWork | PhotoWork | FilmWork | SoundWork | DrawWork | SiteWork;
export type MakerType = MakerSpec["type"];

interface Maker {
  work: Schema;
  goal: Schema;
  /** What else the widget needs, besides `start` and `goals`. */
  props: Record<string, Schema>;
  meets: (work: never, goal: never, spec: never) => boolean;
}
export const MAKERS: Record<MakerType, Maker> = {
  typing: { work: TYPE_WORK, goal: TYPE_GOAL, props: {}, meets: typed },
  "photo-editor": { work: PHOTO_WORK, goal: PHOTO_GOAL, props: { ...SCENE, tools: s.arr(s.str(PHOTO_TOOLS), 1) }, meets: photoIs },
  "stop-motion": { work: FILM_WORK, goal: FILM_GOAL, props: { toy: s.str(ICON_NAMES) }, meets: filmIs },
  "sound-editor": { work: SOUND_WORK, goal: SOUND_GOAL, props: {}, meets: soundIs },
  "shape-drawing": { work: DRAW_WORK, goal: DRAW_GOAL, props: { tools: s.arr(s.str(DRAW_TOOLS), 1) }, meets: drawingIs },
  website: { work: SITE_WORK, goal: SITE_GOAL, props: SITE_PROPS, meets: siteIs },
};

/** The first goal this work doesn't meet; `{}` when it isn't work of this kind at all. */
export function unmetGoal(spec: MakerSpec, work: unknown): { key?: string } | undefined {
  const { work: schema, meets } = MAKERS[spec.type];
  if (check(schema, work, "work").length) return {};
  return (spec.goals as { key?: string }[]).find((g) => !meets(work as never, g as never, spec as never));
}

/** What is wrong with a maker's answer, for the content check. */
export function madeProblems(spec: MakerSpec, answer: unknown): string[] {
  const bad = check(MAKERS[spec.type].work, answer, "answer");
  if (bad.length) return bad;
  const missing = unmetGoal(spec, answer);
  const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
  if (!unmetGoal(spec, spec.start)) out.push(`the start already meets every goal`);
  if (spec.type === "typing" && /[^a-zA-Z \n]/.test((answer as TypeWork).text)) out.push(`the keyboard has only letters, space and enter`);
  if (spec.type === "photo-editor") {
    const uses: Partial<Record<PhotoTool, keyof PhotoWork>> = { still: "still", close: "close", shutter: "taken", turn: "turn", crop: "cut", smaller: "small" };
    const now = answer as PhotoWork;
    for (const [tool, k] of Object.entries(uses)) if (JSON.stringify(now[k]) !== JSON.stringify(spec.start[k]) && !spec.tools.includes(tool as PhotoTool)) out.push(`the answer needs the tool "${tool}"`);
    if ((now.light ?? 0) !== (spec.start.light ?? 0) && !spec.tools.some((t) => t === "light" || t === "lamp")) out.push(`the answer needs the tool "light" or "lamp"`);
  }
  if (spec.type === "website") out.push(...siteProblems(spec.start, spec.words, spec.pictures), ...siteProblems(answer as SiteWork, spec.words, spec.pictures, spec.start));
  if (spec.type === "shape-drawing") {
    const known = new Set([...spec.start.shapes, ...(answer as DrawWork).shapes].map((x) => x.id));
    for (const { over, on, above, level, same, grouped, kept, right, colours } of spec.goals)
      for (const id of [over, on, above, level, same, grouped, kept, right && [right.shape], Object.keys(colours ?? {})].flat()) if (id && !known.has(id)) out.push(`there is no shape "${id}"`);
  }
  return out;
}
