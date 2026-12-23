// Choosing a PIN: at setup, in the notice to families from before it existed, and in Settings.
import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { toast } from "@ui-sdk/react/toast";
import { useState } from "react";
import { isPin, PIN_LENGTH } from "../../core/pin/pin";
import { loadLock, saveLock, setPin } from "./lock";

interface PinFieldProps {
  value: string;
  onChange: (pin: string) => void;
  label?: string;
}

/** Shown as it is typed, so there is no need to type it twice. */
export function PinField({ value, onChange, label = "PIN for grown-ups" }: PinFieldProps) {
  return (
    <Field name="pin">
      <FieldLabel>{label}</FieldLabel>
      <Input
        className="pin-input"
        value={value}
        onValueChange={(v) => onChange(v.replace(/\D/g, "").slice(0, PIN_LENGTH))}
        inputMode="numeric"
        autoComplete="off"
        placeholder="4 numbers"
      />
      <FieldDescription>Keeps children out of the grown-ups area. Don't use one from your phone or bank.</FieldDescription>
    </Field>
  );
}

export function PinCard() {
  const [locked, setLocked] = useState(() => loadLock() !== null);
  const [pin, setTyped] = useState("");
  return (
    <section className="gu-card">
      <h2>PIN</h2>
      <form
        className="gu-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isPin(pin)) return;
          setPin(pin);
          setLocked(true);
          setTyped("");
          toast("PIN saved", { description: "You'll need it to open Grown-ups." });
        }}
      >
        <PinField value={pin} onChange={setTyped} label={locked ? "New PIN" : "PIN for grown-ups"} />
        <div className="gu-row">
          <Button type="submit" className="gu-button gu-primary" disabled={!isPin(pin)}>
            {locked ? "Change PIN" : "Set PIN"}
          </Button>
          {locked && (
            <Button
              className="gu-button"
              onClick={() => {
                saveLock(null);
                setLocked(false);
                toast("PIN removed", { description: "Grown-ups now opens with a press and hold." });
              }}
            >
              Remove PIN
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
