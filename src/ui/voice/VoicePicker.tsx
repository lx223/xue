// Settings: which voice Pip speaks in, and how fast.
import { Button } from "@ui-sdk/react/button";
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import { useState } from "react";
import { chooseVoice } from "../speech";
import { forgetTrouble, voiceTrouble } from "./natural";
import { useVoiceSample } from "./sample";
import { ALL_VOICES, DEVICE_VOICE, type Pace, PACES } from "./voices";

const TROUBLE = {
  slow: "This device was too slow for these voices, so Pip uses the device's own voice.",
  crashed: "The page ran out of memory while it got Pip's voice ready, so Pip uses the device's own voice.",
};

/** Every voice, with a button to hear each one. Hearing one doesn't choose it, or need the big download. */
export function VoicePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { playing, play, stop } = useVoiceSample();
  return (
    <>
      <RadioGroup value={value} onValueChange={(v) => onChange(String(v))} className="gu-voices" aria-label="Pip's voice">
        {ALL_VOICES.map((v) => (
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
            <Button
              className="gu-button"
              aria-label={playing === v.id ? `Stop ${v.name}` : `Hear ${v.name}`}
              onClick={() => (playing === v.id ? stop() : play(v.id))}
            >
              {playing === v.id ? "Stop" : "Hear"}
            </Button>
          </div>
        ))}
      </RadioGroup>
      <p className="gu-fine">The named voices download about 65 MB, once. Pip speaks in this device's own voice until that is done.</p>
    </>
  );
}

/** Why Pip isn't using the chosen voice on this device, if so. */
export function VoiceTrouble({ voice, pace }: { voice: string; pace: Pace }) {
  const [trouble, setTrouble] = useState(voiceTrouble);
  if (!trouble || voice === DEVICE_VOICE) return null;
  return (
    <p className="gu-fine gu-warn">
      {TROUBLE[trouble]}{" "}
      <Button
        className="gu-button"
        onClick={() => {
          forgetTrouble();
          setTrouble(null);
          chooseVoice(voice, pace);
        }}
      >
        Try again
      </Button>
    </p>
  );
}

export function PacePicker({ value, onChange }: { value: Pace; onChange: (p: Pace) => void }) {
  return (
    <RadioGroup value={value} onValueChange={(v) => onChange(v as Pace)} className="gu-pace" aria-label="How fast Pip speaks">
      {Object.entries(PACES).map(([id, { label }]) => (
        <label key={id}>
          <Radio value={id} />
          {label}
        </label>
      ))}
    </RadioGroup>
  );
}
