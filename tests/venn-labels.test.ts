import { describe, expect, it } from "vitest";
import { wrapWords } from "../src/visuals/more";

describe("Venn diagram labels", () => {
  it("splits long labels at the spaces so they stay inside their circle", () => {
    expect(wrapWords("right-angled triangle", 14)).toEqual(["right-angled", "triangle"]);
    expect(wrapWords("regular hexagon", 11)).toEqual(["regular", "hexagon"]);
  });
  it("keeps short labels on one line and never splits a word", () => {
    expect(wrapWords("long hexagon", 14)).toEqual(["long hexagon"]);
    expect(wrapWords("parallelogram", 11)).toEqual(["parallelogram"]);
  });
});
