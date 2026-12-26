// One piano lesson: something new to look at and hear, keys to find, then on to its first song.
import { Button } from "@ui-sdk/react/button";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { type Lesson, type LessonStep, stepsFor } from "../../core/piano/course";
import { keyName, letterOf, type Midi, whereIs } from "../../core/piano/notes";
import { parseScore } from "../../core/piano/score";
import { type SongId, songById } from "../../core/piano/songs";
import { makeRng } from "../../core/util/rng";
import { sessionSeed } from "../checks";
import { BuddySays } from "../SpeechBubble";
import { StepDots } from "../StepDots";
import { type Profile, services } from "../services";
import { stopSpeaking } from "../speech";
import { useLearningTime } from "../time/learning-time";
import type { Played } from "./ears";
import { type Instrument, usePlayed } from "./instrument";
import { Hearing } from "./Hearing";
import { Keyboard, type Mark } from "./Keyboard";
import { keyRange, useRoom } from "./size";
import { perform, type Performance, pressKey } from "./sound";
import { Stave } from "./Stave";
import { WhenListening } from "./WhenListening";

interface LessonRunnerProps {
  lesson: Lesson;
  profile: Profile;
  instrument: Instrument;
  onExit: () => void;
  onSong: (id: SongId) => void;
}

export function LessonRunner({ lesson, profile, instrument, onExit, onSong }: LessonRunnerProps) {
  const [steps] = useState(() => stepsFor(lesson, makeRng(sessionSeed())));
  const [at, setAt] = useState(0);
  useEffect(() => stopSpeaking, []);
  useLearningTime("piano");
  const next = () => {
    if (at + 1 === steps.length) services.log.append({ type: "piano_lesson_done", lesson: lesson.id }, services.clock.now());
    setAt(at + 1);
  };
  const song = songById(lesson.songs[0]);
  return (
    <div className="session pn-play">
      <Button className="btn-exit" aria-label="stop" onClick={onExit}>
        ✕
      </Button>
      <StepDots value={at} max={steps.length} label="Lesson progress" />
      {at < steps.length ? (
        <Listening key={at} step={steps[at]} instrument={instrument}>
          <Step step={steps[at]} lesson={lesson} instrument={instrument} onNext={next} />
        </Listening>
      ) : (
        <div className="screen-center celebrate">
          <BuddySays line={`Well done, ${profile.name}! You're ready to play ${song.title}.`} mood="wow" size={170} />
          <Button className="btn btn-go btn-big" onClick={() => onSong(song.id)}>
            {song.title} ▶
          </Button>
        </div>
      )}
    </div>
  );
}

/** Whenever a key is shown or asked for, the child will want to play it. */
function Listening({ step, instrument, children }: { step: LessonStep; instrument: Instrument; children: ReactNode }) {
  return playable(step) ? <WhenListening instrument={instrument}>{children}</WhenListening> : children;
}

const playable = (step: LessonStep) => step.kind === "press" || step.kind === "find" || (step.kind === "look" && !!step.keys);

interface StepProps {
  step: LessonStep;
  lesson: Lesson;
  instrument: Instrument;
  onNext: () => void;
}

const RIGHT = "Yes! That's";

