// The pictures of the space lab: a big one, and one in a round window that a tap swaps with it. In 3D, or flat until (or unless) 3D is ready.
import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { SpaceNow, SpaceProps } from "../core/space/lab";
import type { Stage } from "../pip3d/stage";
import { loadStage, useLook, useStage } from "../ui/pip-look";
import { FlatSpace } from "./FlatSpace";
import type { SpacePainter } from "./paint";
import { DRAG, frameOf } from "./pictures";
import { between, type Eye, type Frame, ground, project } from "./view";
import "./space3d.css";

const MAX_DPR = 2;
/** How fast a picture gets to where it should be: the share of the way left after a second is e to the minus this. */
const DIAL_SPEED = 9;
const EYE_SPEED = 3.4;

/** One painter for every picture, and for the next time: painting the planets takes a moment. */
let kept: Promise<SpacePainter> | undefined;
let showing = 0;
const loadPainter = () =>
  (kept ??= import("./paint").then(
    (m) => new m.SpacePainter(),
    (e) => {
      kept = undefined; // no connection: try again next time
      throw e;
    },
  ));

interface Props {
  spec: SpaceProps;
  now: SpaceNow;
  big: string;
  /** The picture in the window. */
  other?: string;
  onSwap(): void;
  /** The child is dragging: where the dial should be, not yet rounded or kept within its ends. */
  onDrag(at: number): void;
  onSettle(): void;
  /** A tap on a numbered star, or on a planet. */
  onTap(what: string): void;
  label: string;
  caption: string;
}

