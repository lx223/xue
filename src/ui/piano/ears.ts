// Hears a real piano or keyboard: through a cable (Web MIDI) or the microphone. Nothing is recorded, and nothing leaves the device.
import { PianoEar } from "../../core/piano/listen";
import type { Midi } from "../../core/piano/notes";
import { CERTAIN, StringsOnly, TELL_EARLY_S } from "../../core/piano/string";
import { isMuted, whenQuiet } from "../speech";
import type { FromEar, Start } from "./ear.worker";
import { setAudioUse } from "./sound";
import tapUrl from "./tap.worklet.ts?worker&url";

export interface Ear {
  stop: () => void;
}

/** Safari has no Web MIDI, on iPhones, iPads or Macs. */
export const canPlugIn = () => "requestMIDIAccess" in navigator;
export const canListen = () => !!navigator.mediaDevices?.getUserMedia;

const NOTE_ON = 0x90;

/** Calls `onNote` for each key pressed on any keyboard that is plugged in, now or later. `onCount` says how many there are. */
export async function plugIn(onNote: (m: Midi) => void, onCount: (n: number) => void): Promise<Ear> {
  const access = await navigator.requestMIDIAccess();
  const heard = (e: MIDIMessageEvent) => {
    const [status, midi, force] = e.data ?? [];
    if ((status & 0xf0) === NOTE_ON && force > 0) onNote(midi); // force 0 means the key was let go
  };
  const connect = () => {
    const inputs = [...access.inputs.values()].filter((i) => i.state === "connected");
    for (const i of inputs) i.onmidimessage = heard;
    onCount(inputs.length);
  };
  access.onstatechange = connect;
  connect();
  return {
    stop() {
      access.onstatechange = null;
      for (const i of access.inputs.values()) i.onmidimessage = null;
    },
  };
}

const EVERY_MS = 20;
const STRETCH = 2048; // samples, about 45 ms: enough for the lowest note in the course
/** From striking a key to hearing it with PianoEar, roughly: the stretch has to fill with the new sound, twice. */
const PIANO_EAR_DELAY_S = 0.06;
/** Enough sound to look back at a whole note, from before it began until it can be told from a voice. */
const LOOK_BACK_S = 0.42;
/** Basic Pitch turns up a silent room until it hears notes in it. Don't believe it unless there was a real sound by then, give or take this. */
const SOUND_MS = 150;
/** The two ways of listening agree this closely on when a note was struck. */
const SAME_MS = 120;

/** What this website may do with the microphone, where the browser says. It never makes the browser ask. */
export async function micPermission(): Promise<PermissionStatus | undefined> {
  try {
    return await navigator.permissions.query({ name: "microphone" });
  } catch {
    return undefined;
  }
}

/** A note, struck `ago` seconds ago. `sure`: false for a first guess, which only counts if it is the note the child was to play. */
export interface Played {
  midi: Midi;
  ago: number;
  sure: boolean;
  /** It may be the last note, still ringing, rather than a new one. */
  ringing?: boolean;
}

/** What the microphone is picking up at this moment. */
export interface Hearing {
  /** From 0, as quiet as the room, to 1. */
  level: number;
  /** Pip is speaking, and can't listen at the same time. */
  talking: boolean;
  /** When the last note was heard, or when listening began, by performance.now(). */
  noteAt: number;
  /** The microphone's name: it may not be the one the child thinks it is. */
  microphone: string;
}
export const SILENCE: Hearing = { level: 0, talking: false, noteAt: 0, microphone: "" };

/**
 * Pip has to hear the room before the piano. A note already sounding when it starts to listen is taken for the noise of the
 * room, and missed. This many stretches of sound are enough, and a microphone that gives none is waited for only so long.
 */
const ROOM_STRETCHES = 5;
const ROOM_MS = 1000;

/** No microphone in a real room gives perfect silence. This long means the computer is holding the sound back. */
const DEAD_MS = 5000;

/**
 * Turns the microphone on, and is ready once it has heard the room. Calls `onNote` for each note it hears. `onNote` says whether it took the note. Deaf while Pip is talking, whose voice has a pitch too.
 * `onLost`: it was unplugged, someone took the permission back, or no sound comes from it at all.
 */
