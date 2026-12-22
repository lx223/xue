import { describe, expect, it } from "vitest";
import { summarise } from "../src/voice-trial/player";
import { britishVoices } from "../src/voice-trial/voices";

const row = (name: string, locale: string | null, gender: string | null, filename?: string) =>
  JSON.stringify({ filename, name, voice_id: `id-${name}`, language: "en", locale, gender, age: gender && "Adult", description: "" });

describe("voice trial", () => {
  it("lists only the British voices, women's first, with where to get them", () => {
    const list = britishVoices(
      [row("Hugh", "en-gb", "male"), row("Easton", "en-us", "male"), row("Robot", null, null), row("Pippa", "en-GB", "female", "voices/p.safetensors"), row("Freya", "en-gb", "female", "f.safetensors"), ""].join("\n"),
    );
    expect(list.map((v) => v.name)).toEqual(["Freya", "Pippa", "Hugh"]);
    expect(list.map((v) => v.url.split("/main/")[1])).toEqual(["voices/f.safetensors", "voices/p.safetensors", "voices/id-Hugh.safetensors"]);
    expect(list[0].about).toBe("female, adult");
  });
  it("reports the slowest speed and the middle first-sound time", () => {
    expect(summarise([])).toBeUndefined();
    expect(summarise([{ firstSoundMs: 300, timesRealTime: 3 }, { firstSoundMs: 100, timesRealTime: 1.5 }, { firstSoundMs: 200, timesRealTime: 4 }])).toEqual({
      firstSoundMs: 200,
      timesRealTime: 1.5,
    });
  });
});
