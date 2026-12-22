// Text-to-speech via the browser (free, offline on iPad/Mac). Swap for pre-generated audio later; same interface.

let voice: SpeechSynthesisVoice | undefined;
// ?mute=1 turns speech off (for silent testing / automated checks).
let muted = typeof location !== "undefined" && new URLSearchParams(location.search).get("mute") === "1";

function pickVoice() {
  if (typeof speechSynthesis === "undefined") return;
  const voices = speechSynthesis.getVoices();
  const prefer = ["Serena", "Kate", "Martha", "Daniel", "Google UK English Female", "Stephanie"];
  voice =
    prefer.map((n) => voices.find((v) => v.name.includes(n) && v.lang.startsWith("en-GB"))).find(Boolean) ??
    voices.find((v) => v.lang === "en-GB") ??
    voices.find((v) => v.lang.startsWith("en"));
}
if (typeof speechSynthesis !== "undefined") {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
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

export function stopSpeaking() {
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

/**
 * Read lines one after another once the current speech (e.g. Pip's question) has finished, calling onLine(i)
 * as each starts and onLine(-1) at the end. Stops if anything else is spoken meanwhile (a tap on an option,
 * the replay button) or when the returned function is called.
 */
export function readInTurn(lines: string[], onLine: (i: number) => void, delayMs = 60): () => void {
  let stopped = false;
  void (async () => {
    await new Promise((r) => setTimeout(r, delayMs)); // let the question start first (parents speak after children mount)
    await whenQuiet();
    for (let i = 0; i < lines.length && !stopped; i++) {
      onLine(i);
      const mine = generation + 1;
      await speak(lines[i]);
      if (generation !== mine) break; // someone spoke over us
    }
    if (!stopped) onLine(-1);
    stopped = true;
  })();
  return () => {
    stopped = true;
  };
}

/** Speak a line; resolves when finished (or after an estimate if TTS is unavailable). */
export function speak(text: string): Promise<void> {
  generation++;
  current = speakNow(text);
  return current;
}

function speakNow(text: string): Promise<void> {
  const estimate = Math.min(9000, 600 + text.split(/\s+/).length * 330);
  if (muted || typeof speechSynthesis === "undefined") return new Promise((r) => setTimeout(r, muted ? 300 : estimate));
  stopSpeaking();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(speakable(text));
    if (voice) u.voice = voice;
    u.lang = "en-GB";
    u.rate = 0.92;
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
