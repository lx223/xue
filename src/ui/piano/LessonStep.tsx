// The steps of a piano lesson. In most of them the child plays their own piano. A step that goes well
// moves on by itself, because the child's hands are on the piano and not on the screen.
import { Button } from "@ui-sdk/react/button";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { inGroup, type Lesson, type LessonStep, PARTS } from "../../core/piano/course";
import { isWhite, keyName, type Midi } from "../../core/piano/notes";
import { madeUp, parseScore } from "../../core/piano/score";
import { backingFor } from "../../core/piano/songs";
import { BuddySays } from "../SpeechBubble";
import type { Played } from "./ears";
import { Hand } from "./Hand";
import { type Instrument, usePlayed } from "./instrument";
import { Hearing } from "./Hearing";
import { Keyboard, type Letters, type Mark } from "./Keyboard";
import { usePipPlays, useWaiting } from "./playing";
import { Stave } from "./Stave";
import { Trail } from "./Trail";

type Kind = LessonStep["kind"];
type Of<K extends Kind> = Extract<LessonStep, { kind: K }>;

interface StepProps<K extends Kind = Kind> {
  step: Of<K>;
  /** Its place in the lesson. */
  at: number;
  lesson: Lesson;
  instrument: Instrument;
  onNext: () => void;
}

export const usesPiano = ({ kind }: LessonStep) => kind !== "pick" && kind !== "hand" && kind !== "look";

export function Step(props: StepProps) {
  const { step } = props;
  switch (step.kind) {
    case "try":
      return <TryStep {...props} step={step} />;
    case "press":
    case "copy":
    case "ear":
    case "read":
      return <TuneStep {...props} step={step} />;
    case "pick":
      return <PickStep {...props} step={step} />;
    case "make":
      return <MakeStep {...props} step={step} />;
    case "hand":
      return <HandStep {...props} step={step} />;
    case "look":
      return <LookStep {...props} step={step} />;
  }
}

/** A child's tempo: slow enough to copy. */
const BPM = 80;
/** After the praise, before moving on. */
const PAUSE_MS = 500;
/** Then the next key lights up, for a child who is stuck. */
const HINT_MS: Partial<Record<Kind, number>> = { copy: 6000, ear: 9000, read: 12_000 };
/** The microphone may miss a note that was played. After this long, or this many slips, the child can say so. */
const TRUST_MS = 15_000;
const TRUST_SLIPS = 3;

const PRAISE = ["Yes!", "Lovely!", "That's it!", "Beautiful!", "You did it!"];
const praise = (at: number) => PRAISE[at % PRAISE.length];
const NEARLY = "Nearly! Try the key that's lit up.";

interface FrameProps {
  line: string;
  /** The step went well: say `line`, then move on. */
  solved?: boolean;
  onSpoken?: () => void;
  quietly?: boolean;
  onNext: () => void;
  children?: ReactNode;
  actions?: ReactNode;
  keys?: ReactNode;
}

function Frame({ line, solved, onSpoken, quietly, onNext, children, actions, keys }: FrameProps) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const spoken = () => {
    if (solved) timer.current = setTimeout(onNext, PAUSE_MS);
    else onSpoken?.();
  };
  return (
    <div className="pn-step pn-lesson-step" data-solved={solved || undefined}>
      <BuddySays line={line} mood={solved ? "wow" : "happy"} size={96} quietly={quietly} onSpoken={spoken} />
      <div className="pn-music">{children}</div>
      <div className="pn-actions">
        {solved ? (
          <Button className="btn btn-go" onClick={onNext}>
            Next ▶
          </Button>
        ) : (
          actions
        )}
      </div>
      {keys}
    </div>
  );
}

const Again = ({ onClick, children = "Hear it again" }: { onClick: () => void; children?: ReactNode }) => (
  <Button className="btn btn-soft" onClick={onClick}>
    👂 {children}
  </Button>
);
const ISaid = ({ onClick, sure }: { onClick: () => void; sure: boolean }) => (
  <Button className={`btn ${sure ? "btn-go" : "btn-soft"}`} onClick={onClick}>
    I played it 👍
  </Button>
);

