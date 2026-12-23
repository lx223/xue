import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { spoken, words } from "../src/ui/voice/spoken";

describe("the words Phonon is given", () => {
  it.each([
    ["We write 3 + 4 = 7. 3 add 4 is the same as 7.", "We write three plus four equals seven. three add four is the same as seven."],
    ["So it's 1/3! Right, Sam?", "So it's one third! Right, Sam?"],
    ["4 7/12 − 1 1/2", "four and seven twelfths minus one and one half"],
    ["3/2 and 5/37", "three halves and five over thirty-seven"],
    ["Stamps are £2.35: a £2 coin and 1p.", "Stamps are two pounds and thirty-five pence: a two pound coin and one penny."],
    ["£1, £0.50 or £1,250", "one pound, fifty pence or one thousand two hundred and fifty pounds"],
    ["That's 16p.", "That's sixteen pence."],
    ["168 ÷ 15 = 11 remainder 3", "one hundred and sixty-eight divided by fifteen equals eleven remainder three"],
    ["Count up in 6s, then 20s.", "Count up in sixes, then twenties."],
    ["4n + 5 = 6x", "four n plus five equals six x"],
    ["3 < 5, and 58 ≈ 60", "three is less than five, and fifty-eight is about sixty"],
    ["The fire was in 1666. After 1900 and by 1905.", "The fire was in sixteen sixty-six. After nineteen hundred and by nineteen oh five."],
    ["They came in 1200 boxes.", "They came in one thousand two hundred boxes."],
    ["It fell to -3.", "It fell to minus three."],
  ])("%s", (text, expected) => {
    expect(spoken(text).replace(/ +/g, " ")).toBe(expected);
  });
  it.each(["0.254 and 1.5 volts", "At 3:30 on the 2nd, in 2030", "25%, 10 °C, 18 m², 5 cm and 20 m/s"])("leaves alone what Phonon reads well: %s", (text) => {
    expect(spoken(text)).toBe(text);
  });
  it("says big numbers the British way", () => {
    expect(words(22_456)).toBe("twenty-two thousand four hundred and fifty-six");
    expect(words(1_000_005)).toBe("one million and five");
  });
});

describe("the natural voice", () => {
  let secondsOfWork: number; // to make the test line, which lasts 2 seconds
  let load: () => Promise<unknown>;
  const loads = vi.fn();
  const played = vi.fn();
  const onDevice = vi.fn();
  let storage: Map<string, string>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    vi.clearAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    secondsOfWork = 0.5;
    const synth = async () => {
      await new Promise((r) => setTimeout(r, secondsOfWork * 1000));
      return new Float32Array(48_000);
    };
    load = async () => ({ sampleRate: 24_000, synth, dispose: () => {} });
    vi.doMock("phonon-tts", () => ({ PhononTTS: { load: (o: unknown) => (loads(o), load()) } }));
    vi.doMock("../src/ui/voice/player", () => ({
      audioRunning: async () => true,
      say: async (_: unknown, text: string, voice: string) => played(text, voice) as unknown,
      stopPlaying: () => {},
      unlockAudio: () => {},
    }));
    storage = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
      removeItem: (k: string) => void storage.delete(k),
    });
    vi.stubGlobal("document", { baseURI: "https://pip.example/", visibilityState: "visible", addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal("addEventListener", () => {});
    vi.stubGlobal("removeEventListener", () => {});
    vi.stubGlobal("SpeechSynthesisUtterance", class { onend?: () => void; constructor(public text: string) {} });
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => [{ name: "Daniel", lang: "en-GB", localService: true }],
      cancel: () => {},
      speak: (u: { text: string; onend?: () => void }) => {
        onDevice(u.text);
        u.onend?.();
      },
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const open = async (voice = "hugh") => {
    const speech = await import("../src/ui/speech");
    speech.chooseVoice(voice);
    return speech;
  };

  it("speaks in the device's voice until the chosen one is ready", async () => {
    const { speak } = await open();
    await speak("one");
    await vi.advanceTimersByTimeAsync(5000);
    await speak("two");
    expect(onDevice.mock.calls).toEqual([["one"]]);
    expect(played.mock.calls).toEqual([["two", "hugh"]]);
  });
  it("changes voice without loading again, and downloads nothing for the device's own voice", async () => {
    const { chooseVoice, speak } = await open("device");
    await vi.advanceTimersByTimeAsync(5000);
    expect(loads).not.toHaveBeenCalled();
    chooseVoice("hugh");
    await vi.advanceTimersByTimeAsync(5000);
    chooseVoice("freya");
    await speak("hello");
    expect(played).toHaveBeenCalledWith("hello", "freya");
    expect(loads).toHaveBeenCalledTimes(1);
  });
  it("gives up on a slow device, and remembers", async () => {
    secondsOfWork = 1.9;
    const { chooseVoice, speak } = await open();
    await vi.advanceTimersByTimeAsync(10_000);
    await speak("hello");
    expect(onDevice).toHaveBeenCalledWith("hello");
    chooseVoice("freya");
    expect(loads).toHaveBeenCalledTimes(1);
    expect(storage.get("tutor.voice.trouble")).toBe("slow");
  });
  it("gives up when lessons turn out slower than the test", async () => {
    const { speak } = await open();
    await vi.advanceTimersByTimeAsync(5000);
    played.mockReturnValue({ firstSoundMs: 1, timesRealTime: 0.8 });
    for (const line of ["one", "two", "three", "four"]) await speak(line);
    expect(played).toHaveBeenCalledTimes(3);
    expect(onDevice).toHaveBeenCalledWith("four");
  });
  it("doesn't try again after the page ran out of memory while starting it", async () => {
    storage.set("tutor.voice.starting", "1");
    await open();
    expect(loads).not.toHaveBeenCalled();
    expect(storage.get("tutor.voice.trouble")).toBe("crashed");
  });
  it("tries again next time after a failed download", async () => {
    load = () => Promise.reject(new Error("offline"));
    const { speak } = await open();
    await vi.advanceTimersByTimeAsync(5000);
    await speak("hello");
    expect(onDevice).toHaveBeenCalledWith("hello");
    expect(storage.size).toBe(0);
  });
  it("says the line in the device's voice if the natural one breaks", async () => {
    const { speak } = await open();
    await vi.advanceTimersByTimeAsync(5000);
    played.mockImplementation(() => {
      throw new Error("the worker died");
    });
    await speak("hello");
    expect(onDevice).toHaveBeenCalledWith("hello");
  });
});
