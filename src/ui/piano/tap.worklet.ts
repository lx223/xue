// Runs beside the browser's sound engine: passes every sample from the microphone on to ear.worker.ts.
interface Processor {
  readonly port: MessagePort;
}
declare const AudioWorkletProcessor: new () => Processor;
/** Seconds on the sound engine's clock, at the start of this call to process(). */
declare const currentTime: number;
declare const sampleRate: number;
declare function registerProcessor(name: string, processor: unknown): void;

const BLOCK = 1024; // samples, about 21 ms

export interface Block {
  sound: Float32Array;
  /** When it ended, by AudioContext.currentTime. */
  end: number;
  /** The first since the worker last asked for the `newest`, so none are waiting behind it. */
  newest: boolean;
}

class Tap extends AudioWorkletProcessor {
  private to?: MessagePort;
  private block = new Float32Array(BLOCK);
  private filled = 0;
  private asked = true;

  constructor() {
    super();
    this.port.onmessage = (e: MessageEvent<MessagePort>) => {
      this.to = e.data;
      this.to.onmessage = () => (this.asked = true);
    };
  }

  process([[sound]]: Float32Array[][]) {
    if (sound) {
      this.block.set(sound, this.filled);
      this.filled += sound.length;
      if (this.filled === BLOCK) {
        this.to?.postMessage({ sound: this.block, end: currentTime + sound.length / sampleRate, newest: this.asked } satisfies Block, [this.block.buffer]);
        if (this.to) this.asked = false;
        this.block = new Float32Array(BLOCK);
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor("tap", Tap);
