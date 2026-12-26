import { describe, expect, it } from "vitest";
import { MemoryEventLog } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import { computeMastery } from "../src/core/learner/mastery";
import { LESSONS, notesMetBy, stepsFor } from "../src/core/piano/course";
import { PianoEar, pitchOf } from "../src/core/piano/listen";
import { fingerFor, isWhite, keyName, letterOf, whereIs, whiteKeys } from "../src/core/piano/notes";
import { countIn, InTime, noteAt, playNote, START } from "../src/core/piano/play";
import { computePiano, nextUp, nextWay, starsFor, type Way, WAYS } from "../src/core/piano/progress";
import { parseScore } from "../src/core/piano/score";
import { backingFor, isChord, songById, SONGS } from "../src/core/piano/songs";
import { makeRng } from "../src/core/util/rng";
import { beamed, linesOf } from "../src/ui/piano/layout";

const LETTER: Record<string, string> = { C: "C right", D: "D right", E: "E right", F: "F right", G: "G right", A: "A right", c: "C left", b: "B left", a: "A left", g: "G left" };

describe("notes", () => {
  it("have names a child can follow", () => {
    expect([55, 57, 59, 60, 61, 62, 69, 72].map(keyName)).toEqual(["low G", "low A", "B", "middle C", "C sharp", "D", "A", "high C"]);
    expect(whiteKeys(55, 64).map(letterOf).join("")).toBe("GABCDE");
    expect(fingerFor(60, "left")).toBe("left thumb");
    expect(fingerFor(64, "right")).toBe("right hand, finger 3");
    expect(fingerFor(67, "right")).toBe("right little finger");
    expect(fingerFor(69, "right")).toBe("right little finger");
    expect(whereIs(62)).toBe("It's 1 white key to the right of middle C.");
    expect(whereIs(55)).toBe("It's 3 white keys to the left of middle C.");
  });
});

describe("tunes", () => {
  it("are read from text: hands, lengths, rests, short first bars and words", () => {
    const s = parseScore("g | C. D/ E2 | b z a2", 4, "Oh, one two three four_and five");
    expect(s.notes.map((n) => [n.midi, n.hand, n.start, n.beats, n.word])).toEqual([
      [55, "left", 0, 1, "Oh,"],
      [60, "right", 1, 1.5, "one"],
      [62, "right", 2.5, 0.5, "two"],
      [64, "right", 3, 2, "three"],
      [59, "left", 5, 1, "four and"],
      [57, "left", 7, 2, "five"],
    ]);
    expect(s.pickup).toBe(1);
    expect(countIn(s)).toBe(7); // 1 2 3 4, 1 2 3, and in on 4
    expect(() => parseScore("C H")).toThrow('"H"');
  });

  it.each(SONGS)("$title: full bars, a word for every note, and a chord for every bar", ({ score, chords, source, ...song }) => {
    const { bars, time, pickup } = score;
    const full = pickup ? bars.slice(1) : bars;
    full.slice(0, -1).forEach((b, i) => expect(b.beats, `bar ${i + 1}`).toBe(time));
    const last = full.at(-1)!.beats;
    expect([time, time - pickup]).toContain(last); // a short first bar may be made up for at the end
    expect(chords).toHaveLength(full.length);
    for (const c of chords) for (const name of c.split("-")) expect(isChord(name), name).toBe(true);
    if (score.notes.some((n) => n.word)) expect(score.notes.filter((n) => !n.word)).toEqual([]);
    expect(source).toBeTruthy();
    expect(backingFor({ score, chords, source, ...song }).every((b) => b.start >= pickup && b.start < score.beats)).toBe(true);
  });

  it("have as many words as notes", () => {
    // One word too many would be dropped without a sound, so count them from the outside.
    const lastWords = Object.fromEntries(SONGS.filter((s) => s.score.notes[0].word).map((s) => [s.id, s.score.notes.at(-1)!.word]));
    expect(lastWords).toEqual({
      "hello-c": "C!", "up-a-step": "home.", "hot-cross-buns": "buns!", mary: "snow.", "au-clair": "mot.", "old-macdonald": "O!", twinkle: "are.",
      "lightly-row": "boat.", "jingle-bells": "sleigh!", "yankee-doodle": "ni.", "skip-to-my-lou": "ling.", "london-bridge": "dy.",
      "frere-jacques": "dong.", "auld-lang-syne": "syne?",
    });
  });

  it("are cut into lines, with a short first bar in front of the first", () => {
    expect(linesOf(songById("happy-birthday").score, 4).map((l) => l.length)).toEqual([5, 4]);
    expect(linesOf(songById("mary").score, 2).map((l) => l.length)).toEqual([2, 2, 2, 2]);
  });

  it("join quavers in the same beat and hand", () => {
    const pairs = (tune: string) => parseScore(tune).bars.flatMap(beamed).map((p) => p.map((n) => n.index));
    expect(pairs("C/ D/ E/ F/ G2")).toEqual([[0, 1], [2, 3]]);
    expect(pairs("C. D/ b/ C/ C")).toEqual([]);
  });
});

