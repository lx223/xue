import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import { useEffect, useRef, useState } from "react";
import { chooseVoice, speak, speakInDeviceVoice, stopSpeaking } from "../speech";
import { forgetTrouble, voiceTrouble } from "./natural";
import { CHARACTERS, DEVICE_VOICE, type Pace, PACES, sampleUrl, VOICES } from "./voices";

const TROUBLE = {
  slow: "This device was too slow for these voices, so Pip uses the device's own voice.",
  crashed: "The page ran out of memory while it got Pip's voice ready, so Pip uses the device's own voice.",
};

/** Which voice Pip speaks in, with a button to hear each one. Hearing one doesn't need the big download. */
export function VoicePicker({ value, pace, onChange }: { value: string; pace: Pace; onChange: (id: string) => void }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const [trouble, setTrouble] = useState(voiceTrouble);
  const audio = useRef<HTMLAudioElement | null>(null);

  const stop = () => {
    audio.current?.pause();
    audio.current = null;
    setPlaying(null);
  };
  useEffect(() => () => audio.current?.pause(), []);

  const hear = (id: string) => {
    stop();
    stopSpeaking();
    if (playing === id) return;
    setPlaying(id);
    const ended = () => setPlaying((now) => (now === id ? null : now));
    if (id === DEVICE_VOICE) return void speakInDeviceVoice("Hi! I'm Pip. Shall we learn something new together?").then(ended);
    const sample = new Audio(sampleUrl(id));
    audio.current = sample;
    sample.onended = ended;
    sample.onerror = ended;
    sample.play().catch(ended); // stopped before it started, or the sample didn't download
  };

  return (
    <Field>
      <FieldLabel>Pip's voice</FieldLabel>
      <FieldDescription>
        Tap Hear to listen. The named voices download about 65 MB, once. Pip speaks in this device's own voice until that is done.
      </FieldDescription>
      <RadioGroup value={value} onValueChange={(v) => onChange(String(v))} className="gu-voices">
        {[...VOICES, ...CHARACTERS, { id: DEVICE_VOICE, name: "This device's voice", about: "No download" }].map((v) => (
          <div key={v.id} className="gu-voice">
            <label>
              <Radio value={v.id}>
                <RadioIndicator />
              </Radio>
              <span>
                {v.name}
                <small>{v.about}</small>
              </span>
            </label>
            <Button type="button" className="gu-button" aria-label={playing === v.id ? `Stop ${v.name}` : `Hear ${v.name}`} onClick={() => hear(v.id)}>
              {playing === v.id ? "Stop" : "Hear"}
            </Button>
          </div>
        ))}
      </RadioGroup>
      {trouble && value !== DEVICE_VOICE && (
        <p className="gu-fine gu-warn">
          {TROUBLE[trouble]}{" "}
          <Button
            type="button"
            className="gu-button"
            onClick={() => {
              forgetTrouble();
              setTrouble(null);
              chooseVoice(value, pace);
            }}
          >
            Try again
          </Button>
        </p>
      )}
    </Field>
  );
}

export function PacePicker({ value, onChange }: { value: Pace; onChange: (p: Pace) => void }) {
  return (
    <Field>
      <FieldLabel>How fast Pip speaks</FieldLabel>
      <RadioGroup value={value} onValueChange={(v) => onChange(v as Pace)} className="gu-theme-group">
        {Object.entries(PACES).map(([id, { label }]) => (
          <label key={id} className="gu-theme">
            <Radio value={id}>
              <RadioIndicator />
            </Radio>
            {label}
          </label>
        ))}
      </RadioGroup>
    </Field>
  );
}

/** For a name Pip gets wrong: spell it the way it sounds. Hear says it in the voice Pip has now. */
export function NameSound({ name, value, onChange }: { name: string; value: string; onChange: (sound: string) => void }) {
  const sound = value.trim();
  return (
    <Field name="nameSound">
      <FieldLabel>Say the name like this</FieldLabel>
      <div className="gu-row">
        <Input value={value} onValueChange={onChange} maxLength={30} autoComplete="off" placeholder="e.g. Shivawn for Siobhan" />
        <Button type="button" className="gu-button" disabled={!name} onClick={() => void speak(`Well done, ${sound || name}!`, { evenIfMuted: true })}>
          Hear the name
        </Button>
      </div>
      <FieldDescription>Only if Pip says it wrong. Spell it the way it sounds. The name on screen stays the same.</FieldDescription>
    </Field>
  );
}
