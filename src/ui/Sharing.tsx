// What grown-ups are told about sharing with us, and the switch to turn it off. What is sent: src/analytics/events.ts.
import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";

export function SharingSwitch({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <Field className="gu-switch-row">
      <div>
        <FieldLabel>Help make Pip better</FieldLabel>
        <FieldDescription>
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

/** For families who set Pip up when nothing left the device. Sharing is already on: this tells them so, and hides once they press OK. */
export function SharingNotice({ onDone }: { onDone: () => void }) {
  return (
    <section className="gu-card">
      <h2>New in Pip: sharing</h2>
      <p className="gu-note">
        Pip now shares which lessons get finished and where children get stuck, so we can make it better. Never your child's name, their answers
        or your location. You can turn it off in Settings.
      </p>
      <a className="gu-fine" href="privacy.html" target="_blank" rel="noreferrer">
        What we share, and why
      </a>
      <div className="gu-row">
        <Button className="gu-button gu-primary" onClick={onDone}>
          OK
        </Button>
      </div>
    </section>
  );
}
