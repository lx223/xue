// What the child plays on: the keys on the screen, or their own piano or keyboard, and how Pip hears that one.
import { useEffect, useRef, useState } from "react";
import type { Midi } from "../../core/piano/notes";
import { stillLearning } from "../time/learning-time";
import { type Ear, listen, plugIn } from "./ears";
import { pressKey } from "./sound";

/** "child": Pip can't hear, so the child says when they have played. */
export type Heard = "screen" | "midi" | "mic" | "child";

export interface Choice {
  heard: Heard;
  /** Plugged-in keyboards with no speaker of their own: this device makes the sound. */
  soundHere?: boolean;
}

const KEY = "tutor.piano.v1";

export function loadChoice(): Choice | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Choice) : null;
  } catch {
    return null;
  }
}

function saveChoice(c: Choice) {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* ignore */
  }
}

/** "waiting": asking for permission, or no keyboard is plugged in yet. */
export type EarState = "waiting" | "ready" | "refused";

export interface Instrument extends Choice {
  /** The child's own piano or keyboard, so no keys on the screen. */
  own: boolean;
  state: EarState;
  /** The last note from the child's own piano, so they can see that Pip hears it. */
  last?: Midi;
  choose: (c: Choice) => void;
  /** Who gets the notes. Only the screen showing now listens, through usePlayed. */
  audience: React.RefObject<((m: Midi) => void) | undefined>;
}

/** Keeps the cable or microphone open for as long as the piano screens are showing. */
export function useInstrument(): Instrument | { choose: Instrument["choose"]; heard: null } {
  const [choice, setChoice] = useState(loadChoice);
  const [state, setState] = useState<EarState>("waiting");
  const [last, setLast] = useState<Midi>();
  const audience = useRef<((m: Midi) => void) | undefined>(undefined);
  const soundHere = useRef(false);
  soundHere.current = !!choice?.soundHere;
  const heard = choice?.heard;

  useEffect(() => {
    setLast(undefined);
    setState(heard === "midi" || heard === "mic" ? "waiting" : "ready");
    if (heard !== "midi" && heard !== "mic") return;
    let live = true;
    let ear: Ear | undefined;
    const onNote = (m: Midi) => {
      if (!live) return;
      stillLearning(); // nobody touches the screen to play their own piano
      if (heard === "midi" && soundHere.current) {
        const sounding = pressKey(m);
        setTimeout(() => sounding?.release(), 600);
      }
      setLast(m);
      audience.current?.(m);
    };
    const opening = heard === "midi" ? plugIn(onNote, (n) => live && setState(n ? "ready" : "waiting")) : listen(onNote);
    opening.then(
      (e) => {
        ear = e;
        if (!live) e.stop();
        else if (heard === "mic") setState("ready");
      },
      (e: unknown) => {
        console.warn("Could not hear the piano", e); // no permission, or no microphone
        if (live) setState("refused");
      },
    );
    return () => {
      live = false;
      ear?.stop();
    };
  }, [heard]);

  const choose = (c: Choice) => {
    saveChoice(c);
    setChoice(c);
  };
  if (!choice) return { choose, heard: null };
  // A refused microphone or cable leaves the child telling Pip, so the course still works.
  const now = state === "refused" ? "child" : choice.heard;
  return { ...choice, heard: now, own: choice.heard !== "screen", state, last, choose, audience };
}

/** Get the notes from the child's own piano while this component is showing. */
export function usePlayed({ audience }: Instrument, onNote: (m: Midi) => void) {
  const latest = useRef(onNote);
  latest.current = onNote;
  useEffect(() => {
    const mine = (m: Midi) => latest.current(m);
    audience.current = mine;
    return () => {
      if (audience.current === mine) audience.current = undefined;
    };
  }, [audience]);
}
