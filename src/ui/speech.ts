// Pip's speech. The grown-up's choice of natural voice (src/ui/voice) once it is ready, otherwise the browser's own voice.

import { reportProblem } from "../analytics";
import * as natural from "./voice/natural";
import type { Delivery } from "./voice/player";
import { type Pace, PACES } from "./voice/voices";

let voice: SpeechSynthesisVoice | undefined;
// ?mute=1 is for automated checks: it starts muted, silent lines take no time, and no voice is downloaded.
const testing = typeof location !== "undefined" && new URLSearchParams(location.search).get("mute") === "1";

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

const MUTED_KEY = "tutor.muted";
let muted = testing || wasMuted();
function wasMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === "1";
  } catch {
    return false; // storage is blocked: it starts with sound on
  }
}

const muteListeners = new Set<() => void>();
/** Calls back whenever sound is turned off or on, until the returned function is called. */
export function onMuteChange(listener: () => void): () => void {
  muteListeners.add(listener);
  return () => muteListeners.delete(listener);
}

/** Turn all of Pip's sound off or on, for this visit and the next. */
export function setMuted(m: boolean) {
  muted = m;
  try {
    if (m) localStorage.setItem(MUTED_KEY, "1");
    else localStorage.removeItem(MUTED_KEY);
  } catch {
    /* storage is blocked: it lasts until the page closes */
  }
  if (m) {
    mutedAt = generation;
    silence();
  }
  for (const listener of muteListeners) listener();
}
export const isMuted = () => muted;

let stoppedAt = -1; // the generation that was stopped, so a line still waiting for a voice stays unsaid
let mutedAt = -1; // the generation that was cut short by muting: unsaid too, but the child still gets time to read it
export function stopSpeaking() {
  stoppedAt = generation;
  silence();
}

function silence() {
  natural.stopNaturalVoice();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

// Every speak() bumps the generation, so a reader can tell when someone else has spoken over it.
let generation = 0;
let current: Promise<void> = Promise.resolve();
/** Whether this line should no longer be heard: something else is being said, or it was stopped or muted. */
const outOfDate = (mine: number) => generation !== mine || stoppedAt === mine || mutedAt === mine;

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
/** Use this voice (an id from voice/voices.ts) and pace from now on. It gets ready while muted too, for when sound comes back. */
export function chooseVoice(id: string, pace: Pace = "normal") {
  rate = PACES[pace].rate;
  if (!testing) natural.chooseVoice(id, pace);
}

/** Names from Chinese stories, which an English voice would misread. */
const chineseNames = (text: string) => text.replace(/\bNezha\b/g, "Nuh-jah").replace(/\bWukong\b/g, "Woo-kong").replace(/\bGong xi\b/g, "Gong shee");

let respell = chineseNames;
/** Say the child's name as a grown-up has respelt it ("Shivawn" for Siobhan). The words on screen don't change. */
export function sayNameLike(name: string, sound: string | undefined) {
  const letters = name.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
  const whole = new RegExp(`(?<!\\p{L})${letters}(?!\\p{L})`, "gu");
  respell = sound ? (text) => chineseNames(text.replace(whole, () => sound)) : chineseNames;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** About how long a line takes to say, or to read when there is no sound. */
const timeFor = (text: string) => (Math.min(9000, 600 + text.split(/\s+/).length * 330) * PACES.normal.rate) / rate;

/**
 * Speak a line; resolves when finished, or after about as long when there is no sound, so that lessons keep their pace.
 * `evenIfMuted` is for a grown-up who asks to hear something in Settings. `how` is for acting it out.
 */
export function speak(text: string, { evenIfMuted = false, how }: { evenIfMuted?: boolean; how?: Delivery } = {}): Promise<void> {
  const aloud = startLine(evenIfMuted);
  current = finishReading(text, aloud && natural.naturalVoiceReady() ? speakNaturally(text, how) : speakOnDevice(text, aloud, how));
  return current;
}

/** Say a line in the browser's own voice, muted or not, for a grown-up choosing between voices. */
export function speakInDeviceVoice(text: string): Promise<void> {
  current = speakOnDevice(text, startLine(true));
  return current;
}

/** Takes over from the line before. Returns whether the new one may be heard. */
function startLine(evenIfMuted: boolean): boolean {
  generation++;
  natural.stopNaturalVoice();
  return !muted || (evenIfMuted && !testing);
}

/** A line that is muted part-way still takes its full time, or a lesson would move on before it could be read. */
async function finishReading(text: string, said: Promise<void>): Promise<void> {
  const mine = generation;
  const start = performance.now();
  await said;
  if (mutedAt === mine && generation === mine && stoppedAt !== mine) await wait(timeFor(text) - (performance.now() - start));
}

async function speakNaturally(text: string, how?: Delivery): Promise<void> {
  const mine = generation;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); // an earlier line, from before the voice was ready
  if ((await natural.sayNaturally(respell(text), () => outOfDate(mine), how)) || outOfDate(mine)) return;
  return speakOnDevice(text, true, how);
}

async function speakOnDevice(text: string, aloud: boolean, how?: Delivery): Promise<void> {
  const mine = generation;
  if (!aloud) return wait(testing ? 300 : timeFor(text));
  if (typeof speechSynthesis === "undefined") {
    reportProblem("no_voice");
    return wait(timeFor(text));
  }
  speechSynthesis.cancel();
  // Only wait when there is no voice yet: iOS needs the first speak() to happen inside the tap.
  if (!voice) await voicesListed();
  if (outOfDate(mine)) return; // spoken over, stopped or muted while we waited
  // Never speak without a voice: the browser would choose one itself, and it may be an online one.
  const chosen = voice;
  if (!chosen) {
    reportProblem("no_voice");
    return wait(timeFor(text));
  }
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(speakable(respell(text)));
    u.voice = chosen;
    u.lang = "en-GB";
    u.rate = rate * (how?.rate ?? 1);
    u.volume = how?.volume ?? 1;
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
    setTimeout(finish, timeFor(text) + 4000); // safety net: some browsers never fire onend
    speechSynthesis.speak(u);
  });
}