describe("the course", () => {
  it("uses every song once, and only notes already taught", () => {
    expect(LESSONS.flatMap((l) => l.songs).sort()).toEqual(SONGS.map((s) => s.id).sort());
    for (const lesson of LESSONS) {
      const met = new Set(notesMetBy(lesson).map((n) => LETTER[n]));
      for (const id of lesson.songs) for (const n of songById(id).score.notes) expect(met, `${id} in lesson ${lesson.id}`).toContain(`${letterOf(n.midi)} ${n.hand}`);
    }
  });

  it("teaches each length of note before a song needs it", () => {
    const from: [string, (beats: number) => boolean][] = [["quavers", (b) => b === 0.5], ["waltz", (b) => b === 3], ["dots", (b) => b === 1.5]];
    for (const [id, needs] of from) {
      const before = LESSONS.slice(0, LESSONS.findIndex((l) => l.id === id));
      for (const l of before) for (const s of l.songs) expect(songById(s).score.notes.filter((n) => needs(n.beats)), s).toEqual([]);
    }
  });

  it("points at the key it asks for, and every step can be drawn", () => {
    for (const lesson of LESSONS)
      for (let seed = 0; seed < 20; seed++) {
        const steps = stepsFor(lesson, makeRng(seed));
        for (const s of steps) {
          if (s.tune) expect(parseScore(s.tune, s.kind === "look" ? s.time : 4).notes.length).toBeGreaterThan(0);
          if (s.kind === "look" && s.keys?.length === 1 && s.tune) expect(parseScore(s.tune).notes[0].midi).toBe(s.keys[0]);
          if (s.kind === "beats") expect(parseScore(s.tune).beats).toBe(s.answer);
        }
        const finds = steps.filter((s) => s.kind === "find").map((s) => s.tune);
        expect(finds.length).toBe(lesson.id === "middle-c" ? 0 : finds.length || 1);
        for (const n of lesson.newNotes) if (finds.length) expect(finds.filter((f) => f === n)).toHaveLength(2);
        finds.slice(1).forEach((f, i) => expect(f, `${lesson.id}, seed ${seed}: ${finds.join(" ")}`).not.toBe(finds[i]));
      }
  });
});

describe("marking", () => {
  const score = parseScore("C D E2 | D D C2");

  it("waits for each note, and counts the ones right first time", () => {
    const end = [60, 64, 62, 64, 62, 62, 60].reduce((t, m) => playNote(score, t, m), START);
    expect(end).toEqual({ at: 6, right: 5 });
    expect(playNote(score, { at: 1, right: 1 }, 65).slip).toBe(65);
    expect(playNote(score, end, 60)).toBe(end);
  });

  it("in time: near enough counts, once for each note", () => {
    const m = new InTime(score, 60);
    expect(m.press(60, 0.1)).toBe(0);
    expect(m.press(60, 0.2)).toBeUndefined(); // that C is done, and the next is far off
    expect(m.press(62, 0.7)).toBe(1);
    expect(m.press(65, 2)).toBeUndefined();
    expect(m.press(64, 2.6)).toBeUndefined(); // too late
    expect(m.press(62, 4.9)).toBe(4); // the nearer of two Ds
    expect([...m.hit]).toEqual([0, 1, 4]);
  });

  it("knows which note is sounding", () => {
    expect([-1, 0, 0.9, 1, 3.5, 9].map((b) => noteAt(score, b))).toEqual([-1, 0, 0, 1, 2, 5]);
  });
});

