// Spotify's Basic Pitch model (public/licenses/basic-pitch-Apache-2.0.txt), run by the browser's processor.
import { loadGraphModel } from "@tensorflow/tfjs-converter";
import { setWasmPaths } from "@tensorflow/tfjs-backend-wasm";
import { env, io, ready, setBackend, type Tensor, tensor3d, tidy } from "@tensorflow/tfjs-core";
import { MODEL_SAMPLES, OnsetReader, type Struck } from "../../core/piano/onsets";

export interface ModelFiles {
  /** model.json and weights.bin */
  model: io.ModelJSON;
  weights: ArrayBuffer;
  /** Where TensorFlow.js finds its WebAssembly: one file for each kind of processor. */
  wasm: Record<"tfjs-backend-wasm.wasm" | "tfjs-backend-wasm-simd.wasm" | "tfjs-backend-wasm-threaded-simd.wasm", string>;
}

/** Gives back a function that takes the last MODEL_SAMPLES of sound and the time they end, in seconds. */
export async function openModel({ model, weights, wasm }: ModelFiles): Promise<(sound: Float32Array, end: number) => Struck[]> {
  setWasmPaths(wasm);
  // One core is quick enough. Asked for several, TensorFlow.js writes itself workers that our minified build breaks.
  env().set("WASM_HAS_MULTITHREAD_SUPPORT", false);
  if (!(await setBackend("wasm"))) throw new Error("WebAssembly didn't start");
  await ready();
  const graph = await loadGraphModel(io.fromMemory({ modelTopology: model.modelTopology, format: model.format, weightSpecs: model.weightsManifest[0].weights, weightData: weights }));
  const look = (sound: Float32Array) =>
    tidy(() => (graph.execute(tensor3d(sound, [1, MODEL_SAMPLES, 1]), ["Identity_1", "Identity_2"]) as Tensor[]).map((t) => t.dataSync()));
  look(new Float32Array(MODEL_SAMPLES)); // the first look is slow, so get it out of the way
  const reader = new OnsetReader();
  return (sound, end) => {
    const [sounding, starting] = look(sound);
    return reader.read(sounding, starting, end);
  };
}
