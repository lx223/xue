// Plays the piano: single notes as the child presses keys, and whole tunes on the audio clock so that they keep time.
import type { Midi } from "../../core/piano/notes";
import type { Score } from "../../core/piano/score";
import type { BackingNote } from "../../core/piano/songs";
import { isMuted, onMuteChange } from "../speech";

/** Recordings of eleven keys (public/licenses/salamander-piano.txt). The keys between them play the nearest one, faster or slower. */
const FILES = import.meta.glob<string>("./sounds/*.mp3", { eager: true, query: "?url", import: "default" });
const RECORDED: Record<string, Midi> = { Fs2: 42, A2: 45, C3: 48, Ds3: 51, Fs3: 54, A3: 57, C4: 60, Ds4: 63, Fs4: 66, A4: 69, C5: 72 };

interface Recording {
  midi: Midi;
  buffer: AudioBuffer;
  /** Where the sound starts. Some browsers leave a short silence at the front of an MP3. */
  from: number;
}

let ctx: AudioContext | undefined;
let out: GainNode;
let recordings: Promise<Recording[]> | undefined;
let ready: Recording[] = [];

/** Safari only: play even when the phone's mute switch is on, as videos do. The microphone needs its own setting. */
type Session = Navigator & { audioSession?: { type: string } };
export function setAudioUse(purpose: "playback" | "play-and-record" | "auto") {
  const session = (navigator as Session).audioSession;
  if (session) session.type = purpose;
}

function context(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "interactive" });
    out = ctx.createGain();
    out.connect(ctx.destination);
  }
  out.gain.value = isMuted() ? 0 : 0.9;
  return ctx;
}
onMuteChange(() => void (ctx && context())); // a tune that is playing goes quiet, and comes back in time

/** Call from a tap: browsers keep sound off until the page has been touched, and phones switch it off again in the background. */
export function wakeSound() {
  const c = context();
  if (c.state !== "running") void c.resume().catch(() => undefined); // tried again on the next tap
  void loadPiano();
}

export function loadPiano(): Promise<Recording[]> {
  const c = context();
  recordings ??= Promise.all(
    Object.entries(FILES).map(async ([path, url]) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      const buffer = await c.decodeAudioData(await response.arrayBuffer());
      const heard = buffer.getChannelData(0).findIndex((x) => Math.abs(x) > 0.004);
      return { midi: RECORDED[/(\w+)\.mp3/.exec(path)![1]], buffer, from: Math.max(0, heard / buffer.sampleRate) };
    }),
  ).then(
    (all) => (ready = all),
    (e: unknown) => {
      recordings = undefined; // offline, perhaps: try again on the next tap
      console.warn("Could not load the piano sounds", e);
      return [];
    },
  );
  return recordings;
}

export const audioNow = () => context().currentTime;
/** How long after its time a sound reaches the child's ears. Bluetooth headphones can add a quarter of a second. */
const delay = () => (ctx && (ctx.outputLatency || ctx.baseLatency)) || 0;

interface Sounding {
  /** Let go of the key: the string is damped quickly, not cut off. */
  release: (at?: number) => void;
}

function strike(midi: Midi, at: number, volume: number, to: AudioNode = out): Sounding | undefined {
  if (!ready.length) return undefined;
  const c = context();
  const { buffer, from, midi: recorded } = ready.reduce((x, y) => (Math.abs(y.midi - midi) < Math.abs(x.midi - midi) ? y : x));
  const source = c.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = 2 ** ((midi - recorded) / 12);
  const gain = c.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(to);
  source.start(at, from);
  return {
    release(end = c.currentTime) {
      gain.gain.setTargetAtTime(0, end, 0.09);
      source.stop(end + 0.6);
    },
  };
}

/** The child presses a key. */
export const pressKey = (midi: Midi) => strike(midi, context().currentTime, 0.9);

function tick(at: number, strong: boolean, to: AudioNode) {
  const c = context();
  const [osc, gain] = [c.createOscillator(), c.createGain()];
  osc.frequency.value = strong ? 2400 : 1800; // well above the notes Pip listens for
  gain.gain.setValueAtTime(strong ? 0.22 : 0.12, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
  osc.connect(gain).connect(to);
  osc.start(at);
  osc.stop(at + 0.06);
}

export interface Performance {
  /** Beats since the tune began, as the child hears it. Negative while Pip counts in. */
  beat: () => number;
  stop: () => void;
}

export interface Parts {
  bpm: number;
  /** Beats to count before the tune starts. */
  countIn?: number;
  /** Play the tune itself. */
  tune?: boolean;
  backing?: BackingNote[];
  /** Tick on every beat, not only while counting in. */
  ticks?: boolean;
}

/** Plays a whole tune. Everything is put on the audio clock at once, so a busy phone can't make it stumble. */
export async function perform(score: Score, { bpm, countIn = 0, tune = false, backing = [], ticks = false }: Parts): Promise<Performance> {
  await loadPiano();
  const c = context();
  if (c.state !== "running") await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 500))]);
  const beat = 60 / bpm;
  const mix = c.createGain();
  mix.connect(out);
  const zero = c.currentTime + 0.15 + countIn * beat;
  const at = (b: number) => zero + b * beat;
  const play = (midi: Midi, start: number, beats: number, volume: number) => strike(midi, at(start), volume, mix)?.release(at(start + beats) - 0.02);
  if (tune) for (const n of score.notes) play(n.midi, n.start, n.beats, 0.9);
  for (const b of backing) play(b.midi, b.start, b.beats, b.bass ? 0.4 : 0.2);
  for (let b = -countIn; b < (ticks ? score.beats : 0); b++) tick(at(b), (b - score.pickup) % score.time === 0, mix);
  // A browser that won't start its audio clock (no sound device, say) must not leave the child waiting.
  const [started, frozen] = [performance.now(), c.state !== "running"];
  const now = () => (frozen ? zero - countIn * beat - 0.15 + (performance.now() - started) / 1000 : c.currentTime - delay());
  return {
    beat: () => (now() - zero) / beat,
    stop: () => {
      mix.gain.setTargetAtTime(0, c.currentTime, 0.03);
      setTimeout(() => mix.disconnect(), 300);
    },
  };
}


/** Leaving the piano: give the phone its sound settings back and let the audio hardware rest. */
export function sleepSound() {
  setAudioUse("auto");
  if (ctx?.state === "running") void ctx.suspend().catch(() => undefined);
}
