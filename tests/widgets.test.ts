// Widget framework: core specs (src/core/content/schemas.ts) and components (src/widgets/kinds/) must match.
// Uses lazy globs (file names only) so the test doesn't load React components.
import { INTERACTIONS } from "../src/core/curriculum/vocab";
import { isBuiltWidget, LEGACY_WIDGET_TYPES, normaliseWidget, WIDGET_SPECS } from "../src/core/content/schemas";
import { pressKey } from "../src/widgets/NumberPad";

const files = Object.keys(import.meta.glob("../src/widgets/kinds/*.tsx")).map((f) => f.split("/").pop()!.replace(/\.tsx$/, ""));
const fileFor = (t: string) => t.replace(/:/g, "-");

describe("widget registry", () => {
  it("every built widget spec has a component file, and every component has a spec", () => {
    expect(files.sort()).toEqual(Object.keys(WIDGET_SPECS).map(fileFor).sort());
  });
  it("widget types are SPEC interaction names (or other:<name>)", () => {
    for (const t of Object.keys(WIDGET_SPECS)) expect((INTERACTIONS as readonly string[]).includes(t) || t.startsWith("other:")).toBe(true);
  });
  it("old widget names still work", () => {
    for (const [old, now] of Object.entries(LEGACY_WIDGET_TYPES)) {
      expect(normaliseWidget({ type: old }).type).toBe(now);
      expect(isBuiltWidget(now)).toBe(true);
    }
  });
  it("reports which SPEC interactions are still unbuilt", () => {
    const unbuilt = INTERACTIONS.filter((i) => !isBuiltWidget(i));
    // Not an assertion on the exact list (it shrinks as widgets land) — just that the split is complete.
    expect(unbuilt.length + INTERACTIONS.filter(isBuiltWidget).length).toBe(INTERACTIONS.length);
    console.info(`unbuilt interactions (${unbuilt.length}): ${unbuilt.join(", ")}`);
  });
});

describe("keypad", () => {
  const type = (keys: string, max?: number) => [...keys].reduce((x, k) => pressKey(x, k === "m" ? "−" : k, max), "");
  it("takes more than three digits (Year 3+ numbers)", () => {
    expect(type("1250")).toBe("1250");
    expect(type("123456789")).toBe("123456");
    expect(type("1234", 3)).toBe("123");
  });
  it("handles leading zero, minus and decimal point", () => {
    expect(type("07")).toBe("7");
    expect(type("m5")).toBe("-5");
    expect(type("3.5")).toBe("3.5");
    expect(type("3..5")).toBe("3.5");
    expect(type(".5")).toBe("0.5");
  });
});
