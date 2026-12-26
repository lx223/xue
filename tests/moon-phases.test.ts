import { describe, expect, it } from "vitest";
import { angleOf, litPath, PHASES, phaseAt } from "../src/core/space/phases";

describe("Moon phases", () => {
  it("names the middle of every phase, whichever way the angle is written", () => {
    for (const p of PHASES) {
      expect(phaseAt(angleOf(p))).toBe(p);
      expect(phaseAt(angleOf(p) - 360)).toBe(p);
    }
  });

  it("goes through the phases in order, once each", () => {
    const seen = Array.from({ length: 360 }, (_, a) => phaseAt(a)).filter((p, i, all) => p !== all[i - 1]);
    expect(seen).toEqual([...PHASES, "new moon"]);
  });

  it("lights the right while it grows and the left while it shrinks, as seen from the UK", () => {
    expect(litPath(90)).toContain("A1 1 0 0 1 0 1"); // the outer edge goes round the right
    expect(litPath(270)).toContain("A1 1 0 0 0 0 1");
  });
});
