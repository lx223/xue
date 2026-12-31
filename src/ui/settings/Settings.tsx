// Grown-ups → Settings: one short row for each setting, showing what it is now. Every change saves itself, so there is no Save button.
import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { useState } from "react";
import { CAN_SHARE } from "../../analytics";
import type { ThemeId } from "../../core/content/types";
import { SUBJECTS } from "../../core/curriculum/ids";
import { DEFAULT_YEAR } from "../../core/planner/scope";
import { THEMES } from "../../content/themes";
import { InstallRow } from "../install/Install";
import { offeredSubjects } from "../offered";
import { PinRow } from "../pin/PinRow";
import { type Profile, subjectsFor } from "../services";
import { ANALYTICS, SharingSwitch } from "../Sharing";
import { YearSelect } from "../Setup";
import { limitOf } from "../time/learning-time";
import { LimitSelect } from "../time/LearningTimeCard";
import { DeleteRow, TestingRow } from "./DeviceRows";
import { PipRows } from "./PipRows";
import { Row, Section, useDraft, useSavedMark } from "./rows";
import "./settings.css";

const DEFAULT_REWARD = { goal: 3, text: "a trip to the park" };

interface SettingsProps {
  profile: Profile;
  onProfile: (p: Profile) => void;
  /** The clock moved or the progress was deleted: what the other tabs show is out of date. */
  onProgress: () => void;
  onSeeProgress: () => void;
}