/** Whether to let the child say that they played it: always when Pip can't hear, and with a microphone after a while. */
function useTrust({ heard }: Instrument, slips = 0) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), TRUST_MS);
    return () => clearTimeout(timer);
  }, []);
  return heard === "child" || (heard === "mic" && (late || slips >= TRUST_SLIPS));
}

interface KeysProps {
  instrument: Instrument;
  letters: Letters;
  glow?: Midi[];
  mark?: Mark;
  onPlay: (p: Played) => boolean | "pip";
}

/** A picture of the keys and, unless the child tells Pip, what Pip hears. */
function Keys({ instrument, letters, glow, mark, onPlay }: KeysProps) {
  usePlayed(instrument, onPlay);
  return instrument.heard === "child" ? <Keyboard letters={letters} glow={glow} /> : <Hearing instrument={instrument} glow={glow} mark={mark} letters={letters} />;
}

/** Before the letters come in, only the black keys have something on them: the number of the finger. */
const lettersFor = (lesson: Lesson): Letters => (PARTS[0].lessons.includes(lesson) ? "fingers" : "letters");

/** How many of the keys asked for have been played. */
const Count = ({ done, of }: { done: number; of: number }) => (
  <div className="pn-count-up" role="img" aria-label={`${done} of ${of} played`}>
    {Array.from({ length: of }, (_, i) => (
      <span key={i} data-done={i < done || undefined}>
        ♪
      </span>
    ))}
  </div>
);

function TryStep({ step: { line, among, count }, at, lesson, instrument, onNext }: StepProps<"try">) {
  const [done, setDone] = useState(0);
  const [mark, setMark] = useState<Mark>();
  const [said, setSaid] = useState(false);
  const trust = useTrust(instrument);
  const solved = said || done >= count;
  const play = ({ midi, sure }: Played) => {
    if (!sure) return false;
    const good = inGroup(among, midi);
    setMark((was) => ({ midi, kind: good ? "right" : "heard", n: (was?.n ?? 0) + 1 }));
    if (good) setDone((n) => n + 1);
    return good;
  };
  return (
    <Frame
      line={solved ? praise(at) : line}
      solved={solved}
      onNext={onNext}
      actions={trust && <ISaid sure={instrument.heard === "child"} onClick={() => setSaid(true)} />}
      keys={<Keys instrument={instrument} letters={among === "c" ? "none" : lettersFor(lesson)} mark={mark} onPlay={play} />}
    >
      <Count done={Math.min(done, count)} of={count} />
    </Frame>
  );
}

