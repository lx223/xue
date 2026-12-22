import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs script helper, no types
import { LOAD_TEST, withLoadCheck } from "../scripts/content-check-filter.mjs";

describe("content:check always checks that every pack loads", () => {
  it("widens each name filter, in every spelling, so a rejected pack can't drop out of a filtered run", () => {
    const pat = `(?:MA.Y3.GS.3)|${LOAD_TEST}`;
    expect(withLoadCheck(["-t", "MA.Y3.GS.3"])).toEqual(["-t", pat]);
    expect(withLoadCheck(["--testNamePattern", "MA.Y3.GS.3"])).toEqual(["--testNamePattern", pat]);
    expect(withLoadCheck(["-t=MA.Y3.GS.3"])).toEqual([`-t=${pat}`]);
    expect(withLoadCheck(["--testNamePattern=MA.Y3.GS.3", "--reporter", "dot"])).toEqual([`--testNamePattern=${pat}`, "--reporter", "dot"]);
  });
  it("leaves unfiltered runs alone (they already run the load test)", () => {
    expect(withLoadCheck([])).toEqual([]);
    expect(withLoadCheck(["--reporter", "dot"])).toEqual(["--reporter", "dot"]);
  });
  it("the widened filter matches the unit's tests and the load test, nothing else", () => {
    const re = new RegExp(withLoadCheck(["-t", "MA.R.N.1"])[1]);
    expect(re.test("content packs > MA.R.N.1.k3 > has consistent your-turn answers")).toBe(true);
    expect(re.test(`content packs > ${LOAD_TEST} (none rejected)`)).toBe(true);
    expect(re.test("content packs > MA.Y2.NPV.4.k1 > has consistent your-turn answers")).toBe(false);
  });
});

describe("content:check names pack files that aren't valid JSON", () => {
  it("lists each broken file with the parse error, and nothing for good files", async () => {
    type Fs = {
      mkdtempSync(p: string): string;
      mkdirSync(p: string, o: { recursive: boolean }): void;
      writeFileSync(p: string, s: string): void;
      rmSync(p: string, o: { recursive: boolean; force: boolean }): void;
    };
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = (await import(/* @vite-ignore */ "node:" + "fs")) as Fs;
    const { join } = (await import(/* @vite-ignore */ "node:" + "path")) as { join(...p: string[]): string };
    const { tmpdir } = (await import(/* @vite-ignore */ "node:" + "os")) as { tmpdir(): string };
    // @ts-expect-error plain .mjs script helper, no types
    const { unparsablePacks } = await import("../scripts/content-check-filter.mjs");
    const dir = mkdtempSync(join(tmpdir(), "packs-"));
    try {
      mkdirSync(join(dir, "MA", "Y3"), { recursive: true });
      writeFileSync(join(dir, "MA", "Y3", "good.json"), '{"unit": "x"}');
      writeFileSync(join(dir, "MA", "Y3", "bad.json"), "{ broken");
      writeFileSync(join(dir, "MA", "notes.txt"), "{ not a pack");
      const bad: string[] = unparsablePacks(dir);
      expect(bad).toHaveLength(1);
      expect(bad[0]).toContain(join("MA", "Y3", "bad.json"));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
