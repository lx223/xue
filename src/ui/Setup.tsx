// Grown-up setup form, built from UI SDK parts (unstyled; styled in grownups.css).
import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { useState } from "react";
import { CAN_SHARE } from "../analytics";
import type { Profile } from "./services";
import { YEARS } from "../core/curriculum/ids";
import { SharingSwitch } from "./Sharing";
import { Buddy } from "./Buddy";
import { isPin } from "../core/pin/pin";
import { DEFAULT_LIMIT } from "../core/time/learning-time";
import { setPin } from "./pin/lock";
import { PinField } from "./pin/PinField";
import { LimitSelect } from "./time/LearningTimeCard";
import { DEFAULT_YEAR } from "../core/planner/scope";
import { InstallCard, PasteCard } from "./install/Install";
import { CHARACTERS, VOICES } from "./voice/voices";

/** What a new child has chosen before the grown-up's form. */
export type ChildsChoices = Pick<Profile, "theme" | "voice">;

export const yearLabel = (y: string) => (y === "R" ? "Reception" : `Year ${y.slice(1)}`);

/** School year picker (native select: 14 options, works well on tablets). */
export function YearSelect({ value, onChange }: { value: string; onChange: (y: string) => void }) {
  return (
    <select className="gu-select" value={value} onChange={(e) => onChange(e.target.value)} aria-label="School year">
      {YEARS.map((y) => (
        <option key={y} value={y}>
          {yearLabel(y)}
        </option>
      ))}
    </select>
  );
}

/** What a child can't answer about themselves, and what a grown-up should decide before they start. The rest is in Settings. */
function SetupForm({ chosen, onSave }: { chosen: ChildsChoices; onSave: (p: Profile) => void }) {
  const [name, setName] = useState("");
  const [year, setYear] = useState(DEFAULT_YEAR);
  const [sharing, setSharing] = useState(true);
  const [dailyMinutes, setDailyMinutes] = useState(DEFAULT_LIMIT);
  const [pin, setTyped] = useState("");

  const chosenVoice = __NATURAL_VOICE__ && [...VOICES, ...CHARACTERS].find((v) => v.id === chosen.voice);
  const pinOk = pin === "" || isPin(pin);

  return (
    <form
      className="gu-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !pinOk) return;
        if (pin) setPin(pin);
        onSave({ ...chosen, name: name.trim(), year, dailyMinutes, ...(CAN_SHARE ? { sharing } : {}) });
      }}
    >
      <Field name="name">
        <FieldLabel>Child's first name</FieldLabel>
        <Input value={name} onValueChange={setName} maxLength={20} autoComplete="off" placeholder="e.g. Sam" required />
        <FieldDescription>Or a nickname. Pip says it out loud. If it sounds wrong, you can fix that later in Settings.</FieldDescription>
      </Field>

      <Field>
        <FieldLabel>School year</FieldLabel>
        <YearSelect value={year} onChange={setYear} />
        <FieldDescription>Pip starts with this year's lessons. Maths begins with a short warm-up to spot gaps from earlier years, which can be skipped.</FieldDescription>
      </Field>

      <Field>
        <FieldLabel>Learning time each day</FieldLabel>
        <LimitSelect value={dailyMinutes} onChange={setDailyMinutes} />
        <FieldDescription>When it's up, your child finishes the lesson they are on, and Pip says goodbye until tomorrow.</FieldDescription>
      </Field>
      <PinField value={pin} onChange={setTyped} label="PIN for grown-ups (optional)" />
      <p className="gu-fine">
        {chosenVoice && `Your child chose ${chosenVoice.name} as Pip's voice. It downloads once, about 65 MB, in the background. `}
        In Settings you can change what your child chose, and set how fast Pip speaks, the subjects and a real-world reward.
      </p>

      {CAN_SHARE && <SharingSwitch checked={sharing} onChange={setSharing} />}

      <Button type="submit" className="gu-button gu-primary" disabled={!name.trim() || !pinOk}>
        Start
      </Button>
      <p className="gu-fine">
        {CAN_SHARE ? "Your child's name and answers stay on this device." : "Everything stays on this device."} No account, no ads, nothing sold to your child.
      </p>
    </form>
  );
}

interface SetupProps {
  /** What the child chose on the pages before. */
  chosen: ChildsChoices;
  onBack: () => void;
  onDone: (p: Profile) => void;
}

export function Setup({ chosen, onBack, onDone }: SetupProps) {
  return (
    <div className="gu-page">
      <div className="gu-hello">
        <Buddy size={96} />
        <div>
          <h1>Set up Pip</h1>
          <p className="gu-lead">Now for a grown-up. Takes a minute. Then hand the device to your child.</p>
        </div>
      </div>
      <InstallCard />
      <PasteCard />
      <div className="gu-card">
        <SetupForm onSave={onDone} chosen={chosen} />
      </div>
      <Button className="gu-button" onClick={onBack}>
        ◀ Back to your child's choices
      </Button>
    </div>
  );
}
