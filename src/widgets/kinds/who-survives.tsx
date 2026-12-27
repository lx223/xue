// Who survives: twelve animals that aren't all the same. The child hunts some of them, or lets a hard year come, and the others have young.
import { Button } from "@ui-sdk/react/button";
import { type ReactNode, useState } from "react";
import { canLive, FULL, type KindName, kindOf, liveNow, type LiveWork } from "../../core/making/evolving";
import { VisualView } from "../../visuals/views";
import { useSayTile } from "../CardFace";
import { defineWidget } from "../types";

const MOST = 60;

export const widget = defineWidget("who-survives", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<LiveWork>(spec.start);
  const say = useSayTile();
  const { did } = work;
  const kind = kindOf(spec);
  const now = liveNow(spec, work);
  const [one, two] = Object.keys(kind.sorts);
  const change = (next: string[]) => {
    setWork({ did: next });
    onWork?.({ did: next });
  };
  const can = (d: string) => did.length < MOST && canLive(spec, work, d);
  const act = (d: string) => {
    if (!can(d)) return;
    const next = [...did, d];
    change(next);
    if (!d.startsWith("tap:")) say(liveNow(spec, { did: next }).note);
  };
  const other = spec.also && (now.place === spec.place ? spec.also : spec.place);
  return (
    <div className="widget-choice ev" data-kind={spec.kind}>
      {spec.show && <VisualView visual={spec.show} />}
      <div className="ev-land" data-place={now.place}>
        <Land place={now.place} />
        <div className="ev-herd" role="group" aria-label={kind.many}>
          {now.spots.map((sort, i) => (
            <button key={i} type="button" data-spot={i} data-sort={sort} aria-label={sort ? `${kind.sorts[sort]}${kind.hunt ? ", catch it" : ""}` : "gone"} disabled={!can(`tap:${i}`)} onClick={() => act(`tap:${i}`)}>
              {sort && (
                <svg viewBox="0 0 100 80" key={now.firsts.length} aria-hidden>
                  {DRAWN[spec.kind](sort)}
                </svg>
              )}
            </button>
          ))}
        </div>
      </div>
      <ol className="ev-past" aria-label="each generation so far">
        {now.firsts.slice(-6).map((n, i, all) => (
          <li key={i} aria-label={`generation ${now.firsts.length - all.length + i + 1}: ${n} ${kind.sorts[one]}, ${FULL - n} ${kind.sorts[two]}`}>
            <i style={{ flexGrow: FULL - n }} data-sort={two} />
            <i style={{ flexGrow: n }} data-sort={one} />
            <b>{now.firsts.length - all.length + i + 1}</b>
          </li>
        ))}
        <li className="ev-key">
          {[two, one].map((sort) => (
            <span key={sort}>
              <i data-sort={sort} /> {kind.sorts[sort]}
            </span>
          ))}
        </li>
      </ol>
      <p className="ev-note" aria-live="polite">
        {now.note}
      </p>
      <div className="ev-tools" role="group" aria-label="things to do">
        <button type="button" data-do="hard" disabled={!can("hard")} onClick={() => act("hard")}>
          {kind.hard}
        </button>
        {spec.calm && (
          <button type="button" data-do="easy" disabled={!can("easy")} onClick={() => act("easy")}>
            {kind.easy}
          </button>
        )}
        <button type="button" className="ev-young" data-do="young" disabled={!can("young")} onClick={() => act("young")}>
          🐣 Have young
        </button>
        {other && (
          <button type="button" data-do="move" disabled={!can("move")} onClick={() => act("move")}>
            What if they live {kind.places[other].name}?
          </button>
        )}
      </div>
      <div className="w-check">
        <Button className="btn btn-soft" disabled={did.length <= spec.start.did.length} onClick={() => change(did.slice(0, -1))}>
          Undo
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

const LINE = "#1f2937";
/** Beetles and moths are close to the colour of one of the places, so that they are hard to see there. */
const DRAWN: Record<KindName, (sort: string) => ReactNode> = {
  beetles: (sort) => {
    const [back, line] = sort === "green" ? ["#5fae3c", "#3b7a22"] : ["#85603d", "#5f4128"];
    return (
      <g stroke={line} strokeWidth="3" strokeLinecap="round">
        <path d="M32 26 L18 14 M28 42 H12 M32 58 L18 70 M68 26 L82 14 M72 42 H88 M68 58 L82 70 M44 12 L38 3 M56 12 L62 3" fill="none" />
        <circle cx="50" cy="18" r="10" fill={line} />
        <ellipse cx="50" cy="46" rx="24" ry="28" fill={back} />
        <path d="M50 20 V74" />
      </g>
    );
  },
  moths: (sort) => {
    const [wing, line] = sort === "pale" ? ["#e3e1da", "#a8a49a"] : ["#3f3d3b", "#24211f"];
    return (
      <g stroke={line} strokeWidth="2.5" strokeLinejoin="round">
        <path d="M50 20 L6 34 Q10 60 34 62 L50 46 L66 62 Q90 60 94 34Z" fill={wing} />
        <path d="M22 40 l6 4 M34 34 l5 5 M78 40 l-6 4 M66 34 l-5 5 M30 52 l5 2 M70 52 l-5 2" strokeLinecap="round" />
        <ellipse cx="50" cy="40" rx="6" ry="22" fill={wing} />
        <path d="M47 18 q-6 -10 -14 -10 M53 18 q6 -10 14 -10" fill="none" strokeLinecap="round" />
      </g>
    );
  },
  bears: (sort) => (
    <g stroke={LINE} strokeWidth="2.5" strokeLinejoin="round" fill="#b98a5e">
      {[24, 36, 58, 70].map((x) => (
        <rect key={x} x={x} y="50" width="9" height="24" rx="4" />
      ))}
      {sort === "thick" ? <path d="M14 48 l-6 -5 l7 -4 l-3 -8 l8 0 l2 -8 l8 4 l6 -7 l6 6 l8 -5 l4 7 l8 -3 l2 8 l8 1 l-3 8 l6 5 l-6 5 l2 8 l-8 0 l-3 7 l-7 -4 l-6 6 l-6 -6 l-7 5 l-5 -6 l-8 3 l-1 -8Z" /> : <ellipse cx="46" cy="44" rx="28" ry="13" />}
      <circle cx="80" cy="30" r="12" />
      <circle cx="73" cy="19" r="4" />
      <circle cx="85" cy="18" r="4" />
      <circle cx="84" cy="28" r="1.8" fill={LINE} />
    </g>
  ),
  giraffes: (sort) => {
    const top = sort === "long" ? 8 : 34;
    return (
      <g stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" fill="#fbbf24">
        {[28, 36, 52, 60].map((x) => (
          <rect key={x} x={x} y="58" width="5" height="21" />
        ))}
        <ellipse cx="46" cy="54" rx="21" ry="10" />
        <path d={`M56 50 L66 ${top + 6} L74 ${top + 6} L66 54Z`} />
        <path d={`M64 ${top} h14 l6 8 h-20Z`} />
        <circle cx="70" cy={top + 3} r="1.4" fill={LINE} stroke="none" />
        {[34, 44, 54].map((x) => (
          <circle key={x} cx={x} cy="54" r="3.4" fill="#b45309" stroke="none" />
        ))}
      </g>
    );
  },
  finches: (sort) => (
    <g stroke={LINE} strokeWidth="2.5" strokeLinejoin="round">
      <path d="M40 66 v10 M50 66 v10" />
      <path d="M8 52 L30 44 L28 58Z" fill="#57534e" />
      <ellipse cx="46" cy="50" rx="24" ry="17" fill="#78716c" />
      <circle cx="64" cy="30" r="15" fill="#78716c" />
      {sort === "big" ? <path d="M74 18 Q98 24 97 36 Q86 44 76 41Z" fill="#fbbf24" /> : <path d="M78 26 L90 31 L78 35Z" fill="#fbbf24" />}
      <circle cx="67" cy="26" r="2.4" fill={LINE} />
    </g>
  ),
};

/** Where they live, drawn behind them. */
function Land({ place }: { place: string }) {
  return (
    <svg className="ev-back" viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {LANDS[place]}
    </svg>
  );
}
/** Spread evenly, and always the same. */
const scatter = (n: number) => Array.from({ length: n }, (_, i) => ({ x: Math.round((i * 0.7549 * 400 + 30) % 400), y: Math.round((i * 0.5698 * 230 + 20) % 230), turn: (i * 71) % 180 }));
const bark = (base: string, line: string) => (
  <>
    <rect width="400" height="230" fill={base} />
    {Array.from({ length: 21 }, (_, i) => (
      <path key={i} d={`M${i * 20 + 4} -4 q${i % 2 ? 9 : -7} 60 ${i % 3 ? 2 : -4} 118 t0 124`} fill="none" stroke={line} strokeWidth={i % 3 ? 3 : 5} />
    ))}
  </>
);
const ground = (sky: string, land: string, more: ReactNode) => (
  <>
    <rect width="400" height="230" fill={sky} />
    {more}
    <path d="M0 218 Q200 206 400 218 V230 H0Z" fill={land} />
  </>
);
const LANDS: Record<string, ReactNode> = {
  bark: bark("#85603d", "#6b4a2e"),
  sooty: bark("#45423f", "#2f2c2a"),
  clean: (
    <>
      {bark("#dedbd2", "#cbc7bb")}
      {scatter(26).map(({ x, y }, i) => (
        <path key={i} d={`M${x} ${y} h${12 + (i % 4) * 6}`} stroke="#9d998c" strokeWidth="3" strokeLinecap="round" />
      ))}
    </>
  ),
  leaves: (
    <>
      <rect width="400" height="230" fill="#4c9a2e" />
      {scatter(80).map(({ x, y, turn }, i) => (
        <ellipse key={i} cx={x} cy={y} rx="25" ry="12" fill={["#5fae3c", "#69b846", "#52a033"][i % 3]} stroke="#3f8426" strokeWidth="1.5" transform={`rotate(${turn} ${x} ${y})`} />
      ))}
    </>
  ),
  ice: ground(
    "#dbeafe",
    "#fff",
    scatter(34).map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r={2 + (i % 3)} fill="#fff" />),
  ),
  mild: ground("#d9f0d0", "#7cb85c", <circle cx="366" cy="34" r="24" fill="#fcd34d" />),
  high: ground(
    "#fef3c7",
    "#d6b25e",
    scatter(30).map(({ x, turn }, i) => <ellipse key={i} cx={x} cy={(i % 3) * 7} rx="20" ry="10" fill={i % 2 ? "#4d9a35" : "#66ad4a"} transform={`rotate(${turn / 6 - 15} ${x} 8)`} />),
  ),
  low: ground(
    "#e0f2fe",
    "#8bbf5a",
    scatter(60).map(({ x, y }, i) => <ellipse key={i} cx={x} cy={y} rx="15" ry="8" fill={i % 2 ? "#a7d58a" : "#bfe3a6"} />),
  ),
  nuts: ground(
    "#fef9e7",
    "#d9bd84",
    scatter(22).map(({ x, y }, i) => <ellipse key={i} cx={x} cy={y} rx="9" ry="7" fill="#c9a26b" stroke="#8a6233" strokeWidth="2" />),
  ),
  soft: ground(
    "#fef9e7",
    "#d9bd84",
    scatter(70).map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r="2.4" fill="#a98a4f" />),
  ),
};
