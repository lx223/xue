// The noises and the music of the sound editor, made on the spot, so there are no sound files to download.
import { isMuted, onMuteChange } from "../ui/speech";

let ctx: AudioContext | undefined;
let out: GainNode;
/** Call from a tap: browsers keep sound off until the page has been touched. */
function context(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.connect(ctx.destination);
  }
  out.gain.value = isMuted() ? 0 : 1;
  if (ctx.state !== "running") void ctx.resume().catch(() => undefined); // the recording is still shown as it plays
  return ctx;
}
onMuteChange(() => void (ctx && (out.gain.value = isMuted() ? 0 : 1)));

/** Bursts of hiss: seconds from the start, how long, and how low it sounds. */
const NOISES: Record<string, [at: number, long: number, pitch: number][]> = {
  cough: [
    [0, 0.16, 900],
    [0.24, 0.22, 700],
  ],
  bang: [[0, 0.4, 160]],
  tap: [[0, 0.12, 240]],
};
export function playNoise(name: string) {
  const c = context();
  for (const [at, long, pitch] of NOISES[name] ?? []) {
    const hiss = c.createBuffer(1, Math.ceil(c.sampleRate * long), c.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const source = c.createBufferSource();
    source.buffer = hiss;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = pitch;
    const gain = c.createGain();
    gain.gain.value = 0.7;
    source.connect(filter).connect(gain).connect(out);
    source.start(c.currentTime + at);
  }
}

const TUNE = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46];
const BEAT_S = 0.24;
const VOLUMES = [0, 0.03, 0.09, 0.32];
/** Play the music track, this loud, until the returned function is called. */
export function playMusic(level: number): () => void {
  const c = context();
  const gain = c.createGain();
  gain.gain.value = VOLUMES[level];
  gain.connect(out);
  let [beat, next] = [0, c.currentTime + 0.05];
  const ahead = () => {
    for (; next < c.currentTime + 0.6; next += BEAT_S) {
      const [osc, note] = [c.createOscillator(), c.createGain()];
      osc.type = "triangle";
      osc.frequency.value = TUNE[beat++ % TUNE.length];
      note.gain.setValueAtTime(1, next);
      note.gain.exponentialRampToValueAtTime(0.01, next + BEAT_S * 1.4);
      osc.connect(note).connect(gain);
      osc.start(next);
      osc.stop(next + BEAT_S * 1.5);
    }
  };
  ahead();
  const timer = setInterval(ahead, 200);
  return () => {
    clearInterval(timer);
    gain.gain.setTargetAtTime(0, c.currentTime, 0.08);
  };
}

/** One note that dies away: this many wobbles in a second, this loud (0 to 1), for this long. */
export function playNote(pitch: number, loud: number, seconds: number) {
  const c = context();
  const [osc, gain] = [c.createOscillator(), c.createGain()];
  osc.type = "triangle";
  osc.frequency.value = pitch;
  gain.gain.setValueAtTime(Math.max(0.002, loud * 0.4), c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + seconds);
  osc.connect(gain).connect(out);
  osc.start();
  osc.stop(c.currentTime + seconds);
}
