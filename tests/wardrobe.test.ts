// Collecting decorations for Pip: what earns one, and that nothing is ever taken away.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Box3, type Object3D } from "three";
import { BODIES, COLOURS, DECORATIONS, findDecoration, type Look, OUTFITS, PLAIN, playing, SLOTS, wearing } from "../src/core/pip/decorations";
import { DANCES, FIRST_MOVE, GREETINGS, moveFor, type MoveId, MOVES, playFor } from "../src/core/pip/moves";
import { FACTS_PER_CHOICE, onlyOwned, toggle, wardrobe } from "../src/core/pip/wardrobe";
import type { TutorEvent, TutorEventBody } from "../src/core/events/types";
import { ALL_FACTS } from "../src/core/tables/facts";
import { DAY } from "../src/core/util/clock";
import { allParts, buildSpecies } from "../src/pip3d/bodies";
import { STEPS } from "../src/pip3d/dances";
import { buildDecoration } from "../src/pip3d/decorations";
import { OFFERS } from "../src/pip3d/greetings";
import { clay } from "../src/pip3d/parts";
import { STILL_AT, type Strike, STRIKES } from "../src/pip3d/poses";
import { Buddy } from "../src/ui/Buddy";
import { parseLook } from "../src/ui/pip-look";

const history = (...bodies: TutorEventBody[]) => bodies.map((b, i) => ({ ...b, id: String(i), at: i }) as TutorEvent);
const quiz = (unit: string, outcome: string): TutorEventBody => ({ type: "stage_result", unit, stage: "quiz", outcome });
const chose = (decoration: string): TutorEventBody => ({ type: "decoration_chosen", decoration });
const learnMove = (move: string): TutorEventBody => ({ type: "move_chosen", move });
const fact = (i: number, correct = true, attempt: 1 | 2 = 1): TutorEventBody => ({ type: "fact_answered", ...ALL_FACTS[i], form: "product", attempt, correct, ms: 1, response: 0 });
const learnFacts = (n: number) => Array.from({ length: n }, (_, i) => [fact(i), fact(i)]).flat();
const choices = (...b: TutorEventBody[]) => wardrobe(history(...b)).choices;

describe("earning a decoration", () => {
  it("gives a new child one choice", () => {
    expect(choices()).toBe(1);
    expect(choices(chose("crown"))).toBe(0);
  });

  it("gives one for each lesson learnt, once", () => {
    expect(choices(quiz("a", "pass"), quiz("b", "pass"))).toBe(3);
    expect(choices(quiz("a", "pass"), quiz("a", "pass"))).toBe(2);
    expect(choices(quiz("a", "fail"))).toBe(1);
    expect(choices({ type: "stage_result", unit: "a", stage: "check", outcome: "known" })).toBe(2);
  });

  it("gives one for every few times tables facts", () => {
    expect(choices(...learnFacts(FACTS_PER_CHOICE - 1))).toBe(1);
    expect(choices(...learnFacts(FACTS_PER_CHOICE))).toBe(2);
  });

  it("never takes one back when something is forgotten", () => {
    const learnt = [quiz("a", "pass"), ...learnFacts(FACTS_PER_CHOICE)];
    const before = choices(...learnt);
    const forgotten: TutorEventBody[] = [{ type: "stage_result", unit: "a", stage: "revisit", outcome: "fail" }, fact(0, false), fact(0, false, 2)];
    expect(choices(...learnt, ...forgotten)).toBe(before);
  });

  it("doesn't depend on when the child plays", () => {
    const events = history(quiz("a", "pass"), chose("crown"));
    const later = events.map((e, i) => ({ ...e, at: e.at + i * 400 * DAY }));
    expect(wardrobe(later)).toEqual(wardrobe(events));
  });

  it("stops offering choices once everything is collected", () => {
    const lessons = Array.from({ length: 100 }, (_, i) => quiz(`u${i}`, "pass"));
    const everyMove = MOVES.map((m) => learnMove(m.id));
    expect(choices(...lessons, ...DECORATIONS.map((d) => chose(d.id)), ...everyMove)).toBe(0);
    expect(choices(...lessons), "one move is free").toBe(DECORATIONS.length + MOVES.length - 1);
  });

  it("lets a choice go on a dance or greeting instead", () => {
    expect(choices(quiz("a", "pass"), learnMove("floss"))).toBe(1);
    expect(choices(quiz("a", "pass"), learnMove("floss"), chose("crown"))).toBe(0);
    expect(choices(learnMove(FIRST_MOVE)), "everyone has it already").toBe(1);
    expect(choices(learnMove("gone"))).toBe(1);
    expect(wardrobe(history(learnMove("floss"))).moves).toEqual(new Set([FIRST_MOVE, "floss"]));
    expect(wardrobe([]).moves).toEqual(new Set([FIRST_MOVE]));
  });
});

