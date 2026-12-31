// Where Pip opens once it is set up: the child chooses a subject.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import { wardrobe } from "../core/pip/wardrobe";
import type { PipView } from "../pip3d/stage";
import { HomeInstall } from "./install/Install";
import { useUpdate } from "../offline";
import { useStage } from "./pip-look";
import { PlayPip, TouchPip, usePlay } from "./PlayPip";
import { type Profile, services } from "./services";
import { SubjectPicker } from "./choose/SubjectPicker";
import { BuddySays, useSpoken } from "./SpeechBubble";
import { limitOf, timeLog, useTimeLeft } from "./time/learning-time";
import { inWords, MINUTE, timeToday } from "../core/time/learning-time";

const ASK = "What shall we learn?";

interface HomeProps {
  profile: Profile;
  /** Whether the lessons have downloaded. */
  ready: boolean;
  /** The child has just been set up: Pip says hello out loud. */
  hello: boolean;
  /** Open a subject, or the story of the year. */
  onPlace: (place: string) => void;
  onPiano: () => void;
  onDress: () => void;
  onGrownUps: () => void;
}

export function Home({ profile, ready, hello, onPlace, onPiano, onDress, onGrownUps }: HomeProps) {
  const update = useUpdate();
  const [gifts] = useState(() => wardrobe(services.log.all()).choices);
  const flat = useStage() === null; // this browser can't show decorations, so don't offer them
  const { name } = profile;
  const left = useTimeLeft(profile);
  const timeUp = left === 0;
  const [said, setSaid] = useState(hello && !timeUp ? `Hi ${name}! ${ASK}` : "");
  const { talking } = useSpoken(said);
  const pip = useRef<PipView | null>(null);
  const play = usePlay(pip, setSaid);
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
          <header className="home-hello">
            <TouchPip pip={pip} label={play.label} onTap={play.tap} className="home-pip">
              <PlayPip now={play.now} mood="wave" talking={talking} size={190} pip={pip} />
            </TouchPip>
            <div>
              <h1>Hi {name}!</h1>
              <p className="home-ask">
                <span data-hidden={!!play.now || undefined}>{ASK}</span>
                {play.now && <span>{play.now.line}</span>}
              </p>
              {left !== null && <p className="home-time">{inWords(Math.ceil(left / MINUTE) * MINUTE)} left today</p>}
            </div>
          </header>
          <SubjectPicker profile={profile} ready={ready} onPlace={onPlace} onPiano={onPiano} />
        </>
      )}
      <div className="home-more">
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
