// What grown-ups are told about sharing with us, and the switch to turn it off. What is sent: src/analytics/events.ts.
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";

/** What the switch is called in Settings, where someone who wants to turn it off looks for it. */
export const ANALYTICS = "Usage analytics";

export function SharingSwitch({ checked, onChange, inSettings }: { checked: boolean; onChange: (on: boolean) => void; inSettings?: boolean }) {
  return (
    <Field className="gu-switch-row">
      <div>
        <FieldLabel>{inSettings ? ANALYTICS : "Help make Pip better"}</FieldLabel>
        <FieldDescription>
          {inSettings && "Helps us make Pip better. "}
          Shares which lessons get finished and where children get stuck. Never your child's name, their answers or your location. Turn it off
          whenever you like.
        </FieldDescription>
        <a className="gu-fine" href="privacy.html" target="_blank" rel="noreferrer">
          What we share, and why
        </a>
      </div>
      <Switch checked={checked} onCheckedChange={onChange}>
        <SwitchThumb />
      </Switch>
    </Field>
  );
}
