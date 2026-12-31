// One song: listen to it, then play it with help, from the notes alone, and in time with Pip. Each way of playing earns a star.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useMemo, useRef, useState } from "react";
import { fingerFor, isWhite, keyName, letterOf, type Midi, whereIs } from "../../core/piano/notes";
import { countIn, InTime, noteAt } from "../../core/piano/play";
import { computePiano, earnsStar, isWritten, nextWay, starsFor, type Way, WAYS } from "../../core/piano/progress";
import { backingFor, type Song } from "../../core/piano/songs";
import { BuddySays } from "../SpeechBubble";
import { type Profile, services } from "../services";
import { stopSpeaking } from "../speech";
import { isTimeUp, stillLearning, useLearningTime } from "../time/learning-time";
import type { Played } from "./ears";
import { type Instrument, usePlayed } from "./instrument";
import { Hearing } from "./Hearing";
import { Keyboard, type Mark } from "./Keyboard";
import { linesOf } from "./layout";
import { follow, useWaiting } from "./playing";
import { Stars } from "./Stars";
import { useRoom } from "./size";
import { perform, type Performance } from "./sound";
import { type NoteState, Stave } from "./Stave";
import { Trail } from "./Trail";
import { WhenListening } from "./WhenListening";

const WAY_TEXT: Record<Way, { icon: string; title: string; text: string }> = {
  help: { icon: "🤝", title: "Play with help", text: "Pip shows you each note, and waits." },
  alone: { icon: "👀", title: "Read it myself", text: "No letters. Pip still waits." },
  time: { icon: "🥁", title: "Play in time", text: "Pip counts and plays along." },
};

/** For a song that is still shown as bubbles. */
const BY_HEART = { icon: "🌟", title: "Play by myself", text: "No lights. Pip still waits." };
const textFor = (way: Way, written: boolean) => (way === "alone" && !written ? BY_HEART : WAY_TEXT[way]);

/** Slower than the song's own speed, for a first go at playing in time. */
const SLOW = 0.7;

interface Result {
  way: Way;
  right: number;
}

type Phase = { kind: "ready" } | { kind: "listen" } | { kind: "play"; way: Way; go: number } | { kind: "done"; result: Result };

interface SongScreenProps {
  song: Song;
  instrument: Instrument;
  profile: Profile;
  onTimeUp: () => void;
  onExit: () => void;
}

