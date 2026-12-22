// The pure logic behind widget interactions (what a tap or drag does), tested without a browser.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { barSlots } from "../src/visuals/barmodel";
import { formatTime, handAngles, timeInWords } from "../src/visuals/clock";
import { gridDims } from "../src/visuals/fractions";
import { gaugeTicks, niceStep } from "../src/visuals/measures";
import { TallyMarks, axisFor } from "../src/visuals/charts";
import { gridGeo, snapTo } from "../src/visuals/grid";
import { VisualView } from "../src/visuals/views";
import { addMinutes, dragHour, dragMinute } from "../src/widgets/kinds/clock-set";
import { pressMoney, toPence } from "../src/widgets/kinds/money-entry";
import { togglePoint } from "../src/widgets/GridInput";
import type { Visual } from "../src/core/content/types";

describe("clock", () => {
  it("hands: the hour hand moves with the minutes", () => {
    expect(handAngles(3, 0)).toEqual({ hour: 90, minute: 0 });
    expect(handAngles(3, 30)).toEqual({ hour: 105, minute: 180 });
    expect(handAngles(15, 45).hour).toBe(112.5);
  });
  it("stepping minutes carries the hour, on 12- and 24-hour dials", () => {
    expect(addMinutes({ h: 12, m: 55 }, 5)).toEqual({ h: 1, m: 0 });
    expect(addMinutes({ h: 1, m: 0 }, -5)).toEqual({ h: 12, m: 55 });
    expect(addMinutes({ h: 23, m: 30 }, 60, true)).toEqual({ h: 0, m: 30 });
    expect(addMinutes({ h: 9, m: 0 }, 720, true)).toEqual({ h: 21, m: 0 });
  });
  it("dragging the minute hand past 12 moves the hour on (or back), snapped to the step", () => {
    expect(dragMinute({ h: 3, m: 50 }, 6, 5)).toEqual({ h: 4, m: 0 }); // 50 → 1 min, snaps to 0, forward past 12
    expect(dragMinute({ h: 4, m: 5 }, 330, 5)).toEqual({ h: 3, m: 55 }); // back past 12
    expect(dragMinute({ h: 4, m: 5 }, 92, 15)).toEqual({ h: 4, m: 15 });
  });
  it("dragging the hour hand keeps the minutes", () => {
    expect(dragHour({ h: 3, m: 30 }, 165)).toEqual({ h: 5, m: 30 });
    expect(dragHour({ h: 3, m: 0 }, 2)).toEqual({ h: 12, m: 0 });
    expect(dragHour({ h: 15, m: 0 }, 120, true)).toEqual({ h: 16, m: 0 });
  });
  it("UK time words and formats", () => {
    expect(timeInWords(3, 15)).toBe("quarter past three");
    expect(timeInWords(3, 45)).toBe("quarter to four");
    expect(timeInWords(11, 55)).toBe("five to twelve");
    expect(timeInWords(6, 30)).toBe("half past six");
    expect(timeInWords(12, 0)).toBe("twelve o'clock");
    expect(timeInWords(2, 23)).toBe("23 minutes past two");
    expect(formatTime(15, 5, { hour24: true })).toBe("15:05");
    expect(formatTime(15, 5)).toBe("3:05");
    expect(formatTime(0, 5, { ampm: true })).toBe("12:05 am");
  });
});

describe("money entry", () => {
  const type = (keys: string, unit: "£" | "p") => [...keys].reduce((x, k) => pressMoney(x, k, unit), "");
  it("pounds with at most two decimal places → pence", () => {
    expect(toPence(type("3.45", "£"), "£")).toBe(345);
    expect(toPence(type("3.5", "£"), "£")).toBe(350);
    expect(type("3.456", "£")).toBe("3.45");
    expect(toPence(type(".5", "£"), "£")).toBe(50);
    expect(toPence("3.", "£")).toBeUndefined();
    expect(toPence(type("1.10", "£"), "£")).toBe(110); // no floating-point drift
  });
  it("pence: whole numbers only", () => {
    expect(type("4.5", "p")).toBe("45");
    expect(toPence("45", "p")).toBe(45);
  });
});

describe("grids", () => {
  it("snap and toggle points", () => {
    expect(snapTo(2.26, 0.5)).toBe(2.5);
    expect(snapTo(-0.3, 1)).toBe(-0);
    const a = togglePoint([], { x: 1, y: 1 }, 3);
    expect(togglePoint(a, { x: 1, y: 1 }, 3)).toEqual([]);
    expect(togglePoint(a, { x: 2, y: 2 }, 1)).toEqual([{ x: 2, y: 2 }]); // single point: replace
    expect(togglePoint([{ x: 0, y: 0 }, { x: 1, y: 0 }], { x: 2, y: 2 }, 2)).toHaveLength(2); // full
  });
  it("grid geometry inverts", () => {
    const g = gridGeo({ x: [-5, 5], y: [-5, 5] });
    const p = g.invert(g.X(2), g.Y(-3));
    expect(p.x).toBeCloseTo(2);
    expect(p.y).toBeCloseTo(-3);
  });
});

