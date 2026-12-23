import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pickVoice } from "../src/ui/speech";

const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice;
const google = v("Google UK English Female", "en-GB", false);

describe("Pip's voice stays on the device", () => {
  it("never picks an online voice, even when it is the only British one", () => {
    expect(pickVoice([google])).toBeUndefined();
    expect(pickVoice([google, v("Samantha", "en-US")])?.name).toBe("Samantha");
    expect(pickVoice([v("Serena", "en-GB", false), v("Daniel", "en-GB")])?.name).toBe("Daniel");
  });
  it("prefers British voices, and reads Android's en_GB", () => {
    expect(pickVoice([v("Samantha", "en-US"), v("Hazel", "en-GB")])?.name).toBe("Hazel");
    expect(pickVoice([v("us", "en_US"), v("gb", "en_GB")])?.name).toBe("gb");
  });
});

describe("speak", () => {
  let voices: SpeechSynthesisVoice[];
  let said: { text: string; voice?: string }[];
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    voices = [];
    said = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class { voice?: SpeechSynthesisVoice; onend?: () => void; constructor(public text: string) {} });
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => voices,
      cancel: () => {},
      speak: (u: { text: string; voice?: SpeechSynthesisVoice; onend?: () => void }) => {
        said.push({ text: u.text, voice: u.voice?.name });
        u.onend?.();
      },
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("speaks at once when a device voice is ready (iOS needs it inside the tap)", async () => {
    voices = [google, v("Daniel", "en-GB")];
    const { speak } = await import("../src/ui/speech");
    void speak("Hi Sam!");
    expect(said).toEqual([{ text: "Hi Sam!", voice: "Daniel" }]);
  });
  it("says nothing, but still finishes, when only online voices exist", async () => {
    voices = [google];
    const { speak } = await import("../src/ui/speech");
    const done = vi.fn();
    void speak("Hi Sam!").then(done);
    await vi.advanceTimersByTimeAsync(5000);
    expect(said).toEqual([]);
    expect(done).toHaveBeenCalled();
  });
  it("stays quiet if stopped while waiting for the voice list", async () => {
    const { speak, stopSpeaking } = await import("../src/ui/speech");
    void speak("Hi Sam!");
    stopSpeaking();
    voices = [v("Daniel", "en-GB")];
    await vi.advanceTimersByTimeAsync(2000);
    expect(said).toEqual([]);
  });
  it("waits for a late voice list, and only the newest line is spoken", async () => {
    const { speak } = await import("../src/ui/speech");
    void speak("old");
    void speak("new");
    await vi.advanceTimersByTimeAsync(300);
    expect(said).toEqual([]);
    voices = [v("Daniel", "en-GB")];
    await vi.advanceTimersByTimeAsync(300);
    expect(said).toEqual([{ text: "new", voice: "Daniel" }]);
  });

  describe("muted", () => {
    let stored: Map<string, string>;
    beforeEach(() => {
      voices = [v("Daniel", "en-GB")];
      stored = new Map();
      vi.stubGlobal("localStorage", {
        getItem: (k: string) => stored.get(k) ?? null,
        setItem: (k: string, value: string) => void stored.set(k, value),
        removeItem: (k: string) => void stored.delete(k),
      });
    });

    it("says nothing, takes time to read, and is remembered until sound is turned on", async () => {
      (await import("../src/ui/speech")).setMuted(true);
      vi.resetModules(); // the next visit
      const { isMuted, setMuted, speak } = await import("../src/ui/speech");
      expect(isMuted()).toBe(true);
      const done = vi.fn();
      void speak("Shall we count these together?").then(done);
      await vi.advanceTimersByTimeAsync(1000);
      expect(done).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(2000);
      expect(done).toHaveBeenCalled();
      expect(said).toEqual([]);
      setMuted(false);
      void speak("Hi Sam!");
      expect(said).toHaveLength(1);
      expect(stored.size).toBe(0);
    });
    it("cuts off the line being said, but leaves time to read the rest of it", async () => {
      let end = () => {};
      vi.stubGlobal("speechSynthesis", { getVoices: () => voices, cancel: () => end(), speak: (u: { onend: () => void }) => (end = u.onend) });
      const { setMuted, speak } = await import("../src/ui/speech");
      const done = vi.fn();
      void speak("Shall we count these together?").then(done);
      await vi.advanceTimersByTimeAsync(500);
      setMuted(true);
      await vi.advanceTimersByTimeAsync(1000);
      expect(done).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1000);
      expect(done).toHaveBeenCalled();
    });
    it("still lets a grown-up hear a voice they are choosing", async () => {
      const { setMuted, speak, speakInDeviceVoice } = await import("../src/ui/speech");
      setMuted(true);
      void speakInDeviceVoice("Hi! I'm Pip.");
      void speak("Well done, Sam!", { evenIfMuted: true });
      expect(said).toHaveLength(2);
    });
  });
});

describe("readInTurn", () => {
  let said: string[];
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    said = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class { onend?: () => void; constructor(public text: string) {} });
    let end: (() => void) | undefined;
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => [v("Daniel", "en-GB")],
      cancel: () => end?.(),
      speak: (u: { text: string; onend?: () => void }) => {
        said.push(u.text);
        end = u.onend;
        setTimeout(() => u.onend?.(), 1000);
      },
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const start = async () => {
    const { readInTurn, speak } = await import("../src/ui/speech");
    const stops = [readInTurn(["The fox ran.", "It hid."], () => {}), readInTurn(["fox", "dog"], () => {})]; // a passage, then its options
    void speak("Who ran?"); // Pip's question starts after both are on screen
    return { readInTurn, speak, stops };
  };

  it("reads the question, then the passage, then the options", async () => {
    await start();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(said).toEqual(["Who ran?", "The fox ran.", "It hid.", "fox", "dog"]);
  });
  it("falls silent when a child taps something, and starts afresh at the next question", async () => {
    const { readInTurn, speak, stops } = await start();
    await vi.advanceTimersByTimeAsync(1500); // in the first sentence
    void speak("dog");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(said).toEqual(["Who ran?", "The fox ran.", "dog"]);
    stops.forEach((stop) => stop());
    void speak("Where did it hide?");
    readInTurn(["log"], () => {});
    await vi.advanceTimersByTimeAsync(10_000);
    expect(said.slice(3)).toEqual(["Where did it hide?", "log"]);
  });
  it("lets the next question's readings through when a child answers in the middle of one", async () => {
    const { readInTurn, speak, stops } = await start();
    await vi.advanceTimersByTimeAsync(1500);
    stops.forEach((stop) => stop());
    readInTurn(["log"], () => {});
    void speak("Where did it hide?");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(said).toEqual(["Who ran?", "The fox ran.", "Where did it hide?", "log"]);
  });
});
