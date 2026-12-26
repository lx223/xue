// A magnet to play with. On a table, drag it about: magnetic things jump onto it before it touches them. On a track,
// push it up to another bar: they snap together or push each other away. Everything can be done with taps or keys too:
// tapping a thing takes the magnet to it.
import { Button } from "@ui-sdk/react/button";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { type Bar, facing, type MagnetWork, near, type Other, pushTogether, putBack, reaction, turned, turnedOther } from "../../core/magnets/magnets";
import { isMagnetic, type Thing, thingClass, THINGS } from "../../core/things";
import type { WidgetSpec } from "../../core/content/types";
import { svgPoint } from "../../visuals/layout";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget, type WidgetProps } from "../types";

type Spec = Extract<WidgetSpec, { type: "magnet-lab" }>;
type LabProps = WidgetProps<Spec>;

export const widget = defineWidget("magnet-lab", (props) => (
  <div className="widget-choice mg">
    {props.spec.show && <VisualView visual={props.spec.show} />}
    {props.spec.things ? <Table {...props} things={props.spec.things} /> : <Track {...props} />}
  </div>
));

const BAR = { w: 116, h: 38 };
const HALF = BAR.w / 2;
const COLOUR = { N: "#ef4444", S: "#3b82f6" };

/** A bar at 0,0. Without a `bar`, its poles are hidden. */
function BarPicture({ bar }: { bar?: Other }) {
  const ends = bar === "steel" ? ["", ""] : bar ? [...bar] : ["?", ""];
  return (
    <>
      {ends.map((p, i) => (
        <rect key={i} x={i ? 0 : -HALF} y={-BAR.h / 2} width={HALF} height={BAR.h} fill={COLOUR[p as "N"] ?? "#cbd5e1"} stroke={bar && bar !== "steel" ? "#1e293b" : "none"} strokeWidth="3" />
      ))}
      {(!bar || bar === "steel") && <rect x={-HALF} y={-BAR.h / 2} width={BAR.w} height={BAR.h} rx="4" fill="none" stroke="#1e293b" strokeWidth="3" />}
      {ends.map((p, i) => (
        <text key={i} x={!bar ? 0 : i ? HALF / 2 : -HALF / 2} y="9" textAnchor="middle" fontSize="25" fontWeight="800" fill={bar && bar !== "steel" ? "#fff" : "#1e293b"}>
          {p}
        </text>
      ))}
    </>
  );
}

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
/** Move with the pointer or the arrow keys. `to` is given in the board's units. */
function useDragging(at: { x: number; y: number }, to: (x: number, y: number) => void) {
  const svg = useRef<SVGSVGElement>(null);
  const grab = useRef<{ x: number; y: number }>(undefined);
  return {
    svg,
    handlers: {
      onPointerDown: (e: PointerEvent<SVGGElement>) => {
        const p = svgPoint(svg.current!, e);
        grab.current = { x: p.x - at.x, y: p.y - at.y };
        e.currentTarget.setPointerCapture?.(e.pointerId);
      },
      onPointerMove: (e: PointerEvent) => {
        if (!grab.current) return;
        const p = svgPoint(svg.current!, e);
        to(p.x - grab.current.x, p.y - grab.current.y);
      },
      onPointerUp: () => (grab.current = undefined),
      onPointerCancel: () => (grab.current = undefined),
      onKeyDown: (e: KeyboardEvent) => {
        const by = ARROWS[e.key];
        if (!by) return;
        e.preventDefault();
        to(at.x + by[0] * 14, at.y + by[1] * 14);
      },
    },
  };
}

const Check = ({ onClick }: { onClick: () => void }) => (
  <Button className="btn btn-go" onClick={onClick}>
    Check ✓
  </Button>
);

// ---- the table ----------------------------------------------------------------------------------------------

const TABLE = { w: 440, h: 330 };
const HOME = { x: TABLE.w / 2, y: 288 };
/** How near an end of the magnet must come for its pull to be felt, or not. */
const REACH = 62;
/** Where things sit round an end of the magnet, one after another, going outwards from the end. */
const PERCH = [
  [22, 0],
  [12, -30],
  [12, 30],
  [48, -20],
  [48, 22],
];

const homeOf = (i: number, n: number) => {
  const top = Math.ceil(n / 2);
  const row = i < top ? 0 : 1;
  const [k, of] = row ? [i - top, n - top] : [i, top];
  return { x: (TABLE.w * (k + 0.5)) / of, y: row ? 158 : 54 };
};

