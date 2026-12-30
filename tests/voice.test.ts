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
  let download: (url: string) => Promise<Blob>;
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
    load = async () => {
      const voices: string[] = [];
      return { sampleRate: 24_000, voices, addVoice: async (id: string) => void voices.push(id), synth, dispose: () => {} };
    };
    download = async () => new Blob(["file"]);
    vi.doMock("../src/ui/voice/download", () => ({ downloadFile: (url: string) => download(url), clearOldFiles: async () => {} }));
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
    let arrives = () => {};
    download = () => new Promise((r) => (arrives = () => r(new Blob(["freya"]))));
    chooseVoice("freya");
    await speak("one");
    arrives();
    await vi.advanceTimersByTimeAsync(100);
    await speak("two");
    expect(played.mock.calls).toEqual([["one", "hugh"], ["two", "freya"]]); // the old voice until the new one is here
    expect(loads).toHaveBeenCalledTimes(1);
  });
  it("starts the voice again at a new pace", async () => {
    const { chooseVoice, speak } = await open();
    await vi.advanceTimersByTimeAsync(5000);
    chooseVoice("hugh", "slower");
    await vi.advanceTimersByTimeAsync(5000);
    await speak("hello");
    expect(played).toHaveBeenCalledWith("hello", "hugh");
    expect(loads.mock.calls.map(([o]) => (o as { conditions: unknown }).conditions)).toEqual([{ duration_delta: 0 }, { duration_delta: 0.5 }]);
  });
  it("says the child's name as respelt, and only the name", async () => {
    const { sayNameLike, speak } = await open("device");
    sayNameLike("Sam", "Samm");
    await speak("Hi Sam! Sam's sums are the same, Samuel.");
    sayNameLike("Zoë (Zo)", "Zoey");
    await speak("Well done, Zoë (Zo)!");
    for (const name of ["Mary-Jane", "D'Arcy"]) {
      sayNameLike(name, "Dee");
      await speak(`Hi ${name}!`);
    }
    sayNameLike("Sam", undefined);
    await speak("Hi Sam!");
    expect(onDevice.mock.calls.flat()).toEqual(["Hi Samm! Samm's sums are the same, Samuel.", "Well done, Zoey!", "Hi Dee!", "Hi Dee!", "Hi Sam!"]);
  });
  it("says the Chinese names in Pip's costumes so that an English voice gets them right", async () => {
    const { sayNameLike, speak } = await open("device");
    await speak("I'm Nezha!");
    sayNameLike("Sam", "Samm");
    await speak("I'm Wukong, the Monkey King, Sam!");
    expect(onDevice.mock.calls.flat()).toEqual(["I'm Nuh-jah!", "I'm Woo-kong, the Monkey King, Samm!"]);
  });
  it("starts afresh when a grown-up changes their mind twice during the download", async () => {
    download = () => new Promise(() => {}); // never arrives
    const { chooseVoice, speak } = await open();
    await vi.advanceTimersByTimeAsync(100);
    chooseVoice("device");
    download = async () => new Blob(["file"]);
    chooseVoice("hugh");
    await vi.advanceTimersByTimeAsync(5000);
    await speak("hello");
    expect(played).toHaveBeenCalledWith("hello", "hugh");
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
  it("has another go when the page may use several cores, and only one", async () => {
    storage.set("tutor.voice.trouble", "slow"); // from the first visit, on one core
    vi.stubGlobal("crossOriginIsolated", true);
    secondsOfWork = 1.9;
    const { chooseVoice } = await open();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(loads).toHaveBeenCalledTimes(1);
    chooseVoice("freya");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(loads).toHaveBeenCalledTimes(1);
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
  it("tries again next time if a file is missing", async () => {
    download = () => Promise.reject(new Error("HTTP 404"));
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

describe("the background download", () => {
  const file = new Uint8Array(5_000_000).map((_, i) => i % 251);
  let kept: Map<string, Response>;
  let asked: string[];
  let online: boolean;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.doUnmock("../src/ui/voice/download");
    vi.resetModules();
    kept = new Map();
    asked = [];
    online = true;
    vi.stubGlobal("addEventListener", () => {});
    vi.stubGlobal("removeEventListener", () => {});
    vi.stubGlobal("caches", {
      open: async () => ({
        match: async (k: string) => kept.get(k)?.clone(),
        put: async (k: string, r: Response) => void kept.set(k, r),
      }),
    });
    vi.stubGlobal("fetch", async (_: string, o: { headers: { Range: string } }) => {
      asked.push(o.headers.Range);
      if (!online) throw new TypeError("Failed to fetch");
      const [from, to] = o.headers.Range.slice(6).split("-").map(Number);
      return new Response(file.slice(from, to + 1), { status: 206, headers: { "content-range": `bytes ${from}-${to}/${file.length}` } });
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const same = async (b: Blob) => Buffer.from(await b.arrayBuffer()).equals(Buffer.from(file));

  it("carries on from the pieces it has, and then needs no connection", async () => {
    const { downloadFile } = await import("../src/ui/voice/download");
    const leaving = new AbortController();
    await downloadFile("https://pip.example/m", leaving.signal);
    kept.delete("https://pip.example/m?from=4000000"); // as if the child had left before the last piece
    asked = [];
    expect(await same(await downloadFile("https://pip.example/m", leaving.signal))).toBe(true);
    expect(asked).toEqual(["bytes=4000000-5999999"]);
    online = false;
    expect(await same(await downloadFile("https://pip.example/m", leaving.signal))).toBe(true);
  });
  it("waits and tries again when the connection drops", async () => {
    const { downloadFile } = await import("../src/ui/voice/download");
    online = false;
    const got = downloadFile("https://pip.example/m", new AbortController().signal);
    await vi.advanceTimersByTimeAsync(20_000);
    online = true;
    await vi.advanceTimersByTimeAsync(300_000);
    expect(await same(await got)).toBe(true);
  });
  it("takes the whole file from a server that ignores ranges, and stops at a missing one", async () => {
    const { downloadFile } = await import("../src/ui/voice/download");
    vi.stubGlobal("fetch", async () => new Response(file));
    expect(await same(await downloadFile("https://pip.example/m", new AbortController().signal))).toBe(true);
    kept.clear();
    vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
    await expect(downloadFile("https://pip.example/m", new AbortController().signal)).rejects.toThrow("HTTP 404");
  });
});
