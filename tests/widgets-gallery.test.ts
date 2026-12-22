// Every built widget has a gallery demo written as pack data. Each demo, over many random draws:
// generates through the template generator, passes its widget's param schema and answer checks,
// grades its own answer as correct, grades a wrong answer as wrong, and renders (not the placeholder).
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { widgetProblems, WIDGET_SPECS } from "../src/core/content/schemas";
import { TEMPLATE_PARAMS } from "../src/core/items/generators/template";
import { grade } from "../src/core/grader/grade";
import { INTERACTIONS } from "../src/core/curriculum/vocab";
import { check } from "../src/core/schema";
import { GALLERY } from "../src/widgets/gallery-demos";
import { demoItem } from "../src/widgets/Gallery";
import { levelForUnit, Widget } from "../src/widgets/Widget";
import type { Answer } from "../src/core/content/types";
import type { Item } from "../src/core/items/types";

/** A wrong answer of the right shape for any widget's answer. */
function wrongFor(item: Item): Answer {
  const a = item.answer as unknown;
  const w = item.widget as { type: string; options?: { value: string }[] };
  if (typeof a === "number") return a + 7;
  if (typeof a === "string") {
    if (w.options) return w.options.find((o) => o.value !== a)!.value;
    if (w.type === "highlight-text" || w.type === "shape-pick") return a === "0" ? "1" : w.type === "shape-pick" ? "hexagon" : "0";
    if (w.type === "equation-entry") return a.replace(/(\d+)\s*$/, (m) => String(Number(m) + 1));
    if (w.type === "algebra-entry") return `${a} + 1`;
    if (a === "true" || a === "false") return a === "true" ? "false" : "true";
    return `${a}x`;
  }
  if (Array.isArray(a)) {
    if (a.length && Array.isArray(a[0])) {
      const pairs = a as [string, string][];
      return pairs.map(([l], i) => [l, pairs[(i + 1) % pairs.length][1]]) as Answer;
    }
    if (a.length && typeof a[0] === "object") {
      const pts = a as { x: number; y: number }[];
      return pts.map((p, i) => (i === pts.length - 1 ? { x: p.x, y: p.y + 1 } : p)) as Answer;
    }
    if (typeof a[0] === "number") return [(a[0] as number) + 1, ...a.slice(1)] as Answer;
    return a.length > 1 ? (a.slice(1) as Answer) : (["nope"] as Answer);
  }
  const o = a as Record<string, number>;
  if ("tens" in o) return { tens: o.tens + 1, ones: o.ones };
  if ("h" in o) return { h: (o.h % 12) + 1, m: o.m };
  if ("n" in o) return { n: o.n + 1, d: o.d };
  if ("rows" in o) return { rows: o.rows + 1, cols: o.cols };
  return { x: o.x + 1, y: o.y };
}

describe("widget gallery", () => {
  it("has a demo for every built widget, and every SPEC interaction is built", () => {
    expect(GALLERY.map((d) => d.type).sort()).toEqual(Object.keys(WIDGET_SPECS).sort());
    expect(INTERACTIONS.filter((t) => !(t in WIDGET_SPECS))).toEqual([]);
  });

  for (const [i, d] of GALLERY.entries()) {
    describe(d.type, () => {
      it("is valid template data", () => {
        expect(check(TEMPLATE_PARAMS, d.params, "params")).toEqual([]);
      });
      it("generates valid items that grade their own answer as right and a wrong one as wrong", () => {
        for (let seed = 1; seed <= 25; seed++) {
          const item = demoItem(i, seed);
          expect(item.widget.type).toBe(d.type);
          expect(widgetProblems(item.widget, "widget", item.answer)).toEqual([]);
          expect(grade(item, item.answer).correct, JSON.stringify(item.answer)).toBe(true);
          const wrong = wrongFor(item);
          expect(grade(item, wrong).correct, `wrong answer ${JSON.stringify(wrong)}`).toBe(false);
        }
      });
      it("renders at both styling levels", () => {
        const item = demoItem(i, 1);
        for (const level of ["primary", "secondary"] as const) {
          const html = renderToStaticMarkup(h(Widget, { spec: item.widget, onAnswer: () => {}, level }));
          expect(html).toContain(`data-level="${level}"`);
          expect(html).not.toContain("coming soon");
          expect(html.length).toBeGreaterThan(150);
        }
      });
    });
  }

  it("picks secondary styling for Year 7 and up", () => {
    expect(levelForUnit("MA.Y2.NPV.2.k1")).toBe("primary");
    expect(levelForUnit("MA.R.NP.1.k1")).toBe("primary");
    expect(levelForUnit("EN.Y6.GRM.1.k1")).toBe("primary");
    expect(levelForUnit("SC.Y7.CEL.1.k1")).toBe("secondary");
    expect(levelForUnit("MA.Y13.ALG.6.k2")).toBe("secondary");
  });
});
