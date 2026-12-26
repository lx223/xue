import { describe, expect, it } from "vitest";
import { angleOf, litPath, missed, nightAt, PHASES, phaseAt } from "../src/space3d/phases";

describe("Moon phases", () => {
  it("names the middle of every phase, whichever way the angle is written", () => {
    for (const p of PHASES) {
      expect(phaseAt(angleOf(p))).toBe(p);
      expect(phaseAt(angleOf(p) - 360)).toBe(p);
      expect(missed(angleOf(p), p)).toBeUndefined();
    }
  });

  it("goes through the phases in order, once a month", () => {
    const seen = Array.from({ length: 360 }, (_, a) => phaseAt(a)).filter((p, i, all) => p !== all[i - 1]);
    expect(seen).toEqual([...PHASES, "new moon"]);
    expect([nightAt(0), nightAt(180), nightAt(359)]).toEqual([1, 15, 30]);
  });

  it("says how a wrong Moon differs", () => {
    expect(missed(270, "first quarter")).toBe("other-side");
    expect(missed(45, "waning crescent")).toBe("other-side");
    expect(missed(180, "new moon")).toBe("too-bright");
    expect(missed(0, "full moon")).toBe("too-dark");
  });

  it("lights the right while it grows and the left while it shrinks, as seen from the UK", () => {
    expect(litPath(90)).toContain("A1 1 0 0 1 0 1"); // the outer edge goes round the right
    expect(litPath(270)).toContain("A1 1 0 0 0 0 1");
  });
});