describe("what Pip wears", () => {
  const crown = findDecoration("crown")!;
  const scarf = findDecoration("scarf")!;

  it("puts one thing in each place, and takes it off again", () => {
    const both = toggle(toggle(PLAIN, crown), scarf);
    expect(both.worn).toEqual({ hat: "crown", neck: "scarf" });
    expect(toggle(both, findDecoration("top-hat")!).worn).toEqual({ hat: "top-hat", neck: "scarf" });
    expect(toggle(both, crown).worn).toEqual({ neck: "scarf" });
  });

  it("only keeps what the child owns", () => {
    const look: Look = { body: "cat", colour: "pink", worn: { hat: "crown", neck: "scarf" } };
    expect(onlyOwned(look, new Set(["scarf"]))).toEqual({ body: "cat", colour: "pink", worn: { neck: "scarf" } });
  });

  it("reads a saved look, and ignores what it doesn't know", () => {
    expect(parseLook(JSON.stringify({ body: "unicorn", colour: "pink", worn: { hat: "crown", neck: "gone", face: "scarf" } }))).toEqual({ body: "unicorn", colour: "pink", worn: { hat: "crown" } });
    expect(parseLook('{"colour":"pink","worn":{}}'), "saved before there were bodies").toEqual({ body: "pip", colour: "pink", worn: {} });
    expect(parseLook('{"body":"gone"}').body).toBe("pip");
    for (const bad of [null, "", "{", "null", "3"]) expect(parseLook(bad)).toEqual(PLAIN);
    expect(parseLook('{"colour":"tartan"}')).toEqual(PLAIN);
  });

  it("draws Pip flat until 3D is ready", () => {
    expect(renderToStaticMarkup(h(Buddy, { mood: "wow" }))).toContain('<svg viewBox="0 0 200 200"');
  });
});

