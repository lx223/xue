// One piano lesson: a few short things to play, then on to its first song.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";
import { type Lesson, stepsFor } from "../../core/piano/course";
import { type SongId, songById } from "../../core/piano/songs";
import { makeRng } from "../../core/util/rng";
import { sessionSeed } from "../checks";
import { BuddySays } from "../SpeechBubble";
import { StepDots } from "../StepDots";
import { type Profile, services } from "../services";
import { stopSpeaking } from "../speech";
import { useLearningTime } from "../time/learning-time";
import type { Instrument } from "./instrument";
import { Step, usesPiano } from "./LessonStep";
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
  const song = lesson.songs.length ? songById(lesson.songs[0]) : undefined;
  const step = at < steps.length ? steps[at] : undefined;
  const shown = step && <Step key={at} step={step} at={at} lesson={lesson} instrument={instrument} onNext={next} />;
  return (
    <div className="session pn-play">
      <Button className="btn-exit" aria-label="stop" onClick={onExit}>
        ✕
      </Button>
      <StepDots value={at} max={steps.length} label="Lesson progress" />
      {step ? (
        usesPiano(step) ? (
          <WhenListening key={at} instrument={instrument}>
            {shown}
          </WhenListening>
        ) : (
          shown
        )
      ) : (
        <div className="screen-center celebrate">
          <BuddySays line={song ? `Well done, ${profile.name}! Now you can play ${song.title}.` : `Well done, ${profile.name}! You made your own music.`} mood="wow" size={170} />
          <Button className="btn btn-go btn-big" onClick={() => (song ? onSong(song.id) : onExit())}>
            {song ? `${song.title} ▶` : "All done ✓"}
          </Button>
        </div>
      )}
    </div>
  );
}