export function SpaceView(props: Props) {
  const { spec, now, big, other, onSwap, onDrag, onSettle, onTap, label, caption } = props;
  const stage = useStage();
  const [painter, setPainter] = useState<SpacePainter | null>(null);
  useEffect(() => void loadStage(), []); // already done, except on the reviewers' pages
  useEffect(() => {
    if (!stage) return;
    let here = true;
    loadPainter().then(
      (p) => here && setPainter(p),
      (e) => console.warn("The 3D pictures of space didn't download, so they are drawn flat", e),
    );
    return () => void (here = false);
  }, [stage]);

  const box = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(1.6);
  useEffect(() => {
    const el = box.current!;
    const fit = () => el.clientHeight && setAspect(el.clientWidth / el.clientHeight);
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // Dragging works the same way on both kinds of picture: on what it shows when it is still.
  const rule = DRAG[spec.lab];
  const still = (picture: string, small = false) => frameOf(picture, { spec, now, at: now.at, t: 0, aspect: small ? 1 : aspect, small });
  const drag = useRef<{ id: number; x: number; at: number } | null>(null);
  const canDrag = !!rule && spec.use.includes("to");
  const under = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const p = ground(still(big).eye, aspect, ((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, rule?.height?.(now));
    return p && rule?.round ? rule.round(p) : undefined;
  };
  const round = !!rule?.round && big === "space";
  const down = (e: PointerEvent) => {
    if (drag.current || !canDrag || (rule.round && !round)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, at: now.at };
    if (round) toward(under(e));
  };
  /** The nearest place on the dial that is at this point of the path. */
  const toward = (on?: number) => {
    if (on === undefined || !rule?.round) return;
    const loop = spec.lab === "year" ? 12 : spec.lab === "month" ? 27 : 24;
    onDrag(on + Math.round((now.at - on) / loop) * loop);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    if (round) toward(under(e));
    else if (rule?.turn) onDrag(d.at + ((e.clientX - d.x) / box.current!.clientWidth) * rule.turn);
  };
  const up = (e: PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    onSettle();
  };

  const frame = still(big);
  const small = other ? still(other, true) : undefined;
  const lens = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLDivElement>(null);
  return (
    <div className="moon-view space-view" ref={box} style={{ background: frame.sky }} data-drag={canDrag || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="space-picture" role="img" aria-label={label}>
        {stage && painter ? <Space3D {...props} stage={stage} painter={painter} lens={lens} over={over} /> : <FlatSpace frame={frame} eye={frame.eye} aspect={aspect} />}
      </div>
      {stage && painter && <div ref={over} className="moon-names" aria-hidden="true" />}
      {frame.spots?.map(({ do: what, text, at, made }) => {
        const p = project(frame.eye, aspect, at);
        return p && (
          <button key={what} type="button" className="space-spot" data-do={what} data-made={made || undefined} data-next={what === `to:${now.at + 1}` || undefined} aria-label={text ? `star ${text}` : undefined} aria-hidden={!text || undefined} tabIndex={text ? undefined : -1} style={{ left: `${(p.x + 1) * 50}%`, top: `${(1 - p.y) * 50}%` }} onPointerDown={(e) => e.stopPropagation()} onClick={() => onTap(what)}>
            {text && <b>{text}</b>}
          </button>
        );
      })}
      {small && (
        <button type="button" className="moon-lens" aria-label={`swap the pictures: ${caption}`} onPointerDown={(e) => e.stopPropagation()} onClick={onSwap}>
          <span className="moon-glass">{stage && painter ? <canvas ref={lens} /> : <FlatSpace frame={small} eye={small.eye} aspect={1} />}</span>
          <b>{caption}</b>
        </button>
      )}
    </div>
  );
}

function Space3D({ spec, now, big, other, stage, painter, lens, over }: Props & { stage: Stage; painter: SpacePainter; lens: React.RefObject<HTMLCanvasElement | null>; over: React.RefObject<HTMLDivElement | null> }) {
  const look = useLook();
  const picture = useRef<HTMLCanvasElement>(null);
  const show = useRef({ spec, now, big, other, look });
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    showing++;
    const canvas = picture.current!;
    let frame = 0;
    let last = performance.now();
    let at = show.current.now.at;
    const eyes = new Map<string, Eye>(); // where each picture is seen from now, on its way to where it should be
    let [w, h, size] = [0, 0, 0];
    const paint = (to: HTMLCanvasElement, name: string, small: boolean, w: number, h: number, dt: number, t: number) => {
      const { spec, now, look } = show.current;
      const f = frameOf(name, { spec, now, at, t, aspect: w / h, small });
      const key = `${small} ${f.id}`;
      const was = eyes.get(key);
      const eye = was && !stage.calm ? between(was, f.eye, 1 - Math.exp(-dt * EYE_SPEED)) : f.eye;
      for (const k of eyes.keys()) if (k.startsWith(`${small} `)) eyes.delete(k);
      eyes.set(key, eye);
      painter.grain = h / 400;
      const drawn = stage.paint(to, w, h, (gl) => painter.draw(gl, f, eye, w / h, look, t));
      if (!small && over.current) writeNames(over.current, f, eye, w / h);
      return drawn;
    };
    const draw = (time: number) => {
      frame = 0;
      if (!w || !h) return;
      const dt = Math.min(0.1, (time - last) / 1000);
      last = time;
      const { now, big, other } = show.current;
      at = stage.calm || Math.abs(now.at - at) < 0.01 ? now.at : at + (now.at - at) * (1 - Math.exp(-dt * DIAL_SPEED));
      const t = stage.calm ? 0 : time / 1000;
      if (other && lens.current && size) paint(lens.current, other, true, size, size, dt, t);
      const drawn = paint(canvas, big, false, w, h, dt, t);
      if (!stage.calm || !drawn) wake.current();
    };
    wake.current = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
      [w, h, size] = [canvas.clientWidth, canvas.clientHeight, lens.current?.clientWidth ?? 0].map((x) => Math.round(x * dpr));
      cancelAnimationFrame(frame);
      draw(performance.now()); // now, or the resized picture is blank for a moment
    };
    const resized = new ResizeObserver(fit);
    resized.observe(canvas);
    if (lens.current) resized.observe(lens.current);
    return () => {
      resized.disconnect();
      cancelAnimationFrame(frame);
      wake.current = () => {};
      if (!--showing) painter.rest();
    };
  }, [stage, painter, lens, over]);

  useEffect(() => {
    show.current = { spec, now, big, other, look };
    wake.current();
  }, [spec, now, big, other, look]);
  return <canvas ref={picture} />;
}

/** Write the names where they are now, in as many boxes as there are names. */
function writeNames(box: HTMLElement, { names = [] }: Frame, eye: Eye, aspect: number) {
  while (box.children.length < names.length) box.append(document.createElement("span"));
  [...box.children].forEach((el, i) => {
    const n = names[i];
    const p = n && project(eye, aspect, n.at);
    const span = el as HTMLElement;
    span.style.opacity = p && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1 ? "1" : "0";
    if (!n || !p) return;
    if (span.textContent !== n.text) span.textContent = n.text;
    span.toggleAttribute("data-quiet", !!n.quiet);
    span.style.transform = `translate(-50%, -50%) translate(${(((p.x + 1) / 2) * box.clientWidth).toFixed(1)}px, ${(((1 - p.y) / 2) * box.clientHeight).toFixed(1)}px)`;
  });
}
