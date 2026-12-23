// Shared by the welcome page and the dressing-up screen: a Pip to turn round, and buttons for what Pip can be.
import { Button } from "@ui-sdk/react/button";
import { type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useLayoutEffect, useRef } from "react";
import { BODIES, COLOURS, type ColourId, colourOf, type Look } from "../../core/pip/decorations";
import type { PipView, Stage } from "../../pip3d/stage";

const TURN_PER_PX = 0.012;

/** Pip in the spotlight. Drag sideways to turn Pip; up and down still scrolls the page. */
export function Spinner({ pip, colour, children }: { pip: RefObject<PipView | null>; colour: ColourId; children: ReactNode }) {
  const from = useRef<number | null>(null);
  const move = (e: PointerEvent) => {
    if (from.current === null) return;
    pip.current?.turnBy((e.clientX - from.current) * TURN_PER_PX);
    from.current = e.clientX;
  };
  const stop = () => (from.current = null);
  return (
    <>
      <div
        className="dr-spinner"
        style={{ "--light": colourOf(colour).light } as CSSProperties}
        onPointerDown={(e) => {
          from.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        {children}
      </div>
      <Button className="dr-turn" aria-label="Turn Pip round" onClick={() => pip.current?.spin(Math.PI)}>
        ↻
      </Button>
    </>
  );
}

interface PickProps {
  look: Look;
  pip: RefObject<PipView | null>;
  /** The new look, and what Pip says about it. */
  onPick: (look: Look, line: string) => void;
}

export function BodyButtons({ stage, look, pip, onPick }: PickProps & { stage: Stage }) {
  return BODIES.map((b) => (
    <Button
      key={b.id}
      className="dr-item"
      data-owned
      aria-pressed={look.body === b.id}
      onClick={() => {
        if (look.body !== b.id) {
          pip.current?.hop();
          pip.current?.spin(2 * Math.PI); // or the child would hardly see the tail
        }
        onPick({ ...look, body: b.id }, b.id === "pip" ? "I'm Pip!" : `I'm a ${b.name.toLowerCase()}!`);
      }}
    >
      <Picture of={stage.bodyPicture(b.id, look.colour)} />
      <span>{b.name}</span>
    </Button>
  ));
}

export function ColourButtons({ look, pip, onPick }: PickProps) {
  return COLOURS.map((c) => (
    <Button
      key={c.id}
      className="dr-item"
      data-owned
      aria-pressed={look.colour === c.id}
      onClick={() => {
        pip.current?.hop();
        onPick({ ...look, colour: c.id }, `${c.name}!`);
      }}
    >
      <span className="dr-swatch" style={{ background: c.body }} aria-hidden />
      <span>{c.name}</span>
    </Button>
  ));
}

/** A copy of a picture the stage drew. */
export function Picture({ of }: { of: HTMLCanvasElement }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const to = canvas.current!;
    to.width = of.width;
    to.height = of.height;
    if (of.width) to.getContext("2d")!.drawImage(of, 0, 0);
  }, [of]);
  return <canvas ref={canvas} className="dr-picture" aria-hidden />;
}
