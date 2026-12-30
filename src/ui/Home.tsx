import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import { wardrobe } from "../core/pip/wardrobe";
import { Buddy } from "./Buddy";
import { HomeInstall } from "./install/Install";
import { useUpdate } from "../offline";
import { useStage } from "./pip-look";
import { type Profile, services } from "./services";
import { BuddySays } from "./SpeechBubble";
import { limitOf, timeLog, useTimeLeft } from "./time/learning-time";
import { inWords, MINUTE, timeToday } from "../core/time/learning-time";

interface HomeProps {
  profile: Profile;
  onStart: () => void;
  onChoose: () => void;
  onDress: () => void;
  onGrownUps: () => void;
}

export function Home({ profile, onStart, onChoose, onDress, onGrownUps }: HomeProps) {
  const update = useUpdate();
  const [gifts] = useState(() => wardrobe(services.log.all()).choices);
  const flat = useStage() === null; // this browser can't show decorations, so don't offer them
  const { name } = profile;
  const left = useTimeLeft(profile);
  const timeUp = left === 0;
  return (
    <div className="home">
      {update && (
        <Button className="btn-update" onClick={update}>
          ✨ There's a new Pip! <strong>Update</strong>
        </Button>
      )}
      {timeUp ? (
        <>
          <h1>All done for today!</h1>
          <div className="time-up">
            <BuddySays line={`You learnt for ${inWords(timeToday(timeLog(), services.clock.now()))} today, ${name}. See you tomorrow!`} mood="sleepy" size={200} />
          </div>
          <p className="time-why">Grown-ups: the limit is {inWords(limitOf(profile) * MINUTE)} a day. You can change it, or allow more time today.</p>
        </>
      ) : (
        <>
          <div className="home-buddy">
            <Buddy mood="wave" size={260} />
          </div>
          <h1>Hi {name}!</h1>
          {left !== null && <p className="home-time">{inWords(Math.ceil(left / MINUTE) * MINUTE)} left today</p>}
          <Button className="btn btn-go btn-huge" onClick={onStart}>
            Let's learn! ▶
          </Button>
        </>
      )}
      <div className="home-more">
        {!timeUp && (
          <Button className="btn btn-choice" onClick={onChoose}>
            Choose what to learn
          </Button>
        )}
        {/* Hidden, not removed: the other buttons would move just as a child taps one, and the tap would miss. */}
        <Button className="btn btn-choice btn-dress" style={flat ? { visibility: "hidden" } : undefined} aria-label={gifts ? `Dress up Pip, ${gifts} to choose` : undefined} onClick={onDress}>
          Dress up Pip
          {gifts > 0 && (
            <span className="btn-gift" aria-hidden>
              {gifts}
            </span>
          )}
        </Button>
      </div>
      <HomeInstall childName={name} />
      <HoldButton label="Grown-ups" onDone={onGrownUps} />
    </div>
  );
}

/** Parental gate: press and hold for 2 seconds. Easy for adults, unlikely by accident. */
export function HoldButton({ label, onDone, ms = 2000 }: { label: string; onDone: () => void; ms?: number }) {
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const start = useRef(0);
  const done = useRef(onDone);
  done.current = onDone;
  const stop = () => {
    if (timer.current !== undefined) clearInterval(timer.current);
    timer.current = undefined;
    setProgress(0);
  };
  useEffect(() => stop, []);
  return (
    <Button
      className="btn-hold"
      onPointerDown={() => {
        start.current = Date.now();
        if (timer.current !== undefined) clearInterval(timer.current);
        timer.current = window.setInterval(() => {
          const v = Math.min(1, (Date.now() - start.current) / ms);
          setProgress(v);
          if (v >= 1) {
            stop();
            done.current();
          }
        }, 50);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hold-fill" style={{ width: `${progress * 100}%` }} />
      <span className="hold-label">{progress > 0 ? "Keep holding…" : `${label} (hold)`}</span>
    </Button>
  );
}
