// Pip, wherever Pip appears: in 3D with the child's colour and decorations, or flat until (or unless) 3D is ready.
import { type CSSProperties, type RefObject, useLayoutEffect, useRef } from "react";
import type { Look } from "../core/pip/decorations";
import type { Mood } from "../core/stages/types";
import type { PipView, Stage } from "../pip3d/stage";
import { FlatPip } from "./FlatPip";
import { useLook, useStage } from "./pip-look";

interface BuddyProps {
  mood?: Mood;
  talking?: boolean;
  size?: number;
  /** Instead of what the child has dressed Pip in. */
  look?: Look;
  /** To turn Pip, or make Pip hop. Empty while Pip is flat. */
  viewRef?: RefObject<PipView | null>;
}

export function Buddy({ mood = "happy", talking = false, size = 140, look, viewRef }: BuddyProps) {
  const stage = useStage();
  const saved = useLook();
  const shown = look ?? saved;
  if (!stage) return <FlatPip mood={mood} talking={talking} size={size} colour={shown.colour} />;
  return <Pip3D stage={stage} mood={mood} talking={talking} size={size} look={shown} viewRef={viewRef} />;
}

function Pip3D({ stage, mood, talking, size, look, viewRef }: Required<Omit<BuddyProps, "viewRef">> & Pick<BuddyProps, "viewRef"> & { stage: Stage }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<PipView | null>(null);
  useLayoutEffect(() => {
    const v = stage.view(canvas.current!, { mood, talking, look });
    view.current = v;
    if (viewRef) viewRef.current = v;
    return () => {
      v.dispose();
      view.current = null;
      if (viewRef) viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- how Pip looks at first; the effect below keeps it up to date
  }, [stage, viewRef]);
  useLayoutEffect(() => view.current?.show({ mood, talking, look }), [mood, talking, look]);
  return (
    <span className="buddy buddy-3d" role="img" aria-label="Pip" style={{ "--size": `${size}px` } as CSSProperties}>
      <canvas ref={canvas} />
    </span>
  );
}