describe("scales, charts, fractions, bar models", () => {
  it("gauge ticks label every major and tick every minor", () => {
    const t = gaugeTicks({ min: 0, max: 1000, major: 200, minor: 100 });
    expect(t).toHaveLength(11);
    expect(t.filter((x) => x.major).map((x) => x.v)).toEqual([0, 200, 400, 600, 800, 1000]);
    expect(gaugeTicks({ min: -10, max: 10, major: 5 }).map((x) => x.v)).toEqual([-10, -5, 0, 5, 10]);
    expect(niceStep(7)).toBe(10);
    expect(niceStep(0.3)).toBe(0.5);
  });
  it("chart axes round up to a nice top", () => {
    expect(axisFor(17)).toEqual({ max: 20, step: 5 });
    expect(axisFor(9)).toEqual({ max: 10, step: 2 });
    expect(axisFor(7, 10, 1)).toEqual({ max: 10, step: 1 });
  });
  it("fraction grids are as square as possible", () => {
    expect(gridDims(100)).toEqual({ rows: 10, cols: 10 });
    expect(gridDims(12)).toEqual({ rows: 3, cols: 4 });
    expect(gridDims(7)).toEqual({ rows: 1, cols: 7 });
    expect(gridDims(12, 2)).toEqual({ rows: 2, cols: 6 });
  });
  it("bar-model blanks in reading order", () => {
    expect(barSlots([{ total: null, parts: [{ value: 3 }, { value: null }] }, { parts: [{ value: null }] }])).toEqual([
      { bar: 0, part: "total" },
      { bar: 0, part: 1 },
      { bar: 1, part: 0 },
    ]);
  });
  it("tally marks gate every fifth", () => {
    const html = renderToStaticMarkup(h(TallyMarks, { n: 12 }));
    expect(html).toContain('aria-label="12 tally marks"');
    expect((html.match(/<line/g) ?? []).length).toBe(12); // 2 gates × (4 + diagonal) + 2
  });
});

describe("every new visual renders", () => {
  const visuals: Visual[] = [
    { kind: "clock", h: 10, m: 10, style: "both", numerals: "roman" },
    { kind: "coins", coins: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000], total: true },
    { kind: "fraction", shape: "circle", parts: 6, shaded: 2 },
    { kind: "fraction", shape: "grid", parts: 100, shaded: 35 },
    { kind: "fraction_wall", rows: [1, 2, 4, 8] },
    { kind: "bar_model", bars: [{ label: "Sam", parts: [{ value: 3 }, { value: 3 }] }, { label: "Ben", parts: [{ value: 3 }], total: null }] },
    { kind: "ruler", max: 15, major: 1, minor: 0.1, value: 7.4, unit: "cm" },
    { kind: "scale", max: 5, major: 1, minor: 0.5, value: 2.5, unit: "kg" },
    { kind: "jug", max: 500, major: 100, minor: 50, value: 350, unit: "ml" },
    { kind: "thermometer", min: -20, max: 40, major: 10, minor: 2, value: -6 },
    { kind: "protractor", angle: 130, from: 0 },
    { kind: "bar_chart", categories: ["Mon", "Tue"], values: [4, 7], horizontal: true },
    { kind: "pictogram", categories: ["Red", "Blue"], values: [6, 3], key: 2, symbol: "smile" },
    { kind: "tally_chart", categories: ["Cats", "Dogs"], values: [7, 11], totals: true },
    { kind: "block_diagram", categories: ["a", "b"], values: [3, 5] },
    { kind: "dot_plot", categories: ["1", "2", "3"], values: [2, 4, 1] },
    { kind: "pie_chart", categories: ["a", "b", "c"], values: [1, 1, 2], percent: true },
    { kind: "line_graph", x: [2020, 2021, 2022], series: [{ name: "A", values: [3, 5, 4] }, { name: "B", values: [1, 2, 6] }] },
    { kind: "stem_leaf", values: [31, 35, 42, 47, 47, 50] },
    { kind: "table", header: ["Name", "Age"], rows: [["Ali", 9], ["Bea", null]] },
    { kind: "venn", sets: ["A", "B", "C"], regions: { A: [1], ABC: [7], outside: [9] } },
    { kind: "carroll", cols: ["red", "not red"], rows: ["round", "not round"], cells: [[["ball"], ["coin"]], [["brick"], ["book"]]] },
    { kind: "grid", x: [-4, 4], y: [-4, 4], points: [{ x: 1, y: 2, label: "A" }], lines: [{ from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, extend: true }] },
    { kind: "shape", shape: "triangular-prism" },
    { kind: "shape", shape: "hexagonal-prism" },
    { kind: "passage", title: "The fox", text: "A fox ran.\n\nIt was quick." },
    { kind: "diagram", w: 100, h: 60, elements: [{ el: "line", x1: 0, y1: 30, x2: 100, y2: 30, arrow: true }] },
    { kind: "picture", src: "/icon.svg", alt: "icon" },
    { kind: "passage", text: "A fox ran. It hid.", read: true },
    { kind: "audio", say: "hello" },
    { kind: "marked", text: "<The dog> [ran] home", label: "who and what" },
    { kind: "row", items: [{ kind: "number", n: 4 }, { kind: "coins", coins: [5] }] },
  ];
  for (const v of visuals)
    it(v.kind, () => {
      const html = renderToStaticMarkup(h(VisualView, { visual: v }));
      expect(html.length).toBeGreaterThan(40);
      expect(html).not.toContain("not available");
    });
});