/** Play a tune of a few notes: keys that light up, a copy of what Pip plays, one note found by ear, or written notes. */
function TuneStep({ step, at, lesson, instrument, onNext }: StepProps<"press" | "copy" | "ear" | "read">) {
  const { kind, line, tune } = step;
  const time = kind === "copy" ? step.time : undefined;
  const [score] = useState(() => parseScore(tune, time));
  const pipFirst = kind === "copy" || kind === "ear";
  const [mine, setMine] = useState(!pipFirst); // the child's turn
  const [solved, setSolved] = useState(false);
  const [slips, setSlips] = useState(0);
  const [stuck, setStuck] = useState(false);
  const pip = usePipPlays(score, { bpm: BPM, tune: true });
  const { turn, mark, play } = useWaiting(score, instrument, () => setSolved(true));
  const trust = useTrust(instrument, slips);
  const wanted = score.notes[Math.min(turn.at, score.notes.length - 1)];
  const slipped = turn.slip !== undefined;

  const hear = () => void pip.play(() => setMine(true));
  const onPlay = (p: Played) => {
    if (instrument.heard === "mic") {
      if (pip.wasPip(p)) return "pip";
    } else if (pip.playing) pip.stop(); // no need to wait for Pip to finish
    setMine(true);
    const right = play(p);
    if (!right && p.sure) setSlips((n) => n + 1);
    return right;
  };
  const hint = HINT_MS[kind];
  useEffect(() => {
    setStuck(false);
    if (!mine || !hint) return;
    const timer = setTimeout(() => setStuck(true), hint);
    return () => clearTimeout(timer);
  }, [mine, hint, turn.at]);

  const showing = pip.playing && kind !== "ear" ? score.notes[pip.note] : undefined;
  const light = kind === "press" || slipped || stuck;
  const glow = solved ? [] : pip.playing ? (showing ? [showing.midi] : []) : light ? [wanted.midi] : kind === "ear" ? parseScore(step.from).notes.map((n) => n.midi) : [];
  const name = isWhite(wanted.midi) ? ` It was ${keyName(wanted.midi)}.` : "";
  let says = line;
  if (solved) says = `${praise(at)}${kind === "ear" ? name : ""}`;
  else if (slipped) says = kind === "read" ? `That was ${keyName(turn.slip!)}. We want ${keyName(wanted.midi)}.` : NEARLY;
  const stateOf = (i: number) => (pip.playing ? (i === showing?.index ? "now" : undefined) : i < turn.at ? "good" : i === turn.at && mine ? "now" : undefined);

  return (
    <Frame
      line={says}
      solved={solved}
      quietly={instrument.heard === "mic" && slipped && !solved}
      onSpoken={() => pipFirst && !slipped && hear()}
      onNext={onNext}
      actions={
        <>
          {pipFirst && !pip.playing && mine && <Again onClick={hear} />}
          {trust && mine && !pip.playing && <ISaid sure={instrument.heard === "child"} onClick={() => setSolved(true)} />}
        </>
      }
      keys={<Keys instrument={instrument} letters={lettersFor(lesson)} glow={glow} mark={mark} onPlay={onPlay} />}
    >
      {kind === "read" ? (
        <Stave bars={score.bars} time={score.time} width={score.notes.length > 3 ? 330 : 190} stateOf={(i) => (score.notes.length > 1 ? stateOf(i) : undefined)} label={score.notes.length > 1 ? "notes to read" : "a note to read"} />
      ) : (
        <Trail bars={score.bars} tune={score.notes} room={Math.max(4, score.beats)} width={330} secret={kind === "ear" && !solved} stateOf={stateOf} label={kind === "ear" ? "a note to find" : `tune: ${score.notes.map((n) => keyName(n.midi)).join(", ")}`} />
      )}
      {pipFirst && !solved && (
        <p className="pn-caption pn-turn" role="status" data-mine={(mine && !pip.playing) || undefined}>
          {mine && !pip.playing ? "🎹 Your turn!" : "👂 My turn!"}
        </p>
      )}
    </Frame>
  );
}

function PickStep({ step: { line, tune, time, options, answer, written }, at, onNext }: StepProps<"pick">) {
  const [score] = useState(() => parseScore(tune, time));
  const [chosen, setChosen] = useState<number>();
  const pip = usePipPlays(score, { bpm: BPM, tune: true, ticks: !!written });
  const solved = chosen === answer;
  const wrong = chosen !== undefined && !solved;
  const hear = () => void pip.play();
  return (
    <Frame line={solved ? praise(at) : wrong ? (written ? "Not quite. Listen, and count the ticks." : "Not quite. Listen again!") : line} solved={solved} onSpoken={() => (wrong || !written) && hear()} onNext={onNext} actions={<Again onClick={hear}>{written ? "Hear it" : undefined}</Again>}>
      {written ? (
        <Stave bars={score.bars} time={score.time} width={190} label="music" />
      ) : (
        <span className="pn-ear" data-playing={pip.playing || undefined} aria-hidden="true">
          👂
        </span>
      )}
      <div className="pn-picks" role="group" aria-label="answers">
        {options.map(({ icon, text }, i) => (
          <Button
            key={text + icon}
            className="pn-pick"
            data-wrong={(wrong && i === chosen) || undefined}
            onClick={() => {
              pip.stop();
              setChosen(i);
            }}
          >
            <span className="pn-pick-icon">{icon}</span>
            {text}
          </Button>
        ))}
      </div>
    </Frame>
  );
}

/** Two chords that every black key sounds good with, over and over for about a minute. */
const PLAY_ALONG = { score: parseScore(Array(16).fill("z4").join(" | ")), chords: Array.from({ length: 16 }, (_, i) => (i % 4 === 3 ? "B" : "F#")) };
const PLAY_ALONG_BPM = 72;
/** A longer tune than this isn't kept from its start. */
const KEEP = 32;

