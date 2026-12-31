// Pip to play with, on the pages where Pip waits for the child: drag to turn Pip, and tap for a greeting, a dance or a hop.
// What Pip can do comes from src/core/pip/moves.ts, so a tap never shows a move the child hasn't collected.
import { type CSSProperties, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { OUTFITS, playing } from "../core/pip/decorations";
import { type DanceId, findMove, type Greeting, playFor } from "../core/pip/moves";
import { movesOwned } from "../core/pip/wardrobe";
import type { Mood } from "../core/stages/types";
import type { PipView } from "../pip3d/stage";
import { Buddy } from "./Buddy";
import { playClap } from "./cheer/fanfare";
import { useLook, useStage } from "./pip-look";
import { services } from "./services";

const TURN_PER_PX = 0.012;
/** A finger moves a little even when it taps. */
const DRAG_PX = 8;

interface TouchPipProps {
  pip: RefObject<PipView | null>;
  label?: string;
  /** Without one, Pip hops and spins. */
  onTap?: () => void;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Drag sideways to turn Pip; up and down still scrolls the page. */
export function TouchPip({ pip, label = "Play with Pip", onTap = () => whirl(pip.current), className, style, children }: TouchPipProps) {
  const finger = useRef<{ from: number; at: number; dragged: boolean } | null>(null);
  return (
    <button
      type="button"
      className={`pip-touch ${className}`}
      style={style}
      aria-label={label}
      onPointerDown={(e) => {
        finger.current = { from: e.clientX, at: e.clientX, dragged: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const f = finger.current;
        if (!f || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        f.dragged ||= Math.abs(e.clientX - f.from) > DRAG_PX;
        if (!f.dragged) return;
        pip.current?.turnBy((e.clientX - f.at) * TURN_PER_PX);
        f.at = e.clientX;
      }}
      onClick={(e) => {
        const dragged = finger.current?.dragged && e.detail > 0; // 0 is a key, not a finger
        finger.current = null;
        if (!dragged) onTap();
      }}
    >
      {children}
    </button>
  );
}

function whirl(pip: PipView | null) {
  pip?.front();
  pip?.hop();
  pip?.spin(2 * Math.PI);
}

const LINES = ["That tickles!", "Do that again!"];
const HOP_MS = 2200;
const DANCE_MS = 3600;
/** How long Pip holds out a hand, and how long joining in is enjoyed for. */
const OFFER_MS = 5000;
const JOINED_MS = 1100;

interface Playing {
  line: string;
  dance?: DanceId;
  greeting?: Greeting;
  /** The child has joined in with the greeting. */
  met: boolean;
}

let turn = 0; // carries on from one page to the next, so Pip doesn't start with the same thing each time

/** What Pip does when tapped. `onLine` gets what Pip has to say about it. */
export function usePlay(pip: RefObject<PipView | null>, onLine: (line: string) => void) {
  const [now, setNow] = useState<Playing | null>(null);
  const look = useLook();
  const has3D = !!useStage();
  useEffect(() => {
    if (!now) return;
    const timer = setTimeout(() => setNow(null), now.met ? JOINED_MS : now.greeting ? OFFER_MS : now.dance ? DANCE_MS : HOP_MS);
    return () => clearTimeout(timer);
  }, [now]);

  const tap = () => {
    if (now?.greeting && !now.met) {
      setNow({ ...now, met: true });
      playClap();
      return;
    }
    const { dance, greeting } = has3D ? playFor(turn, movesOwned(services.log.all())) : {}; // flat Pip can only jump for joy
    const outfit = has3D ? playing(look) : undefined;
    const line = greeting?.line ?? (dance ? `${findMove(dance)!.name}!` : outfit ? OUTFITS.find((o) => o.id === outfit)!.iAm : LINES[(has3D ? turn >> 1 : turn) % LINES.length]);
    turn++;
    if (greeting || dance) pip.current?.front();
    else whirl(pip.current);
    setNow({ line, dance, greeting, met: false });
    onLine(line);
  };
  return { now, tap, stop: () => setNow(null), label: now?.greeting && !now.met ? now.greeting.tap : undefined };
}

interface PlayPipProps {
  now: Playing | null;
  /** While nobody is playing with Pip. */
  mood: Mood;
  talking: boolean;
  size: number;
  pip: RefObject<PipView | null>;
}

export function PlayPip({ now, mood, talking, size, pip }: PlayPipProps) {
  const greeting = now?.greeting;
  return (
    <span className={`pip-play ${greeting ? `cheer-${greeting.id}` : ""}`} data-met={now?.met || undefined}>
      <Buddy mood={now ? "wow" : mood} talking={talking} size={size} move={now?.dance ?? greeting?.id} met={now?.met} viewRef={pip} />
      {greeting && <JoinIn greeting={greeting} met={now.met} />}
    </span>
  );
}

/** A finger where to tap, then what happens when hands meet. */
export function JoinIn({ greeting, met }: { greeting: Greeting; met: boolean }) {
  return (
    <span className="cheer-tap" aria-hidden>
      {!met ? "👆" : greeting.bump ? "💥" : "✨"}
    </span>
  );
}
