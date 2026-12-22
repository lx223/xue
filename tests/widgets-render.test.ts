// Every built widget renders its spec (server-side markup; interaction is covered by the scripted browser check).
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { WidgetSpec } from "../src/core/content/types";
import { WIDGET_SPECS } from "../src/core/content/schemas";
import { WIDGETS } from "../src/widgets/registry";
import { Widget } from "../src/widgets/Widget";
import { INTERACTIONS } from "../src/core/curriculum/vocab";

const none = { kind: "none" } as const;
const SAMPLES: WidgetSpec[] = [
  { type: "number-entry", show: { kind: "number", n: 1234 }, maxDigits: 5, allowNegative: true, allowDecimal: true },
  { type: "single-choice", show: none, options: [{ label: "A", value: "a", visual: { kind: "ten_frame", filled: 3 } }, { label: "B", value: "b" }] },
  { type: "multi-choice", show: none, options: [{ label: "2", value: "2" }, { label: "3", value: "3" }] },
  { type: "true-false", show: none, statement: "34 is even" },
  { type: "text-entry", show: { kind: "objects", count: 5 } },
  { type: "fill-blanks", show: none, text: "{0} + {1} = 10", blanks: [{ input: "number" }, { input: "number" }] },
  { type: "drag-order", show: none, items: [{ label: "12", value: "12" }, { label: "3", value: "3" }], ends: ["smallest", "largest"] },
  { type: "drag-sort", show: none, items: [{ label: "4", value: "4" }], buckets: [{ label: "odd", value: "odd" }, { label: "even", value: "even" }] },
  { type: "match-pairs", show: none, left: [{ label: "2×3", value: "a" }, { label: "2×5", value: "b" }], right: [{ label: "6", value: "6" }, { label: "10", value: "10" }] },
  { type: "number-line-place", show: none, min: 0, max: 100, step: 10 },
  { type: "base-10-build", target: 347 },
  { type: "bundle-tens", count: 23, ask: true },
  { type: "tens-ones", show: { kind: "blocks", tens: 3, ones: 4 } },
];

describe("widget components", () => {
  it("every built spec has a component (samples here cover the platform's original 13)", () => {
    expect(Object.keys(WIDGETS).sort()).toEqual(Object.keys(WIDGET_SPECS).sort());
    for (const s of SAMPLES) expect(WIDGET_SPECS[s.type as keyof typeof WIDGET_SPECS], s.type).toBeDefined();
  });
  for (const spec of SAMPLES) {
    it(`${spec.type} renders`, () => {
      const html = renderToStaticMarkup(h(Widget, { spec, onAnswer: () => {} }));
      expect(html.length).toBeGreaterThan(50);
      expect(html).not.toContain("coming soon");
    });
  }
  it("base-10-build gets a hundreds stepper for 3-digit targets", () => {
    expect(renderToStaticMarkup(h(Widget, { spec: SAMPLES[10], onAnswer: () => {} }))).toContain("add a hundred");
  });
  it("an unbuilt interaction shows the placeholder instead of crashing; old names still render", () => {
    const unbuilt = INTERACTIONS.find((i) => !(i in WIDGETS));
    if (unbuilt) expect(renderToStaticMarkup(h(Widget, { spec: { type: unbuilt } as never, onAnswer: () => {} }))).toContain("coming soon");
    expect(renderToStaticMarkup(h(Widget, { spec: { type: "choice", show: none, options: SAMPLES[1].type === "single-choice" ? SAMPLES[1].options : [] } as never, onAnswer: () => {} }))).toContain("btn-choice");
  });
});
