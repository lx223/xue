// A quick "ta-da!" for a right answer, made on the spot, so there is no sound file to download.
import { isMuted, onMuteChange } from "../speech";

/** Seconds from the start, and hertz: up a C major chord, then the whole chord at once. */
const NOTES = [
  [0, 523.25],
  [0.08, 659.25],
  [0.16, 783.99],
  [0.26, 1046.5],
  [0.26, 783.99],
  [0.26, 659.25],
] as const;
const VOLUME = 0.09; // under Pip's voice
const RING_S = 0.6;

let ctx: AudioContext | undefined;
let out: GainNode;
onMuteChange(() => void (ctx && (out.gain.value = isMuted() ? 0 : VOLUME)));

/** Call straight after a tap or a key, or the browser may keep it silent. */
export function playFanfare() {
  if (isMuted()) return;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.connect(ctx.destination);
  }
  out.gain.value = VOLUME;
  if (ctx.state !== "running") void ctx.resume().catch(() => undefined); // the cheer goes on without it
  for (const [after, pitch] of NOTES) {
    const at = ctx.currentTime + after;
    const [osc, gain] = [ctx.createOscillator(), ctx.createGain()];
    osc.type = "triangle";
    osc.frequency.value = pitch;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(1, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, at + RING_S);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + RING_S);
  }
}
