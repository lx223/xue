import { expect, test } from "vitest";
import { fitText } from "../src/visuals/barmodel";

test("a long number in a short part of a bar shrinks so no digit is cut off", () => {
  expect(fitText("24", 0.5)).toBe(1);
  expect(fitText("4850", 1)).toBe(1);
  expect(fitText("16,810", 0.3)).toBeCloseTo(0.45, 2);
  expect(fitText("32,460", 0.54)).toBeLessThan(0.8);
  expect(fitText("3230", 0.34)).toBeLessThan(0.75);
});
