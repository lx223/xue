import { describe, expect, it } from "vitest";
import { type Constellation, CONSTELLATIONS } from "../src/core/space/constellations";
import { eclipseAt, endOf, LABS, type LabName, looks, more, shadowOf, spaceIs, spaceNow, spaceProblems, type SpaceProps } from "../src/core/space/lab";
import { ORDER, PLANETS } from "../src/core/space/planets";
import { frameOf } from "../src/space3d/pictures";
import { ground, project, type V } from "../src/space3d/view";

const lab = (name: LabName, more: Partial<SpaceProps> = {}): SpaceProps => ({ lab: name, use: ["to", ...Object.keys(LABS[name].switches)], ...(name === "stars" ? { figure: "orion" } : {}), ...more });
const now = (name: LabName, did: string, props?: Partial<SpaceProps>) => spaceNow(lab(name, props), { did: did.split(" ").filter(Boolean) });

describe("what the space lab shows", () => {
  it("has day where the Earth faces the Sun, and night on the other side", () => {
    expect(now("day", "to:12").so).toContain("uk:midday");
    expect(now("day", "to:12 place:australia").so).toContain("australia:night");
    expect(now("day", "to:29 place:newyork").so).toContain("newyork:midnight");
    expect(now("day", "to:36").seen).toContain("round:1");
    expect(now("day", "to:35").seen).not.toContain("round:1");
  });

  it("makes the shortest shadow at midday, pointing north, and longer ones to the west and the east", () => {
    const long = (hour: number) => Math.hypot(shadowOf(hour).east, shadowOf(hour).north);
    expect(Math.min(...[7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map(long))).toBe(long(12));
    expect(shadowOf(12)).toMatchObject({ east: 0 });
    expect(shadowOf(12).north).toBeGreaterThan(0);
    expect(now("day", "to:8").so).toEqual(expect.arrayContaining(["shadow:long", "shadow:west"]));
    expect(now("day", "to:16").so).toEqual(expect.arrayContaining(["shadow:long", "shadow:east", "daymoon"]));
  });

  it("puts Orion in the night sky in winter, and in the daytime sky in summer", () => {
    expect(now("year", "").so).toContain("night:orion");
    expect(now("year", "to:6").so).not.toContain("night:orion");
    expect(now("year", "to:6 look:day").so).not.toContain("day:orion"); // hidden by the glare
    expect(now("year", "to:6 look:day glare:off").so).toContain("day:orion");
  });

  it("makes eclipses only when the three are in line", () => {
    expect(eclipseAt(0, "level")).toBe("solar");
    expect(eclipseAt(12, "level")).toBe("lunar");
    for (const [at, height] of [[0, "above"], [12, "below"], [6, "level"], [18, "level"]] as const) expect(eclipseAt(at, height)).toBeUndefined();
  });

  it("dims stars with distance, by how much light they really give", () => {
    expect([0, 3, 4, 5].map((at) => looks("sun", at))).toEqual(["blinding", "bright", "faint", "invisible"]);
    expect(looks("sirius", 3)).toBe("very bright");
    expect(looks("proxima", 2)).toBe("invisible"); // the nearest star after the Sun can't be seen without a telescope
    expect(looks("betelgeuse", 5)).toBe("bright");
  });

  it("has planets further out taking longer, whatever their size", () => {
    const by = (k: "far" | "year") => [...ORDER].sort((a, b) => PLANETS[a][k] - PLANETS[b][k]);
    expect(by("far")).toEqual(ORDER);
    expect(by("year")).toEqual(ORDER);
    expect(now("planets", "to:2").so.filter((x) => x.startsWith("lap:"))).toEqual(["lap:mercury", "lap:venus", "lap:earth", "lap:mars"]);
  });

  it("lets the Moon go when gravity is off", () => {
    expect(now("month", "to:27").so).toContain("trip");
    expect(now("month", "to:5 gravity:off to:9").so).toContain("away");
    expect(now("month", "to:5 gravity:off to:30").seen).not.toContain("trip");
  });
});

describe("what the child did", () => {
  const planets = lab("planets");
  const visit = (...p: string[]) => ({ did: p.map((x) => `visit:${x}`) });
  it("marks visits by their order, and a wrong turn can be put right", () => {
    const goal = { order: ["visit:mercury", "visit:venus", "visit:earth"] };
    expect(spaceIs(visit("mercury", "venus", "earth"), goal, planets)).toBe(true);
    expect(spaceIs(visit("mercury", "mars", "venus", "earth"), goal, planets)).toBe(true);
    expect(spaceIs(visit("venus", "mercury", "earth"), goal, planets)).toBe(false);
  });

  it("stays short however long the dial is moved to and fro, and forgets nothing that was seen", () => {
    const spec = lab("day");
    let work = { did: [] as string[] };
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      work = more(spec, work, `to:${(i * 7) % 49}`);
      for (const x of spaceNow(spec, work).so) seen.add(x);
    }
    expect(work.did.length).toBeLessThan(12);
    expect([...seen].filter((x) => !spaceNow(spec, work).seen.has(x))).toEqual([]);
  });

  it("finds what a lesson gets wrong", () => {
    const base = { ...lab("day"), start: { did: ["to:8"] }, goals: [{ so: ["midday"] }] };
    expect(spaceProblems(base, { did: ["to:8", "to:12"] })).toEqual([]);
    expect(spaceProblems(base, { did: ["to:12"] })).not.toEqual([]);
    expect(spaceProblems(base, { did: ["to:8", "to:99"] })).not.toEqual([]);
    expect(spaceProblems({ ...base, use: ["place"] }, { did: ["to:8", "to:12"] })).not.toEqual([]);
    expect(spaceProblems({ ...base, use: ["to", "gravity"] }, { did: ["to:8"] })).not.toEqual([]);
  });
});

