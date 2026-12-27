// A conversation: listen to somebody, choose what to say or do next, and hear what they make of it. A reply that fits
// keeps the talk going. One that doesn't is answered too, and can be taken back.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

/** Something worth keeping from the talk, in one of the columns of the board. */
export interface Pin {
  on: number;
  text: string;
  picture?: IconName;
}
export interface Heard {
  /** Who says it, counted from 0. */
  who: number;
  text: string;
  picture?: IconName;
  pin?: Pin;
}
export interface Reply {
  text: string;
  picture?: IconName;
  /** What they say back, who says it (or else the last one who spoke), and how they look then. */
  back?: string;
  by?: number;
  face?: IconName;
  pin?: Pin;
}
export interface Turn {
  heard?: Heard[];
  /** What is going on, for what nobody says. */
  cue?: string;
  ask?: string;
  replies: Reply[];
  /** The replies that fit. */
  fits: string[];
  /** How many of them it takes, if not one. With `order` it takes them all, one after another. */
  need?: number;
  order?: boolean;
  /** These are things to do, so they aren't said. */
  does?: boolean;
}
export const TALK_PLACES = ["school", "home", "outside", "shop", "stage", "night"] as const;
export interface TalkProps {
  title?: string;
  place?: (typeof TALK_PLACES)[number];
  people: { picture: IconName; name: string }[];
  you?: IconName;
  board?: string[];
  turns: Turn[];
  /** Count how many times the talk went to and fro. */
  rally?: boolean;
  /** For questions: nobody answers. */
  quiet?: boolean;
}
export interface TalkWork {
  /** What was said or done in each turn. */
  said: string[][];
}
export interface TalkGoal {
  /** These turns went well, counted from 0. Without it, all of them. */
  turns?: number[];
  key?: string;
}

export const needOf = (t: Turn) => (t.order ? t.fits.length : (t.need ?? 1));
/** Enough has been said, right or wrong. */
export const isAnswered = (t: Turn, said: string[]) => said.length >= needOf(t);
export const fitsAll = (t: Turn, said: string[]) => isAnswered(t, said) && (t.order ? said.every((x, i) => x === t.fits[i]) : said.every((x) => t.fits.includes(x)));
/** Whether a reply fits now. For things to do in order, only the next one does. */
export const fitsNow = (t: Turn, said: string[], reply: string) => (t.order ? t.fits[said.length] === reply : t.fits.includes(reply));
/** What has been said once a reply is picked in a question, where it can be changed. */
export function pickIn(t: Turn, said: string[], reply: string): string[] {
  if (needOf(t) === 1) return [reply];
  const i = said.indexOf(reply);
  if (i >= 0) return t.order ? said.slice(0, i) : said.filter((x) => x !== reply);
  return isAnswered(t, said) ? said : [...said, reply];
}
export const talkIs = (work: TalkWork, g: TalkGoal, { turns }: TalkProps) => (g.turns ?? turns.map((_, i) => i)).every((i) => fitsAll(turns[i], work.said[i] ?? []));

export function talkProblems(spec: TalkProps & { start: TalkWork; goals: TalkGoal[] }, answer: TalkWork): string[] {
  const out: string[] = [];
  const { people, board = [], quiet } = spec;
  for (const [i, t] of spec.turns.entries()) {
    const at = `turn ${i + 1}`;
    const all = t.replies.map((r) => r.text);
    if (new Set(all).size < all.length) out.push(`${at} has the same reply twice`);
    for (const f of t.fits) if (!all.includes(f)) out.push(`${at}: "${f}" can't be chosen`);
    if (needOf(t) > t.fits.length) out.push(`${at} needs more replies than fit`);
    if (!t.order && all.length <= t.fits.length && needOf(t) >= all.length) out.push(`${at}: there is nothing to choose`);
    if (!quiet) for (const r of t.replies) if (!r.back && (t.order || !t.fits.includes(r.text)) && !(t.order && t.fits[0] === r.text)) out.push(`${at}: say what happens after "${r.text}"`);
    for (const w of [...(t.heard ?? []).map((h) => h.who), ...t.replies.flatMap((r) => r.by ?? [])]) if (!people[w]) out.push(`${at}: there is no person ${w}`);
    for (const p of [...(t.heard ?? []), ...t.replies].flatMap((x) => x.pin ?? [])) if (board[p.on] === undefined) out.push(`${at}: there is no column ${p.on}`);
  }
  for (const w of [spec.start, answer]) if (w.said.length !== spec.turns.length) out.push("there has to be a list, or [], for each turn");
  for (const i of spec.goals.flatMap((g) => g.turns ?? [])) if (i >= spec.turns.length) out.push(`there is no turn ${i}`);
  return out;
}

const PICTURE = s.str(ICON_NAMES);
const PIN = s.obj({ on: s.int(0, 2), text: s.text(), picture: s.opt(PICTURE) });
export const TALK_WORK = s.obj({ said: s.arr(s.arr(s.text(), 0, 6), 1, 6) });
export const TALK_GOAL = s.obj({ turns: s.opt(s.arr(s.int(0, 5), 1, 6)), key: s.opt(s.text()) });
export const TALK_PROPS = {
  title: s.opt(s.text()),
  place: s.opt(s.str(TALK_PLACES)),
  people: s.arr(s.obj({ picture: PICTURE, name: s.text() }), 1, 3),
  you: s.opt(PICTURE),
  board: s.opt(s.arr(s.text(), 1, 3)),
  turns: s.arr(
    s.obj({
      heard: s.opt(s.arr(s.obj({ who: s.int(0, 2), text: s.text(), picture: s.opt(PICTURE), pin: s.opt(PIN) }), 1, 4)),
      cue: s.opt(s.text()),
      ask: s.opt(s.text()),
      replies: s.arr(s.obj({ text: s.text(), picture: s.opt(PICTURE), back: s.opt(s.text()), by: s.opt(s.int(0, 2)), face: s.opt(PICTURE), pin: s.opt(PIN) }), 2, 6),
      fits: s.arr(s.text(), 1, 6),
      need: s.opt(s.int(1, 5)),
      order: s.opt(s.bool()),
      does: s.opt(s.bool()),
    }),
    1,
    6,
  ),
  rally: s.opt(s.bool()),
  quiet: s.opt(s.bool()),
};
