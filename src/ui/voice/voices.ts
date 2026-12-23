// The voices a grown-up can choose for Pip.

export interface Voice {
  id: string;
  name: string;
  about: string;
}

/** Phonon's British voices that Pip offers. Their files come from scripts/fetch-voice.mjs. */
export const VOICES: Voice[] = [
  { id: "pippa", name: "Pippa", about: "Upbeat" },
  { id: "freya", name: "Freya", about: "Young and bubbly" },
  { id: "imogen", name: "Imogen", about: "Warm and friendly" },
  { id: "hugh", name: "Hugh", about: "Soft and gentle" },
  { id: "toby", name: "Toby", about: "Bright and quick" },
  { id: "alfie", name: "Alfie", about: "Young and lively" },
];

/** The voice built into the device, spoken by the browser. */
export const DEVICE_VOICE = "device";
export const DEFAULT_VOICE = VOICES[0].id;

/** Resolved against the page, not this script. */
const FOLDER = "voice/phonon-31m-v1";
const at = (file: string) => new URL(`${FOLDER}/${file}`, document.baseURI).href;

/** Where the site keeps the model and voices, in the form phonon-tts takes. */
export const voiceFiles = () => ({
  weights: { q8: at("model.q8.gguf") },
  tokenizer: at("tokenizer.json"),
  config: at("config.json"),
  voices: Object.fromEntries(VOICES.map((v) => [v.id, at(`${v.id}.safetensors`)])),
});

/** A short recording of each voice, so a grown-up can hear it before the big download. */
export const sampleUrl = (id: string) => new URL(`voice-samples/${id}.mp3`, document.baseURI).href;
