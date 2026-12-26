// The way in to the grown-ups area: asks for the PIN if there is one, then shows it.
import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useEffect, useReducer, useState } from "react";
import { reportGrownUps } from "../../analytics";
import { forgot, isReset, pauseLeft, PIN_LENGTH, type PinLock, resetAt, tryPin } from "../../core/pin/pin";
import { useKeys } from "../../widgets/keys";
import { Keypad } from "../../widgets/NumberPad";
import { ParentPage } from "../ParentPage";
import type { ParentTab } from "../route";
import { type Profile, services } from "../services";
import { loadLock, saveLock } from "./lock";

interface GrownUpsProps {
  profile: Profile;
  onProfile: (p: Profile) => void;
  tab: ParentTab;
  onTab: (tab: ParentTab) => void;
  onClose: () => void;
}

export function GrownUps(props: GrownUpsProps) {
  const [lock, setLock] = useState(loadLock);
  const [open, setOpen] = useState(() => lock === null || isReset(lock, services.clock.now()));
  useEffect(() => {
    if (!open) return;
    reportGrownUps();
    if (!loadLock()) return;
    saveLock(null); // it was forgotten, and the wait is over
    toast("The old PIN is gone", { description: "You can choose a new one in Settings." });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the screen opens: after that, a stored PIN is one that was just entered or set
  }, []);
  if (open || !lock) return <ParentPage {...props} />;
  return (
    <AskPin
      lock={lock}
      childName={props.profile.name}
      onLock={(next) => {
        saveLock(next);
        setLock(next);
      }}
      onOpen={() => {
        if (lock.forgotAt !== undefined)
          toast("PIN reset called off", { description: `Someone asked for it on ${when(lock.forgotAt)}. Your PIN still works.` });
        reportGrownUps();
        setOpen(true);
      }}
      onClose={props.onClose}
    />
  );
}

const when = (t: number) => new Date(t).toLocaleString("en-GB", { weekday: "long", hour: "numeric", minute: "2-digit" });

interface AskPinProps {
  lock: PinLock;
  childName: string;
  onLock: (l: PinLock) => void;
  onOpen: () => void;
  onClose: () => void;
}

function AskPin({ lock, childName, onLock, onOpen, onClose }: AskPinProps) {
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const [helping, setHelping] = useState(false);
  const paused = usePause(lock);
  const reset = resetAt(lock);

  const type = (d: string) => {
    if (paused) return;
    const pin = typed + d;
    setMessage("");
    if (pin.length < PIN_LENGTH) return setTyped(pin);
    setTyped("");
    const { opened, lock: next } = tryPin(lock, pin, services.clock.now());
    onLock(next);
    if (opened) onOpen();
    else setMessage("That's not the PIN. Try again.");
  };
  const rubOut = () => setTyped(typed.slice(0, -1));
  useKeys((e) => {
    if (/^\d$/.test(e.key)) type(e.key);
    else if (e.key === "Backspace") rubOut();
    else return;
    e.preventDefault();
  });

  return (
    <div className="gu-page pin-page">
      <header className="gu-head">
        <h1>Grown-ups</h1>
        <Button className="gu-button" onClick={onClose}>
          Back to Pip
        </Button>
      </header>
      <div className="pin-ask">
        <h2>Enter your PIN</h2>
        <div className="pin-dots" role="img" aria-label={`${typed.length} of ${PIN_LENGTH} numbers entered`}>
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <span key={i} data-on={i < typed.length || undefined} />
          ))}
        </div>
        <p className="pin-message" role="status">
          {paused ? `Too many tries. Try again in ${paused} minute${paused === 1 ? "" : "s"}.` : message}
        </p>
        <Keypad onKey={type} onDelete={rubOut} />
        {reset !== undefined ? (
          <p className="gu-fine">The PIN is being reset. From {when(reset)}, Grown-ups opens without it. If you remember it, enter it to call that off.</p>
        ) : helping ? (
          <>
            <p className="gu-fine">
              Pip can't tell you the PIN, but can remove it 24 hours after you ask. The wait stops a child getting in. {childName}'s progress stays as it is.
            </p>
            <Button className="gu-button" onClick={() => onLock(forgot(lock, services.clock.now()))}>
              Remove the PIN in 24 hours
            </Button>
          </>
        ) : (
          <Button className="gu-button" onClick={() => setHelping(true)}>
            Forgot your PIN?
          </Button>
        )}
      </div>
    </div>
  );
}

/** Whole minutes until a PIN can be tried again, counting down. */
function usePause(lock: PinLock) {
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const left = pauseLeft(lock, services.clock.now());
  const paused = left > 0;
  useEffect(() => {
    if (!paused) return;
    const every = setInterval(tick, 1000);
    return () => clearInterval(every);
  }, [paused]);
  return Math.ceil(left / 60_000);
}