export async function listen(onNote: (p: Played) => boolean, onLost: (why: "busy" | "system") => void, hearing: { current: Hearing }): Promise<Ear> {
  setAudioUse("play-and-record");
  // The browser's clean-up is made for voices, and takes a held piano note for background noise.
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).catch((e: unknown) => {
    setAudioUse("playback");
    throw e;
  });
  for (const t of mic.getTracks()) t.onended = () => onLost("busy"); // not called by our own stop()
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2 ** Math.ceil(Math.log2(LOOK_BACK_S * ctx.sampleRate));
  ctx.createMediaStreamSource(mic).connect(analyser); // not connected to the speakers
  const past = new Float32Array(analyser.fftSize);
  const sound = past.subarray(-STRETCH);
  const ear = new PianoEar();
  const microphone = mic.getAudioTracks()[0]?.label ?? "";
  let noteAt = performance.now();
  let alive = noteAt;
  let soundAt = -Infinity;
  let room = 0;
  let heardRoom = () => {};
  const ready = new Promise<void>((done) => (heardRoom = done));
  let checking = false;
  let talking = false;
  let taken = -Infinity; // when the last note that `onNote` took was struck
  const heard = (p: Played) => {
    const now = performance.now();
    const struck = now - p.ago * 1000;
    if (talking || soundAt < struck - SOUND_MS) return;
    if (p.sure && struck < taken + SAME_MS) return; // the same note, for certain this time, or an older one it set ringing again
    const took = onNote(p);
    if (took) taken = struck;
    if (took || p.sure) noteAt = now;
  };
  const best = betterEar(ctx, mic, (midi, ago) => heard({ midi, ago, sure: true }));
  const guesses = new StringsOnly();
  const timer = setInterval(() => {
    talking = checking && !isMuted(); // still not quiet since the last time round
    if (!checking) {
      checking = true;
      void whenQuiet().then(() => (checking = false));
    }
    const now = performance.now();
    if (ctx.state !== "running") {
      alive = now; // paused by the browser or a phone call, which says nothing about the microphone
      void ctx.resume().catch(() => undefined);
    }
    analyser.getFloatTimeDomainData(past);
    if (sound.some((x) => x !== 0)) {
      alive = now;
      room++;
    } else if (now - alive > DEAD_MS) return onLost("system");
    const midi = ear.hear(sound, ctx.sampleRate);
    if (ear.level > 0) soundAt = now;
    if (talking) noteAt = now;
    if (midi !== undefined && !talking) guesses.add({ midi, at: now / 1000 - PIANO_EAR_DELAY_S });
    for (const n of guesses.tell(past, ctx.sampleRate, now / 1000, ...(best.ready ? ([TELL_EARLY_S, CERTAIN] as const) : [])))
      heard({ midi: n.midi, ago: now / 1000 - n.at, sure: !best.ready, ringing: true });
    hearing.current = { level: ear.level, talking, noteAt, microphone };
    if (room >= ROOM_STRETCHES) heardRoom();
  }, EVERY_MS);
  await Promise.race([ready, new Promise((r) => setTimeout(r, ROOM_MS))]);
  return {
    stop() {
      clearInterval(timer);
      best.stop();
      mic.getTracks().forEach((t) => t.stop());
      void ctx.close().catch(() => undefined);
      setAudioUse("playback");
    },
  };
}

/**
 * Spotify's Basic Pitch, which hears a note even while others ring on. It needs a moment and 1.5 MB to start, and a fairly
 * quick device. Until it is `ready`, or if it can't run here, PianoEar hears the notes. After that, PianoEar only makes the
 * first guess, a little sooner, so that a right note lights up at once.
 */
function betterEar(ctx: AudioContext, mic: MediaStream, onNote: (m: Midi, ago: number) => void): Ear & { ready: boolean } {
  const worker = new Worker(new URL("./ear.worker.ts", import.meta.url), { type: "module" });
  const ear = { ready: false, stop: () => worker.terminate() };
  const giveUp = (why: unknown) => {
    console.warn("Pip listens in the simpler way", why);
    ear.ready = false;
    worker.terminate();
  };
  worker.onerror = (e) => giveUp(e.message);
  worker.onmessage = ({ data }: MessageEvent<FromEar>) => {
    if (data.type === "note") return void (ear.ready && onNote(data.midi, ctx.currentTime - data.at));
    if (data.type === "ready") ear.ready = true;
    else giveUp(data.type === "slow" ? "slow device" : data.why);
  };
  ctx.audioWorklet
    .addModule(tapUrl)
    .then(() => {
      const tap = new AudioWorkletNode(ctx, "tap", { numberOfOutputs: 0, channelCount: 1, channelCountMode: "explicit" });
      // The model works at half the microphone's rate: take away what that rate can't hold, far above any note here.
      const [soft, softer] = [0.54, 1.31].map((Q) => new BiquadFilterNode(ctx, { type: "lowpass", frequency: 8000, Q }));
      ctx.createMediaStreamSource(mic).connect(soft).connect(softer).connect(tap);
      const { port1, port2 } = new MessageChannel();
      tap.port.postMessage(port1, [port1]);
      worker.postMessage({ rate: ctx.sampleRate, sound: port2 } satisfies Start, [port2]);
    })
    .catch(giveUp);
  return ear;
}
