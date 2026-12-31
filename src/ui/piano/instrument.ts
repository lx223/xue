// How Pip hears the child's own piano or keyboard.
import { useEffect, useRef, useState } from "react";
import type { Midi } from "../../core/piano/notes";
import { stillLearning } from "../time/learning-time";
import { type Ear, type Hearing, listen, micPermission, type Played, plugIn, SILENCE } from "./ears";
import { micProblem, type MicProblem } from "./mic-help";
import { pressKey } from "./sound";

/** "child": Pip can't hear, so the child says when they have played. */
export type Heard = (typeof HEARD)[number];
const HEARD = ["midi", "mic", "child"] as const;

export interface Choice {
  heard: Heard;
  /** Plugged-in keyboards with no speaker of their own: this device makes the sound. */
  soundHere?: boolean;
}

const KEY = "tutor.piano.v1";

export function loadChoice(): Choice | null {
  try {
    const raw = localStorage.getItem(KEY);
    const choice = raw ? (JSON.parse(raw) as Choice) : null;
    return choice && HEARD.includes(choice.heard) ? choice : null; // there used to be keys on the screen: ask again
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

/** Gets each note from the child's own piano, and says whether it was the one to play. "pip": the microphone heard Pip's own playing. */
type Audience = (p: Played) => boolean | "pip";

/** "off": the microphone isn't needed yet. "waiting": asking for permission, or no keyboard is plugged in yet. */
export type EarState = "off" | "waiting" | "ready" | "refused";

export interface Instrument extends Choice {
  state: EarState;
  /** Why the microphone was refused. */
  problem?: MicProblem;
  /** The last note from the child's own piano, so they can see that Pip hears it. A new object each time. */
  last?: { midi: Midi };
  /** What the microphone is picking up at this moment. It changes too often to be state. */
  hearing: React.RefObject<Hearing>;
  choose: (c: Choice) => void;
  /** Turn the microphone on, which makes the browser ask for it. Only WhenListening does this, when the child is about to play. */
  ask: () => void;
  /** Turn it off again: the child has left the lesson or song. */
  rest: () => void;
  /** Who gets the notes. Only the screen showing now listens, through usePlayed. */
  audience: React.RefObject<Audience | undefined>;
}

/** Keeps the cable open while the piano screens are showing, and the microphone from `ask` to `rest`. */
export function useInstrument(): Instrument | (Pick<Instrument, "choose" | "rest"> & { heard: null }) {
  const [choice, setChoice] = useState(loadChoice);
  const [state, setState] = useState<EarState>("waiting");
  const [problem, setProblem] = useState<MicProblem>();
  /** How many times the microphone has been asked for since it was last off, or a cable tried again. */
  const [asked, setAsked] = useState(0);
  const [last, setLast] = useState<{ midi: Midi }>();
  const hearing = useRef<Hearing>(SILENCE);
  const audience = useRef<Audience | undefined>(undefined);
  const soundHere = useRef(false);
  soundHere.current = !!choice?.soundHere;
  const heard = choice?.heard;

  useEffect(() => {
    setLast(undefined);
    const off = heard === "mic" && !asked;
    setState(off ? "off" : heard === "midi" || heard === "mic" ? "waiting" : "ready");
    if (off || (heard !== "midi" && heard !== "mic")) return;
    let live = true;
    let ear: Ear | undefined;
    const onNote = (played: Played) => {
      if (!live) return false;
      const took = audience.current?.(played) ?? false;
      if (took === "pip") return false;
      if (!took && !played.sure) return false;
      const m = played.midi;
      stillLearning(); // nobody touches the screen to play their own piano
      if (heard === "midi" && soundHere.current) {
        const sounding = pressKey(m);
        setTimeout(() => sounding?.release(), 600);
      }
      setLast({ midi: m });
      return took;
    };
    const opening = heard === "midi" ? plugIn((midi) => onNote({ midi, ago: 0, sure: true }), (n) => live && setState(n ? "ready" : "waiting")) : listen(onNote, (why) => live && refuse(why), hearing);
    const refuse = (why: MicProblem) => {
      setProblem(why);
      setState("refused");
    };
    let permission: PermissionStatus | undefined;
    opening.then(
      (e) => {
        ear = e;
        if (!live) e.stop();
        else if (heard === "mic") setState("ready");
      },
      async (e: unknown) => {
        console.warn("Could not hear the piano", e); // no permission, or no microphone
        permission = heard === "mic" ? await micPermission() : undefined;
        if (!live) return;
        refuse(micProblem(e, permission?.state));
        // A grown-up allows it in the browser's settings: carry on without another tap.
        if (permission) permission.onchange = () => live && permission?.state === "granted" && setAsked((n) => n + 1);
      },
    );
    return () => {
      live = false;
      ear?.stop();
      if (permission) permission.onchange = null;
    };
  }, [heard, asked]);

  const choose = (c: Choice) => {
    saveChoice(c);
    setChoice(c);
    if (c.heard === "midi" && state === "refused") ask(); // chosen again: try again
  };
  const ask = () => setAsked((n) => n + 1);
  const rest = () => heard === "mic" && setAsked(0);
  if (!choice) return { choose, rest, heard: null };
  // A refused cable leaves the child telling Pip, so the course still works. For the microphone, WhenListening offers that.
  const now = choice.heard === "midi" && state === "refused" ? "child" : choice.heard;
  return { ...choice, heard: now, state, problem, last, hearing, choose, ask, rest, audience };
}

/** Get the notes from the child's own piano while this component is showing. */
export function usePlayed({ audience }: Instrument, onNote: Audience) {
  const latest = useRef(onNote);
  latest.current = onNote;
  useEffect(() => {
    const mine: Audience = (p) => latest.current(p);
    audience.current = mine;
    return () => {
      if (audience.current === mine) audience.current = undefined;
    };
  }, [audience]);
}
