// Pip's natural voice (Phonon), made on this device: loading it, and stepping aside when the device can't manage it.
// speech.ts uses it when it is ready, and the browser's own voice until then or instead.
import type { PhononTTS } from "phonon-tts";
import { audioRunning, say, stopPlaying, unlockAudio } from "./player";
import { DEVICE_VOICE, voiceFiles } from "./voices";

/** Below this many seconds of speech per second of work, a voice that keeps up in the test would stutter in a lesson. */
const FAST_ENOUGH = 1.3;
const SAMPLE_RATE = 24_000;

/** Why this device doesn't use the natural voice. Remembered, so it isn't downloaded and tried again on every visit. */
export type Trouble = "slow" | "crashed";
const TROUBLE_KEY = "tutor.voice.trouble";
const STARTING_KEY = "tutor.voice.starting"; // still set after a reload if the page ran out of memory

const store = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage is blocked: nothing is remembered */
  }
};
const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

let wanted: string = DEVICE_VOICE;
let tts: PhononTTS | undefined;
let loading: Promise<void> | undefined;
let slowLines = 0;

export function voiceTrouble(): Trouble | null {
  return stored(TROUBLE_KEY) as Trouble | null;
}

/** On a phone connection, or with data saving on, don't fetch 65 MB nobody asked for. Only Chrome says which it is. */
function savingData(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; type?: string } }).connection;
  return !!c?.saveData || c?.type === "cellular";
}

/** Use this voice from now on, and start getting it ready. */
export function chooseVoice(id: string) {
  wanted = id;
  if (stored(STARTING_KEY)) {
    store(STARTING_KEY, null);
    store(TROUBLE_KEY, "crashed");
  }
  if (id === DEVICE_VOICE || !__NATURAL_VOICE__ || voiceTrouble()) return unload();
  // A page may only make sound once it has been tapped, and iOS stops it again after a call or a locked screen.
  for (const e of ["click", "touchend", "keydown"]) document.addEventListener(e, unlock, true);
  if (!tts && !loading && !savingData()) loading = load().finally(() => (loading = undefined));
}

/** Forget that the voice didn't work here, so that chooseVoice() tries it again. */
export const forgetTrouble = () => store(TROUBLE_KEY, null);

const unlock = () => unlockAudio(SAMPLE_RATE);

function unload() {
  for (const e of ["click", "touchend", "keydown"]) document.removeEventListener(e, unlock, true);
  tts?.dispose();
  tts = undefined;
}

function giveUp(why: Trouble) {
  store(TROUBLE_KEY, why);
  unload();
}

async function load() {
  // From when the download is in until the first words are made is when a page runs out of memory. Leaving the page, or
  // the browser clearing it away in the background, isn't that.
  let starting = false;
  const mark = () => store(STARTING_KEY, starting && document.visibilityState === "visible" ? "1" : null);
  document.addEventListener("visibilitychange", mark);
  const leaving = () => store(STARTING_KEY, null);
  addEventListener("pagehide", leaving);
  let made: PhononTTS | undefined;
  try {
    const { PhononTTS } = await import("phonon-tts");
    made = await PhononTTS.load({
      lang: "en",
      model: { ...voiceFiles(), defaultVoice: wanted },
      onProgress: ({ file, loaded, total }) => {
        if (file !== "weights" || starting || loaded !== total) return;
        starting = true;
        mark();
      },
    });
    // The first go also warms the engine up, so the better of two is what a lesson will get.
    let best = 0;
    for (let i = 0; i < 2 && best < FAST_ENOUGH; i++) {
      const start = performance.now();
      const pcm = await made.synth("Hello! Shall we learn something new today?");
      best = Math.max(best, pcm.length / made.sampleRate / ((performance.now() - start) / 1000));
    }
    if (best < FAST_ENOUGH) {
      giveUp("slow");
      made.dispose();
    } else if (wanted === DEVICE_VOICE) made.dispose(); // changed their mind meanwhile
    else tts = made;
  } catch (e) {
    // Most likely the download failed. The next visit tries again.
    made?.dispose();
    console.warn("Pip's natural voice didn't load", e);
  } finally {
    store(STARTING_KEY, null);
    document.removeEventListener("visibilitychange", mark);
    removeEventListener("pagehide", leaving);
  }
}

/**
 * Say `text` in the chosen voice, unless it is out of date by the time the sound is on. Resolves to false if it couldn't,
 * so that the device's own voice can say it.
 */
export async function sayNaturally(text: string, outOfDate: () => boolean): Promise<boolean> {
  if (!(await audioRunning())) return false;
  if (outOfDate()) return true;
  if (!tts) return false;
  try {
    const timing = await say(tts, text, wanted);
    slowLines = timing && timing.timesRealTime < 1 ? slowLines + 1 : 0;
    if (slowLines >= 3) giveUp("slow"); // fast enough when tested, but not now: a hot or nearly flat tablet, say
    return true;
  } catch (e) {
    console.warn("Pip's natural voice stopped working", e);
    unload();
    return false;
  }
}

export const naturalVoiceReady = () => !!tts && wanted !== DEVICE_VOICE;
export { stopPlaying as stopNaturalVoice };
