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

/** Whether sound can play now. Turning it on after a tap takes a moment, so give it one. */
export async function audioRunning(): Promise<boolean> {
  if (!ctx) return false;
  if (ctx.state !== "running") await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
  return ctx.state === "running";
}

export const stopPlaying = () => stopCurrent();

/** How a line is said when somebody acts it: 1 is Pip's usual pace, and as loud as it goes. */
export interface Delivery {
  volume: number;
  rate: number;
}

/** Say `text`. Resolves with how fast it was made once it has been made and played, or stopped (undefined). */
export async function say(tts: PhononTTS, text: string, voice: string, { silent = false, how }: { silent?: boolean; how?: Delivery } = {}): Promise<Timing | undefined> {
  stopCurrent();
  const abort = new AbortController();
  const sources: AudioBufferSourceNode[] = [];
  let release = () => {};
  const stopped = new Promise<void>((r) => (release = r));
  const stop = () => {
    abort.abort();
    for (const s of sources) s.stop();
    release();
  };
  stopCurrent = stop;
  const start = performance.now();
  let first = 0;
  let samples = 0;
  let playAt = 0;
  let out: AudioNode | undefined = ctx?.destination;
  if (ctx && how) {
    const gain = ctx.createGain();
    gain.gain.value = how.volume;
    gain.connect(ctx.destination);
    out = gain;
  }
  let lastEnds: Promise<void> = Promise.resolve();
  for await (const pcm of tts.stream(spoken(text), { voice, signal: abort.signal })) {
    first ||= performance.now() - start;
    samples += pcm.length;
    if (silent || !ctx || abort.signal.aborted) continue;
    const buffer = ctx.createBuffer(1, pcm.length, tts.sampleRate);
    buffer.getChannelData(0).set(pcm);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = how?.rate ?? 1;
    source.connect(out ?? ctx.destination);
    if (playAt < ctx.currentTime) playAt = ctx.currentTime + 0.05; // a little room for the next piece to arrive in
    source.start(playAt);
    playAt += buffer.duration / source.playbackRate.value;
    lastEnds = new Promise((r) => (source.onended = () => r()));
    sources.push(source);
  }
  const took = performance.now() - start;
  if (ctx && !silent) {
    // If the sound stops part-way (a locked screen, a phone call) the last piece never ends, so don't wait for ever.
    const left = Math.max(0, playAt - ctx.currentTime);
    const waited = setTimeout(stop, left * 1000 + 2000);
    await Promise.race([lastEnds, stopped]);
    clearTimeout(waited);
  }
  if (abort.signal.aborted || !samples) return undefined;
  return { firstSoundMs: first, timesRealTime: samples / tts.sampleRate / (took / 1000) };
}