function MakeStep({ step: { line, among, count }, lesson, instrument, onNext }: StepProps<"make">) {
  const played = useRef<{ midi: Midi; seconds: number }[]>([]); // not state: keys struck together come before the next render
  const [mark, setMark] = useState<Mark>();
  const [tune, setTune] = useState(() => madeUp([]));
  // Pip's own piano would only confuse the microphone, and spoil a bear and a bird.
  const along = among === "black" && instrument.heard === "midi";
  const band = usePipPlays(PLAY_ALONG.score, { bpm: PLAY_ALONG_BPM, backing: backingFor(PLAY_ALONG) });
  const replay = usePipPlays(tune, { bpm: 60, tune: true });
  const trust = useTrust(instrument);
  const enough = tune.notes.length >= count;

  const onPlay = (p: Played) => {
    if (instrument.heard === "mic" && replay.wasPip(p)) return "pip";
    if (!p.sure) return false;
    if (replay.playing) replay.stop();
    const good = inGroup(among, p.midi);
    setMark((was) => ({ midi: p.midi, kind: good ? "right" : "heard", n: (was?.n ?? 0) + 1 }));
    if (!good) return false;
    played.current = [...played.current, { midi: p.midi, seconds: performance.now() / 1000 - p.ago }].slice(-KEEP);
    setTune(madeUp(played.current));
    return true;
  };
  const hear = () => {
    band.stop();
    void replay.play();
  };
  return (
    <Frame
      line={enough ? "What a tune! Play some more, or hear it again." : line}
      quietly={enough}
      onSpoken={() => along && !enough && void band.play()}
      onNext={onNext}
      actions={
        <>
          {enough && !replay.playing && <Again onClick={hear}>Hear my tune</Again>}
          {(enough || trust) && (
            <Button className="btn btn-go" onClick={onNext}>
              Next ▶
            </Button>
          )}
        </>
      }
      keys={<Keys instrument={instrument} letters={lettersFor(lesson)} mark={mark} glow={replay.playing && tune.notes[replay.note] ? [tune.notes[replay.note].midi] : []} onPlay={onPlay} />}
    >
      <MadeUp notes={tune.notes.map((n) => n.midi)} now={replay.playing ? replay.note : undefined} room={Math.max(count, tune.notes.length)} />
    </Frame>
  );
}

const DOTS = { width: 330, height: 110 };

/** The child's own tune as dots, higher for higher notes. */
function MadeUp({ notes, now, room }: { notes: Midi[]; now?: number; room: number }) {
  const gap = DOTS.width / room;
  const y = (m: Midi) => 95 - Math.min(1, Math.max(0, (m - 48) / 28)) * 80;
  return (
    <svg className="pn-stave pn-made" viewBox={`0 0 ${DOTS.width} ${DOTS.height}`} role="img" aria-label={`your tune: ${notes.length} notes`}>
      {Array.from({ length: room }, (_, i) =>
        i < notes.length ? (
          <circle key={i} cx={(i + 0.5) * gap} cy={y(notes[i])} r={Math.min(12, gap / 2 - 1) * (i === now ? 1.4 : 1)} fill={`hsl(${(notes[i] % 12) * 30} 75% ${i === now ? 45 : 60}%)`} />
        ) : (
          <circle key={i} className="pn-still" cx={(i + 0.5) * gap} cy={y(62)} r={3} />
        ),
      )}
    </svg>
  );
}

function HandStep({ step: { line, fingers }, onNext }: StepProps<"hand">) {
  return (
    <Frame
      line={line}
      onNext={onNext}
      actions={
        <Button className="btn btn-go" onClick={onNext}>
          I did it! 👍
        </Button>
      }
    >
      <Hand fingers={fingers} />
    </Frame>
  );
}

function LookStep({ step: { line, tune, time }, onNext }: StepProps<"look">) {
  const [score] = useState(() => parseScore(tune, time));
  const pip = usePipPlays(score, { bpm: BPM, tune: true });
  const hear = () => void pip.play();
  return (
    <Frame
      line={line}
      onSpoken={hear}
      onNext={onNext}
      actions={
        <>
          <Again onClick={hear}>Hear it</Again>
          <Button className="btn btn-go" onClick={onNext}>
            Next ▶
          </Button>
        </>
      }
    >
      <Stave bars={score.bars} time={score.time} width={score.notes.length > 3 ? 330 : 190} showTime={!!time} letters stateOf={(i) => (i === pip.note ? "now" : undefined)} label={`music: ${score.notes.map((n) => keyName(n.midi)).join(", ")}`} />
    </Frame>
  );
}
