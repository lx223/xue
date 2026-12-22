// Round 6 feature demos (gallery "Secondary maths features"): each generates valid items over many draws,
// grades its own answer right and a wrong one wrong, and renders at the secondary level.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { VISUAL_SCHEMA, widgetProblems } from "../src/core/content/schemas";
import { TEMPLATE_PARAMS } from "../src/core/items/generators/template";
import { grade } from "../src/core/grader/grade";
import { check } from "../src/core/schema";
import { ALL_DEMOS, FEATURE_DEMOS, GALLERY } from "../src/widgets/gallery-demos";
import { demoItem } from "../src/widgets/Gallery";
import { Widget } from "../src/widgets/Widget";
import type { Answer } from "../src/core/content/types";
import type { Item } from "../src/core/items/types";

function wrongFor(item: Item): Answer {
  const a = item.answer as unknown;
  const w = item.widget as { type: string; options?: { value: string }[] };
  if (typeof a === "number") return a + 7;
  if (typeof a === "string") {
    if (w.options) return w.options.find((o) => o.value !== a)!.value;
    return `${a} + x`;
  }
  if (Array.isArray(a)) return [(a[0] as number) + 1, ...a.slice(1)] as Answer;
  const o = a as Record<string, number>;
  if ("k" in o) return { k: o.k + 1, r: o.r };
  if ("e" in o) return { a: o.a, e: o.e + 1 };
  if ("w" in o) return { w: o.w + 1, n: o.n, d: o.d };
  return { n: o.n + 1, d: o.d };
}

describe("Round 6 feature demos", () => {
  it("have unique keys and sit after the one-per-widget demos", () => {
    expect(new Set(FEATURE_DEMOS.map((d) => d.key)).size).toBe(FEATURE_DEMOS.length);
    expect(ALL_DEMOS.length).toBe(GALLERY.length + FEATURE_DEMOS.length);
  });
  for (const d of FEATURE_DEMOS.filter((x) => x.section === "secondary")) {
    const i = ALL_DEMOS.indexOf(d);
    describe(d.key, () => {
      it("is valid template data", () => expect(check(TEMPLATE_PARAMS, d.params, "params")).toEqual([]));
      it("generates valid items that grade their own answer right and a wrong one wrong", () => {
        for (let seed = 1; seed <= 40; seed++) {
          const item = demoItem(i, seed);
          expect(item.widget.type).toBe(d.type);
          expect(widgetProblems(item.widget, "widget", item.answer)).toEqual([]);
          const show = (item.widget as { show?: unknown }).show;
          if (show) expect(check(VISUAL_SCHEMA, show, "show")).toEqual([]);
          expect(grade(item, item.answer).correct, JSON.stringify(item.answer)).toBe(true);
          const wrong = wrongFor(item);
          expect(grade(item, wrong).correct, `wrong answer ${JSON.stringify(wrong)}`).toBe(false);
          for (const [id, ex] of Object.entries(item.examples ?? {})) expect(item.diagnose(ex), id).toBe(id);
        }
      });
      it("renders at the secondary level", () => {
        const item = demoItem(i, 1);
        const html = renderToStaticMarkup(h(Widget, { spec: item.widget, onAnswer: () => {}, level: "secondary" }));
        expect(html).toContain('data-level="secondary"');
        expect(html).not.toContain("coming soon");
        expect(html).not.toContain("NaN");
      });
    });
  }
});
