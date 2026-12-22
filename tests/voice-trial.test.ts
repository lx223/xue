import { describe, expect, it } from "vitest";
import { summarise } from "../src/voice-trial/player";
import { spoken } from "../src/voice-trial/spoken";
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
  it.each([
    ["We write 3 + 4 = 7. 3 add 4 is the same as 7.", "We write three plus four equals seven. three add four is the same as seven."],
    ["So it's 1/3! Right, Sam?", "So it's one third! Right, Sam?"],
    ["4 7/12 − 1 1/2", "four and seven twelfths minus one and one half"],
    ["3/2 and 5/37", "three halves and five over thirty-seven"],
    ["Stamps are £2.35: a £2 coin and 1p.", "Stamps are two pounds and thirty-five pence: a two pound coin and one penny."],
    ["£1, £0.50 or £1,250", "one pound, fifty pence or 1,250 pounds"],
    ["That's 16p.", "That's sixteen pence."],
    ["168 ÷ 15 = 11 remainder 3", "one hundred and sixty-eight divided by fifteen equals eleven remainder three"],
    ["8 × 100 = 800", "eight times one hundred equals eight hundred"],
    ["0.254, 3:30, 22,456 and 2nd", "0.254, 3:30, 22,456 and 2nd"],
  ])("gives the voice words it reads properly: %s", (text, words) => {
    expect(spoken(text)).toBe(words);
  });
});
