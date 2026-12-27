// Food chains and food webs. A chain: put living things in a row, let the sun shine, and see how far the food gets. A web: take something
// out of a place, or put it back, and see what the next years bring.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { canFeed, chainNow, type FeedProps, type FeedWork, foodsOf, isPlant, levelOf, LIVES, placesOf, webNow, type WebNow } from "../../core/making/feeding";
import { THINGS } from "../../core/making/things";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { useSayTile } from "../CardFace";
import { ThingPic } from "../things-pics";
import { defineWidget } from "../types";

const MOST = 40;

export const widget = defineWidget("food-web", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<FeedWork>(spec.start);
  const say = useSayTile();
  const { did } = work;
  const change = (next: string[]) => {
    setWork({ did: next });
    onWork?.({ did: next });
    return next;
  };
  const can = (d: string) => did.length < MOST && canFeed(spec, work, d);
  const act = (d: string) => {
    if (!can(d)) return;
    const next = { did: change([...did, d]) };
    if (d === "sun" || d === "year") say((spec.game === "chain" ? chainNow : webNow)(spec, next).note);
  };
  const Play = spec.game === "chain" ? Chain : Web;
  return (
    <div className="widget-choice fw" data-game={spec.game}>
      {spec.show && <VisualView visual={spec.show} />}
      <Play spec={spec} work={work} act={act} can={can} />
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

interface PlayProps {
  spec: FeedProps;
  work: FeedWork;
  act: (did: string) => void;
  can: (did: string) => boolean;
}

function Chain({ spec, work, act, can }: PlayProps) {
  const { row, arrows, fed, note } = chainNow(spec, work);
  const say = useSayTile();
  const free = row.indexOf(undefined);
  const loose = spec.lives.filter((x) => !row.includes(x));
  return (
    <>
      <div className="fw-chain" data-shine={fed ? true : undefined}>
        <img className="fw-sun" src={iconUrl("sun")} alt="" />
        <ol data-long={placesOf(spec) > 3 || undefined}>
          {row.map((id, i) => {
            const turn = fed && id ? fed.indexOf(id) : -1;
            return (
              <li key={i}>
                <button
                  type="button"
                  className="fw-place"
                  data-place={i}
                  data-fed={fed && id ? turn >= 0 : undefined}
                  style={{ ["--turn" as string]: Math.max(0, turn) }}
                  aria-label={id ? `${THINGS[id].name}${fed ? (turn >= 0 ? ", fed" : ", hungry") : ""}${spec.fixed ? "" : ", take it out"}` : `place ${i + 1}, empty`}
                  disabled={!id || !can(`${i}:`)}
                  onClick={() => act(`${i}:`)}
                >
                  {id && <ThingPic id={id} />}
                  <span>{id ? THINGS[id].name : "?"}</span>
                  {fed && id && <i className="fw-food" aria-hidden>{turn >= 0 ? [0, 1, 2, 3].map((k) => <b key={k} data-on={k < 4 - turn || undefined} />) : "hungry"}</i>}
                </button>
                {i < row.length - 1 && (
                  <button type="button" className="fw-arrow" data-flip={i} data-way={arrows[i]} disabled={!spec.turn} aria-label={`arrow ${i + 1}, points ${arrows[i]}${spec.turn ? ", turn it round" : ""}`} onClick={() => act(`flip:${i}`)}>
                    <svg viewBox="0 0 40 30" aria-hidden>
                      <path d="M3 11 H22 V3 L37 15 L22 27 V19 H3Z" />
                    </svg>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <p className="fw-note" aria-live="polite" data-hint={note ? undefined : true}>
        {note || (free >= 0 && !spec.fixed ? "Tap what comes next." : spec.turn ? "Tap an arrow to turn it round. Then let the sun shine." : "Now let the sun shine.")}
      </p>
      <div className="fw-tools" role="group" aria-label="things to do">
        {!spec.fixed &&
          loose.map((id) => (
            <button
              key={id}
              type="button"
              className="fw-loose"
              data-life={id}
              disabled={free < 0}
              onClick={() => {
                say(THINGS[id].name);
                act(`${free}:${id}`);
              }}
            >
              <ThingPic id={id} />
              <span>{THINGS[id].name}</span>
            </button>
          ))}
        <button type="button" className="fw-go" data-do="sun" disabled={!can("sun") || !!fed} onClick={() => act("sun")}>
          ☀️ Let the sun shine
        </button>
      </div>
    </>
  );
}

const [WIDE, ROW, BOX, TALL] = [360, 78, 84, 58];
function Web({ spec, work, act, can }: PlayProps) {
  const now = webNow(spec, work);
  const { lives } = spec;
  const rows: string[][] = [];
  for (const id of lives) (rows[levelOf(id, lives)] ??= []).push(id);
  const high = rows.length * ROW - (ROW - TALL) + 6;
  const spot = Object.fromEntries(rows.flatMap((ids, k) => ids.map((id, i) => [id, { x: (WIDE / (ids.length + 1)) * (i + 1), y: high - 3 - TALL / 2 - k * ROW }])));
  const may = spec.may ?? lives;
  return (
    <>
      <svg className="fw-web" data-dry={now.dry || undefined} viewBox={`0 0 ${WIDE} ${high}`} role="img" aria-label={lives.map((id) => `${now.counts.at(-1)![id]} ${LIVES[id].many}`).join(", ")}>
        <defs>
          <marker id="fw-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10Z" fill="#334155" />
          </marker>
        </defs>
        {lives.flatMap((id) => [...foodsOf(id, lives), ...(isPlant(id) ? (LIVES[id].from ?? []).filter((x) => lives.includes(x)) : [])].map((food) => <Arrow key={`${food} ${id}`} from={spot[food]} to={spot[id]} off={!now.counts.at(-1)![food] || !now.counts.at(-1)![id]} helps={isPlant(id)} />))}
        {lives.map((id) => (
          <Herd key={id} id={id} at={spot[id]} now={now} onClick={may.includes(id) ? () => act(`${now.counts.at(-1)![id] ? "-" : "+"}${id}`) : undefined} />
        ))}
      </svg>
      <p className="fw-note" aria-live="polite" data-hint={now.note ? undefined : true}>
        <b>{now.years ? `Year ${now.years}` : "Now"}</b> {now.note || (now.years ? "What will happen next?" : "An arrow points to the one that gets the food.")}
      </p>
      <div className="fw-tools" role="group" aria-label="things to do">
        {may.map((id) => {
          const out = !now.counts.at(-1)![id];
          return (
            <button key={id} type="button" data-life={id} data-out={out || undefined} disabled={!can(`${out ? "+" : "-"}${id}`)} onClick={() => act(`${out ? "+" : "-"}${id}`)}>
              {out ? "Put back" : "Take out"} the {LIVES[id].many}
            </button>
          );
        })}
        {spec.drought && (
          <button type="button" data-do="weather" onClick={() => act(now.dry ? "rain" : "dry")}>
            {now.dry ? "🌧 Let it rain" : "☀️ Stop the rain"}
          </button>
        )}
        <button type="button" className="fw-go" data-do="year" disabled={!can("year")} onClick={() => act("year")}>
          ⏳ Let a year go by
        </button>
      </div>
    </>
  );
}

interface Spot {
  x: number;
  y: number;
}
function Arrow({ from, to, off, helps }: { from: Spot; to: Spot; off: boolean; helps: boolean }) {
  // from the top of one to the bottom of the other; beside each other, from side to side
  const up = from.y - to.y;
  const [y1, y2] = up > 0 ? [from.y - TALL / 2 - 1, to.y + TALL / 2 + 5] : [from.y, to.y];
  const lean = (to.x - from.x) * 0.22;
  const [x1, x2] = up > 0 ? [from.x + lean, to.x - lean] : [from.x + Math.sign(to.x - from.x) * (BOX / 2), to.x - Math.sign(to.x - from.x) * (BOX / 2 + 5)];
  return <path className="fw-link" d={`M${x1} ${y1} L${x2} ${y2}`} data-off={off || undefined} strokeDasharray={helps ? "3 4" : undefined} markerEnd="url(#fw-head)" />;
}

function Herd({ id, at, now, onClick }: { id: string; at: Spot; now: WebNow; onClick?: () => void }) {
  const [was, n] = [now.counts.at(-2)?.[id], now.counts.at(-1)![id]];
  const size = 18;
  const across = n > 4 ? 4 : n;
  return (
    <g className="fw-herd" data-herd={id} data-none={n === 0 || undefined} onClick={onClick} style={onClick && { cursor: "pointer" }}>
      <rect x={at.x - BOX / 2} y={at.y - TALL / 2} width={BOX} height={TALL} rx="10" />
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} x={at.x - ((n > 4 && i > 3 ? n - 4 : across) * size) / 2 + (i % 4) * size} y={at.y - TALL / 2 + (n > 4 ? 3 + Math.floor(i / 4) * size : 9)} width={size} height={size} viewBox="0 0 100 100">
          <Pic id={id} />
        </svg>
      ))}
      {n === 0 && (
        <text x={at.x} y={at.y - 2} className="fw-gone">
          none
        </text>
      )}
      <text x={at.x} y={at.y + TALL / 2 - 5}>
        {LIVES[id].many}
      </text>
      {was !== undefined && was !== n && (
        <path className="fw-trend" data-up={n > was || undefined} d={n > was ? "M-7 5 L0 -7 L7 5Z" : "M-7 -5 L0 7 L7 -5Z"} transform={`translate(${at.x + BOX / 2 - 3} ${at.y - TALL / 2 + 4})`} />
      )}
    </g>
  );
}
function Pic({ id }: { id: string }) {
  const { icon } = THINGS[id];
  return icon ? <image href={iconUrl(icon)} width="100" height="100" /> : <ThingPic id={id} />;
}
