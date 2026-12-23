// Pip's speech. The grown-up's choice of natural voice (src/ui/voice) once it is ready, otherwise the browser's own voice.

import { reportProblem } from "../analytics";
import * as natural from "./voice/natural";
import { type Pace, PACES } from "./voice/voices";

let voice: SpeechSynthesisVoice | undefined;
// ?mute=1 turns speech off (for silent testing / automated checks).
let muted = typeof location !== "undefined" && new URLSearchParams(location.search).get("mute") === "1";

/**
 * The browser's voice: British if there is one, else any English. Only voices that run on the device: an online voice
 * (localService false, such as Chrome's "Google UK English Female") sends the text, child's name included, to a company.
 */
export function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const local = voices.filter((v) => v.localService);
  const lang = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-"); // Android writes en_GB
  const prefer = ["Serena", "Kate", "Martha", "Daniel", "Stephanie"];
  return (
    prefer.map((n) => local.find((v) => v.name.includes(n) && lang(v).startsWith("en-GB"))).find(Boolean) ??
    local.find((v) => lang(v) === "en-GB") ??
    local.find((v) => lang(v).startsWith("en"))
  );
}

function refreshVoice() {
  voice = pickVoice(speechSynthesis.getVoices());
}
if (typeof speechSynthesis !== "undefined") {
  refreshVoice();
  speechSynthesis.onvoiceschanged = refreshVoice;
}

/** Browsers may list their voices a moment after the page loads. Give them up to a second. */
async function voicesListed() {
  for (let i = 0; i < 10 && !speechSynthesis.getVoices().length; i++) await new Promise((r) => setTimeout(r, 100));
  refreshVoice();
}

/** Make maths symbols speakable. */
export function speakable(text: string): string {
  return text
    .replace(/(\d)\s*\+\s*(\d)/g, "$1 plus $2")
    .replace(/\s*×\s*/g, " times ")
    .replace(/\s=\s/g, " equals ")
    .replace(/…/g, ", ")
    .replace(/—/g, ", ");
}

export function setMuted(m: boolean) {
  muted = m;
  if (m) stopSpeaking();
}
export const isMuted = () => muted;

let stoppedAt = -1; // the generation that was stopped, so a line still waiting for a voice stays unsaid
export function stopSpeaking() {
  stoppedAt = generation;
  natural.stopNaturalVoice();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

// Every speak() bumps the generation, so a reader can tell when someone else has spoken over it.
let generation = 0;
let current: Promise<void> = Promise.resolve();

/** Resolves once nothing is being said (it also waits for lines started meanwhile). */
export async function whenQuiet(): Promise<void> {
  let g: number;
  do {
    g = generation;
    await current;
  } while (g !== generation);
}

// The last readInTurn still going, so that a passage and then its options are read in the order they appear on
// screen. Resolves to false if someone spoke over it: whatever was waiting behind it stays unread.
let lastReading: Promise<boolean> | undefined;

/**
 * Read lines one after another once the current speech (e.g. Pip's question) and any earlier reading have finished,
 * calling onLine(i) as each starts and onLine(-1) at the end. Stops if anything else is spoken meanwhile (a tap on an
 * option, the replay button) or when the returned function is called.
 */
export function readInTurn(lines: string[], onLine: (i: number) => void, delayMs = 60): () => void {
  let stopped = false;
  const before = lastReading;
  const mine = (async () => {
    await new Promise((r) => setTimeout(r, delayMs)); // let the question start first (parents speak after children mount)
    if (before && !(await before)) return false;
    if (stopped) return true;
    await whenQuiet();
    let over = false;
    for (let i = 0; i < lines.length && !stopped; i++) {
      onLine(i);
      const ours = generation + 1;
      await speak(lines[i]);
      if (generation !== ours) {
        over = !stopped; // someone spoke over us
        break;
      }
    }
    if (!stopped) onLine(-1);
    stopped = true;
    return !over;
  })().finally(() => {
    if (lastReading === mine) lastReading = undefined;
  });
  lastReading = mine;
  return () => {
    stopped = true;
  };
}

let rate = PACES.normal.rate;
/** Use this voice (an id from voice/voices.ts) and pace from now on. Nothing is downloaded while speech is off. */
export function chooseVoice(id: string, pace: Pace = "normal") {
  rate = PACES[pace].rate;
  if (!muted) natural.chooseVoice(id, pace);
}

let respell = (text: string) => text;
/** Say the child's name as a grown-up has respelt it ("Shivawn" for Siobhan). The words on screen don't change. */
export function sayNameLike(name: string, sound: string | undefined) {
  const letters = name.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
  const whole = new RegExp(`(?<!\\p{L})${letters}(?!\\p{L})`, "gu");
  respell = sound ? (text) => text.replace(whole, () => sound) : (text) => text;
}

/** Speak a line; resolves when finished (or after an estimate if TTS is unavailable). */
export function speak(text: string): Promise<void> {
  generation++;
  natural.stopNaturalVoice();
  current = !muted && natural.naturalVoiceReady() ? speakNaturally(text) : speakOnDevice(text);
  return current;
}

async function speakNaturally(text: string): Promise<void> {
  const mine = generation;
  const outOfDate = () => generation !== mine || stoppedAt === mine;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); // an earlier line, from before the voice was ready
  if ((await natural.sayNaturally(respell(text), outOfDate)) || outOfDate()) return;
  return speakOnDevice(text);
}

/** Say a line in the browser's own voice, for a grown-up choosing between voices. */
export function speakInDeviceVoice(text: string): Promise<void> {
  generation++;
  natural.stopNaturalVoice();
  current = speakOnDevice(text);
  return current;
}

async function speakOnDevice(text: string): Promise<void> {
  const mine = generation;
  const estimate = (Math.min(9000, 600 + text.split(/\s+/).length * 330) * PACES.normal.rate) / rate;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  if (muted || typeof speechSynthesis === "undefined") {
    if (!muted) reportProblem("no_voice");
    return wait(muted ? 300 : estimate);
  }
  speechSynthesis.cancel();
  // Only wait when there is no voice yet: iOS needs the first speak() to happen inside the tap.
  if (!voice) await voicesListed();
  if (generation !== mine || stoppedAt === mine) return; // spoken over or stopped while we waited
  // Never speak without a voice: the browser would choose one itself, and it may be an online one.
  const chosen = voice;
  if (!chosen || muted) {
    if (!muted) reportProblem("no_voice");
    return wait(muted ? 300 : estimate);
  }
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(speakable(respell(text)));
    u.voice = chosen;
    u.lang = "en-GB";
    u.rate = rate;
    u.pitch = 1.15;
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    u.onend = finish;
    u.onerror = finish;
    setTimeout(finish, estimate + 4000); // safety net: some browsers never fire onend
    speechSynthesis.speak(u);
  });
}