export function Settings({ profile, onProfile, onProgress, onSeeProgress }: SettingsProps) {
  const { saved, mark } = useSavedMark();
  /** `row`: the setting that says "Saved" beside its name. */
  const save = (row: string, change: Partial<Profile>) => {
    onProfile({ ...profile, ...change });
    mark(row);
  };
  const name = useDraft(profile.name, (n) => save("Child's first name", { name: n }));
  const limit = limitOf(profile);

  return (
    <div className="set">
      {/* Time comes first: it is what a family changes from week to week, and "Change the limit" in Progress leads here. */}
      <p className="set-lead">Changes save as you make them.</p>
      <p className="set-status" role="status">
        {saved && `${saved}: change saved`}
      </p>

      <Section title="Time and rewards">
        <Row
          label="Learning time each day"
          saved={saved}
          about={
            <>
              When it's up, {profile.name} finishes what they are on, and Pip says goodbye until tomorrow.{" "}
              {limit > 0 && (
                <Button className="set-link" onClick={onSeeProgress}>
                  Allow more time today
                </Button>
              )}
            </>
          }
        >
          <LimitSelect value={limit} onChange={(dailyMinutes) => save("Learning time each day", { dailyMinutes })} />
        </Row>
        <RewardRow profile={profile} saved={saved} onChange={(reward) => save("Real-world reward", { reward })} />
      </Section>

      <Section title={`About ${profile.name}`}>
        <Field className="set-row" name="name">
          <Row.Label field saved={saved}>
            Child's first name
          </Row.Label>
          <Input className="set-control" {...name.input} maxLength={20} autoComplete="off" />
          <Row.About warn={name.empty}>{name.empty ? `Pip needs a name to say. Until you type one, it stays ${profile.name}.` : "Or a nickname. Pip says it out loud."}</Row.About>
        </Field>
        <Row label="School year" saved={saved} about="Pip starts with this year's lessons, after a short maths warm-up to spot gaps from earlier years.">
          <YearSelect value={profile.year ?? DEFAULT_YEAR} onChange={(year) => save("School year", { year })} />
        </Row>
        <SubjectRow profile={profile} saved={saved} onChange={(subjects) => save("Subjects", { subjects })} />
      </Section>

      <Section title="Pip">
        <PipRows profile={profile} saved={saved} save={save}>
          <Row label="Stories about" saved={saved} about={`What ${profile.name} loves. Pip's lessons are set in this world.`}>
            <select className="gu-select" aria-label="Stories about" value={profile.theme} onChange={(e) => save("Stories about", { theme: e.target.value as ThemeId })}>
              {Object.values(THEMES).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </Row>
        </PipRows>
      </Section>

      <Section
        title="Privacy and safety"
        about={`${CAN_SHARE ? `${profile.name}'s name and answers stay` : "Everything stays"} on this device. No account, no ads, nothing sold to your child.`}
      >
        {CAN_SHARE && (
          <div className="set-row set-sharing">
            <SharingSwitch inSettings checked={profile.sharing ?? true} onChange={(sharing) => save(ANALYTICS, { sharing })} />
          </div>
        )}
        <PinRow />
      </Section>

      <Section title="This device">
        <InstallRow childName={profile.name} />
        <TestingRow onMoved={onProgress} />
        <DeleteRow childName={profile.name} onDeleted={onProgress} />
      </Section>
    </div>
  );
}

/** The subjects to save, or nothing for all of them. One that children aren't offered now stays as it was, on or off. */
function toSave(chosen: string[], before: Profile): string[] | undefined {
  const offered = offeredSubjects();
  const all = Object.keys(SUBJECTS);
  const on = all.filter((s) => (offered.includes(s) ? chosen.includes(s) : !before.subjects?.length || before.subjects.includes(s)));
  return on.length < all.length ? on : undefined;
}

function SubjectRow({ profile, saved, onChange }: { profile: Profile; saved: string | null; onChange: (subjects: string[] | undefined) => void }) {
  const chosen = subjectsFor(profile);
  return (
    <Row label="Subjects" saved={saved} about={`${profile.name} chooses between the ones that are on.`}>
      <div className="set-subjects" role="group" aria-label="Subjects">
        {offeredSubjects().map((code) => {
          const on = chosen.includes(code);
          return (
            <Field key={code} className="set-subject">
              <FieldLabel>{SUBJECTS[code]}</FieldLabel>
              <Switch
                checked={on}
                disabled={on && chosen.length === 1} // there must be something to learn
                onCheckedChange={(v) => onChange(toSave(v ? [...chosen, code] : chosen.filter((s) => s !== code), profile))}
              >
                <SwitchThumb />
              </Switch>
            </Field>
          );
        })}
      </div>
    </Row>
  );
}

function RewardRow({ profile, saved, onChange }: { profile: Profile; saved: string | null; onChange: (reward: Profile["reward"]) => void }) {
  const { reward } = profile;
  const [last, setLast] = useState(reward ?? DEFAULT_REWARD); // so that turning it off and on again brings it back
  const change = (r: typeof last) => {
    setLast(r);
    onChange(r);
  };
  return (
    <>
      <Field className="set-row">
        <Row.Label field saved={saved}>
          Real-world reward
        </Row.Label>
        <Switch className="set-control" checked={!!reward} onCheckedChange={(on) => (on ? change(last) : onChange(undefined))}>
          <SwitchThumb />
        </Switch>
        <Row.About>Something you'll do together after a few things are learnt.</Row.About>
      </Field>
      {reward && <RewardFields reward={reward} onChange={change} />}
    </>
  );
}

function RewardFields({ reward, onChange }: { reward: NonNullable<Profile["reward"]>; onChange: (r: NonNullable<Profile["reward"]>) => void }) {
  const text = useDraft(reward.text, (t) => onChange({ ...reward, text: t }));
  const [goal, setGoal] = useState<number | null>(reward.goal); // empty while a new number is typed
  return (
    <div className="set-row set-under gu-reward">
      <Field>
        <FieldLabel>After this many things learnt</FieldLabel>
        <NumberInput
          value={goal}
          onValueChange={(n) => {
            setGoal(n);
            if (n !== null && n !== reward.goal) onChange({ ...reward, goal: n });
          }}
          min={1}
          max={6}
        >
          <NumberInputGroup>
            <NumberInputDecrement aria-label="Fewer">−</NumberInputDecrement>
            <NumberInputControl />
            <NumberInputIncrement aria-label="More">+</NumberInputIncrement>
          </NumberInputGroup>
        </NumberInput>
      </Field>
      <Field>
        <FieldLabel>The reward</FieldLabel>
        <Input {...text.input} maxLength={40} />
      </Field>
    </div>
  );
}
