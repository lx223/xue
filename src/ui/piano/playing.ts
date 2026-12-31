// What lessons and songs share: Pip playing a tune while the screen follows it, and waiting for the child to play each note.
import { useEffect, useRef, useState } from "react";
import { sameNote } from "../../core/piano/notes";
import { noteAt, playNote, START } from "../../core/piano/play";
import type { Score } from "../../core/piano/score";
import type { Played } from "./ears";
import type { Instrument } from "./instrument";
import type { Mark } from "./Keyboard";
import { type Parts, perform, type Performance } from "./sound";

/** Calls `onBeat` on every frame, and `onEnd` once, `after` beats after the tune. Gives back a way to stop following. */
export function follow(p: Performance, score: Score, onBeat: (beat: number) => void, onEnd: () => void, after = 0.6): () => void {
  let frame = 0;
  const look = () => {
    const beat = p.beat();
    if (beat > score.beats + after) return onEnd();
    onBeat(beat);
    frame = requestAnimationFrame(look);
  };
  look();
  return () => cancelAnimationFrame(frame);
}

/** A sound takes this long to leave the speaker, cross the room and fade, so the microphone may still hear Pip's playing. */
const FADE_MS = 150;

/** Pip plays something, once or many times. `note` is the one sounding, while `playing`. */
export function usePipPlays(score: Score | undefined, parts: Parts) {
  const [now, setNow] = useState<{ playing: boolean; note: number }>({ playing: false, note: -1 });
  const stopNow = useRef<(() => void) | undefined>(undefined);
  /** When Pip last stopped playing, by performance.now(). Infinity while playing. */
  const quietFrom = useRef(-Infinity);
  const go = useRef(0);

  const stop = () => {
    go.current++;
    if (quietFrom.current === Infinity) quietFrom.current = performance.now() + FADE_MS;
    stopNow.current?.();
    stopNow.current = undefined;
    setNow({ playing: false, note: -1 });
  };
  const play = async (onEnd?: () => void) => {
    if (!score) return;
    stop();
    const mine = go.current;
    quietFrom.current = Infinity;
    setNow({ playing: true, note: -1 });
    const p = await perform(score, parts);
    if (mine !== go.current) return p.stop();
    const unfollow = follow(
      p,
      score,
      (beat) => setNow((was) => (was.note === noteAt(score, beat) ? was : { playing: true, note: noteAt(score, beat) })),
      () => {
        stop();
        onEnd?.();
      },
      0.1,
    );
    stopNow.current = () => {
      unfollow();
      p.stop();
    };
  };
  useEffect(
    () => () => {
      go.current++;
      stopNow.current?.();
    },
    [],
  );
  /** Whether the microphone heard Pip, and not the child. */
  const wasPip = ({ ago }: Pick<Played, "ago">) => performance.now() - ago * 1000 < quietFrom.current;
  return { ...now, play, stop, wasPip };
}

/** Waits for each note of a tune in turn. `play` says whether it was the right one. `onEnd` gets how many were right first time. */
export function useWaiting(score: Score, { heard }: Instrument, onEnd: (right: number) => void) {
  const [turn, setTurn] = useState(START);
  const latest = useRef(turn);
  const [mark, setMark] = useState<Mark>();
  const play = ({ midi: m, sure, ringing }: Omit<Played, "ago">): boolean => {
    const now = latest.current;
    if (now.at >= score.notes.length) return false;
    const { midi } = score.notes[now.at];
    const before = now.at > 0 ? score.notes[now.at - 1].midi : undefined;
    const same = before !== undefined && sameNote(m, before);
    // A first guess is no good for the same note twice: it may be the first one, still ringing.
    if (!sure && (!sameNote(m, midi) || same)) return false;
    let played = m;
    if (heard === "mic") {
      // A microphone can hear the right note an octave out, or the last note still ringing.
      if (sameNote(m, midi)) played = midi;
      else if (ringing && same) return false;
    }
    const next = playNote(score, now, played);
    latest.current = next;
    setTurn(next);
    setMark((was) => ({ midi: played, kind: next.at > now.at ? "right" : "wrong", n: (was?.n ?? 0) + 1 }));
    if (next.at === score.notes.length) onEnd(next.right);
    return next.at > now.at;
  };
  return { turn, mark, play };
}
