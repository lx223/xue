// Works out which piano note a microphone is hearing, one short stretch of sound at a time. One note at a time only.
// The pitch is found with the McLeod method: slide the sound along itself, and see how far it moves before it matches again.
import type { Midi } from "./notes";

/** Lowest and highest pitch worth hearing, in hertz: about C3 to C6. */
const LOWEST = 125;
const HIGHEST = 1060;
/** How well the sound must match itself, from 0 to 1. Speech and claps mostly score less, a piano string about 0.98. */
const CLEAR = 0.9;
/** The first match this close to the best one is the true pitch. Later ones are whole octaves too low. */
const FIRST_PEAK = 0.93;
/** Quieter than this is silence, on any microphone. A piano across the room can be only a few times louder. */
const QUIET = 0.0004;
/** A note is at least this many times louder than the room. */
const ABOVE_ROOM = 2.5;
/** How fast Pip gets used to a noisier room, each time it listens: about three times louder in 10 seconds. */
const GET_USED = 1.002;
/** Getting this much louder means the key was struck again. */
const STRUCK = 1.5;
/** Stretches in a row that must agree, so that the clatter of the key isn't mistaken for a note. */
const AGREE = 2;
/** A new note is still getting louder for this many stretches. */
const SETTLE = 6;

export interface Heard {
  midi: Midi;
  clarity: number;
}

/** The pitch of a stretch of sound, or undefined if there isn't a clear one. */
export function pitchOf(fullSound: Float32Array, fullRate: number): Heard | undefined {
  // Half the samples are plenty for these notes, and take a quarter of the work.
  const sampleRate = fullRate / 2;
  const sound = Float32Array.from({ length: fullSound.length >> 1 }, (_, i) => (fullSound[2 * i] + fullSound[2 * i + 1]) / 2);
  const longest = Math.min(Math.ceil(sampleRate / LOWEST), Math.floor(sound.length / 2));
  const shortest = Math.floor(sampleRate / HIGHEST);
  const match = new Float32Array(longest + 2);
  for (let lag = 0; lag < match.length; lag++) {
    let [same, energy] = [0, 0];
    for (let i = 0; i + lag < sound.length; i++) {
      same += sound[i] * sound[i + lag];
      energy += sound[i] * sound[i] + sound[i + lag] * sound[i + lag];
    }
    match[lag] = energy ? (2 * same) / energy : 0;
  }
  const peaks: number[] = [];
  let lag = 1;
  while (lag <= longest && match[lag] > 0) lag++; // past the start, where any sound matches itself
  for (lag = Math.max(lag, shortest); lag <= longest; lag++) if (match[lag] > 0 && match[lag] >= match[lag - 1] && match[lag] > match[lag + 1]) peaks.push(lag);
  const best = Math.max(0, ...peaks.map((p) => match[p]));
  if (best < CLEAR) return undefined;
  const p = peaks.find((x) => match[x] >= best * FIRST_PEAK)!;
  // The true top of the peak lies between samples: fit a curve through three of them.
  const [a, b, c] = [match[p - 1], match[p], match[p + 1]];
  const period = p + (a - c) / (2 * (a - 2 * b + c) || 1);
  return { midi: Math.round(69 + 12 * Math.log2(sampleRate / period / 440)), clarity: best };
}

export const loudness = (sound: Float32Array) => Math.sqrt(sound.reduce((sum, x) => sum + x * x, 0) / sound.length);

/** Feed it the latest stretch of sound every 20 ms or so. It answers with a note once, when the note begins. */
export class PianoEar {
  private sounding?: Midi;
  private quietest = Infinity;
  private guess?: Midi;
  private agreed = 0;
  private age = 0;
  private room = Infinity;
  /** How far the last stretch of sound stood out from the room: 0 for silence, 1 for a loud note. */
  level = 0;

  hear(sound: Float32Array, sampleRate: number): Midi | undefined {
    const level = loudness(sound);
    if (level > 0) this.room = Math.min(level, this.room * GET_USED); // a microphone gives pure zeros while it starts
    const above = level / Math.max(this.room, QUIET / ABOVE_ROOM);
    this.level = Math.min(1, Math.max(0, Math.log(above / ABOVE_ROOM) / Math.log(20)));
    if (!(above >= ABOVE_ROOM)) {
      this.sounding = this.guess = undefined;
      this.quietest = Infinity;
      return undefined;
    }
    const midi = pitchOf(sound, sampleRate)?.midi;
    if (midi === undefined) return undefined;
    this.agreed = midi === this.guess ? this.agreed + 1 : 1;
    this.guess = midi;
    if (this.agreed < AGREE) return undefined;
    if (midi === this.sounding) {
      if (this.age++ < SETTLE) this.quietest = Math.max(this.quietest, level);
      else if (level <= this.quietest * STRUCK) {
        this.quietest = Math.min(this.quietest, level);
        return undefined;
      }
      if (this.age <= SETTLE) return undefined;
    }
    this.sounding = midi;
    this.quietest = level;
    this.age = 0;
    return midi;
  }
}
