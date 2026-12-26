// The picture of the Sun, Earth and Moon, with Pip's window beside it: in 3D, or flat until (or unless) 3D is ready.
// Drag the Moon to move it. Drag anywhere else to look round.
import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { Stage } from "../pip3d/stage";
import { loadStage, useLook, useStage } from "../ui/pip-look";
import { FlatMoon, MoonDisc } from "./FlatMoon";
import type { MoonScene, Place, Shot } from "./moon-scene";
import type { Phase } from "../core/space/phases";
import "./space3d.css";

const MAX_DPR = 2;

type SceneModule = typeof import("./moon-scene");
interface Ready extends SceneModule {
  scene: MoonScene;
}

/** One scene for every picture, and for the next time: painting the planets takes a moment. */
let kept: Promise<Ready> | undefined;
let showing = 0;
const loadScene = () =>
  (kept ??= import("./moon-scene").then(
    (m) => ({ ...m, scene: new m.MoonScene() }),
    (e) => {
      kept = undefined; // no connection: try again next time
      throw e;
    },
  ));

interface Props {
  /** Degrees since new moon. */
  angle: number;
  onAngle(angle: number): void;
  /** The child has let go of the Moon. */
  onSettle(): void;
  place: Place;
  onPlace(place: Place): void;
  /** Show the Earth's shadow. */
  shadow: boolean;
  /** Pip's window is steamed up: work it out without looking. */
  covered: boolean;
  /** Show the ring that says the Moon can be dragged. */
  hint: boolean;
  phase: Phase;
  /** The words under Pip's window. */
  caption: string;
}

export function MoonView(props: Props) {
  const stage = useStage();
  const [ready, setReady] = useState<Ready | null>(null);
  useEffect(() => void loadStage(), []); // already done, except on the reviewers' pages
  useEffect(() => {
    if (!stage) return;
    let here = true;
    loadScene().then(
      (s) => here && setReady(s),
      (e) => console.warn("The 3D Moon didn't download, so it is drawn flat", e),
    );
    return () => void (here = false);
  }, [stage]);

  const { angle, onPlace, place, covered, phase, caption } = props;
  const in3D = stage && ready;
  const window3D = useRef<HTMLCanvasElement>(null);
  return (
    <div className="moon-view">
      {in3D ? <Moon3D {...props} stage={stage} ready={ready} lens={window3D} /> : <FlatMoon angle={angle} label={label(phase, covered)} />}
      <button type="button" className="moon-lens" disabled={!in3D} aria-label={place === "space" ? "stand with Pip" : "go back to space"} onClick={() => onPlace(place === "space" ? "earth" : "space")}>
        <span className="moon-glass">
          {in3D ? <canvas ref={window3D} /> : <MoonDisc angle={angle} />}
          {covered && <span className="moon-steam">?</span>}
        </span>
        <b>{caption}</b>
      </button>
    </div>
  );
}

const label = (phase: Phase, covered: boolean) => `The Sun, the Earth and the Moon in space. Pip is standing on the Earth${covered ? "" : ` and sees a ${phase}`}.`;

function Moon3D({ angle, onAngle, onSettle, place, shadow, covered, hint, phase, stage, ready, lens }: Props & { stage: Stage; ready: Ready; lens: React.RefObject<HTMLCanvasElement | null> }) {
  const { scene, advance, turnView } = ready;
  const look = useLook();
  const shot = useRef<Shot>({ angle, aim: angle, place, flown: 0, round: 0, aspect: 1, shadow, handle: hint, look });
  const picture = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const wake = useRef<() => void>(() => {});
  const drag = useRef<{ id: number; kind: "moon" | "view"; x: number; y: number } | null>(null);

  useEffect(() => {
    const [canvas, small] = [picture.current!, lens.current!];
    const s = shot.current;
    showing++;
    let frame = 0;
    let last = performance.now();
    let seen = true;
    let [w, h, size] = [0, 0, 0];
    const draw = (now: number) => {
      frame = 0;
      if (!seen) return;
      advance(s, Math.min(0.1, (now - last) / 1000), stage.calm);
      scene.set(s, stage.calm ? 0 : now / 1000);
      last = now;
      stage.paint(small, size, size, (gl) => scene.drawWindow(gl));
      const drawn = stage.paint(canvas, w, h, (gl) => scene.draw(gl));
      writeNames(names.current!, scene.labels());
      if (!stage.calm || !drawn) wake.current();
    };
    wake.current = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
      [w, h, size] = [canvas.clientWidth, canvas.clientHeight, small.clientWidth].map((x) => Math.round(x * dpr));
      seen = w > 0 && h > 0;
      if (!seen) return;
      s.aspect = w / h;
      cancelAnimationFrame(frame);
      draw(performance.now()); // now, or the resized picture is blank for a moment
    };
    const resized = new ResizeObserver(fit);
    resized.observe(canvas);
    resized.observe(small);
    return () => {
      resized.disconnect();
      cancelAnimationFrame(frame);
      wake.current = () => {};
      if (!--showing) scene.rest();
    };
  }, [stage, scene, advance, lens]);

  useEffect(() => {
    Object.assign(shot.current, { aim: angle, place, shadow, handle: hint && place === "space", look });
    wake.current();
  }, [angle, place, shadow, hint, look]);

  const angleUnder = (e: PointerEvent, grabbing: boolean) => {
    const r = e.currentTarget.getBoundingClientRect();
    scene.set(shot.current, 0); // another picture may have used the scene since
    return scene.angleUnder(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, grabbing);
  };
  const down = (e: PointerEvent) => {
    if (drag.current) return;
    const under = angleUnder(e, true);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, kind: under === null ? "view" : "moon", x: e.clientX, y: e.clientY };
    if (under !== null) onAngle(under);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    if (d.kind === "moon") {
      const under = angleUnder(e, false);
      if (under !== null) onAngle(under);
    } else {
      turnView(shot.current, e.clientX - d.x, e.clientY - d.y);
      wake.current();
    }
    [d.x, d.y] = [e.clientX, e.clientY];
  };
  const up = (e: PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    const { kind } = drag.current;
    drag.current = null;
    if (kind === "moon") onSettle();
  };

  return (
    <>
      <canvas ref={picture} className="moon-picture" role="img" aria-label={label(phase, covered)} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div ref={names} className="moon-names" aria-hidden="true">
        <span>Sun</span>
        <span>Earth</span>
        <span>Moon</span>
      </div>
    </>
  );
}

function writeNames(box: HTMLElement, at: ReturnType<MoonScene["labels"]>) {
  Object.values(at).forEach((p, i) => {
    const el = box.children[i] as HTMLElement;
    el.style.opacity = p ? "1" : "0";
    if (p) el.style.transform = `translate(-50%, -50%) translate(${(p.x * box.clientWidth).toFixed(1)}px, ${(p.y * box.clientHeight).toFixed(1)}px)`;
  });
}