function Table({ spec, things, onAnswer, onWork }: LabProps & { things: Thing[] }) {
  const [work, setWork] = useState<MagnetWork>({ tried: [], stuck: [], ...spec.start });
  const [at, setAt] = useState(HOME);
  const [ends, setEnds] = useState<Partial<Record<Thing, -1 | 1>>>(() => Object.fromEntries((spec.start?.stuck ?? []).map((t, i) => [t, i % 2 ? 1 : -1])));
  const { tried = [], stuck = [] } = work;

  const moveTo = (x: number, y: number) => {
    const to = { x: clamp(x, HALF + 40, TABLE.w - HALF - 40), y: clamp(y, 24, TABLE.h - 24) };
    let next = work;
    const sides = { ...ends };
    for (const [i, t] of things.entries()) {
      if (next.stuck?.includes(t)) continue;
      const home = homeOf(i, things.length);
      const [left, right] = [-1, 1].map((s) => Math.hypot(home.x - (to.x + s * HALF), home.y - to.y));
      if (Math.min(left, right) > REACH) continue;
      if (next.tried?.includes(t) && !isMagnetic(t)) continue;
      next = near(next, t);
      sides[t] = left < right ? -1 : 1;
    }
    setAt(to);
    if (next === work) return;
    setEnds(sides);
    setWork(next);
    onWork?.(next);
  };
  const { svg, handlers } = useDragging(at, moveTo);

  /** Bring one end of the magnet up to a thing. */
  const goTo = (i: number) => {
    const home = homeOf(i, things.length);
    const side = home.x > TABLE.w / 2 ? -1 : 1;
    moveTo(home.x + side * HALF * 0.6, home.y + 46); // from below, so that the magnet doesn't cover the things beside it
  };
  const letGo = () => {
    const next = putBack(work);
    setAt(HOME);
    setWork(next);
    onWork?.(next);
  };
  const spot = (t: Thing, i: number) => {
    if (!stuck.includes(t)) return homeOf(i, things.length);
    const side = ends[t] ?? 1;
    const [out, down] = PERCH[stuck.filter((x) => ends[x] === side).indexOf(t) % PERCH.length];
    return { x: at.x + side * (HALF + out), y: at.y + down };
  };

  return (
    <>
      <svg ref={svg} className="mg-board" viewBox={`0 0 ${TABLE.w} ${TABLE.h}`} role="group" aria-label="a table with a magnet">
        <rect x="2" y="2" width={TABLE.w - 4} height={TABLE.h - 4} rx="20" fill="#fdf6e3" stroke="#d6c7a1" strokeWidth="3" />
        {things.map((t, i) => {
          const { x, y } = spot(t, i);
          const on = stuck.includes(t);
          return (
            <g
              key={t}
              className="mg-thing"
              style={{ transform: `translate(${x}px, ${y}px)` }}
              role="button"
              tabIndex={0}
              aria-label={`${t}${on ? ", on the magnet" : ""}`}
              data-stuck={on || undefined}
              onClick={() => !on && goTo(i)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), !on && goTo(i))}
            >
              <rect x="-46" y="-34" width="92" height="82" fill="transparent" />
              <image className={thingClass(t)} href={iconUrl(THINGS[t].icon)} x="-25" y="-29" width="50" height="50" />
              {!on && <Name t={t} />}
            </g>
          );
        })}
        {spec.card && <rect className="mg-card" x="12" y="12" width={TABLE.w - 24} height="212" rx="8" />}
        <g className="mg-magnet" style={{ transform: `translate(${at.x}px, ${at.y}px)` }} role="button" tabIndex={0} aria-label="your magnet: drag it, or use the arrow keys" {...handlers}>
          <rect x={-HALF - 8} y="-30" width={BAR.w + 16} height="60" fill="transparent" />
          <BarPicture bar="NS" />
        </g>
      </svg>
      <Results tried={tried} />
      <div className="mg-go w-check">
        <Button className="btn btn-soft" disabled={!stuck.length} onClick={letGo}>
          Put back
        </Button>
        <Check onClick={() => onAnswer(work)} />
      </div>
    </>
  );
}

