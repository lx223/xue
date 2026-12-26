// The 3D picture of the Sun, Earth and Moon, with Pip's window beside it. Drag the Moon to move it; drag anywhere else to look round.
import { type PointerEvent, type RefObject, useEffect, useImperativeHandle, useRef, useState } from "react";
import { WebGLRenderer } from "three";
import type { Look } from "../core/pip/decorations";
import type { Mood } from "../core/stages/types";
import { MoonScene, type Place } from "./moon-scene";
import type { Phase } from "./phases";

const MAX_DPR = 2;
/** Drawing done by the processor, not a graphics chip: draw only when something changes. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

export interface MoonHandle {
  feel(mood: Mood): void;
}

interface Props {
  /** Degrees since new moon. */
  angle: number;
  onAngle(angle: number): void;
  place: Place;
  onPlace(place: Place): void;
  shadow: boolean;
  /** Pip's window is steamed up: work it out without looking. */
  covered: boolean;
  /** Show the ring that says the Moon can be dragged. */
  hint: boolean;
  look: Look;
  phase: Phase;
  handle?: RefObject<MoonHandle | null>;
}

export function MoonView(props: Props) {
  const { angle, onAngle, place, onPlace, shadow, covered, hint, look, phase, handle } = props;
  const picture = useRef<HTMLCanvasElement>(null);
  const lens = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const scene = useRef<MoonScene | null>(null);
  const wake = useRef<() => void>(() => {});
  const drag = useRef<{ id: number; kind: "moon" | "view"; x: number; y: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(props);
  latest.current = props;

  useImperativeHandle(handle, () => ({
    feel(mood) {
      scene.current?.feel(mood, performance.now() / 1000);
      wake.current();
    },
  }));

  useEffect(() => {
    const canvas = picture.current!;
    let gl: WebGLRenderer;
    try {
      gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    } catch (e) {
      console.warn("3D is unavailable", e);
      setFailed(true);
      return;
    }
    const context = gl.getContext();
    const detail = context.getExtension("WEBGL_debug_renderer_info");
    const chip = `${context.getParameter(context.RENDERER)} ${detail ? context.getParameter(detail.UNMASKED_RENDERER_WEBGL) : ""}`;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || SOFTWARE.test(chip);
    gl.setPixelRatio(1);
    gl.setClearColor("#120d33");
    const s = new MoonScene(latest.current.angle, look, calm);
    scene.current = s;

    let frame = 0;
    let last = performance.now();
    let seen = true;
    const draw = (now: number) => {
      frame = 0;
      if (!seen) return;
      const moving = s.step(Math.min(0.1, (now - last) / 1000), now / 1000);
      last = now;
      const small = lens.current!;
      const size = small.width;
      const { width: w, height: h } = canvas;
      if (size && h >= size) {
        if (latest.current.place === "space") s.drawLens(gl, size);
        else s.drawFromSpace(gl, size);
        small.getContext("2d")!.drawImage(canvas, 0, h - size, size, size, 0, 0, size, size);
      }
      s.draw(gl, w, h);
      writeNames(names.current!, s.labels());
      if (moving) wake.current();
    };
    wake.current = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
      const [w, h] = [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
      if (!w || !h) return;
      gl.setSize(w, h, false);
      s.resize(w / h);
      lens.current!.width = lens.current!.height = Math.round(lens.current!.clientWidth * dpr);
      if (frame) cancelAnimationFrame(frame);
      draw(performance.now()); // now, or the resized picture is blank for a moment
    };
    const resized = new ResizeObserver(fit);
    resized.observe(canvas);
    resized.observe(lens.current!);
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      last = performance.now();
      wake.current();
    });
    watch.observe(canvas);
    return () => {
      resized.disconnect();
      watch.disconnect();
      cancelAnimationFrame(frame);
      wake.current = () => {};
      scene.current = null;
      gl.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one scene for as long as it is on screen; the effect below keeps it up to date
  }, []);

  useEffect(() => {
    const s = scene.current;
    if (!s) return;
    s.moveTo(angle, drag.current?.kind === "moon" ? undefined : false);
    s.goTo(place);
    s.showShadow(shadow);
    s.showHandle(hint && place === "space");
    wake.current();
  }, [angle, place, shadow, hint]);

  const point = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2] as const;
  };
  const down = (e: PointerEvent) => {
    if (drag.current || !scene.current) return;
    const under = scene.current.angleUnder(...point(e), true);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, kind: under === null ? "view" : "moon", x: e.clientX, y: e.clientY };
    if (under !== null) onAngle(under);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !scene.current) return;
    if (d.kind === "moon") {
      const under = scene.current.angleUnder(...point(e), false);
      if (under !== null) onAngle(under);
    } else {
      scene.current.turnView(e.clientX - d.x, e.clientY - d.y);
      wake.current();
    }
    [d.x, d.y] = [e.clientX, e.clientY];
  };
  const up = (e: PointerEvent) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  const other = place === "space" ? "earth" : "space";
  return (
    <div className="moon-view" data-place={place}>
      <canvas
        ref={picture}
        className="moon-picture"
        role="img"
        aria-label={`The Sun, the Earth and the Moon in space. Pip is standing on the Earth and sees a ${phase}.`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <div ref={names} className="moon-names" aria-hidden="true">
        <span>Sun</span>
        <span>Earth</span>
        <span>Moon</span>
      </div>
      {failed && <p className="moon-failed">This device can't show 3D, sorry.</p>}
      <button type="button" className="moon-lens" onClick={() => onPlace(other)}>
        <span className="moon-glass">
          <canvas ref={lens} />
          {covered && place === "space" && <span className="moon-steam">?</span>}
        </span>
        <b>{place === "space" ? "What Pip sees" : "From space"}</b>
      </button>
    </div>
  );
}

function writeNames(box: HTMLElement, at: ReturnType<MoonScene["labels"]>) {
  Object.values(at).forEach((p, i) => {
    const el = box.children[i] as HTMLElement;
    el.style.opacity = p ? "1" : "0";
    if (p) el.style.transform = `translate(-50%, -50%) translate(${(p.x * box.clientWidth).toFixed(1)}px, ${(p.y * box.clientHeight).toFixed(1)}px)`;
  });
}
