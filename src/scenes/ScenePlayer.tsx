// Draws a scene at 1280×720, scaled to the width it is given: playing (ScenePlayer) or stopped at one frame (SceneStill).
import { animate } from "motion";
import { Component, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ThemeShape } from "../core/content/types";
import { MissingScene, SCENE_H, SCENE_W } from "./common";
import { sceneComponent } from "./registry";
import { FPS, TimelineContext } from "./timeline";

interface SceneProps {
  /** A name from the scene registry. */
  scene: string;
  props: Record<string, unknown>;
  shape: ThemeShape;
  /** Length of the beat, in frames. */
  frames: number;
}

/** A scene that throws shows the placeholder instead, so the child's session carries on. */
class SceneGuard extends Component<{ children: React.ReactNode; fallback: React.ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function SceneStill({ scene, props, shape, frames, frame }: SceneProps & { frame: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => setScale(el.clientWidth / SCENE_W);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const Scene = sceneComponent(scene);
  return (
    <div ref={box} style={{ position: "relative", width: "100%", aspectRatio: `${SCENE_W} / ${SCENE_H}`, overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 0, left: 0, width: SCENE_W, height: SCENE_H, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
        <TimelineContext value={{ frame, frames }}>
          <SceneGuard fallback={<MissingScene props={props} shape={shape} />}>
            <Scene props={props} shape={shape} />
          </SceneGuard>
        </TimelineContext>
      </div>
    </div>
  );
}

/** Plays the scene once, from the start, when it appears. To play it again, give it a new `key`. */
export function ScenePlayer({ onEnded, ...scene }: SceneProps & { onEnded?: () => void }) {
  const { frames } = scene;
  const [frame, setFrame] = useState(0);
  const ended = useRef(onEnded);
  useEffect(() => {
    ended.current = onEnded;
  });
  useEffect(() => {
    const playback = animate(0, frames, {
      duration: frames / FPS,
      ease: "linear",
      onUpdate: setFrame,
      onComplete: () => ended.current?.(),
    });
    return () => playback.stop();
  }, [frames]);
  return <SceneStill {...scene} frame={frame} />;
}
