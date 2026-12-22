// The British voices in Phonon's catalogue, and what to say with them.

const CATALOGUE = "https://huggingface.co/gradium/phonon-voices/resolve/main/";

export interface TrialVoice {
  name: string;
  about: string;
  url: string;
}

/** The British voices listed in the catalogue's voices.jsonl (one JSON object a line), women's voices first. */
export function britishVoices(jsonl: string): TrialVoice[] {
  return jsonl
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as { filename?: string; voice_id: string; name: string; locale?: string | null; gender?: string | null; age?: string | null })
    .filter((v) => v.locale?.toLowerCase().replace("_", "-") === "en-gb")
    .sort((a, b) => (a.gender ?? "").localeCompare(b.gender ?? "") || a.name.localeCompare(b.name))
    .map((v) => {
      const file = v.filename ?? `${v.voice_id}.safetensors`;
      return {
        name: v.name,
        about: [v.gender, v.age].filter(Boolean).join(", ").toLowerCase(),
        url: CATALOGUE + (file.includes("/") ? file : `voices/${file}`),
      };
    });
}

export async function fetchBritishVoices(): Promise<TrialVoice[]> {
  const r = await fetch(`${CATALOGUE}voices.jsonl`);
  if (!r.ok) throw new Error(`The list of voices didn't load (HTTP ${r.status}).`);
  const voices = britishVoices(await r.text());
  if (!voices.length) throw new Error("The list of voices has no British ones.");
  return voices;
}

/** Lines like the ones Pip says, picked for what a voice can get wrong: names, sums, money, fractions, times. */
export const trialLines = (name: string): string[] => [
  `Hi ${name}! I'm Pip. Want to learn some maths with me?`,
  "I cut this rectangle into 2 parts to share with you. But one part is much bigger! That's not fair.",
  "5 here and 4 there. How many altogether?",
  "Yes! 10, then 12, 14, 16. That's 16p.",
  "We write 3 + 4 = 7. 3 add 4 is the same as 7.",
  `This one has 1 part shaded and 3 not shaded. So it's 1/3! Right, ${name}?`,
  "Not quite. Have another go!",
];
