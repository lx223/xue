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

/** Where the site keeps the model and voices, resolved against the page rather than this script. */
export const voiceFolder = () => new URL("voice/phonon-31m-v1/", document.baseURI).href;

/** A short recording of each voice, so a grown-up can hear it before the big download. */
export const sampleUrl = (id: string) => new URL(`voice-samples/${id}.mp3`, document.baseURI).href;
