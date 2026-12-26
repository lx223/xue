// Three ways to play with light. A box with a peephole: shut the lid and see what can still be seen. A torch and a sheet:
// hold things up and slide them along to change their shadows. A board at night: turn mirrors to send a beam to its target.
// Everything can be done with taps or keys as well as by dragging.
import { Button } from "@ui-sdk/react/button";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useId, useRef, useState } from "react";
import type { WidgetSpec } from "../../core/content/types";
import {
  cardColumns,
  cast,
  type Cm,
  CMS,
  glows,
  hits,
  LIGHT_THINGS,
  type LightThing,
  type LightWork,
  type Lid,
  LIDS,
  look,
  type Ray,
  shadowSize,
  startOf,
  through,
  TORCHES,
  trace,
  turnAt,
  view,
} from "../../core/light/light";
import { svgPoint } from "../../visuals/layout";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget, type WidgetProps } from "../types";

type Spec = Extract<WidgetSpec, { type: "light-lab" }>;
type LabProps = WidgetProps<Spec>;
interface PartProps {
  spec: Spec;
  work: LightWork;
  change: (next: LightWork) => void;
}

export const widget = defineWidget("light-lab", ({ spec, onAnswer, onWork }: LabProps) => {
  const [work, setWork] = useState(() => startOf(spec));
  const change = (next: LightWork) => {
    setWork(next);
    onWork?.(next);
  };
  const Lab = spec.box ? Box : spec.shadow ? Shadows : Beam;
  return (
    <div className="widget-choice ll">
      {spec.show && <VisualView visual={spec.show} />}
      <Lab spec={spec} work={work} change={change} />
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

const Picture = ({ t, size, x = 0, y = 0, filter }: { t: LightThing; size: number; x?: number; y?: number; filter?: string }) => (
  <image href={iconUrl(LIGHT_THINGS[t].icon)} x={x - size / 2} y={y - size / 2} width={size} height={size} filter={filter} />
);

const Says = ({ children }: { children: ReactNode }) => (
  <p className="ck-says" aria-live="polite">
    {children}
  </p>
);

/** The things to choose from. With only one, there is nothing to choose once it is in place. */
function Tray({ things, now, onPick }: { things: LightThing[]; now?: LightThing; onPick: (t: LightThing) => void }) {
  if (things.length === 1 && now) return null;
  return (
    <div className="ck-tray" role="group" aria-label="things to try">
      {things.map((t) => (
        <button key={t} type="button" className="ck-part ll-thing" aria-pressed={t === now} onClick={() => onPick(t)}>
          <img src={iconUrl(LIGHT_THINGS[t].icon)} alt="" draggable={false} />
          {t}
        </button>
      ))}
    </div>
  );
}

/** What was found out, sorted into columns. */
const Results = ({ columns }: { columns: { title: string; things: LightThing[]; lit?: boolean }[] }) => (
  <div className="ck-results" role="group" aria-label="your results" style={{ gridTemplateColumns: `repeat(${columns.length}, 1fr)` }}>
    {columns.map((c) => (
      <div key={c.title} data-lit={!!c.lit}>
        <b>{c.title}</b>
        <ul>
          {c.things.map((t) => (
            <li key={t}>
              <img src={iconUrl(LIGHT_THINGS[t].icon)} alt="" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);

// ---- the box ------------------------------------------------------------------------------------------------

const SEEN = { clear: "You can see it clearly.", faint: "You can only see a faint shape.", nothing: "It's pitch black. You can't see a thing!" };
const LID_NAMES: Record<Lid, string> = { open: "Open", crack: "A crack", shut: "Shut" };
const LID_TURNS: Record<Lid, number> = { open: -100, crack: -9, shut: 0 };

function Box({ spec, work, change }: PartProps) {
  const id = useId();
  const { thing, lid = "open", torch, dark = [] } = work;
  const seen = view(work);
  const inDark = lid === "shut" && !torch;
  const all = spec.box!;
  return (
    <>
      <svg className="ll-board" viewBox="0 0 440 236" role="img" aria-label={`Pip's view through the peephole. ${SEEN[seen]}`}>
        <defs>
          <radialGradient id={`${id}glow`}>
            <stop offset="0" stopColor="#fde68a" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
          <filter id={`${id}dim`} colorInterpolationFilters="sRGB">
            <feColorMatrix values=".12 .12 .12 0 .1  .12 .12 .12 0 .11  .12 .12 .12 0 .16  0 0 0 1 0" />
          </filter>
          <clipPath id={`${id}hole`}>
            <circle cx="122" cy="118" r="104" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}hole)`}>
          <rect width="240" height="236" fill={seen === "clear" && !inDark ? "#f3dfba" : seen === "faint" ? "#1e2433" : "#04060c"} />
          {seen === "clear" && !inDark && <path d="M0 176 H240 V236 H0Z" fill="#e0c48f" />}
          {torch && lid === "shut" && <path d="M0 0 H240 V236 H0Z" fill="#04060c" opacity="0.45" />}
          {torch && <path d="M240 78 L30 40 V210 L240 122Z" fill="#fef3c7" opacity="0.6" />}
          {thing && inDark && seen === "clear" && <circle cx="122" cy="116" r="100" fill={`url(#${id}glow)`} />}
          {thing && seen !== "nothing" && <Picture t={thing} size={116} x={122} y={122} filter={seen === "faint" ? `url(#${id}dim)` : undefined} />}
        </g>
        <circle cx="122" cy="118" r="106" fill="none" stroke="#8a5a2b" strokeWidth="10" />
        {/* the box from outside, with Pip's side of it on the left */}
        <g transform="translate(278 124)">
          <rect width="118" height="96" rx="4" fill="#d9a066" stroke="#8a5a2b" strokeWidth="4" />
          <circle cx="0" cy="48" r="9" fill="#04060c" stroke="#8a5a2b" strokeWidth="4" />
          {torch && <path d="M100 48 L14 24 V72Z" fill="#fef3c7" opacity="0.8" />}
          <g className="ll-lid" style={{ transform: `rotate(${-LID_TURNS[lid]}deg)`, transformOrigin: "118px 0px" }}>
            <rect x="-6" y="-13" width="130" height="14" rx="4" fill="#b97a3f" stroke="#8a5a2b" strokeWidth="4" />
          </g>
          {spec.torch && (
            <g transform="translate(122 48)">
              <TorchPicture on={!!torch} />
            </g>
          )}
        </g>
      </svg>
      <Says>{SEEN[seen]}</Says>
      <div className="ll-row">
        <div className="ll-lids" role="group" aria-label="the lid">
          <b>Lid</b>
          {LIDS.map((l) => (
            <button key={l} type="button" aria-pressed={l === lid} onClick={() => change(look(work, { lid: l }))}>
              {LID_NAMES[l]}
            </button>
          ))}
        </div>
        {spec.torch && (
          <Button className="btn btn-soft" onClick={() => change(look(work, { torch: !torch }))}>
            {torch ? "Torch off" : "Torch on"}
          </Button>
        )}
      </div>
      <Tray things={all} now={thing} onPick={(t) => change(look(work, { thing: t }))} />
      {all.length > 1 && (
        <Results
          columns={[
            { title: "Seen in the dark", things: dark.filter(glows), lit: true },
            { title: "Not seen", things: dark.filter((t) => !glows(t)) },
          ]}
        />
      )}
    </>
  );
}

/** A torch pointing left, with the front of its glass at 0,0. */
const TorchPicture = ({ on }: { on: boolean }) => (
  <g stroke="#1e293b" strokeWidth="2.5">
    <path d="M0 -15 L12 -9 V9 L0 15Z" fill={on ? "#fde047" : "#cbd5e1"} />
    <rect x="12" y="-8" width="22" height="16" rx="3" fill="#ef4444" />
  </g>
);

// ---- shadows ------------------------------------------------------------------------------------------------

const DARKNESS = { none: 0.86, some: 0.36, "nearly all": 0.07 };
const SHADOW_SAYS = { none: "A dark shadow", some: "A faint shadow", "nearly all": "Hardly any shadow" };
/** The bench, from the side: 6 units to a centimetre, with the torch at 0 cm and the sheet at 60 cm. */
const BENCH = { x: 52, y: 262, unit: 5.7 };
const benchX = (cm: number) => BENCH.x + cm * BENCH.unit;
const clampCm = (cm: number) => Math.min(CMS[CMS.length - 1], Math.max(CMS[0], cm));
const nearest = (cm: number) => CMS.reduce((a, b) => (Math.abs(b - cm) < Math.abs(a - cm) ? b : a));

function Shadows({ spec, work, change }: PartProps) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ grab: number; cm: number }>();
  const { thing, cm: rest = 30, shadows = [], sizes = [] } = work;
  const cm = drag?.cm ?? rest;
  const size = shadowSize(cm);
  const px = size * 3.45; // on the sheet
  const step = (by: -1 | 1) => {
    const next = CMS[CMS.indexOf(rest) + by];
    if (next) change(cast(work, { cm: next }));
  };
  const at = (e: PointerEvent) => (svgPoint(svg.current!, e).x - BENCH.x) / BENCH.unit;
  const drop = () => {
    if (!drag) return;
    setDrag(undefined);
    if (nearest(drag.cm) !== rest) change(cast(work, { cm: nearest(drag.cm) }));
  };
  const half = (size / 2) * 0.95; // the light spreads from the torch past the edges of the thing
  return (
    <>
      <svg ref={svg} className="ll-board" viewBox="0 0 440 320" role="group" aria-label="a torch, and a sheet to make shadows on">
        <defs>
          <radialGradient id={`${id}sheet`}>
            <stop offset="0" stopColor="#fffbe6" />
            <stop offset="0.75" stopColor="#fdeeb0" />
            <stop offset="1" stopColor="#e9cf7d" />
          </radialGradient>
          <filter id={`${id}black`} colorInterpolationFilters="sRGB">
            <feColorMatrix values="0 0 0 0 .08  0 0 0 0 .09  0 0 0 0 .15  0 0 0 1 0" />
          </filter>
          <clipPath id={`${id}clip`}>
            <rect x="8" y="8" width="424" height="184" rx="12" />
          </clipPath>
        </defs>
        <rect x="2" y="2" width="436" height="316" rx="18" fill="#312e81" />
        <g clipPath={`url(#${id}clip)`}>
          <rect x="8" y="8" width="424" height="184" fill={`url(#${id}sheet)`} />
          {thing && (
            <g opacity={DARKNESS[through(thing)]} data-testid="shadow" data-size={Math.round(size)}>
              <Picture t={thing} size={px * 1.06} x={220} y={102} filter={`url(#${id}black)`} />
            </g>
          )}
        </g>
        {/* the same from the side */}
        <rect x="10" y={BENCH.y + 34} width="420" height="16" rx="6" fill="#854d0e" />
        <path d={`M${BENCH.x} ${BENCH.y} L${benchX(60)} ${BENCH.y - 56} V${BENCH.y + 34} H${BENCH.x + 60}Z`} fill="#fef3c7" opacity="0.28" />
        {spec.rays && thing && through(thing) !== "nearly all" && (
          <g className="ll-rays">
            <path d={`M${benchX(cm)} ${BENCH.y - 4 * BENCH.unit * 0.72} L${benchX(60)} ${BENCH.y - half} V${Math.min(BENCH.y + half, BENCH.y + 34)} L${benchX(cm)} ${BENCH.y + 4 * BENCH.unit * 0.72}Z`} fill="#0f172a" opacity="0.55" />
            {[-1, 1].map((s) => (
              <path key={s} d={`M${BENCH.x} ${BENCH.y} L${benchX(60)} ${BENCH.y + s * half}`} stroke="#fbbf24" strokeWidth="3" />
            ))}
          </g>
        )}
        <g transform={`translate(${BENCH.x} ${BENCH.y}) scale(-1 1)`}>
          <TorchPicture on />
        </g>
        <rect x={benchX(60)} y={BENCH.y - 60} width="8" height="94" rx="3" fill="#fffbe6" stroke="#94a3b8" strokeWidth="2" />
        {spec.measure &&
          CMS.map((c) => (
            <text key={c} x={benchX(c)} y={BENCH.y + 46} textAnchor="middle" className="ll-cm">
              {c}
            </text>
          ))}
        {spec.measure && (
          <text x={benchX(49)} y={BENCH.y + 46} textAnchor="middle" className="ll-cm">
            cm
          </text>
        )}
        {thing && (
          <g
            className="ll-puppet"
            style={{ transform: `translate(${benchX(cm)}px, ${BENCH.y}px)` }}
            data-drag={!!drag || undefined}
            role="slider"
            tabIndex={0}
            aria-label={`${thing}: drag it, or use the arrow keys`}
            aria-valuemin={CMS[0]}
            aria-valuemax={CMS[CMS.length - 1]}
            aria-valuenow={rest}
            aria-valuetext={`${rest} centimetres from the torch`}
            onPointerDown={(e: PointerEvent<SVGGElement>) => {
              setDrag({ grab: at(e) - rest, cm: rest });
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerMove={(e) => drag && setDrag({ ...drag, cm: clampCm(at(e) - drag.grab) })}
            onPointerUp={drop}
            onPointerCancel={drop}
            onKeyDown={(e: KeyboardEvent) => {
              const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : undefined;
              if (!by) return;
              e.preventDefault();
              step(by);
            }}
          >
            <rect x="-30" y="-34" width="60" height="78" fill="transparent" />
            <path d="M0 10 V34" stroke="#fde68a" strokeWidth="5" />
            <Picture t={thing} size={44} />
          </g>
        )}
      </svg>
      <Says>{thing ? `${SHADOW_SAYS[through(thing)]}, ${shadowSize(rest)} cm tall.` : ""}</Says>
      {thing && (
        <div className="ll-row">
          <Button className="btn btn-soft" disabled={rest === CMS[0]} onClick={() => step(-1)}>
            ◀ To the torch
          </Button>
          <Button className="btn btn-soft" disabled={rest === CMS[CMS.length - 1]} onClick={() => step(1)}>
            To the sheet ▶
          </Button>
        </div>
      )}
      <Tray things={spec.shadow!} now={thing} onPick={(t) => change(cast(work, { thing: t }))} />
      {spec.measure && <Measurements sizes={sizes} />}
      {spec.shadow!.length > 1 && !spec.measure && (
        <Results
          columns={(["none", "some", "nearly all"] as const).map((k) => ({ title: { none: "Dark", some: "Faint", "nearly all": "Hardly any" }[k], things: shadows.filter((t) => through(t) === k) }))}
        />
      )}
    </>
  );
}

const Measurements = ({ sizes }: { sizes: Cm[] }) => (
  <table className="ll-table" aria-label="your measurements">
    <tbody>
      <tr>
        <th scope="row">From torch (cm)</th>
        {CMS.map((c) => (
          <td key={c}>{c}</td>
        ))}
      </tr>
      <tr>
        <th scope="row">Shadow (cm)</th>
        {CMS.map((c) => (
          <td key={c}>{sizes.includes(c) ? <b>{shadowSize(c)}</b> : "?"}</td>
        ))}
      </tr>
    </tbody>
  </table>
);

// ---- a beam -------------------------------------------------------------------------------------------------

const CELL = 72;
const mid = (n: number) => (n + 0.5) * CELL;
const NAMES: Record<string, string> = { E: "eye", G: "gem", B: "book", R: "rock" };
const POINTS = ["right", "down", "left", "up"];

function Beam({ spec, work, change }: PartProps) {
  const rows = work.beam ?? spec.beam!;
  const holes = work.holes ?? [];
  const [w, h] = [rows[0].length * CELL, rows.length * CELL];
  const cols = cardColumns(rows);
  const { rays, reached } = trace(rows, holes);
  const done = hits(work);
  const eyes = rows.join("").split("E").length - 1;
  const target = eyes > 1 ? "both eyes" : eyes ? "your eye" : "the gem";
  const tap = (act: () => void, name: string) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": name,
    onClick: act,
    onKeyDown: (e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), act()),
  });
  const turn = (x: number, y: number) => change({ ...work, beam: turnAt(rows, x, y) });
  const cells = rows.flatMap((r, y) => [...r].map((c, x) => ({ c, x, y, key: `${x},${y}` })));
  return (
    <>
      <svg className="ll-board ll-beam" viewBox={`0 0 ${w} ${h}`} role="group" aria-label="a board with a torch">
        <rect width={w} height={h} rx="18" fill="#1e1b4b" />
        {cells.map(({ x, y, key }) => (
          <circle key={key} cx={mid(x)} cy={mid(y)} r="2.5" fill="#4338ca" />
        ))}
        {cells.map(({ c, x, y, key }) => {
          const place = { transform: `translate(${mid(x)}px, ${mid(y)}px)` };
          if (c === "/" || c === "\\")
            return (
              <g key={key} className="ll-tap" style={place} {...tap(() => turn(x, y), `mirror ${key}: turn it`)}>
                <rect x="-32" y="-32" width="64" height="64" rx="14" fill="#312e81" stroke="#6366f1" strokeWidth="2" />
                <g className="ll-mirror" style={{ transform: `rotate(${c === "/" ? -45 : 45}deg)` }}>
                  <rect x="-32" y="-5" width="64" height="10" rx="4" fill="#bae6fd" stroke="#f8fafc" strokeWidth="2.5" />
                </g>
              </g>
            );
          if (c === "#") return <rect key={key} x={mid(x) - 28} y={mid(y) - 28} width="56" height="56" rx="8" fill="#0b0a1f" stroke="#64748b" strokeWidth="2" />;
          if (!NAMES[c]) return null;
          const lit = reached.has(key);
          return (
            <g key={key} style={place} role="img" aria-label={`${NAMES[c]}, ${lit ? "in the light" : "in the dark"}`}>
              {lit && <circle r="35" fill="#fde047" opacity="0.45" />}
              <image href={iconUrl(({ E: "eye", G: "gem-stone", B: "closed-book", R: "rock" } as const)[c as "E"])} x="-25" y="-25" width="50" height="50" opacity={lit ? 1 : 0.55} />
            </g>
          );
        })}
        {cols.map((x, i) => (
          <g key={x} className="ll-tap" {...tap(() => change({ ...work, holes: holes.map((v, j) => (j === i ? (v + 1) % rows.length : v)) }), `card ${i + 1}, hole ${holes[i] + 1} from the top: move it`)}>
            <rect x={mid(x) - 24} y="4" width="48" height={h - 8} fill="transparent" />
            <rect x={mid(x) - 9} y="4" width="18" height={h - 8} rx="5" fill="#f97316" />
            <rect className="ll-hole" x={mid(x) - 11} y="-15" width="22" height="30" rx="4" fill="#1e1b4b" style={{ transform: `translateY(${mid(holes[i])}px)` }} />
          </g>
        ))}
        <g className="ll-light" fill="none" strokeLinecap="round">
          {rays.map((r, i) => (
            <RayPicture key={i} ray={r} stop={stopFor(rows, r)} size={[w, h]} />
          ))}
        </g>
        {cells.map(({ c, x, y, key }) => {
          const dir = TORCHES.indexOf(c);
          if (dir < 0) return null;
          const at = { transform: `translate(${mid(x)}px, ${mid(y)}px) rotate(${dir * 90}deg)` };
          return (
            <g key={key} className={spec.turn ? "ll-tap" : undefined} style={at} {...(spec.turn ? tap(() => turn(x, y), `torch, pointing ${POINTS[dir]}: turn it`) : { role: "img", "aria-label": `torch, pointing ${POINTS[dir]}` })}>
              <rect x="-34" y="-34" width="68" height="68" rx="14" fill={spec.turn ? "#312e81" : "transparent"} stroke={spec.turn ? "#6366f1" : "none"} strokeWidth="2" />
              <g transform="translate(20 0) scale(-1.25 1.25)">
                <TorchPicture on />
              </g>
            </g>
          );
        })}
      </svg>
      <Says>{done ? `The light reaches ${target}!` : `No light reaches ${target}.`}</Says>
    </>
  );
}

/** How far short of the middle of its last square a ray stops. */
const stopFor = (rows: readonly string[], { to: [x, y], end }: Ray) => (end !== "stops" ? 0 : { "#": 28, "|": 9, B: 14, R: 14 }[rows[y][x]] ?? 4);

function RayPicture({ ray: { from, to, weak, end }, stop, size }: { ray: Ray; stop: number; size: [number, number] }) {
  const [x1, y1] = from.map(mid);
  const [dx, dy] = [Math.sign(to[0] - from[0]), Math.sign(to[1] - from[1])];
  const x2 = end === "leaves" ? Math.min(size[0], Math.max(0, mid(to[0]))) : mid(to[0]) - dx * stop;
  const y2 = end === "leaves" ? Math.min(size[1], Math.max(0, mid(to[1]))) : mid(to[1]) - dy * stop;
  const d = `M${x1} ${y1} L${x2} ${y2}`;
  const long = Math.hypot(x2 - x1, y2 - y1) > CELL * 0.9;
  return (
    <>
      {!weak && <path d={d} stroke="#fde047" strokeWidth="16" opacity="0.28" />}
      <path d={d} stroke="#fde047" strokeWidth={weak ? 4 : 7} strokeDasharray={weak ? "2 9" : undefined} opacity={weak ? 0.9 : 1} />
      {long && <path d="M-7 -8 L6 0 L-7 8" stroke="#fffbe6" strokeWidth="4" strokeLinejoin="round" transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`} />}
    </>
  );
}
