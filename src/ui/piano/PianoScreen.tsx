// The piano: choose what to play on, then the lessons and their songs. Lessons run in LessonRunner, songs in SongScreen.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";
import { type Lesson, LESSONS, PARTS } from "../../core/piano/course";
import { keyName } from "../../core/piano/notes";
import { computePiano, nextUp, type PianoProgress, starsFor, WAYS } from "../../core/piano/progress";
import { type SongId, songById, SONGS } from "../../core/piano/songs";
import { BuddySays } from "../SpeechBubble";
import type { PianoPlace } from "../route";
import { type Profile, services } from "../services";
import { stopSpeaking } from "../speech";
import { ChooseInstrument } from "./ChooseInstrument";
import { canListen } from "./ears";
import { type Instrument, useInstrument } from "./instrument";
import { LessonRunner } from "./LessonRunner";
import { SongScreen } from "./SongScreen";
import { setAudioUse, sleepSound, wakeSound } from "./sound";
import { Stars } from "./Stars";

interface PianoProps {
  profile: Profile;
  place: PianoPlace;
  onPlace: (to: PianoPlace) => void;
  /** Straight on from a lesson to its song. */
  onNext: (to: PianoPlace) => void;
  /** The child wants to play a song again, and today's time is up. */
  onTimeUp: () => void;
  onExit: () => void;
}

export function PianoScreen({ profile, place, onPlace, onNext, onTimeUp, onExit }: PianoProps) {
  const instrument = useInstrument();
  // Undefined for a link to one that isn't there: the list of lessons opens instead.
  const lesson = place.kind === "lesson" ? LESSONS.find((l) => l.id === place.lesson) : undefined;
  const song = place.kind === "song" ? SONGS.find((s) => s.id === place.song) : undefined;
  const playing = !!(lesson ?? song);
  useEffect(() => {
    if (!playing) instrument.rest();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- when the child leaves a lesson or song
  }, [playing]);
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
            if (place.kind === "choose") onExit();
          }}
          onExit={onExit}
        />
      ) : lesson ? (
        <LessonRunner key={lesson.id} lesson={lesson} profile={profile} instrument={instrument} onExit={onExit} onSong={(id) => onNext({ kind: "song", song: id })} />
      ) : song ? (
        <SongScreen key={song.id} song={song} instrument={instrument} profile={profile} onTimeUp={onTimeUp} onExit={onExit} />
      ) : (
        <PianoHome instrument={instrument} onPlace={onPlace} onExit={onExit} />
      )}
    </div>
  );
}

function PianoHome({ instrument, onPlace, onExit }: { instrument: Instrument; onPlace: (p: PianoPlace) => void; onExit: () => void }) {
  const [progress] = useState(() => computePiano(services.log.all()));
  const next = nextUp(progress);
  const goNext = () => onPlace(next.kind === "lesson" ? { kind: "lesson", lesson: next.lesson.id } : next);
  return (
    <div className="pn-page">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>Piano</h1>
      <BuddySays line={next.kind === "lesson" ? `${next.lesson.title}! Shall we play?` : `Let's play ${songById(next.song).title}!`} size={110} />
      <Button className="btn btn-go btn-big" onClick={goNext}>
        {next.kind === "lesson" ? `Lesson ${LESSONS.indexOf(next.lesson) + 1} ▶` : "Play ▶"}
      </Button>
      <PlayingOn instrument={instrument} onChange={() => onPlace({ kind: "choose" })} />
      {PARTS.map((part) => (
        <section key={part.title} className="pn-part">
          <h2>{part.title}</h2>
          <p>{part.about}</p>
          <ol className="pn-lessons">
            {part.lessons.map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} progress={progress} onPlace={onPlace} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function LessonCard({ lesson: { id, title, about, songs }, progress, onPlace }: { lesson: Lesson; progress: PianoProgress; onPlace: (p: PianoPlace) => void }) {
  const done = progress.lessons.has(id);
  return (
    <li className="pn-lesson" data-done={done || undefined}>
      <Button className="pn-lesson-start" onClick={() => onPlace({ kind: "lesson", lesson: id })}>
        <span className="pn-number">{LESSONS.findIndex((l) => l.id === id) + 1}</span>
        <span className="pn-lesson-text">
          <b>{title}</b>
          <span>{about}</span>
        </span>
        {done && (
          <span className="pn-done" role="img" aria-label="done">
            ✅
          </span>
        )}
      </Button>
      {songs.length > 0 && (
        <div className="pn-songs">
          {songs.map((song) => (
            <SongButton key={song} id={song} progress={progress} onPick={() => onPlace({ kind: "song", song })} />
          ))}
        </div>
      )}
    </li>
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
  const { heard, state, last, soundHere, choose } = instrument;
  const status =
    state === "refused"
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
      {heard === "child" && canListen() && (
        <Button className="btn btn-soft" onClick={() => choose({ heard: "mic" })}>
          🎤 Let Pip listen
        </Button>
      )}
      <Button className="btn btn-soft" onClick={onChange}>
        Change
      </Button>
    </div>
  );
}
