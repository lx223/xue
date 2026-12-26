// Turns what Spotify's Basic Pitch model says about a stretch of sound into the piano keys that were just struck.
// The model gives two scores for each of 88 keys, every 12 ms: "a note is sounding" and "a note is starting".
// It hears several notes at once, so a key that is still ringing doesn't hide the next one.
import type { Midi } from "./notes";

/** What the model takes: this many samples at this rate, just under 2 seconds. */
export const MODEL_RATE = 22050;
export const MODEL_SAMPLES = 43844;
const FRAME_S = 256 / MODEL_RATE;
const KEYS = 88;
const LOWEST_KEY: Midi = 21;

/** C3 to C6: the course's notes and an octave each way. */
const RANGE: [Midi, Midi] = [48, 84];
/** Scores from 0 to 1. Measured on recordings of five pianos: lower lets in notes nobody played, higher misses soft ones. */
const STARTING = 0.6;
const SOUNDING = 0.5;
/** The newest frames change once the model has heard what follows, so they wait for the next look. */
const WAIT_FRAMES = 5;
/** A soft start can also gain score by the next look, so read a few frames again. */
const AGAIN_FRAMES = 3;
/** The same key can't be struck again this soon. */
const AGAIN_S = 0.15;
/** Semitones from a string to its overtones, which the model sometimes takes for keys of their own. */
const OVERTONES = [12, 19, 24];

export interface Struck {
  midi: Midi;
  /** When, in the same seconds as `end`. */
  at: number;
}

export class OnsetReader {
  private readTo = 0;
  private last = new Map<Midi, number>();

  /** `sounding` and `starting`: one row of 88 keys per frame, the newest last. `end`: the time of the newest, in seconds. */
  read(sounding: ArrayLike<number>, starting: ArrayLike<number>, end: number): Struck[] {
    const frames = starting.length / KEYS;
    const to = frames - WAIT_FRAMES;
    const from = Math.max(0, to - Math.ceil((end - this.readTo) / FRAME_S) - AGAIN_FRAMES);
    this.readTo = end;
    const found: (Struck & { score: number })[] = [];
    for (let midi = RANGE[0]; midi <= RANGE[1]; midi++) {
      const score = (row: ArrayLike<number>, f: number) => row[f * KEYS + midi - LOWEST_KEY];
      let best = from;
      for (let f = from; f < to; f++) if (score(starting, f) > score(starting, best)) best = f;
      let sound = 0;
      for (let f = best; f < Math.min(frames, best + 4); f++) sound = Math.max(sound, score(sounding, f));
      if (score(starting, best) > STARTING && sound > SOUNDING) found.push({ midi, at: end - (frames - best) * FRAME_S, score: score(starting, best) });
    }
    return found
      .filter(({ midi, at }) => at - (this.last.get(midi) ?? -Infinity) >= AGAIN_S && !found.some((f) => OVERTONES.includes(midi - f.midi)))
      .sort((a, b) => b.score - a.score)
      .map(({ midi, at }) => {
        this.last.set(midi, at);
        return { midi, at };
      });
  }
}
