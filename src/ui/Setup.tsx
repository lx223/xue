// Grown-up setup form, built from UI SDK parts (unstyled; styled in grownups.css).
import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { useState } from "react";
import { CAN_SHARE } from "../analytics";
import type { ThemeId } from "../core/content/types";
import { DEFAULT_THEME, THEMES } from "../content/themes";
import { type Profile, subjectsFor } from "./services";
import { SUBJECTS, YEARS } from "../core/curriculum/ids";
import { offeredSubjects } from "./offered";
import { SharingSwitch } from "./Sharing";
import { Buddy } from "./Buddy";
import { isPin } from "../core/pin/pin";
import { DEFAULT_LIMIT } from "../core/time/learning-time";
import { setPin } from "./pin/lock";
import { PinField } from "./pin/PinField";
import { LimitSelect } from "./time/LearningTimeCard";
import { DEFAULT_YEAR } from "../core/planner/scope";
import { InstallCard, PasteCard } from "./install/Install";
import { NameSound, PacePicker, VoicePicker } from "./voice/VoicePicker";
import { CHARACTERS, DEFAULT_VOICE, type Pace, VOICES } from "./voice/voices";

/** What a new child has chosen before the grown-up's form. */
export type ChildsChoices = Pick<Profile, "theme" | "voice">;

/** The subjects to save, or nothing for all of them. One that children aren't offered now stays as it was, on or off. */
function toSave(chosen: string[], before?: Profile): string[] | undefined {
  const offered = offeredSubjects();
  const all = Object.keys(SUBJECTS);
  const on = all.filter((s) => (offered.includes(s) ? chosen.includes(s) : !before?.subjects?.length || before.subjects.includes(s)));
  return on.length < all.length ? on : undefined;
}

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

/**
 * The first time: what a child can't answer about themselves, and what a grown-up should decide before they start.
 * In Settings: also what the child chose, the subjects and a real-world reward.
 */
