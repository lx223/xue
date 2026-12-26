import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { MODEL_RATE, MODEL_SAMPLES, OnsetReader } from "../src/core/piano/onsets";
import { makeRng } from "../src/core/util/rng";
import { openModel } from "../src/ui/piano/model";

const file = (name: string) => readFileSync(new URL(`../src/ui/piano/basic-pitch/${name}`, import.meta.url));

describe("reading the model's scores", () => {
  const FRAMES = 172;
  /** Scores with these keys starting at these frames, and sounding from then on. */
  function scores(keys: { midi: number; frame: number; score?: number }[]) {
    const [sounding, starting] = [new Float32Array(FRAMES * 88), new Float32Array(FRAMES * 88)];
    for (const { midi, frame, score = 0.9 } of keys) {
      starting[frame * 88 + midi - 21] = score;
      for (let f = frame; f < FRAMES; f++) sounding[f * 88 + midi - 21] = 0.8;
    }
    return [sounding, starting] as const;
  }

  it("reports each strike once, though the looks overlap", () => {
    const reader = new OnsetReader();
    reader.read(...scores([]), 2);
    expect(reader.read(...scores([{ midi: 60, frame: 163 }]), 2.1).map((n) => n.midi)).toEqual([60]);
    expect(reader.read(...scores([{ midi: 60, frame: 154 }]), 2.2)).toEqual([]);
  });

  it("catches a soft start that the look before wasn't sure of", () => {
    const reader = new OnsetReader();
    expect(reader.read(...scores([{ midi: 60, frame: 165, score: 0.5 }]), 2)).toEqual([]);
    expect(reader.read(...scores([{ midi: 60, frame: 156, score: 0.7 }]), 2 + 9 * (256 / MODEL_RATE)).map((n) => n.midi)).toEqual([60]);
  });

  it("leaves out faint starts and overtones, and keeps two keys struck together", () => {
    const reader = new OnsetReader();
    reader.read(...scores([]), 2);
    const together = scores([{ midi: 60, frame: 162 }, { midi: 72, frame: 162, score: 0.7 }, { midi: 64, frame: 163, score: 0.8 }, { midi: 67, frame: 162, score: 0.4 }]);
    expect(reader.read(...together, 2.1).map((n) => n.midi)).toEqual([60, 64]);
  });
});

/** The real model, as the app runs it, on something like a piano. Recordings are too big to keep here. */
it("Basic Pitch hears a faint piano, with the notes before still ringing", async () => {
  const wasm = (name: string) => createRequire(import.meta.url).resolve(`@tensorflow/tfjs-backend-wasm/dist/${name}`);
  const weights = file("weights.bin");
  const look = await openModel({
    model: JSON.parse(file("model.json").toString()),
    weights: weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.length) as ArrayBuffer,
    wasm: {
      "tfjs-backend-wasm.wasm": wasm("tfjs-backend-wasm.wasm"),
      "tfjs-backend-wasm-simd.wasm": wasm("tfjs-backend-wasm-simd.wasm"),
      "tfjs-backend-wasm-threaded-simd.wasm": wasm("tfjs-backend-wasm-threaded-simd.wasm"),
    },
  });
  const tune = [60, 64, 62, 62, 67, 55].map((midi, i) => ({ midi, at: 0.4 + i * 0.4 }));
  const rng = makeRng(1);
  const sound = Float32Array.from({ length: 3.2 * MODEL_RATE }, () => 0.0001 * (rng.next() * 2 - 1));
  for (const { midi, at } of tune) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    for (let i = Math.floor(at * MODEL_RATE); i < sound.length; i++) {
      const t = i / MODEL_RATE - at;
      // Overtones of a real string are a little sharp, and die away sooner.
      for (let h = 1; h <= 6; h++) sound[i] += (0.004 / h) * Math.min(1, t / 0.004) * Math.exp(-t * (2 + h)) * Math.sin(2 * Math.PI * hz * h * Math.sqrt(1 + 0.0004 * h * h) * t);
    }
  }
  const heard = [];
  for (let end = 2048; end <= sound.length; end += 2048) {
    const recent = new Float32Array(MODEL_SAMPLES);
    const have = sound.subarray(Math.max(0, end - MODEL_SAMPLES), end);
    recent.set(have, MODEL_SAMPLES - have.length);
    heard.push(...look(recent, end / MODEL_RATE));
  }
  expect(heard.map((n) => n.midi)).toEqual(tune.map((n) => n.midi));
  for (const [i, n] of heard.entries()) expect(Math.abs(n.at - tune[i].at)).toBeLessThan(0.05);
}, 60_000);
