// What grown-ups are told about sharing with us, and the switch to turn it off. What is sent: src/analytics/events.ts.
import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { useState } from "react";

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

/** For families who set Pip up when nothing left the device. Nothing is sent until they press OK. */
export function SharingNotice({ onDone }: { onDone: (on: boolean) => void }) {
  const [on, setOn] = useState(true);
  return (
    <section className="gu-card">
      <h2>New in Pip</h2>
      <SharingSwitch checked={on} onChange={setOn} />
      <p className="gu-fine">Nothing is shared until you press OK.</p>
      <div className="gu-row">
        <Button className="gu-button gu-primary" onClick={() => onDone(on)}>
          OK
        </Button>
      </div>
    </section>
  );
}