export function ProfileForm({
  initial,
  onSave,
  saveLabel = "Start",
  firstTime,
}: {
  initial?: Profile;
  onSave: (p: Profile) => void;
  saveLabel?: string;
  /** What the child has just chosen. Also asks what Settings has separate cards for: the daily limit, a PIN and sharing. */
  firstTime?: ChildsChoices;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [year, setYear] = useState(initial?.year ?? DEFAULT_YEAR);
  const [subjects, setSubjects] = useState(() => subjectsFor(initial ?? null));
  const [theme, setTheme] = useState<ThemeId>((firstTime ?? initial)?.theme ?? DEFAULT_THEME);
  const [rewardOn, setRewardOn] = useState(!!initial?.reward);
  const [goal, setGoal] = useState<number | null>(initial?.reward?.goal ?? 3);
  const [text, setText] = useState(initial?.reward?.text ?? "a trip to the park");
  const [sharing, setSharing] = useState(true);
  const [dailyMinutes, setDailyMinutes] = useState(DEFAULT_LIMIT);
  const [pin, setTyped] = useState("");
  const [voice, setVoice] = useState((firstTime ?? initial)?.voice ?? DEFAULT_VOICE);
  const [pace, setPace] = useState<Pace>(initial?.pace ?? "normal");
  const [nameSound, setNameSound] = useState(initial?.nameSound ?? "");

  const chosenVoice = __NATURAL_VOICE__ && firstTime && [...VOICES, ...CHARACTERS].find((v) => v.id === firstTime.voice);
  const pinOk = pin === "" || isPin(pin);

  return (
    <form
      className="gu-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !pinOk) return;
        if (pin) setPin(pin);
        onSave({
          ...initial,
          name: name.trim(),
          year,
          subjects: toSave(subjects, initial),
          theme,
          voice,
          pace,
          nameSound: nameSound.trim() || undefined,
          reward: rewardOn ? { goal: goal ?? 3, text: text.trim() || "a treat" } : undefined,
          ...(firstTime ? { dailyMinutes } : {}),
          ...(firstTime && CAN_SHARE ? { sharing } : {}),
        });
      }}
    >
      <Field name="name">
        <FieldLabel>Child's first name</FieldLabel>
        <Input value={name} onValueChange={setName} maxLength={20} autoComplete="off" placeholder="e.g. Sam" required />
        <FieldDescription>Or a nickname. Pip says it out loud.{!initial && " If it sounds wrong, you can fix that later in Settings."}</FieldDescription>
      </Field>
      {initial && <NameSound name={name.trim()} value={nameSound} onChange={setNameSound} />}

      <Field>
        <FieldLabel>School year</FieldLabel>
        <YearSelect value={year} onChange={setYear} />
        <FieldDescription>Pip starts with this year's lessons. Maths begins with a short warm-up to spot gaps from earlier years, which can be skipped.</FieldDescription>
      </Field>

      {!firstTime && (
        <FieldSet className="gu-fieldset">
          <FieldLegend>Subjects</FieldLegend>
          {offeredSubjects().map((code) => {
            const on = subjects.includes(code);
            return (
              <Field key={code} className="gu-switch-row">
                <FieldLabel>{SUBJECTS[code]}</FieldLabel>
                <Switch
                  checked={on}
                  disabled={on && subjects.length === 1} // there must be something to learn
                  onCheckedChange={(v) => setSubjects(offeredSubjects().filter((s) => (s === code ? v : subjects.includes(s))))}
                >
                  <SwitchThumb />
                </Switch>
              </Field>
            );
          })}
          <p className="gu-fine">Your child chooses between the subjects that are on. Pip suggests the one that is furthest behind.</p>
        </FieldSet>
      )}

      {!firstTime && (
        <>
          <Field>
            <FieldLabel>What do they love?</FieldLabel>
            <FieldDescription>Pip's stories are set in this world.</FieldDescription>
            <RadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemeId)} className="gu-theme-group">
              {Object.values(THEMES).map((t) => (
                <label key={t.id} className="gu-theme">
                  <Radio value={t.id}>
                    <RadioIndicator />
                  </Radio>
                  {t.label}
                </label>
              ))}
            </RadioGroup>
          </Field>

          {__NATURAL_VOICE__ && <VoicePicker value={voice} pace={pace} onChange={setVoice} />}
          <PacePicker value={pace} onChange={setPace} />

          <FieldSet className="gu-fieldset">
            <FieldLegend>Reward</FieldLegend>
            <Field className="gu-switch-row">
              <div>
                <FieldLabel>Set a real-world reward</FieldLabel>
                <FieldDescription>Something you'll do together after a few things are learnt.</FieldDescription>
              </div>
              <Switch checked={rewardOn} onCheckedChange={setRewardOn}>
                <SwitchThumb />
              </Switch>
            </Field>
            {rewardOn && (
              <div className="gu-reward">
                <Field>
                  <FieldLabel>After this many things learnt</FieldLabel>
                  <NumberInput value={goal} onValueChange={setGoal} min={1} max={6}>
                    <NumberInputGroup>
                      <NumberInputDecrement aria-label="Fewer">−</NumberInputDecrement>
                      <NumberInputControl />
                      <NumberInputIncrement aria-label="More">+</NumberInputIncrement>
                    </NumberInputGroup>
                  </NumberInput>
                </Field>
                <Field>
                  <FieldLabel>The reward</FieldLabel>
                  <Input value={text} onValueChange={setText} maxLength={40} />
                </Field>
              </div>
            )}
          </FieldSet>
        </>
      )}

      {firstTime && (
        <>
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
        </>
      )}

      {firstTime && CAN_SHARE && <SharingSwitch checked={sharing} onChange={setSharing} />}

      <Button type="submit" className="gu-button gu-primary" disabled={!name.trim() || !pinOk}>
        {saveLabel}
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
        <ProfileForm onSave={onDone} firstTime={chosen} />
      </div>
      <Button className="gu-button" onClick={onBack}>
        ◀ Back to your child's choices
      </Button>
    </div>
  );
}
