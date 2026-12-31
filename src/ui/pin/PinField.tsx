// Choosing a PIN: at setup, in the notice to families from before it existed, and in Settings.
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { PIN_LENGTH } from "../../core/pin/pin";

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
