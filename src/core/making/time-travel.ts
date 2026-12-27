// The time machine: go on or go back through a day, a week, a year or the seasons, and stop where Pip asks. What is out of the
// window is what is so at that time, so a wrong stop shows the child when they are.
import type { IconName } from "../content/icon-names";
import { s } from "../schema";

export interface Moment {
  /** What this time is called. A day has none of its own: see `clockWords`. */
  name: string;
  /** What is going on, for Pip to say. */
  news: string;
  icon: IconName;
}
const m = (name: string, news: string, icon: IconName): Moment => ({ name, news, icon });
/** Pip's week. */
export const DAYS = [
  m("Monday", "Pip goes swimming.", "person-swimming"),
  m("Tuesday", "Pip paints a picture.", "artist-palette"),
  m("Wednesday", "Pip plays football.", "soccer-ball"),
  m("Thursday", "Pip goes to the library.", "books"),
  m("Friday", "Pip plays the drums.", "drum"),
  m("Saturday", "It's the weekend! Pip goes to the park.", "playground-slide"),
  m("Sunday", "It's the weekend! Pip makes pancakes.", "pancakes"),
];
export const SEASONS = [
  m("spring", "New leaves and flowers are growing.", "tulip"),
  m("summer", "It's warm, and the days are long.", "sun-with-face"),
  m("autumn", "The leaves are dropping.", "fallen-leaf"),
  m("winter", "It's cold, and the tree is bare.", "snowflake"),
];
export const MONTHS = [
  m("January", "A new year starts!", "snowman"),
  m("February", "It's still winter.", "gloves"),
  m("March", "Spring is starting.", "tulip"),
  m("April", "Sun and showers!", "umbrella-with-rain-drops"),
  m("May", "The flowers are out.", "butterfly"),
  m("June", "Summer is starting.", "strawberry"),
  m("July", "The summer holidays are coming!", "ice-cream"),
  m("August", "It's the summer holidays!", "beach-with-umbrella"),
  m("September", "It's back to school.", "backpack"),
  m("October", "The leaves are dropping.", "fallen-leaf"),
  m("November", "It gets dark early.", "scarf"),
  m("December", "The last month of the year!", "christmas-tree"),
];
/** The season of a month in the UK, by its number in SEASONS. */
export const seasonOf = (month: number) => Math.floor(((month + 10) % 12) / 3);
/** Pip's day: from this minute, this is what happens. */
const PIPS_DAY: [from: number, news: string, icon: IconName][] = [
  [0, "It's dark, and everybody's asleep.", "person-in-bed"],
  [390, "It's breakfast time.", "bowl-with-spoon"],
  [510, "It's morning, at school.", "school"],
  [720, "It's lunch time.", "sandwich"],
  [810, "It's the afternoon, at school.", "school"],
  [900, "School is over. Time to play!", "playground-slide"],
  [1020, "It's tea time.", "spaghetti"],
  [1080, "It's bath time.", "bathtub"],
  [1140, "It's time for a story in bed.", "open-book"],
  [1200, "It's dark, and everybody's asleep.", "person-in-bed"],
];
export const A_DAY = 1440;
export const TRIPS = { day: A_DAY, week: 7, year: 12, seasons: 4 } as const;
export type TripName = keyof typeof TRIPS;
const LISTS: Record<Exclude<TripName, "day">, Moment[]> = { week: DAYS, year: MONTHS, seasons: SEASONS };

/** What the machine shows: a clock with hands, a digital clock, one with a.m. or p.m., and a 24-hour clock. */
export const CLOCKS = ["face", "digital", "ampm", "24"] as const;
export type ClockPart = (typeof CLOCKS)[number];
const two = (n: number) => String(n).padStart(2, "0");
export function digits(at: number, part: ClockPart = "digital"): string {
  const [h, min] = [Math.floor(at / 60), at % 60];
  return part === "24" ? `${two(h)}:${two(min)}` : `${h % 12 || 12}:${two(min)}${part === "ampm" ? (h < 12 ? " a.m." : " p.m.") : ""}`;
}
/** The time as Pip says it, in the words of the clocks that are shown. */
export function clockWords(at: number, clocks: ClockPart[] = ["face"]): string {
  if (clocks.includes("ampm")) return digits(at, "ampm");
  if (clocks.includes("24")) return digits(at, "24");
  const [h, min] = [Math.floor(at / 60) % 12 || 12, at % 60];
  const next = (h % 12) + 1;
  return min === 0 ? `${h} o'clock` : min === 15 ? `quarter past ${h}` : min === 30 ? `half past ${h}` : min === 45 ? `quarter to ${next}` : digits(at);
}

