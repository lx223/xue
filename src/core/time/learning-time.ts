// How long a child spends learning each day, and how much is left of a grown-up's daily limit. Pure: the browser side,
// which watches for signs of a child and saves the times, is src/ui/time/learning-time.ts.
import { SUBJECTS } from "../curriculum/ids";

export const MINUTE = 60_000;

/** After this long with no sign of a child, counting stops until the next one. Long enough to read a page or think. */
export const IDLE_MS = 2 * MINUTE;

/** The daily limit until a grown-up chooses one, in minutes. */
export const DEFAULT_LIMIT = 30;

/** What time can be spent on: a subject code, or a module that isn't a school subject. */
export const AREAS: Record<string, string> = { ...SUBJECTS, piano: "Piano" };

/** Milliseconds by area. */
export type DayTime = Record<string, number>;

export interface TimeLog {
  /** By date on the child's device, "2026-12-23". */
  days: Record<string, DayTime>;
  /** Extra time a grown-up allowed on one day, on top of the limit. */
  extra?: { day: string; ms: number };
}

export interface Day {
  key: string;
  date: Date;
  total: number;
  areas: DayTime;
}

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayAt = (t: number) => dayKey(new Date(t));

export function addTime(log: TimeLog, now: number, area: string, ms: number): TimeLog {
  const key = dayAt(now);
  const day = log.days[key] ?? {};
  return { ...log, days: { ...log.days, [key]: { ...day, [area]: (day[area] ?? 0) + ms } } };
}

const total = (d: DayTime | undefined) => Object.values(d ?? {}).reduce((sum, ms) => sum + ms, 0);
export const timeToday = (log: TimeLog, now: number) => total(log.days[dayAt(now)]);

/** The last `n` days, oldest first, ending today. */
export function lastDays(log: TimeLog, now: number, n: number): Day[] {
  const today = new Date(now);
  return Array.from({ length: n }, (_, i) => {
    // Counted in calendar days, at noon: a day is 23 or 25 hours long when the clocks change.
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (n - 1 - i), 12);
    const key = dayKey(date);
    return { key, date, total: total(log.days[key]), areas: log.days[key] ?? {} };
  });
}

/** Time spent on each area over these days, most first. */
export function byArea(days: Day[]): { area: string; ms: number }[] {
  const sums: DayTime = {};
  for (const d of days) for (const [area, ms] of Object.entries(d.areas)) sums[area] = (sums[area] ?? 0) + ms;
  return Object.entries(sums)
    .map(([area, ms]) => ({ area, ms }))
    .sort((a, b) => b.ms - a.ms);
}

/** Today's limit with any extra time added. */
export const limitToday = (log: TimeLog, now: number, limitMinutes: number) =>
  limitMinutes * MINUTE + (log.extra?.day === dayAt(now) ? log.extra.ms : 0);

export const timeLeft = (log: TimeLog, now: number, limitMinutes: number) => Math.max(0, limitToday(log, now, limitMinutes) - timeToday(log, now));

/** Allow `minutes` more today: from now if the time is already up, because the last lesson may have run past the limit. */
export function allowMore(log: TimeLog, now: number, limitMinutes: number, minutes: number): TimeLog {
  const upTo = Math.max(limitToday(log, now, limitMinutes), timeToday(log, now)) + minutes * MINUTE;
  return { ...log, extra: { day: dayAt(now), ms: upTo - limitMinutes * MINUTE } };
}

/** "25 minutes", "1 hour 5 minutes", to the nearest minute. */
export function inWords(ms: number): string {
  if (ms > 0 && ms < MINUTE) return "less than a minute";
  const minutes = Math.round(ms / MINUTE);
  const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (minutes < 60) return count(minutes, "minute");
  return [count(Math.floor(minutes / 60), "hour"), ...(minutes % 60 ? [count(minutes % 60, "minute")] : [])].join(" ");
}

/** Counts the time a child is really there: from one sign of them to the next, stopping IDLE_MS after the last. */
export class ActiveTimer {
  private countedTo: number;
  private lastSign: number;
  private counted = 0;
  constructor(now: number) {
    this.countedTo = now;
    this.lastSign = now;
  }
  private countTo(now: number) {
    this.counted += Math.max(0, Math.min(now, this.lastSign + IDLE_MS) - this.countedTo);
    this.countedTo = now;
    this.lastSign = Math.min(this.lastSign, now); // the device's clock was put back
  }
  /** A tap, a key, a played note: the child is there. */
  sign(now: number) {
    this.countTo(now);
    this.lastSign = now;
  }
  /** Time counted since the last take. */
  take(now: number): number {
    this.countTo(now);
    const ms = this.counted;
    this.counted = 0;
    return ms;
  }
}
