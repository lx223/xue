import { describe, expect, it } from "vitest";
import { ActiveTimer, addTime, allowMore, byArea, IDLE_MS, inWords, lastDays, MINUTE, type TimeLog, timeLeft, timeToday } from "../src/core/time/learning-time";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const NOW = at(2026, 12, 23);
const spent = (minutes: number): TimeLog => addTime({ days: {} }, NOW, "MA", minutes * MINUTE);

describe("counting active time", () => {
  it("counts between signs of the child, and stops a while after the last one", () => {
    const t = new ActiveTimer(0);
    t.sign(60_000);
    expect(t.take(90_000)).toBe(90_000);
    expect(t.take(60_000 + IDLE_MS + 500_000)).toBe(IDLE_MS - 30_000);
    expect(t.take(60_000 + IDLE_MS + 900_000)).toBe(0);
  });

  it("starts again at the next sign, without counting the gap", () => {
    const t = new ActiveTimer(0);
    t.sign(1_000_000);
    expect(t.take(1_005_000)).toBe(IDLE_MS + 5000);
  });

  it("copes with the device's clock being put back", () => {
    const t = new ActiveTimer(1_000_000);
    expect(t.take(0)).toBe(0);
    expect(t.take(5000)).toBe(5000);
  });
});

describe("days", () => {
  it("adds up each day and area apart", () => {
    let log = addTime({ days: {} }, at(2026, 12, 22), "EN", 10 * MINUTE);
    log = addTime(log, NOW, "MA", 5 * MINUTE);
    log = addTime(log, NOW, "MA", 2 * MINUTE);
    log = addTime(log, NOW, "piano", 20 * MINUTE);
    expect(timeToday(log, NOW)).toBe(27 * MINUTE);
    const days = lastDays(log, NOW, 7);
    expect(days.map((d) => d.key)).toEqual(["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23"]);
    expect(days.map((d) => d.total / MINUTE)).toEqual([0, 0, 0, 0, 0, 10, 27]);
    expect(byArea(days)).toEqual([
      { area: "piano", ms: 20 * MINUTE },
      { area: "EN", ms: 10 * MINUTE },
      { area: "MA", ms: 7 * MINUTE },
    ]);
  });

  it("lists every day once when the clocks change", () => {
    // 25 October 2026 has 25 hours in the UK, and 29 March has 23
    expect(lastDays({ days: {} }, at(2026, 10, 26, 0), 3).map((d) => d.key)).toEqual(["2026-10-24", "2026-10-25", "2026-10-26"]);
    expect(lastDays({ days: {} }, at(2026, 3, 30, 0), 3).map((d) => d.key)).toEqual(["2026-03-28", "2026-03-29", "2026-03-30"]);
  });
});

describe("the daily limit", () => {
  it("runs down during the day and is full again the next", () => {
    expect(timeLeft(spent(12), NOW, 30)).toBe(18 * MINUTE);
    expect(timeLeft(spent(36), NOW, 30)).toBe(0);
    expect(timeLeft(spent(36), at(2026, 12, 24, 0), 30)).toBe(30 * MINUTE);
  });

  it("gives the whole of any extra time, even when the last lesson ran past the limit", () => {
    const more = allowMore(spent(36), NOW, 30, 15);
    expect(timeLeft(more, NOW, 30)).toBe(15 * MINUTE);
    expect(timeLeft(allowMore(more, NOW, 30, 15), NOW, 30)).toBe(30 * MINUTE);
    expect(timeLeft(allowMore(spent(10), NOW, 30, 15), NOW, 30)).toBe(35 * MINUTE);
  });

  it("keeps extra time to the day it was given", () => {
    expect(timeLeft(allowMore(spent(36), NOW, 30, 15), at(2026, 12, 24), 30)).toBe(30 * MINUTE);
  });
});

it("says times in words", () => {
  expect([0, 20_000, MINUTE, 25.4 * MINUTE, 60 * MINUTE, 121 * MINUTE].map(inWords)).toEqual([
    "0 minutes",
    "less than a minute",
    "1 minute",
    "25 minutes",
    "1 hour",
    "2 hours 1 minute",
  ]);
});
