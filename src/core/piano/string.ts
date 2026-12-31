// Tells a struck string from a voice. A voice has a pitch too, so both ways of listening take talking and singing for notes.
// A string is struck at once and then holds its pitch, to within a few hundredths of a semitone. A voice slides, even in a held note.
import type { Midi } from "./notes";
import type { Struck } from "./onsets";

/** Seconds after the strike: past the clatter of the key, for long enough to tell. */
const FROM_S = 0.03;
export const TELL_S = 0.26;
/** Many notes are plain sooner than that, if the score is at least CERTAIN. */
export const TELL_EARLY_S = 0.16;
export const CERTAIN = 1.5;

/** Notes struck this close together, in seconds, may be one note: a strike disturbs whatever a voice was singing just before. */
const TOGETHER_S = 0.15;

/** How far apart the measurements are, in seconds, and how much sound each takes. A shorter time to tell takes less. */
const STEP_S = 0.01;
const WIDTH_S = 0.1;
const EARLY_WIDTH_S = 0.08;
/** Seconds before the strike, to hear what was sounding already. */
const BEFORE_S = 0.02;
/** The note and its first overtones. */
const PARTS = 6;
/** Overtones of a real string are a little sharp, more so the higher they are. */
const STIFF = 0.0004;
/** Overtones fainter than this, beside the loudest, are mostly noise. */
const FAINT = 0.05;
/** A pitch that strays less than this, in cents (hundredths of a semitone), is steady. */
const STEADY = 4;

const TURN = 2 * Math.PI;

/**
 * Above 0 for a string, below for a voice. `strike`: where in `sound` the note began. `sound` must reach `until` seconds after that.
 * The weights were fitted to recordings: children and adults talking, singers, and four pianos, alone and with voices over them.
 */
export function stringScore(sound: Float32Array, rate: number, midi: Midi, strike: number, until = TELL_S): number {
  const width = Math.round((until < TELL_S ? EARLY_WIDTH_S : WIDTH_S) * rate);
  const step = Math.round(STEP_S * rate);
  const first = Math.round(strike + FROM_S * rate);
  const before = Math.round(strike - BEFORE_S * rate) - width;
  const steps = Math.floor((until * rate - FROM_S * rate - width) / step + 0.001) + 1;
  const fade = Float32Array.from({ length: width }, (_, i) => 0.5 - 0.5 * Math.cos((TURN * i) / width));

  /** How strong a frequency is in the sound from `start`, and how far through its wave. */
  const listen = (hz: number, start: number) => {
    const turn = (TURN * hz) / rate; // from one sample to the next
    const [turnCos, turnSin] = [Math.cos(turn), Math.sin(turn)];
    let [cos, sin] = [Math.cos(turn * start), Math.sin(turn * start)];
    let [re, im] = [0, 0];
    for (let i = 0; i < width; i++) {
      const x = (sound[start + i] ?? 0) * fade[i];
      re += x * cos;
      im -= x * sin;
      [cos, sin] = [cos * turnCos - sin * turnSin, sin * turnCos + cos * turnSin];
    }
    return { strength: Math.hypot(re, im), phase: Math.atan2(im, re) };
  };

  const parts = Array.from({ length: PARTS }, (_, n) => {
    const h = n + 1;
    const hz = 440 * 2 ** ((midi - 69) / 12) * h * (n ? Math.sqrt(1 + STIFF * h * h) : 1);
    const heard = Array.from({ length: steps }, (_, s) => listen(hz, first + s * step));
    // How far the wave ran ahead between two measurements says how far the pitch is from `hz`.
    const cents = heard.slice(1).map(({ phase }, s) => {
      const ahead = phase - heard[s].phase;
      return (1200 / Math.LN2 / hz) * (Math.atan2(Math.sin(ahead), Math.cos(ahead)) / TURN) * (rate / step);
    });
    const mean = cents.reduce((a, b) => a + b, 0) / cents.length;
    return {
      strength: heard.reduce((sum, x) => sum + x.strength, 0) / steps,
      strays: Math.sqrt(cents.reduce((sum, c) => sum + (c - mean) ** 2, 0) / cents.length),
      rise: 2 * Math.log((heard[0].strength + 1e-5) / (listen(hz, before).strength + 1e-5)),
    };
  });
  const loudest = Math.max(...parts.map((p) => p.strength));
  const clear = parts.filter((p) => p.strength > FAINT * loudest);
  if (!clear.length) return -Infinity; // silence
  const strays = Math.min(...clear.map((p) => p.strays));
  const steady = parts.reduce((sum, p) => sum + (p.strays < STEADY ? p.strength : 0), 0) / parts.reduce((sum, p) => sum + p.strength, 0);
  const rise = Math.min(4, Math.max(-1, ...clear.map((p) => p.rise)));
  return -2.2 * Math.log(strays + 0.5) + 0.9 * steady + 0.75 * rise - 1.5;
}

/** Holds each note back until it can be told from a voice, and lets the strings through. */
export class StringsOnly {
  private waiting: Struck[] = [];
  private last?: Struck & { score: number };

  add(...notes: Struck[]) {
    this.waiting.push(...notes);
  }

  /** `sound`: the latest, which ends at `end`, in seconds. Gives back the notes that are strings, by now. */
  tell(sound: Float32Array, rate: number, end: number, until = TELL_S, least = 0): Struck[] {
    const old = (n: Struck) => end - n.at >= until;
    const together = (a: Struck, b: Struck) => Math.abs(a.at - b.at) < TOGETHER_S;
    const ripe = this.waiting.filter((n) => old(n) && this.waiting.every((other) => old(other) || !together(n, other)));
    this.waiting = this.waiting.filter((n) => !ripe.includes(n));
    const strings: Struck[] = [];
    const scored = ripe.map((n) => ({ ...n, score: stringScore(sound, rate, n.midi, sound.length - (end - n.at) * rate, until) }));
    for (const { score, ...n } of scored.sort((a, b) => b.score - a.score)) {
      if (score <= least || (this.last && together(this.last, n) && this.last.score > score)) continue;
      this.last = { ...n, score };
      strings.push(n);
    }
    return strings;
  }
}