/** What a thing is called, on one or two lines. */
function Name({ t }: { t: Thing }) {
  const words = t.split(" ");
  const lines = words.length > 2 ? [words[0], words.slice(1).join(" ")] : words;
  return (
    <text className="mg-name" textAnchor="middle">
      {lines.map((l, i) => (
        <tspan key={i} x="0" y={35 + i * 15}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

function Results({ tried }: { tried: Thing[] }) {
  return (
    <div className="ck-results" role="group" aria-label="your results">
      {[true, false].map((sticks) => (
        <div key={String(sticks)} data-lit={sticks}>
          <b>{sticks ? "It sticks" : "It doesn't"}</b>
          <ul>
            {tried.filter((t) => isMagnetic(t) === sticks).map((t) => (
              <li key={t}>
                <img className={thingClass(t)} src={iconUrl(THINGS[t].icon)} alt="" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// ---- the track ----------------------------------------------------------------------------------------------

const TRACK = { w: 440, h: 170, y: 82 };
const FAR = TRACK.w - 24 - HALF; // where the other bar waits
const START = 24 + HALF;
/** The gap at which the two feel each other. */
const FEEL = 64;
/** The nearest that two magnets pushing apart will go. */
const SPRING = 26;

function Track({ spec, onAnswer, onWork }: LabProps) {
  const [work, setWork] = useState<MagnetWork>({ mine: "NS", other: spec.other, touching: false, seen: [], ...spec.start });
  const mine = work.mine as Bar;
  const other = work.other as Other;
  const [x, setX] = useState(work.touching ? FAR - BAR.w - 60 : START);
  const [far, setFar] = useState(work.touching ? FAR - 60 : FAR);
  const [now, setNow] = useState<"attract" | "repel">(); // what they are doing

  const change = (next: MagnetWork) => {
    setWork(next);
    onWork?.(next);
  };
  const moveTo = (to: number) => {
    if (work.touching) {
      const nx = clamp(to, START, FAR - BAR.w); // joined, they go together
      setX(nx);
      setFar(nx + BAR.w);
      return;
    }
    const gap = far - to - BAR.w;
    if (gap > FEEL) {
      setX(clamp(to, START, FAR));
      setNow(undefined);
      return;
    }
    const what = reaction(mine, other);
    setNow(what);
    if (what === "attract") {
      const nx = clamp(to, START, FAR - BAR.w);
      setX(nx);
      setFar(nx + BAR.w);
    } else {
      const nf = clamp(to + BAR.w + FEEL, far, FAR); // it slides away until the end of the track
      setFar(nf);
      setX(clamp(to, START, nf - BAR.w - SPRING));
    }
    const next = pushTogether(work);
    if (next.touching !== work.touching || next.seen!.length !== work.seen!.length) change(next);
  };
  const { svg, handlers } = useDragging({ x, y: 0 }, (to) => moveTo(to));

  /** Back to the ends of the track, with one bar turned round. */
  const reset = (w: Partial<MagnetWork>) => {
    setX(START);
    setFar(FAR);
    setNow(undefined);
    change({ ...work, touching: false, ...w });
  };
  const says = now === "repel" ? "They push apart. They repel!" : work.touching ? "They pull together. They attract!" : "";

  return (
    <>
      <svg ref={svg} className="mg-board" viewBox={`0 0 ${TRACK.w} ${TRACK.h}`} role="group" aria-label="two bars on a track">
        <rect x="2" y="2" width={TRACK.w - 4} height={TRACK.h - 4} rx="20" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="3" />
        <path d={`M 14 ${TRACK.y + 26} H ${TRACK.w - 14}`} stroke="#94a3b8" strokeWidth="8" strokeLinecap="round" />
        <g className="mg-other" data-now={now} style={{ transform: `translate(${far}px, ${TRACK.y}px)` }}>
          <BarPicture bar={spec.hide ? undefined : other} />
        </g>
        <g className="mg-magnet" style={{ transform: `translate(${x}px, ${TRACK.y}px)` }} role="button" tabIndex={0} aria-label={`your magnet: ${facing(mine) === "N" ? "north" : "south"} faces the other bar`} {...handlers}>
          <rect x={-HALF - 8} y="-34" width={BAR.w + 16} height="68" fill="transparent" />
          <BarPicture bar={mine} />
        </g>
        {now && <Arrows what={now} x={(x + far) / 2} />}
      </svg>
      <p className="ck-says" aria-live="polite">
        {says}
      </p>
      <div className="mg-buttons">
        <Button className="btn btn-soft" onClick={() => moveTo(far - BAR.w - FEEL / 2)}>
          Push together
        </Button>
        <Button className="btn btn-soft" onClick={() => reset({ mine: turned(mine) })}>
          Turn mine
        </Button>
        {other !== "steel" && !spec.hide && (
          <Button className="btn btn-soft" onClick={() => reset({ other: turnedOther(other) })}>
            Turn the other
          </Button>
        )}
      </div>
      <div className="mg-go w-check">
        <Check onClick={() => onAnswer(work)} />
      </div>
    </>
  );
}

/** Which way the two bars are being pushed or pulled. */
const Arrows = ({ what, x }: { what: "attract" | "repel"; x: number }) => (
  <g transform={`translate(${clamp(x, 80, TRACK.w - 80)} ${TRACK.y + 54})`} stroke={what === "attract" ? "#15803d" : "#c2410c"} strokeWidth="5" strokeLinecap="round" fill="none">
    {[-1, 1].map((s) => (
      <path key={s} transform={`scale(${s} 1)`} d={what === "attract" ? "M 62 0 H 16 M 28 -10 L 16 0 L 28 10" : "M 16 0 H 62 M 50 -10 L 62 0 L 50 10"} />
    ))}
  </g>
);
