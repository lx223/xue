// A quick "ta-da!" for a right answer, and a clap for a high five, made on the spot, so there is no sound file to download.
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

/** The place to play into, or nothing when muted. Ask straight after a tap or a key, or the browser may keep it silent. */
function speaker(): AudioContext | undefined {
  if (isMuted()) return;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.connect(ctx.destination);
  }
  out.gain.value = VOLUME;
  if (ctx.state !== "running") void ctx.resume().catch(() => undefined); // the cheer goes on without it
  return ctx;
}

export function playFanfare() {
  const ctx = speaker();
  if (!ctx) return;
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

const CLAP_S = 0.12;
const CLAP_VOLUME = 5; // against the fanfare's: a clap is over before it's loud

/** Hands meeting: a very short burst of noise. */
export function playClap() {
  const ctx = speaker();
  if (!ctx) return;
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * CLAP_S), ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 4;
  const [source, band, gain] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain()];
  source.buffer = noise;
  band.type = "bandpass";
  band.frequency.value = 1300;
  band.Q.value = 0.7;
  gain.gain.value = CLAP_VOLUME;
  source.connect(band).connect(gain).connect(out);
  source.start();
}