function Step({ step, lesson, instrument, onNext }: StepProps) {
  const { own, heard } = instrument;
  const { wide } = useRoom();
  const time = step.kind === "look" ? step.time : undefined;
  const score = useMemo(() => (step.tune ? parseScore(step.tune, time) : undefined), [step.tune, time]);
  const wanted = step.kind === "press" || step.kind === "find" ? score!.notes[0] : undefined;
  const [solved, setSolved] = useState(step.kind === "look");
  const [slip, setSlip] = useState<Midi>();
  const [mark, setMark] = useState<Mark>();
  const [guess, setGuess] = useState<number>();
  const playing = useRef<Performance | undefined>(undefined);
  useEffect(() => () => playing.current?.stop(), []);

  const hear = () => {
    playing.current?.stop();
    void perform(score!, { bpm: 80, tune: true, ticks: true }).then((p) => (playing.current = p));
  };
  const light = (midi: Midi, kind: Mark["kind"]) => setMark((was) => ({ midi, kind, n: (was?.n ?? 0) + 1 }));
  /** Says whether it was the right key. */
  const play = ({ midi: m, sure }: Omit<Played, "ago">): boolean => {
    if (step.kind === "look" && step.keys) {
      if (!sure) return false;
      light(m, step.keys.includes(m) ? "right" : "heard"); // nothing asked: just trying it
      return true;
    }
    if (!wanted || solved) return false;
    // A microphone can take a note for the one an octave away, and the letter is what matters here.
    if (m === wanted.midi || (heard === "mic" && letterOf(m) === letterOf(wanted.midi))) {
      setSolved(true);
      light(wanted.midi, "right");
      return true;
    }
    if (sure) {
      setSlip(m);
      light(m, "wrong");
    }
    return false;
  };
  usePlayed(instrument, play);
  const answer = (n: number) => {
    setGuess(n);
    if (step.kind === "beats" && n === step.answer) setSolved(true);
  };

  let line = step.line;
  if (wanted && solved) line = `${RIGHT} ${keyName(wanted.midi)}.`;
  else if (wanted && slip !== undefined) line = `That was ${keyName(slip)}. We want ${keyName(wanted.midi)}. ${whereIs(wanted.midi)}`;
  else if (step.kind === "beats" && solved) line = `Yes! ${beatsText(step.answer)}.`;
  else if (step.kind === "beats" && guess !== undefined) line = "Not quite. Tap the ear and count the ticks.";

  const shown = step.kind === "look" ? (step.keys ?? []) : wanted && (step.kind === "press" || slip !== undefined || solved) ? [wanted.midi] : [];
  const needsKeys = step.kind !== "beats" && (step.kind !== "look" || !!step.keys);
  const range = keyRange(wide || own, [...lesson.steps.flatMap((s) => (s.tune ? parseScore(s.tune).notes.map((n) => n.midi) : [])), ...(wanted ? [wanted.midi] : []), ...shown]);

  return (
    <div className="pn-step pn-lesson-step">
      <BuddySays line={line} mood={solved && step.kind !== "look" ? "wow" : "happy"} size={96} quietly={heard === "mic" && !solved && slip !== undefined} />
      <div className="pn-music">
        {score && <Stave bars={score.bars} time={score.time} width={score.notes.length > 3 ? 330 : 190} showTime={!!time || score.bars.length > 1} letters={step.kind === "look"} label={writtenLabel(step, score.notes.map((n) => keyName(n.midi)))} />}
        {(step.kind === "beats" || (step.kind === "look" && step.hear)) && (
          <Button className="btn btn-soft" onClick={hear}>
            👂 Hear it
          </Button>
        )}
        {step.kind === "beats" && !solved && (
          <div className="choices" role="group" aria-label="beats">
            {[1, 2, 3, 4].map((n) => (
              <Button key={n} className="btn btn-choice" onClick={() => answer(n)}>
                {n}
              </Button>
            ))}
          </div>
        )}
      </div>
      {needsKeys &&
        own &&
        (playable(step) && heard !== "child" ? (
          <Hearing instrument={instrument} notes={wanted ? [wanted.midi] : shown} glow={wanted && solved ? [] : shown} mark={mark} />
        ) : (
          shown.length > 0 && <Keyboard {...range} letters="middle-c" glow={shown} />
        ))}
      <div className="pn-actions">
        {solved && (
          <Button className="btn btn-go" onClick={onNext}>
            Next ▶
          </Button>
        )}
        {wanted && !solved && heard === "child" && (
          <Button className="btn btn-go" onClick={() => setSolved(true)}>
            I played it 👍
          </Button>
        )}
      </div>
      {needsKeys && !own && (
        <Keyboard
          {...range}
          letters="all"
          glow={shown}
          onPress={(m) => {
            play({ midi: m, sure: true });
            return pressKey(m)?.release;
          }}
        />
      )}
    </div>
  );
}

const beatsText = (n: number) => (n === 1 ? "1 beat" : `${n} beats`);

/** Read out by a screen reader, so it mustn't give a question's answer away. */
function writtenLabel(step: LessonStep, names: string[]) {
  return step.kind === "find" ? "a note to read" : `music: ${names.join(", ")}`;
}
