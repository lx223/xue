// Hearing a voice before choosing it: a short recording, so it doesn't need the big download.
import { useEffect, useRef, useState } from "react";
import { speakInDeviceVoice, stopSpeaking } from "../speech";
import { DEVICE_VOICE, SAMPLE_LINE, sampleUrl } from "./voices";

/** Plays one voice at a time, muted or not: someone asked to hear it. `playing` is the voice that is speaking now. */
export function useVoiceSample() {
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => audio.current?.pause(), []);

  const stop = () => {
    audio.current?.pause();
    audio.current = null;
    stopSpeaking();
    setPlaying(null);
  };
  const play = (id: string) => {
    stop();
    setPlaying(id);
    if (id === DEVICE_VOICE) return void speakInDeviceVoice(SAMPLE_LINE).then(() => setPlaying((now) => (now === id ? null : now)));
    const sample = new Audio(sampleUrl(id));
    audio.current = sample;
    const ended = () => audio.current === sample && setPlaying(null); // not if it is being played again
    sample.onended = ended;
    sample.onerror = ended;
    sample.play().catch(ended); // stopped before it started, or the sample didn't download
  };
  return { playing, play, stop };
}
