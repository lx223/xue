// Hears a real piano or keyboard: through a cable (Web MIDI) or the microphone. Nothing is recorded, and nothing leaves the device.
import { PianoEar } from "../../core/piano/listen";
import type { Midi } from "../../core/piano/notes";
import { isMuted, whenQuiet } from "../speech";
import { setAudioUse } from "./sound";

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
/** From striking a key to hearing it, roughly: the stretch has to fill with the new sound, twice. */
export const MIC_DELAY_S = 0.06;

/** What this website may do with the microphone, where the browser says. It never makes the browser ask. */
export async function micPermission(): Promise<PermissionStatus | undefined> {
  try {
    return await navigator.permissions.query({ name: "microphone" });
  } catch {
    return undefined;
  }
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

/** No microphone in a real room gives perfect silence. This long means the computer is holding the sound back. */
const DEAD_MS = 5000;

/**
 * Turns the microphone on, and calls `onNote` for each note it hears. Deaf while Pip is talking, whose voice has a pitch too.
 * `onLost`: it was unplugged, someone took the permission back, or no sound comes from it at all.
 */
export async function listen(onNote: (m: Midi) => void, onLost: (why: "busy" | "system") => void, hearing: { current: Hearing }): Promise<Ear> {
  setAudioUse("play-and-record");
  // The browser's clean-up is made for voices, and takes a held piano note for background noise.
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).catch((e: unknown) => {
    setAudioUse("playback");
    throw e;
  });
  for (const t of mic.getTracks()) t.onended = () => onLost("busy"); // not called by our own stop()
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = STRETCH;
  ctx.createMediaStreamSource(mic).connect(analyser); // not connected to the speakers
  const sound = new Float32Array(STRETCH);
  const ear = new PianoEar();
  const microphone = mic.getAudioTracks()[0]?.label ?? "";
  let noteAt = performance.now();
  let alive = noteAt;
  let checking = false;
  const timer = setInterval(() => {
    const talking = checking && !isMuted(); // still not quiet since the last time round
    if (!checking) {
      checking = true;
      void whenQuiet().then(() => (checking = false));
    }
    const now = performance.now();
    if (ctx.state !== "running") {
      alive = now; // paused by the browser or a phone call, which says nothing about the microphone
      void ctx.resume().catch(() => undefined);
    }
    analyser.getFloatTimeDomainData(sound);
    if (sound.some((x) => x !== 0)) alive = now;
    else if (now - alive > DEAD_MS) return onLost("system");
    const midi = ear.hear(sound, ctx.sampleRate);
    if (talking) noteAt = now;
    else if (midi !== undefined) {
      noteAt = now;
      onNote(midi);
    }
    hearing.current = { level: ear.level, talking, noteAt, microphone };
  }, EVERY_MS);
  return {
    stop() {
      clearInterval(timer);
      mic.getTracks().forEach((t) => t.stop());
      void ctx.close().catch(() => undefined);
      setAudioUse("playback");
    },
  };
}