describe("progress", () => {
  const after = (...events: TutorEventBody[]) => {
    const log = new MemoryEventLog();
    events.forEach((e, i) => log.append(e, i));
    return computePiano(log.all());
  };
  const played = (song: string, way: Way, right = 13, notes = 13): TutorEventBody => ({ type: "piano_song_played", song, way, right, notes, heard: "screen" });

  it("gives each way of playing its own star, and leaves lesson mastery alone", () => {
    const p = after(played("mary", "help", 2, 26), played("mary", "alone", 10, 26), played("mary", "time", 20, 26), played("mary", "time", 26, 26));
    expect([...p.stars.get("mary")!]).toEqual(["help", "time"]);
    expect(nextWay(p, "mary")).toBe("alone");
    const log = new MemoryEventLog();
    log.append(played("mary", "help"), 0);
    expect(computeMastery(log.all(), { objectives: [], units: [] }).size).toBe(0);
  });

  it("suggests a lesson, then its songs, then the next lesson", () => {
    expect(nextUp(after())).toMatchObject({ kind: "lesson", lesson: { id: "middle-c" } });
    const lesson1: TutorEventBody = { type: "piano_lesson_done", lesson: "middle-c" };
    expect(nextUp(after(lesson1))).toEqual({ kind: "song", song: "hello-c" });
    expect(nextUp(after(lesson1, played("hello-c", "help")))).toMatchObject({ kind: "lesson", lesson: { id: "steps" } });
  });

  it("at the end, goes back to the song with the fewest stars", () => {
    const all = [...LESSONS.map((l): TutorEventBody => ({ type: "piano_lesson_done", lesson: l.id })), ...SONGS.flatMap((s) => WAYS.filter((w) => s.id !== "mary" || w === "help").map((w) => played(s.id, w)))];
    const p = after(...all);
    expect(starsFor(p, "twinkle")).toBe(3);
    expect(nextUp(p)).toEqual({ kind: "song", song: "mary" });
  });
});

describe("hearing a piano", () => {
  const RATE = 44100;
  const STRETCH = 2048;

  /** Something like a piano string: overtones that die away, the high ones faster. */
  function piano(notes: { midi: number; at: number }[], seconds: number, noise = 0.001) {
    const rng = makeRng(1);
    const out = Float32Array.from({ length: seconds * RATE }, () => noise * (rng.next() * 2 - 1));
    notes.forEach(({ midi, at }, k) => {
      const hz = 440 * 2 ** ((midi - 69) / 12);
      const end = notes[k + 1]?.at ?? seconds;
      for (let i = Math.floor(at * RATE); i < out.length; i++) {
        const t = i / RATE - at;
        const damped = i / RATE > end ? Math.exp(-(i / RATE - end) * 25) : 1;
        const attack = Math.min(1, t / 0.004);
        for (let h = 1; h <= 6; h++) out[i] += (0.2 / h) * attack * damped * Math.exp(-t * (1 + h * 0.6)) * Math.sin(2 * Math.PI * hz * h * t);
      }
    });
    return out;
  }
  function hear(sound: Float32Array) {
    const ear = new PianoEar();
    const heard: number[] = [];
    for (let end = STRETCH; end <= sound.length; end += 882) {
      const m = ear.hear(sound.subarray(end - STRETCH, end), RATE);
      if (m !== undefined) heard.push(m);
    }
    return heard;
  }

  it("names every note in the course, even on a piano that is a little out of tune", () => {
    for (let midi = 53; midi <= 72; midi++)
      for (const off of [-0.3, 0, 0.3]) expect(pitchOf(piano([{ midi: midi + off, at: 0 }], 0.1).subarray(1000, 1000 + STRETCH), RATE)?.midi, `${midi} ${off}`).toBe(midi);
  });

  it("hears a tune, with the same note twice in a row", () => {
    const tune = [55, 55, 62, 62, 64, 64, 62];
    expect(hear(piano(tune.map((midi, i) => ({ midi, at: 0.2 + i * 0.4 })), 3.2))).toEqual(tune);
  });

  it("hears one long note once, and nothing in silence or noise", () => {
    expect(hear(piano([{ midi: 60, at: 0.1 }], 2))).toEqual([60]);
    expect(hear(piano([], 1, 0.001))).toEqual([]);
    expect(hear(piano([], 1, 0.3))).toEqual([]);
  });

  it("hears a piano that reaches the microphone faintly, over the sound of the room", () => {
    // A laptop's microphone with the piano across the room. A fixed "too quiet" limit once left Pip deaf to all of this.
    const faint = (g: number, noise: number) => piano([{ midi: 60, at: 0.5 }, { midi: 64, at: 1.1 }, { midi: 67, at: 1.7 }], 2.4).map((x, i) => x * g + noise * Math.sin(i * i));
    for (const g of [1, 0.1, 0.01]) expect(hear(faint(g, 0.01 * g)), `${g}`).toEqual([60, 64, 67]);
  });

  it("gets used to a steady hum instead of hearing it as a note over and over", () => {
    const hum = Float32Array.from({ length: 5 * RATE }, (_, i) => 0.004 * Math.sin((2 * Math.PI * 200 * i) / RATE));
    expect(hear(hum)).toEqual([]);
  });

  it("only offers white keys to look for", () => {
    for (const s of SONGS) expect(s.score.notes.every((n) => isWhite(n.midi))).toBe(true);
  });
});