describe("the pictures", () => {
  it("can all be drawn, at every step and part of the way between", () => {
    const numbers = (x: unknown): number[] => (typeof x === "number" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(numbers) : []);
    for (const name of Object.keys(LABS) as LabName[])
      for (const figure of name === "stars" ? (Object.keys(CONSTELLATIONS) as Constellation[]) : [undefined]) {
        const spec = lab(name, { figure });
        const turned = ["", ...Object.entries(LABS[name].switches).flatMap(([k, { options }]) => options.map(([id]) => `${k}:${id}`))];
        for (const picture of LABS[name].pictures)
          for (const turn of turned)
            for (let at = 0; at <= endOf(spec); at += 3) {
              const f = frameOf(picture, { spec, now: spaceNow(spec, { did: [...(turn ? [turn] : []), `to:${at}`] }), at: Math.min(at + 0.4, endOf(spec)), t: 1, aspect: 0.8, small: false });
              expect(numbers(f).every(Number.isFinite), `${name} ${picture} ${turn} at ${at}`).toBe(true);
              expect(f.things.length).toBeGreaterThan(1);
            }
      }
  });

  it("keeps every numbered star in view, on wide and tall screens", () => {
    for (const figure of Object.keys(CONSTELLATIONS) as Constellation[])
      for (const aspect of [0.8, 1.4, 2.4]) {
        const spec = lab("stars", { figure });
        const { eye, spots } = frameOf("sky", { spec, now: spaceNow(spec, { did: [] }), at: 0, t: 0, aspect, small: false });
        for (const { at } of spots!) {
          const p = project(eye, aspect, at)!;
          expect(Math.max(Math.abs(p.x), Math.abs(p.y)), `${figure} ${aspect}`).toBeLessThan(0.94);
        }
      }
  });

  it("finds the place on the ground under a point of the picture", () => {
    const eye = { at: [0, 9, 11] as V, to: [0, 0, 0] as V, fov: 40 };
    const p = project(eye, 1.5, [2, 0, -1])!;
    const back = ground(eye, 1.5, p.x, p.y)!;
    [2, 0, -1].forEach((x, i) => expect(back[i]).toBeCloseTo(x));
    expect(ground(eye, 1.5, 0, 3)).toBeUndefined(); // the sky
  });
});
