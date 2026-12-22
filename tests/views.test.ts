// Known display bugs from research/coverage/app-baseline.md, rendered to static markup.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Visual } from "../src/core/content/types";
import { ChartSVG, NumberView, VisualView } from "../src/visuals/views";

const digits = (html: string) => [...html.matchAll(/<span[^>]*>([^<]*)<\/span>/g)].map((m) => m[1]).join("");

describe("visuals", () => {
  it("NumberView shows every digit of 3+ digit numbers (100 used to show as 10)", () => {
    expect(digits(renderToStaticMarkup(h(NumberView, { n: 100 })))).toBe("100");
    expect(digits(renderToStaticMarkup(h(NumberView, { n: 4072 })))).toBe("4072");
    expect(digits(renderToStaticMarkup(h(NumberView, { n: 47 })))).toBe("47");
    expect(digits(renderToStaticMarkup(h(NumberView, { n: 7 })))).toBe("7");
  });
  it("place-value chart has a hundreds column when asked", () => {
    const html = renderToStaticMarkup(h(ChartSVG, { hundreds: 3, tens: 4, ones: 7, digits: true }));
    expect(html).toContain("Hundreds");
    expect(html).toContain('aria-label="3 hundreds, 4 tens and 7 ones"');
    expect(renderToStaticMarkup(h(ChartSVG, { tens: 4, ones: 7 }))).not.toContain("Hundreds");
  });
  it("renders every visual kind without throwing", () => {
    const visuals = [
      { kind: "number_line", min: 0, max: 20, step: 2, arrow: 8 },
      { kind: "ten_frame", filled: 13 },
      { kind: "objects", count: 12, groups: 3 },
      { kind: "array", rows: 3, cols: 4 },
      { kind: "text", text: "Is 34 even?" },
      { kind: "part_whole", whole: 10, parts: [3, null, 4] },
      { kind: "blocks", hundreds: 2, tens: 3, ones: 4 },
    ] satisfies Visual[];
    for (const v of visuals) expect(renderToStaticMarkup(h(VisualView, { visual: v })).length).toBeGreaterThan(20);
  });
});
