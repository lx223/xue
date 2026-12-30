// Pip's natural voice (Phonon), made on this device: loading it, and stepping aside when the device can't manage it.
// speech.ts uses it when it is ready, and the browser's own voice until then or instead.
import type { PhononTTS } from "phonon-tts";
import { clearOldFiles, downloadFile } from "./download";
import { audioRunning, type Delivery, say, stopPlaying, unlockAudio } from "./player";
import { DEVICE_VOICE, type Pace, PACES, voiceFolder } from "./voices";

/** Below this many seconds of speech per second of work, a voice that keeps up in the test would stutter in a lesson. */
const FAST_ENOUGH = 1.3;
const SAMPLE_RATE = 24_000;
/**
 * Processor cores to use, once the page may use several (src/offline/sw.ts). A phone or tablet often has only two fast
 * ones, and a third was barely quicker in most browsers. With two, the voice starts one more worker: starting several at
 * the same moment can fail in Safari, and leave the voice waiting for ever (https://bugs.webkit.org/show_bug.cgi?id=322883).
 */
const CORES = 2;

/** Why this device doesn't use the natural voice. Remembered, so it isn't downloaded and tried again on every visit. */
export type Trouble = "slow" | "crashed";
const TROUBLE_KEY = "tutor.voice.trouble";
/** "slow", found while the voice could use several cores. */
const SLOW_ANYWAY = "slow-anyway";
/** The first time Pip opens, the page may use only one of the processor's cores. After that, several. */
const severalCores = () => globalThis.crossOriginIsolated === true;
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
let wantedPace: Pace = "normal";
let tts: PhononTTS | undefined;
let speaker: string; // the voice `tts` speaks in: `wanted`, or the one before it until the new one has downloaded
let attempt: AbortController | undefined; // the download and start-up under way
let slowLines = 0;

export function voiceTrouble(): Trouble | null {
  const why = stored(TROUBLE_KEY);
  if (why === SLOW_ANYWAY) return "slow";
  if (why === "slow" && severalCores()) return null; // too slow on one core: with several, it deserves another go
  return why as Trouble | null;
}

/** On a phone connection, or with data saving on, don't fetch 65 MB nobody asked for. Only Chrome says which it is. */
function savingData(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; type?: string } }).connection;
  return !!c?.saveData || c?.type === "cellular";
}

/** Use this voice and pace from now on, and start getting them ready. */
export function chooseVoice(id: string, pace: Pace) {
  if (pace !== wantedPace) unload(); // the pace is set when the voice starts, so start it again: its files are kept
  wantedPace = pace;
  wanted = id;
  if (stored(STARTING_KEY)) {
    store(STARTING_KEY, null);
    store(TROUBLE_KEY, "crashed");
  }
  if (id === DEVICE_VOICE || !__NATURAL_VOICE__ || voiceTrouble()) return unload();
  // A page may only make sound once it has been tapped, and iOS stops it again after a call or a locked screen.
  for (const e of ["click", "touchend", "keydown"]) document.addEventListener(e, unlock, true);
  if (tts) void addVoice(tts, id, new AbortController().signal).catch((e: unknown) => console.warn("That voice didn't load", e));
  else if (!attempt && !savingData()) {
    const mine = (attempt = new AbortController());
    void load(mine.signal).finally(() => {
      if (attempt === mine) attempt = undefined;
    });
  }
}

/** Forget that the voice didn't work here, so that chooseVoice() tries it again. */
export const forgetTrouble = () => store(TROUBLE_KEY, null);

const unlock = () => unlockAudio(SAMPLE_RATE);

function unload() {
  for (const e of ["click", "touchend", "keydown"]) document.removeEventListener(e, unlock, true);
  attempt?.abort();
  attempt = undefined;
  tts?.dispose();
  tts = undefined;
}

function giveUp(why: Trouble) {
  store(TROUBLE_KEY, why === "slow" && severalCores() ? SLOW_ANYWAY : why);
  unload();
}

async function addVoice(to: PhononTTS, id: string, signal: AbortSignal) {
  if (!to.voices.includes(id)) await to.addVoice(id, await downloadFile(`${voiceFolder()}${id}.safetensors`, signal));
  if (id === wanted) speaker = id;
}

/** Download the voice, start it and check that it is fast enough. Pip goes on speaking in the device's voice meanwhile. */
async function load(signal: AbortSignal) {
  // Between the end of the download and the first words is when a page runs out of memory. Leaving the page, or the
  // browser clearing it away in the background, isn't that.
  let starting = false;
  const mark = () => store(STARTING_KEY, starting && document.visibilityState === "visible" ? "1" : null);
  const leaving = () => store(STARTING_KEY, null);
  const urls: string[] = [];
  let made: PhononTTS | undefined;
  try {
    const { PhononTTS } = await import("phonon-tts");
    const file = async (name: string) => {
      const url = URL.createObjectURL(await downloadFile(voiceFolder() + name, signal));
      urls.push(url);
      return url;
    };
    const config = await file("config.json");
    const tokenizer = await file("tokenizer.json");
    const q8 = await file("model.q8.gguf");

    starting = true;
    mark();
    document.addEventListener("visibilitychange", mark);
    addEventListener("pagehide", leaving);
    made = await PhononTTS.load({
      lang: "en",
      model: { weights: { q8 }, tokenizer, config },
      conditions: { duration_delta: PACES[wantedPace].stretch },
      cache: false, // download.ts keeps the files
      threads: CORES,
    });
    speaker = wanted;
    await addVoice(made, wanted, signal);
    // The first go also warms the engine up, so the better of two is what a lesson will get.
    let best = 0;
    for (let i = 0; i < 2 && best < FAST_ENOUGH; i++) {
      const start = performance.now();
      const pcm = await made.synth("Hello! Shall we learn something new today?", { voice: speaker });
      best = Math.max(best, pcm.length / made.sampleRate / ((performance.now() - start) / 1000));
    }
    if (signal.aborted) return made.dispose(); // they chose the device's voice meanwhile
    if (best < FAST_ENOUGH) {
      made.dispose();
      return giveUp("slow");
    }
    tts = made;
    if (wanted !== speaker) chooseVoice(wanted, wantedPace);
    void clearOldFiles(voiceFolder()).catch(() => {}); // only tidying up
  } catch (e) {
    made?.dispose();
    if (!signal.aborted) console.warn("Pip's natural voice didn't load", e); // the next visit tries again
  } finally {
    for (const url of urls) URL.revokeObjectURL(url);
    store(STARTING_KEY, null);
    document.removeEventListener("visibilitychange", mark);
    removeEventListener("pagehide", leaving);
  }
}

/**
 * Say `text` in the chosen voice, unless it is out of date by the time the sound is on. Resolves to false if it couldn't,
 * so that the device's own voice can say it.
 */
export async function sayNaturally(text: string, outOfDate: () => boolean, how?: Delivery): Promise<boolean> {
  if (!(await audioRunning())) return false;
  if (outOfDate()) return true;
  if (!tts) return false;
  try {
    const timing = await say(tts, text, speaker, { how });
    slowLines = timing && timing.timesRealTime < 1 ? slowLines + 1 : 0;
    if (slowLines >= 3) giveUp("slow"); // fast enough when tested, but not now: a hot or nearly flat tablet, say
    return true;
  } catch (e) {
    console.warn("Pip's natural voice stopped working", e);
    unload();
    return false;
  }
}

export const naturalVoiceReady = () => !!tts;
export { stopPlaying as stopNaturalVoice };
