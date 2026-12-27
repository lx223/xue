// Acting a line out: choose what to say, how loud, how fast and in what mood, hear it said like that, and see what the
// listeners make of it. For performing a poem or a play, telling a story again, and talking with somebody.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

export const VOICES = {
  volume: ["whisper", "normal", "loud"],
  pace: ["slowly", "steadily", "quickly"],
  pause: ["straight on", "stop first"],
} as const;
export const MOODS = {
  happy: "grinning-face",
  sad: "crying-face",
  scared: "fearful-face",
  cross: "angry-face",
  proud: "crown",
  amazed: "astonished-face",
  calm: "relieved-face",
  worried: "worried-face",
  sleepy: "sleeping-face",
  puzzled: "confused-face",
  bored: "yawning-face",
  kind: "red-heart",
  curious: "thinking-face",
  spooky: "ghost",
  freezing: "cold-face",
} as const satisfies Record<string, IconName>;
export type Mood = keyof typeof MOODS;
/** What can be chosen for a line, in the order it is asked and judged. */
export const DIALS = ["words", "pause", "volume", "pace", "mood"] as const;
export type Dial = (typeof DIALS)[number];
export const PLACES = ["stage", "school", "home", "outside", "forest", "night"] as const;

export interface Moment {
  /** Who is speaking. */
  who: IconName;
  name?: string;
  /** The line, unless the child chooses the words. */
  line?: string;
  words?: string[];
  /** What the script says about it: a stage direction, or what is going on. */
  cue?: string;
  /** What somebody says to them first. */
  asks?: { who: IconName; text: string };
  /** What works here. Only these can be chosen; several choices can be right. */
  want: Partial<Record<Dial, string[]>>;
  /** What happens when it's right, and how the listeners look then. */
  yes?: string;
  feel?: IconName;
  /** What happens with a choice that doesn't work. Voices have a line of their own, words need one. */
  no?: Record<string, string>;
  /** A picture that joins the scene once the line is right. */
  prop?: IconName;
}
export interface StageProps {
  title?: string;
  place?: (typeof PLACES)[number];
  listeners?: IconName[];
  moods?: Mood[];
  moments: Moment[];
  /** For questions: nobody reacts. */
  quiet?: boolean;
}
export type Said = Partial<Record<Dial, string>>;
export interface StageWork {
  /** What has been chosen for each line. */
  said: Said[];
}
export interface StageGoal {
  /** These lines work, counted from 0. Without it, all of them. */
  right?: number[];
  key?: string;
}

export const dialsOf = (m: Moment) => DIALS.filter((d) => m.want[d]);
export const choicesOf = ({ moods }: StageProps, m: Moment, dial: Dial): readonly string[] => (dial === "words" ? (m.words ?? []) : dial === "mood" ? (moods ?? []) : VOICES[dial]);
/** The first thing that doesn't work about how a line was said. */
export const offKey = (m: Moment, said: Said): Dial | undefined => dialsOf(m).find((d) => !m.want[d]!.includes(said[d] ?? ""));
/** Whether everything has been chosen, so that the line can be said. */
export const canSay = (m: Moment, said: Said) => dialsOf(m).every((d) => said[d]);

