// Settings: whether there is a PIN, and choosing, changing or removing it.
import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useEffect, useRef, useState } from "react";
import { isPin } from "../../core/pin/pin";
import { Row } from "../settings/rows";
import { loadLock, saveLock, setPin } from "./lock";
import { PinField } from "./PinField";

export function PinRow() {
  const [locked, setLocked] = useState(() => loadLock() !== null);
  const [choosing, setChoosing] = useState(false);
  const [pin, setTyped] = useState("");
  const opener = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (choosing) form.current?.querySelector("input")?.focus();
  }, [choosing]);
  const close = () => {
    setChoosing(false);
    setTyped("");
    opener.current?.focus(); // what had the focus is about to go
  };
  return (
    <Row
      label="PIN for grown-ups"
      about={locked ? "On. Grown-ups opens only with your 4 numbers." : "Off. Anyone who presses and holds Grown-ups can get in."}
      more={
        choosing && (
          <form
            ref={form}
            className="gu-form set-pin"
            onSubmit={(e) => {
              e.preventDefault();
              if (!isPin(pin)) return;
              setPin(pin);
              setLocked(true);
              close();
              toast("PIN saved", { description: "You'll need it to open Grown-ups." });
            }}
          >
            <PinField value={pin} onChange={setTyped} label={locked ? "New PIN" : "Your PIN"} />
            <Button type="submit" className="gu-button gu-primary" disabled={!isPin(pin)}>
              Save PIN
            </Button>
          </form>
        )
      }
    >
      <div className="gu-row">
        {locked && !choosing && (
          <Button
            className="gu-button"
            onClick={() => {
              saveLock(null);
              setLocked(false);
              opener.current?.focus();
              toast("PIN removed", { description: "Grown-ups now opens with a press and hold." });
            }}
          >
            Remove PIN
          </Button>
        )}
        <Button ref={opener} className="gu-button" aria-expanded={choosing} onClick={() => (choosing ? close() : setChoosing(true))}>
          {choosing ? "Cancel" : locked ? "Change PIN" : "Set a PIN"}
        </Button>
      </div>
    </Row>
  );
}