export function SongScreen({ song, instrument, profile, onTimeUp, onExit }: SongScreenProps) {
  const [phase, setPhase] = useState<Phase>({ kind: "ready" });
  const [slow, setSlow] = useState(true);
  const progress = computePiano(services.log.all());
  const written = isWritten(progress, song.id);
  const total = song.score.notes.length;
  const bpm = Math.round(song.bpm * (slow ? SLOW : 1));
  useEffect(() => stopSpeaking, []);

  const start = (what: Phase) => {
    stopSpeaking();
    if (isTimeUp(profile)) onTimeUp();
    else setPhase(what);
  };
  const play = (way: Way) => start({ kind: "play", way, go: Date.now() });
  const finish = (way: Way, right: number) => {
    services.log.append({ type: "piano_song_played", song: song.id, way, notes: total, right, heard: instrument.heard }, services.clock.now());
    setPhase({ kind: "done", result: { way, right } });
  };
  const ready = () => setPhase({ kind: "ready" });
  const suggested = nextWay(progress, song.id);

  return (
    <div className="session pn-play">
      <Button className="btn-exit" aria-label={phase.kind === "ready" || phase.kind === "done" ? "back" : "stop"} onClick={phase.kind === "ready" || phase.kind === "done" ? onExit : ready}>
        ✕
      </Button>
      <h1 className="pn-song-title">
        {song.title} {song.chinese && <span lang="zh-Hans">{song.chinese}</span>}
      </h1>

      {phase.kind === "ready" && (
        <div className="pn-ready">
          <Music song={song} written={written} at={0} letters />
          <div className="pn-ways">
            <Button className="pn-way" onClick={() => start({ kind: "listen" })}>
              <b>👂 Listen</b>
              <span>Hear how it goes.</span>
            </Button>
            {WAYS.map((way) => (
              <Button key={way} className="pn-way" data-next={way === suggested || undefined} onClick={() => play(way)}>
                <b>
                  {textFor(way, written).icon} {textFor(way, written).title}{" "}
                  {progress.stars.get(song.id)?.has(way) && (
                    <span role="img" aria-label="star won">
                      ⭐
                    </span>
                  )}
                </b>
                <span>{textFor(way, written).text}</span>
              </Button>
            ))}
          </div>
          <Button className="btn btn-soft" onClick={() => setSlow(!slow)}>
            {slow ? "🐢 Slow" : "🐇 Full speed"}
          </Button>
          {instrument.heard === "mic" && <p className="pn-starts">🎤 Choose how to play, and I'll listen!</p>}
          <p className="pn-source">{song.source}</p>
        </div>
      )}

      {phase.kind === "listen" && <Listen song={song} written={written} bpm={bpm} onEnd={ready} />}

      {phase.kind === "play" && (
        <WhenListening key={phase.go} instrument={instrument}>
          {phase.way === "time" ? (
            <PlayInTime song={song} written={written} bpm={bpm} instrument={instrument} onEnd={(right) => finish("time", right)} />
          ) : instrument.heard === "child" ? (
            <PlayUnheard song={song} written={written} way={phase.way} onEnd={() => finish(phase.way, total)} />
          ) : (
            <PlayAndWait song={song} written={written} way={phase.way} instrument={instrument} onEnd={(right) => finish(phase.way, right)} />
          )}
        </WhenListening>
      )}

      {phase.kind === "done" && (
        <Done song={song} written={written} result={phase.result} heard={instrument.heard !== "child"} stars={starsFor(progress, song.id)} next={suggested} onPlay={play} onExit={onExit} />
      )}
    </div>
  );
}

interface MusicProps {
  song: Song;
  /** On a stave, or as bubbles for a child who can't read all its notes yet. */
  written: boolean;
  /** The note being played: its line is shown, and the one after it if there is room. */
  at: number;
  letters?: boolean;
  /** The picture of the keys is on the screen too, so there is less room. */
  keys?: boolean;
  stateOf?: (index: number) => NoteState | undefined;
}

function Music({ song: { score, title }, written, at, letters, keys = false, stateOf }: MusicProps) {
  const { barsPerLine, lineWidth, linesShown } = useRoom(keys);
  const lines = useMemo(() => linesOf(score, barsPerLine), [score, barsPerLine]);
  const { start } = score.notes[Math.max(0, Math.min(at, score.notes.length - 1))];
  const line = lines.findIndex((l) => start < l[l.length - 1].start + l[l.length - 1].beats);
  const words = score.notes[0].word !== undefined;
  return (
    <div className="pn-music" data-lines={Math.min(linesShown, lines.length - line)} data-keys={keys || undefined}>
      {lines.slice(line, line + linesShown).map((bars, i) => {
        const shared = { bars, words, stateOf, width: lineWidth, label: `${title}, line ${line + i + 1} of ${lines.length}` };
        return written ? (
          <Stave key={line + i} {...shared} time={score.time} showTime={line + i === 0} letters={letters} />
        ) : (
          <Trail key={line + i} {...shared} tune={score.notes} room={barsPerLine * score.time + score.pickup} />
        );
      })}
    </div>
  );
}

const onBlack = ({ score }: Song) => !isWhite(score.notes[0].midi);
const lettersFor = (song: Song) => (onBlack(song) ? "fingers" : "letters");

/** Runs a performance, and says which note it has reached (-1 before the first) and how many beats of counting in are left. */
function usePerformance(song: Song, begin: () => Promise<Performance>, onEnd: () => void) {
  const [now, setNow] = useState({ note: -1, count: countIn(song.score) });
  const running = useRef<Performance | undefined>(undefined);
  const latest = useRef({ begin, onEnd });
  latest.current.onEnd = onEnd;
  useEffect(() => {
    let live = true;
    let unfollow: (() => void) | undefined;
    const { score } = song;
    const look = (beat: number) => {
      const next = { note: beat < 0 ? -1 : noteAt(score, beat), count: beat < 0 ? Math.ceil(-beat) : 0 };
      setNow((was) => (was.note === next.note && was.count === next.count ? was : next));
    };
    void latest.current.begin().then((p) => {
      if (!live) return p.stop();
      running.current = p;
      unfollow = follow(p, score, look, () => latest.current.onEnd());
    });
    return () => {
      live = false;
      unfollow?.();
      running.current?.stop();
    };
  }, [song]);
  useEffect(() => {
    stillLearning(); // listening counts, though nobody touches the screen
  }, [now.note]);
  return { ...now, running };
}

function Listen({ song, written, bpm, onEnd }: { song: Song; written: boolean; bpm: number; onEnd: () => void }) {
  useLearningTime("piano");
  const { note } = usePerformance(song, () => perform(song.score, { bpm, tune: true, backing: backingFor(song) }), onEnd);
  return (
    <div className="pn-step">
      <Music song={song} written={written} at={note} letters keys stateOf={(i) => (i === note ? "now" : undefined)} />
      <p className="pn-caption">👂 Listen and watch the notes.</p>
      <Keyboard letters={lettersFor(song)} glow={note < 0 ? [] : [song.score.notes[note].midi]} />
    </div>
  );
}

/** With help, or reading alone: Pip waits for the right note. */
function PlayAndWait({ song, written, way, instrument, onEnd }: { song: Song; written: boolean; way: Way; instrument: Instrument; onEnd: (right: number) => void }) {
  useLearningTime("piano");
  const { score } = song;
  const help = way === "help";
  const { turn, mark, play } = useWaiting(score, instrument, (right) => setTimeout(() => onEnd(right), 700)); // let the last note sound
  const wanted = score.notes[Math.min(turn.at, score.notes.length - 1)];
  usePlayed(instrument, play);

  const finger = fingerFor(wanted.midi, wanted.hand);
  let caption = help ? (onBlack(song) ? finger : `${keyName(wanted.midi)}: ${finger}`) : written ? "Read the note, then play it." : "You know this one. Play it!";
  if (turn.at === score.notes.length) caption = "🎉";
  else if (turn.slip !== undefined) caption = slipText(turn.slip, wanted.midi);
  const point = help || turn.slip !== undefined;
  const glow = point && turn.at < score.notes.length ? [wanted.midi] : [];
  return (
    <div className="pn-step">
      <Music song={song} written={written} at={turn.at} letters={help} keys stateOf={(i) => (i < turn.at ? "good" : i === turn.at ? "now" : undefined)} />
      <p className="pn-caption" data-slip={turn.slip !== undefined || undefined} role="status">
        {caption}
      </p>
      <Hearing instrument={instrument} glow={glow} mark={mark} letters={lettersFor(song)} />
    </div>
  );
}

function slipText(slip: Midi, wanted: Midi) {
  if (!isWhite(slip) || !isWhite(wanted)) return "Nearly! Try the key that's lit up.";
  const where = whereIs(wanted);
  if (letterOf(slip) === letterOf(wanted)) return `Right letter, but that one is too ${slip > wanted ? "high" : "low"}. ${where}`;
  return `That was ${keyName(slip)}. This note is ${keyName(wanted)}. ${where}`;
}

/** Pip can't hear this piano: the child plays a line, then asks for the next. */
function PlayUnheard({ song, written, way, onEnd }: { song: Song; written: boolean; way: Way; onEnd: () => void }) {
  useLearningTime("piano");
  const { barsPerLine } = useRoom();
  const lines = linesOf(song.score, barsPerLine);
  const [line, setLine] = useState(0);
  const at = song.score.notes.findIndex((n) => n.start >= lines[Math.min(line, lines.length - 1)][0].start);
  const last = line >= lines.length - 1;
  return (
    <div className="pn-step">
      <Music song={song} written={written} at={at} letters={way === "help"} />
      <p className="pn-caption">Play the top line, then tap the button.</p>
      <Button className="btn btn-go" onClick={() => (last ? onEnd() : setLine(line + 1))}>
        {last ? "I played it all 👍" : "Next line ▶"}
      </Button>
    </div>
  );
}

function PlayInTime({ song, written, bpm, instrument, onEnd }: { song: Song; written: boolean; bpm: number; instrument: Instrument; onEnd: (right: number) => void }) {
  useLearningTime("piano");
  const { score } = song;
  const { heard } = instrument;
  const [marker] = useState(() => new InTime(score, bpm));
  const [mark, setMark] = useState<Mark>();
  const unheard = heard === "child";
  const [over, setOver] = useState(false);
  // The microphone would hear Pip's own chords, so then there are only ticks, too high to be taken for a note.
  const begin = () => perform(score, { bpm, countIn: countIn(score), ticks: true, backing: heard === "mic" ? [] : backingFor(song) });
  const { note, count, running } = usePerformance(song, begin, () => (unheard ? setOver(true) : onEnd(marker.hit.size)));

  /** Says whether it was in time for a note. */
  const play = ({ midi: m, ago, sure }: Played): boolean => {
    const beat = running.current?.beat();
    if (beat === undefined) return false;
    const seconds = (beat * 60) / bpm - ago;
    const tries = heard === "mic" ? [m, m + 12, m - 12] : [m];
    const hit = tries.find((t) => marker.press(t, seconds) !== undefined);
    if (hit === undefined && !sure) return false;
    setMark((was) => ({ midi: hit ?? m, kind: hit === undefined ? "heard" : "right", n: (was?.n ?? 0) + 1 }));
    return hit !== undefined;
  };
  usePlayed(instrument, play);

  if (over)
    return (
      <div className="screen-center">
        <BuddySays line="Did you keep up all the way to the end?" size={150} />
        <div className="pn-actions">
          <Button className="btn btn-go" onClick={() => onEnd(score.notes.length)}>
            Yes, I did! 👍
          </Button>
          <Button className="btn btn-soft" onClick={() => onEnd(0)}>
            Not yet
          </Button>
        </div>
      </div>
    );
  const stateOf = (i: number): NoteState | undefined => (marker.hit.has(i) ? "good" : i === note ? "now" : i < note && !unheard ? "missed" : undefined);
  return (
    <div className="pn-step">
      <Music song={song} written={written} at={note} letters keys={!unheard} stateOf={stateOf} />
      <p className="pn-caption" role="status">
        {count > 0 ? (
          <span className="pn-count" key={count}>
            {((countIn(score) - count) % score.time) + 1}
          </span>
        ) : (
          "🎵 Missed one? Keep going!"
        )}
      </p>
      {!unheard && <Hearing instrument={instrument} mark={mark} letters={lettersFor(song)} />}
    </div>
  );
}

interface DoneProps {
  song: Song;
  written: boolean;
  result: Result;
  /** Whether Pip heard the notes, rather than being told. */
  heard: boolean;
  stars: number;
  next: Way;
  onPlay: (way: Way) => void;
  onExit: () => void;
}

function Done({ song, written, result: { way, right }, heard, stars, next, onPlay, onExit }: DoneProps) {
  const total = song.score.notes.length;
  const won = earnsStar(way, right, total);
  const line = !won
    ? heard
      ? `You got to the end! ${right} of ${total} notes were ${way === "time" ? "in time" : "right first time"}. Have another go for the star.`
      : "Good try! Have another go when you're ready."
    : way === "help"
      ? `You played ${song.title}! Here's your star.`
      : !heard
        ? "Well played! Here's your star."
        : way === "alone"
          ? `You ${written ? "read" : "played"} ${right} of ${total} notes right first time! Here's your star.`
          : `${right} of ${total} notes were in time with me! Here's your star.`;
  const again = won ? next : way;
  return (
    <div className={`screen-center ${won ? "celebrate" : ""}`}>
      <BuddySays line={line} mood={won ? "wow" : "happy"} size={160} />
      <div role="img" aria-label={`${stars} of ${WAYS.length} stars`} className="pn-stars-big">
        <Stars won={stars} />
      </div>
      <div className="pn-actions">
        <Button className="btn btn-go" onClick={() => onPlay(again)}>
          {again === way ? "Play it again ▶" : `${textFor(again, written).title} ▶`}
        </Button>
        <Button className="btn btn-soft" onClick={onExit}>
          All done ✓
        </Button>
      </div>
    </div>
  );
}
