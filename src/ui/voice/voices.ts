// The voices a grown-up can choose for Pip.

export interface Voice {
  id: string;
  name: string;
  about: string;
  /** Its picture, for a child who can't read the name. */
  icon: string;
}

/** Phonon's British voices that Pip offers. Their files come from scripts/fetch-voice.mjs. */
export const VOICES: Voice[] = [
  { id: "pippa", name: "Pippa", about: "Upbeat", icon: "🎈" },
  { id: "freya", name: "Freya", about: "Young and bubbly", icon: "🎶" },
  { id: "imogen", name: "Imogen", about: "Warm and friendly", icon: "🌻" },
  { id: "hugh", name: "Hugh", about: "Soft and gentle", icon: "☁️" },
  { id: "toby", name: "Toby", about: "Bright and quick", icon: "⚡" },
  { id: "alfie", name: "Alfie", about: "Young and lively", icon: "🛹" },
];

/** Phonon's story characters that suit young children. */
export const CHARACTERS: Voice[] = [
  { id: "fennick", name: "Fennick", about: "A curious young elf", icon: "🧝" },
  { id: "fairy-godmother", name: "Fairy Godmother", about: "Kind and cosy", icon: "🧚" },
  { id: "aldric", name: "Master Aldric", about: "A wise old wizard", icon: "🧙" },
  { id: "bramwell", name: "Sir Bramwell", about: "A pompous knight", icon: "🏰" },
  { id: "silas", name: "Captain Silas", about: "A hearty pirate", icon: "🏴‍☠️" },
];

/**
 * How fast Pip speaks. `stretch` is Phonon's own setting (duration_delta), chosen by measuring it: 0.5 makes a line about
 * 15% longer and -0.25 about 13% shorter, with every word still clear. Further than -0.5, some voices garble words.
 * `rate` is the same for the device's own voice.
 */
export const PACES = {
  slower: { label: "Slower", stretch: 0.5, rate: 0.8 },
  normal: { label: "Normal", stretch: 0, rate: 0.92 },
  faster: { label: "Faster", stretch: -0.25, rate: 1.05 },
};
export type Pace = keyof typeof PACES;

/** The voice built into the device, spoken by the browser. */
export const DEVICE_VOICE = "device";
export const DEFAULT_VOICE = VOICES[0].id;
const DEVICE: Voice = { id: DEVICE_VOICE, name: "This device's voice", about: "No download", icon: "📱" };

/** Everything a grown-up can choose from. */
export const ALL_VOICES: Voice[] = [...VOICES, ...CHARACTERS, DEVICE];
export const voiceNamed = (id: string): Voice => ALL_VOICES.find((v) => v.id === id) ?? VOICES[0];

/** Where the site keeps the model and voices, resolved against the page rather than this script. */
export const voiceFolder = () => new URL("voice/phonon-31m-v1/", document.baseURI).href;

/** What each recording says. */
export const SAMPLE_LINE = "Hi! I'm Pip. Shall we learn something new together?";
/** A short recording of each voice, to hear it before the big download. */
export const sampleUrl = (id: string) => new URL(`voice-samples/${id}.mp3`, document.baseURI).href;