describe("the catalogue", () => {
  it("has different ids and a choice for every place", () => {
    expect(new Set(DECORATIONS.map((d) => d.id)).size).toBe(DECORATIONS.length);
    for (const slot of SLOTS) expect(DECORATIONS.filter((d) => d.slot === slot).length, slot).toBeGreaterThanOrEqual(4);
    expect(new Set(COLOURS.map((c) => c.id)).size).toBe(COLOURS.length);
    expect(new Set(BODIES.map((b) => b.id)).size).toBe(BODIES.length);
  });

  it("knows who Pip is dressed up as", () => {
    for (const o of OUTFITS) {
      expect(playing({ ...PLAIN, worn: wearing(o) })).toBe(o.id);
      expect(playing({ ...PLAIN, worn: { suit: wearing(o).suit } }), "the clothes are enough").toBe(o.id);
    }
    expect(playing({ ...PLAIN, body: "wukong" })).toBe("wukong");
    expect(playing({ ...PLAIN, body: "wukong", worn: wearing(OUTFITS[0]) }), "clothes come first").toBe(OUTFITS[0].id);
    expect(playing({ ...PLAIN, body: "unicorn", worn: { hat: "crown" } })).toBeUndefined();
  });

  const SHAPES: Record<string, (t: number, met?: number) => Strike> = { ...STRIKES, ...STEPS, ...OFFERS };
  const joined = Object.keys(OFFERS).map((id): [string, boolean] => [id, true]);
  it.each([...Object.keys(SHAPES).map((id): [string, boolean] => [id, false]), ...joined])("the %s celebration stays in the picture (joined in: %s)", (id, met) => {
    for (let t = 0; t < 8; t += 0.05) {
      const { up = 0, side = 0, held, free, feet = [0, 0] } = SHAPES[id](t, met ? t : undefined);
      expect(up).toBeGreaterThanOrEqual(0);
      expect(up).toBeLessThanOrEqual(0.22);
      expect(Math.abs(side)).toBeLessThanOrEqual(0.1);
      for (const lift of feet) expect(lift).toBeGreaterThanOrEqual(0);
      for (const arm of [held, free]) if (arm) expect(Math.abs(arm.to[0])).toBeLessThanOrEqual(1.3);
    }
    expect(SHAPES[id](STILL_AT), "seen even where nothing moves").not.toEqual({});
  });

  const pirate: Look = { ...PLAIN, worn: wearing(OUTFITS.find((o) => o.id === "pirate")!) };
  const show = (look: Look, ...ids: MoveId[]) => Array.from({ length: 30 }, (_, turn) => moveFor(turn, look, new Set(ids)));

  it("takes turns between the ways to celebrate, and gets round to all of them", () => {
    for (const look of [PLAIN, pirate]) {
      const moves = show(look, ...MOVES.map((m) => m.id));
      expect(new Set(moves.flatMap((m) => m.dance ?? []))).toEqual(new Set(DANCES.map((d) => d.id)));
      expect(new Set(moves.flatMap((m) => m.greeting ?? []))).toEqual(new Set(GREETINGS));
      expect(moves.filter((m) => m.greeting), "they last longer, so not too often").toHaveLength(10);
      for (const [i, m] of moves.slice(1).entries()) expect(m).not.toEqual(moves[i]);
    }
    expect(show(pirate, ...MOVES.map((m) => m.id)).filter((m) => !m.dance && !m.greeting), "the pirate's own pose").toHaveLength(10);
  });

  it("celebrates only with the moves the child has", () => {
    for (const look of [PLAIN, pirate]) {
      const first = show(look, FIRST_MOVE);
      expect(first.every((m) => !m.dance)).toBe(true);
      expect(first.filter((m) => m.greeting).map((m) => m.greeting!.id)).toEqual(Array(10).fill(FIRST_MOVE));
      expect(show(look, FIRST_MOVE, "floss").filter((m) => m.dance).length, "often enough to be seen soon").toBeGreaterThanOrEqual(10);
      expect(new Set(show(look, FIRST_MOVE, "floss").flatMap((m) => m.dance ?? []))).toEqual(new Set(["floss"]));
    }
  });

  it("answers taps with a greeting, then a celebration, from the moves the child has", () => {
    const taps = (...ids: MoveId[]) => Array.from({ length: 60 }, (_, turn) => playFor(turn, new Set(ids)));
    for (const [i, m] of taps(FIRST_MOVE).entries()) expect(m.greeting?.id ?? m.dance).toBe(i % 2 ? undefined : FIRST_MOVE);
    expect(new Set(taps(FIRST_MOVE, "floss").flatMap((m) => m.dance ?? []))).toEqual(new Set(["floss"]));
    const all = taps(...MOVES.map((m) => m.id));
    expect(new Set(all.flatMap((m) => m.dance ?? m.greeting?.id ?? []))).toEqual(new Set(MOVES.map((m) => m.id)));
  });

  it("has outfits whose pieces can all be worn together, with clothes and shoes", () => {
    for (const o of OUTFITS) {
      const worn = wearing(o);
      expect(Object.values(worn), o.id).toEqual(o.pieces);
      for (const slot of ["hat", "suit", "feet", "hand"] as const) expect(worn[slot], `${o.id}: ${slot}`).toBeDefined();
    }
    const pieces = OUTFITS.flatMap((o) => o.pieces);
    expect(new Set(pieces).size, "a piece belongs to one outfit").toBe(pieces.length);
  });

  const fits = (shape: Object3D) => {
    const box = new Box3().setFromObject(shape);
    expect(box.isEmpty()).toBe(false);
    expect(box.max.y).toBeLessThanOrEqual(1.9);
    expect(box.min.y).toBeGreaterThanOrEqual(-1.15);
    expect(Math.max(-box.min.x, box.max.x)).toBeLessThanOrEqual(1.7);
  };
  it.each(DECORATIONS.map((d) => [d.id]))("%s fits in Pip's picture", (id) => fits(buildDecoration(id)));
  it.each(BODIES.map((b) => [b.id]))("%s fits in Pip's picture", (id) => {
    const paint = clay("#ffffff");
    fits(allParts(buildSpecies(id, { skin: paint, pale: paint, dark: paint })));
  });
});
