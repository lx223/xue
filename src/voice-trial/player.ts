// Plays speech while it is still being made, and times it.
import type { PhononTTS } from "phonon-tts";
import { spoken } from "./spoken";

export interface Timing {
  /** From the tap to the first sound being ready. */
  firstSoundMs: number;
  /** Seconds of speech made per second of work. Below 1, the voice can't keep up. */
  timesRealTime: number;
}

/** The middle first-sound time and the slowest speed: one slow line is enough to make Pip stutter. */
export function summarise(timings: Timing[]): Timing | undefined {
  if (!timings.length) return undefined;
  const first = timings.map((t) => t.firstSoundMs).sort((a, b) => a - b);
  return { firstSoundMs: first[Math.floor(first.length / 2)], timesRealTime: Math.min(...timings.map((t) => t.timesRealTime)) };
}

let ctx: AudioContext | undefined;
let stopCurrent = () => {};

/** Call inside the tap: iOS only lets a page make sound if it starts there. */
export function unlockAudio(sampleRate: number) {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback"; // so an iPhone's silent switch doesn't mute it
  ctx ??= new AudioContext({ sampleRate });
  void ctx.resume();
}

export const stopPlaying = () => stopCurrent();

/** Say `text`. Resolves with how fast it was made once it has been made and played, or stopped (undefined). */
export async function say(tts: PhononTTS, text: string, voice: string, { silent = false } = {}): Promise<Timing | undefined> {
  stopCurrent();
  const abort = new AbortController();
  const sources: AudioBufferSourceNode[] = [];
  let release = () => {};
  const stopped = new Promise<void>((r) => (release = r));
  stopCurrent = () => {
    abort.abort();
    for (const s of sources) s.stop();
    release();
  };
  const start = performance.now();
  let first = 0;
  let samples = 0;
  let playAt = 0;
  let lastEnds: Promise<void> = Promise.resolve();
  for await (const pcm of tts.stream(spoken(text), { voice, signal: abort.signal })) {
    first ||= performance.now() - start;
    samples += pcm.length;
    if (silent || !ctx || abort.signal.aborted) continue;
    const buffer = ctx.createBuffer(1, pcm.length, tts.sampleRate);
    buffer.getChannelData(0).set(pcm);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    playAt = Math.max(playAt, ctx.currentTime);
    source.start(playAt);
    playAt += buffer.duration;
    lastEnds = new Promise((r) => (source.onended = () => r()));
    sources.push(source);
  }
  const took = performance.now() - start;
  await Promise.race([lastEnds, stopped]);
  if (abort.signal.aborted || !samples) return undefined;
  return { firstSoundMs: first, timesRealTime: samples / tts.sampleRate / (took / 1000) };
}
