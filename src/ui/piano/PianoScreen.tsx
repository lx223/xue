// The piano: choose what to play on, then the lessons and their songs. Lessons run in LessonRunner, songs in SongScreen.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";
import { type Lesson, LESSONS } from "../../core/piano/course";
import { keyName } from "../../core/piano/notes";
import { computePiano, nextUp, type PianoProgress, starsFor, WAYS } from "../../core/piano/progress";
import { type SongId, songById } from "../../core/piano/songs";
import { BuddySays } from "../SpeechBubble";
import { type Profile, services } from "../services";
import { stopSpeaking } from "../speech";
import { isTimeUp } from "../time/learning-time";
import { ChooseInstrument } from "./ChooseInstrument";
import { canListen } from "./ears";
import { type Instrument, useInstrument } from "./instrument";
import { LessonRunner } from "./LessonRunner";
import { SongScreen } from "./SongScreen";
import { setAudioUse, sleepSound, wakeSound } from "./sound";
import { Stars } from "./Stars";

type Place = { kind: "home" } | { kind: "choose" } | { kind: "lesson"; lesson: Lesson } | { kind: "song"; song: SongId };

interface PianoProps {
  profile: Profile;
  /** The child wants to start something, or has finished it, and today's time is up. */
  onTimeUp: () => void;
  onExit: () => void;
}

export function PianoScreen({ profile, onTimeUp, onExit }: PianoProps) {
  const instrument = useInstrument();
  const [place, setPlace] = useState<Place>({ kind: "home" });
  const go = (to: Place) => {
    if (isTimeUp(profile)) return onTimeUp();
    if (to.kind === "home" || to.kind === "choose") instrument.rest();
    setPlace(to);
  };
  const home = () => go({ kind: "home" });
  useEffect(() => {
    setAudioUse("playback");
    wakeSound();
    return () => {
      stopSpeaking();
      sleepSound();
    };
  }, []);

  return (
    <div className="pn-root" onPointerUp={wakeSound}>
      {instrument.heard === null || place.kind === "choose" ? (
        <ChooseInstrument
          onChoose={(c) => {
            instrument.choose(c);
            home();
          }}
          onExit={instrument.heard === null ? onExit : home}
        />
      ) : place.kind === "lesson" ? (
        <LessonRunner key={place.lesson.id} lesson={place.lesson} profile={profile} instrument={instrument} onExit={home} onSong={(song) => go({ kind: "song", song })} />
      ) : place.kind === "song" ? (
        <SongScreen key={place.song} song={songById(place.song)} instrument={instrument} profile={profile} onTimeUp={onTimeUp} onExit={home} />
      ) : (
        <PianoHome instrument={instrument} onPlace={go} onExit={onExit} />
      )}
    </div>
  );
}

function PianoHome({ instrument, onPlace, onExit }: { instrument: Instrument; onPlace: (p: Place) => void; onExit: () => void }) {
  const [progress] = useState(() => computePiano(services.log.all()));
  const next = nextUp(progress);
  const goNext = () => onPlace(next.kind === "lesson" ? { kind: "lesson", lesson: next.lesson } : next);
  return (
    <div className="pn-page">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>Piano</h1>
      <BuddySays line={next.kind === "lesson" ? next.lesson.title + "! Shall we?" : `Let's play ${songById(next.song).title}!`} size={110} />
      <Button className="btn btn-go btn-big" onClick={goNext}>
        {next.kind === "lesson" ? `Lesson ${LESSONS.indexOf(next.lesson) + 1} ▶` : "Play ▶"}
      </Button>
      <PlayingOn instrument={instrument} onChange={() => onPlace({ kind: "choose" })} />
      <ol className="pn-lessons">
        {LESSONS.map((lesson, i) => (
          <li key={lesson.id} className="pn-lesson" data-done={progress.lessons.has(lesson.id) || undefined}>
            <Button className="pn-lesson-start" onClick={() => onPlace({ kind: "lesson", lesson })}>
              <span className="pn-number">{i + 1}</span>
              <span className="pn-lesson-text">
                <b>{lesson.title}</b>
                <span>{lesson.about}</span>
              </span>
              {progress.lessons.has(lesson.id) && (
                <span className="pn-done" role="img" aria-label="done">
                  ✅
                </span>
              )}
            </Button>
            <div className="pn-songs">
              {lesson.songs.map((id) => (
                <SongButton key={id} id={id} progress={progress} onPick={() => onPlace({ kind: "song", song: id })} />
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SongButton({ id, progress, onPick }: { id: SongId; progress: PianoProgress; onPick: () => void }) {
  const { title, chinese } = songById(id);
  const stars = starsFor(progress, id);
  return (
    <Button className="pn-song" aria-label={`${title}, ${stars} of ${WAYS.length} stars`} onClick={onPick}>
      <span>♪ {title}</span>
      {chinese && <span lang="zh-Hans">{chinese}</span>}
      <Stars won={stars} />
    </Button>
  );
}

/** What the child plays on, and whether Pip can hear it. */
function PlayingOn({ instrument, onChange }: { instrument: Instrument; onChange: () => void }) {
  const { own, heard, state, last, soundHere, choose } = instrument;
  const status = !own
    ? "📱 Keys on the screen"
    : state === "refused"
      ? "🎹 My own piano. Pip isn't allowed to hear it, so tap when you've played. A grown-up can allow it in the browser's settings."
      : heard === "midi"
        ? state === "ready"
          ? "🔌 My keyboard is plugged in."
          : "🔌 Plug your keyboard in and switch it on."
        : heard === "mic"
          ? "🎤 My own piano. Pip listens when I play."
          : "🎹 My own piano";
  return (
    <div className="pn-playing-on">
      <p role="status">
        {status}
        {heard === "midi" && state === "ready" && <b> {last === undefined ? "Play a note to try it." : `I heard ${keyName(last.midi)}!`}</b>}
      </p>
      {heard === "midi" && (
        <Button className="btn btn-soft" aria-pressed={!!soundHere} onClick={() => choose({ heard: "midi", soundHere: !soundHere })}>
          {soundHere ? "🔊 Sound from this device" : "🔈 Sound from my keyboard"}
        </Button>
      )}
      {(heard === "screen" || heard === "child") && canListen() && (
        <Button className="btn btn-soft" onClick={() => choose({ heard: "mic" })}>
          🎤 {own ? "Let Pip listen" : "Play a real piano, and let Pip listen"}
        </Button>
      )}
      <Button className="btn btn-soft" onClick={onChange}>
        Change
      </Button>
    </div>
  );
}