const VOICE_NO: Record<string, string> = {
  "whisper|normal": "That was louder than a whisper.",
  "whisper|loud": "Much too loud! It has gone all wrong.",
  "normal|whisper": "They can't quite hear that.",
  "normal|loud": "Ooh, that's a bit loud!",
  "loud|whisper": "Nobody at the back heard that.",
  "loud|normal": "It needs to be bigger than that.",
  "slowly|steadily": "That went by too soon. Give it more time.",
  "slowly|quickly": "Whoosh! It went by too fast.",
  "steadily|slowly": "That's rather slow. They're looking at the clock.",
  "steadily|quickly": "Too fast to follow!",
  "quickly|slowly": "It's too sleepy for this bit.",
  "quickly|steadily": "It needs more hurry in it.",
  "straight on|stop first": "Everyone thinks that you've forgotten your words.",
  "stop first|straight on": "It came so soon that they missed it.",
};
/** What the listeners make of a line. */
export function reactionTo(m: Moment, said: Said): string {
  const off = offKey(m, said);
  if (!off) return m.yes ?? "That works!";
  const chose = said[off] ?? "";
  return m.no?.[chose] ?? VOICE_NO[`${m.want[off]![0]}|${chose}`] ?? `Hmm. Would they sound ${chose} here?`;
}
export const isSaidRight = (m: Moment, said: Said | undefined) => !!said && !offKey(m, said);
export function stageIs(work: StageWork, g: StageGoal, { moments }: StageProps): boolean {
  return (g.right ?? moments.map((_, i) => i)).every((i) => isSaidRight(moments[i], work.said[i]));
}
export function stageProblems(spec: StageProps & { start: StageWork; goals: StageGoal[] }, answer: StageWork): string[] {
  const out: string[] = [];
  for (const [i, m] of spec.moments.entries()) {
    const at = `line ${i + 1}`;
    if (!dialsOf(m).length) out.push(`${at} has nothing to choose`);
    if (!!m.line === !!m.words) out.push(`${at} needs a line or words to choose from, and not both`);
    if (!!m.words !== !!m.want.words) out.push(`${at}: words to choose from need the right ones, and the other way round`);
    for (const d of dialsOf(m)) {
      const all = choicesOf(spec, m, d);
      for (const w of m.want[d]!) if (!all.includes(w)) out.push(`${at}: "${w}" can't be chosen`);
      if (all.length <= m.want[d]!.length) out.push(`${at}: every ${d} is right`);
    }
    if (!spec.quiet) for (const w of m.words ?? []) if (!m.want.words?.includes(w) && !m.no?.[w]) out.push(`${at}: say what happens after "${w}"`);
    const any = dialsOf(m).flatMap((d) => choicesOf(spec, m, d));
    if (new Set(any).size < any.length) out.push(`${at} has the same choice twice`);
    for (const k of Object.keys(m.no ?? {})) if (!any.includes(k)) out.push(`${at}: "${k}" can't be chosen`);
  }
  for (const w of [spec.start, answer]) if (w.said.length !== spec.moments.length) out.push("there has to be a choice, or {}, for each line");
  for (const i of spec.goals.flatMap((g) => g.right ?? [])) if (i >= spec.moments.length) out.push(`there is no line ${i}`);
  return out;
}

const PICTURE = s.str(ICON_NAMES);
const WANT = s.obj({ words: s.opt(s.arr(s.text(), 1, 3)), pause: s.opt(s.arr(s.str(VOICES.pause), 1, 1)), volume: s.opt(s.arr(s.str(VOICES.volume), 1, 2)), pace: s.opt(s.arr(s.str(VOICES.pace), 1, 2)), mood: s.opt(s.arr(s.text(), 1, 3)) });
export const STAGE_WORK = s.obj({ said: s.arr(s.obj({ words: s.opt(s.text()), pause: s.opt(s.text()), volume: s.opt(s.text()), pace: s.opt(s.text()), mood: s.opt(s.text()) }), 1, 6) });
export const STAGE_GOAL = s.obj({ right: s.opt(s.arr(s.int(0, 5), 1, 6)), key: s.opt(s.text()) });
export const STAGE_PROPS = {
  title: s.opt(s.text()),
  place: s.opt(s.str(PLACES)),
  listeners: s.opt(s.arr(PICTURE, 1, 5)),
  moods: s.opt(s.arr(s.str(Object.keys(MOODS) as Mood[]), 2, 4)),
  moments: s.arr(
    s.obj({
      who: PICTURE,
      name: s.opt(s.text()),
      line: s.opt(s.text()),
      words: s.opt(s.arr(s.text(), 2, 4)),
      cue: s.opt(s.text()),
      asks: s.opt(s.obj({ who: PICTURE, text: s.text() })),
      want: WANT,
      yes: s.opt(s.text()),
      feel: s.opt(PICTURE),
      no: s.opt(s.record(s.text())),
      prop: s.opt(PICTURE),
    }),
    1,
    6,
  ),
  quiet: s.opt(s.bool()),
};
