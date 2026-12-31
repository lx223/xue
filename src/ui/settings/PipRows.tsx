// Settings for how Pip talks, under a Pip to try them out on.
import { Button } from "@ui-sdk/react/button";
import { Field } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { THEMES } from "../../content/themes";
import { Buddy } from "../Buddy";
import type { Profile } from "../services";
import { speak, stopSpeaking } from "../speech";
import { naturalVoiceReady } from "../voice/natural";
import { PacePicker, VoicePicker, VoiceTrouble } from "../voice/VoicePicker";
import { DEFAULT_VOICE, DEVICE_VOICE, voiceNamed } from "../voice/voices";
import { Row, useDraft } from "./rows";

interface PipRowsProps {
  profile: Profile;
  saved: string | null;
  save: (row: string, change: Partial<Profile>) => void;
  children: ReactNode;
}

export function PipRows({ profile, saved, save, children }: PipRowsProps) {
  const id = profile.voice ?? DEFAULT_VOICE;
  const voice = voiceNamed(id);
  const pace = profile.pace ?? "normal";
  const [choosing, setChoosing] = useState(false);
  const sound = useDraft(profile.nameSound ?? "", (s) => save("Say the name like this", { nameSound: s || undefined }), true);

  return (
    <>
      <TryPip profile={profile} voice={id} />
      {__NATURAL_VOICE__ && (
        <Row
          label="Pip's voice"
          saved={saved}
          about={`${voice.name}. ${voice.about}.`}
          more={
            <>
              <VoiceTrouble voice={id} pace={pace} />
              {choosing && <VoicePicker value={id} onChange={(v) => save("Pip's voice", { voice: v })} />}
            </>
          }
        >
          <Button className="gu-button" aria-expanded={choosing} aria-label={choosing ? "Close the voices" : "Change Pip's voice"} onClick={() => setChoosing(!choosing)}>
            {choosing ? "Close" : "Change"}
          </Button>
        </Row>
      )}
      <Row label="How fast Pip speaks" saved={saved}>
        <PacePicker value={pace} onChange={(p) => save("How fast Pip speaks", { pace: p })} />
      </Row>
      <Field className="set-row" name="nameSound">
        <Row.Label field saved={saved}>
          Say the name like this
        </Row.Label>
        <Input className="set-control" {...sound.input} maxLength={30} autoComplete="off" placeholder="e.g. Shivawn" />
        <Row.About>Only if Pip says {profile.name} wrong. Spell it the way it sounds. The name on screen stays the same.</Row.About>
      </Field>
      {children}
    </>
  );
}

/** Pip as the child has dressed them, saying a line that uses the name, voice, pace and stories chosen here. */
function TryPip({ profile, voice }: { profile: Profile; voice: string }) {
  const line = `Hi ${profile.name}! Shall we go to ${THEMES[profile.theme].setting}?`;
  const [talking, setTalking] = useState(false);
  const [standIn, setStandIn] = useState(false); // it was said in the device's voice, not the chosen one
  const turn = useRef(0);
  useEffect(
    () => () => {
      if (turn.current) stopSpeaking();
      turn.current = -1;
    },
    [],
  );
  useEffect(() => setStandIn(false), [voice, profile.pace]);

  const hear = () => {
    const mine = ++turn.current;
    setTalking(true);
    setStandIn(__NATURAL_VOICE__ && voice !== DEVICE_VOICE && !naturalVoiceReady());
    void speak(line, { evenIfMuted: true }).then(() => mine === turn.current && setTalking(false));
  };
  return (
    <div className="set-try">
      <Buddy size={92} talking={talking} />
      <div className="set-says">
        <p>{line}</p>
        <Button className="gu-button" onClick={hear}>
          Hear Pip
        </Button>
        {standIn && <p className="gu-fine">{voiceNamed(voice).name}'s voice isn't ready on this device yet, so this is the device's own.</p>}
      </div>
    </div>
  );
}
