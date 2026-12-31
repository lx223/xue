// Listens for piano notes away from the page, so that the screen never waits: keeps the last 2 seconds of sound, and looks
// at them again whenever it has finished the look before. The sound stays here, and is dropped as new sound comes in.
import simd from "@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-simd.wasm?url";
import threaded from "@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm-threaded-simd.wasm?url";
import plain from "@tensorflow/tfjs-backend-wasm/dist/tfjs-backend-wasm.wasm?url";
import type { Midi } from "../../core/piano/notes";
import { MODEL_RATE, MODEL_SAMPLES } from "../../core/piano/onsets";
import { StringsOnly } from "../../core/piano/string";
import modelUrl from "./basic-pitch/model.json?url";
import weightsUrl from "./basic-pitch/weights.bin?url";
import { openModel } from "./model";
import type { Block } from "./tap.worklet";

/** `rate`: the microphone's. `sound`: where its blocks of samples arrive. */
export interface Start {
  rate: number;
  sound: MessagePort;
}
/** "ready": from now on, this hears the notes. "note": struck `at` this time, by AudioContext.currentTime. "slow" or "failed": it can't, on this device. */
export type FromEar = { type: "ready" } | { type: "note"; midi: Midi; at: number } | { type: "slow" } | { type: "failed"; why: string };

const page = self as unknown as { postMessage: (m: FromEar) => void; onmessage: ((e: MessageEvent<Start>) => void) | null };

/** Look again once there is this much new sound. */
const EVERY = 2048;
/** Looks that take longer than this, on average, would leave the child waiting. */
const TOO_SLOW_MS = 350;
const TRIAL_LOOKS = 5;

page.onmessage = ({ data }) => {
  listen(data).catch((e: unknown) => page.postMessage({ type: "failed", why: String(e) }));
};

async function get(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response;
}

async function listen({ rate, sound }: Start) {
  const [model, weights] = await Promise.all([get(modelUrl).then((r) => r.json()), get(weightsUrl).then((r) => r.arrayBuffer())]);
  const look = await openModel({
    model,
    weights,
    wasm: { "tfjs-backend-wasm.wasm": plain, "tfjs-backend-wasm-simd.wasm": simd, "tfjs-backend-wasm-threaded-simd.wasm": threaded },
  });

  const recent = new Float32Array(MODEL_SAMPLES);
  let heard = 0; // samples at MODEL_RATE since the start
  let looked = 0;
  let from = 0; // where the next sample lies in the block, which has a different rate
  let before = 0; // the last sample of the block before
  const looks: number[] = [];
  const strings = new StringsOnly();
  const tell = (end: number) => {
    for (const n of strings.tell(recent, MODEL_RATE, end)) page.postMessage({ type: "note", ...n });
  };

  sound.onmessage = ({ data: { sound: block, end, newest } }: MessageEvent<Block>) => {
    const step = rate / MODEL_RATE;
    const fresh: number[] = [];
    for (; from < block.length; from += step) {
      const i = Math.floor(from);
      const a = i ? block[i - 1] : before;
      fresh.push(a + (block[i] - a) * (from - i));
    }
    from -= block.length;
    before = block[block.length - 1];
    recent.copyWithin(0, fresh.length);
    recent.set(fresh, MODEL_SAMPLES - fresh.length);
    heard += fresh.length;
    // Blocks that came in during a look are queued. Take them all before the next look, or it would fall behind.
    if (!newest) return;
    tell(end);
    if (heard - looked >= EVERY) {
      looked = heard;
      const start = performance.now();
      const notes = look(recent, end);
      const took = performance.now() - start;
      strings.add(...notes);
      tell(end);
      if (looks.length < TRIAL_LOOKS && looks.push(took) === TRIAL_LOOKS)
        page.postMessage({ type: looks.reduce((a, b) => a + b) / TRIAL_LOOKS > TOO_SLOW_MS ? "slow" : "ready" });
    }
    sound.postMessage("newest");
  };
}