export interface TimeStop {
  /** Where to go, as Pip says it: "Go to half past 3." */
  say: string;
  at: number;
  /** Anywhere from `at` up to here will do. */
  to?: number;
}
export interface TimeProps {
  trip: TripName;
  /** A day: how many minutes the small step is. The big one is always an hour. */
  step?: number;
  clocks?: ClockPart[];
  /** The names are hidden on the way: they show once the machine stops. What is out of the window never is. */
  foggy?: boolean;
  stops: TimeStop[];
}
export interface TimeWork {
  at: number;
  /** Everywhere the machine was stopped. */
  did: number[];
}
export interface TimeGoal {
  /** This many stops are found; `true` for all of them. */
  done: true | number;
  key?: string;
}
export const go = (trip: TripName, at: number, by: number) => (((at + by) % TRIPS[trip]) + TRIPS[trip]) % TRIPS[trip];
export function momentAt({ trip, clocks }: TimeProps, at: number): Moment {
  if (trip !== "day") return LISTS[trip][at];
  const [, news, icon] = PIPS_DAY.filter(([from]) => at >= from).at(-1)!;
  return { name: clockWords(at, clocks), news, icon };
}
const isIt = (stop: TimeStop, at: number) => at >= stop.at && at <= (stop.to ?? stop.at);
export function timeNow(spec: TimeProps, { did }: TimeWork): { turn: number; ok?: boolean; last?: number; note: string } {
  let turn = 0;
  let ok: boolean | undefined;
  let before: number | undefined;
  let found: number | undefined;
  for (const at of did) {
    ok = turn < spec.stops.length && isIt(spec.stops[turn], at);
    if (!ok) continue;
    turn++;
    [before, found] = [found, at];
  }
  const last = did.at(-1);
  if (last === undefined) return { turn, note: "" };
  const { name, news } = momentAt(spec, last);
  const end = (line: string) => (line.endsWith(".") ? line : `${line}.`); // "7 a.m." has its full stop
  if (!ok) return { turn, ok, last, note: `Oh! ${end(`It's ${name}`)} ${news}` };
  // two times of one day can be compared, unless the clock says the same for both
  const was = spec.trip === "day" && before !== undefined && spec.stops[turn - 1].to === undefined ? momentAt(spec, before).name : name;
  return { turn, ok, last, note: `Yes! ${end(`It's ${name}`)} ${was === name ? news : end(`That's ${found! > before! ? "later" : "earlier"} than ${was}`)}` };
}
export const timeIs = (work: TimeWork, g: TimeGoal, spec: TimeProps) => timeNow(spec, work).turn >= (g.done === true ? spec.stops.length : g.done);
export function timeProblems(spec: TimeProps & { start: TimeWork; goals: TimeGoal[] }, answer: TimeWork): string[] {
  const out: string[] = [];
  const { trip, step, clocks, foggy, stops, start } = spec;
  const size = TRIPS[trip];
  if (trip === "day" ? !clocks?.length || !step : clocks || step) out.push("a day needs `clocks` and `step`, and nothing else has them");
  if (foggy && trip === "day") out.push("a day can't be foggy");
  if (step && 60 % step) out.push(`an hour isn't made of steps of ${step} minutes`);
  for (const stop of stops) if (stop.at >= size || (stop.to ?? stop.at) >= size || (stop.to ?? stop.at) < stop.at) out.push(`"${stop.say}" is not in a ${trip}`);
  for (const at of [start.at, ...start.did, ...answer.did, answer.at]) if (at >= size) out.push(`${at} is not in a ${trip}`);
  let at = start.at;
  for (const stop of answer.did) {
    if (trip === "day" && step && (stop - at) % step) out.push(`${digits(stop)} can't be reached from ${digits(at)}`);
    at = stop;
  }
  if (answer.at !== (answer.did.at(-1) ?? start.at)) out.push("the answer ends somewhere else");
  return out;
}
const AT = s.int(0, A_DAY - 1);
export const TIME_WORK = s.obj({ at: AT, did: s.arr(AT, 0, 40) });
export const TIME_GOAL = s.obj({ done: s.union(s.lit(true), s.int(1, 6)), key: s.opt(s.text()) });
export const TIME_PROPS = {
  trip: s.str(Object.keys(TRIPS) as TripName[]),
  step: s.opt(s.int(1, 60)),
  clocks: s.opt(s.arr(s.str(CLOCKS), 1, 3)),
  foggy: s.opt(s.bool()),
  stops: s.arr(s.obj({ say: s.text(), at: AT, to: s.opt(AT) }), 1, 6),
};
