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
});
