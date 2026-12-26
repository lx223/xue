// A lucky dip: fill a bag (or paint a spinner), then try it again and again, and watch what comes up.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { change, type ChanceWork, type Colour, COLOURS, LIKELY, likely, MOST, sum, tryIt } from "../../core/making/chance";
import { makeRng } from "../../core/util/rng";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

export const widget = defineWidget("lucky-dip", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<ChanceWork>(spec.start);
  const [last, setLast] = useState<Colour>();
  const [turn, setTurn] = useState(0); // how far the arrow has turned, in degrees
  const [rng] = useState(() => makeRng(Date.now()));
  const all = sum(work.in);
  const tried = sum(work.got);
  const spinner = spec.look === "spinner";
  const balls = COLOURS.flatMap((c) => Array.from({ length: work.in[c] ?? 0 }, () => c));
  const put = (next: ChanceWork) => (setWork(next), onWork?.(next));
  const alter = (c: Colour, by: 1 | -1) => (setLast(undefined), put(change(work, c, by)));
  const go = (times: number) => {
    const { work: next, last: came } = tryIt(work, times, rng);
    setLast(came);
    // The arrow goes round twice and stops somewhere in one of the parts of that colour.
    const at = ((balls.indexOf(came) + rng.next() * (work.in[came] ?? 1) * 0.9 + 0.05) / all) * 360;
    setTurn(Math.ceil(turn / 360) * 360 + 720 + at);
    put(next);
  };
  const most = Math.max(...spec.colours.map((c) => work.got?.[c] ?? 0), 1);
  const word = spec.line && likely(work, spec.line);

  return (
    <div className="widget-choice ld">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="ld-pot">
        {spinner ? <Spinner parts={balls} turn={turn} /> : <Bag balls={balls} />}
        {last && !spinner && <Ball key={tried} colour={last} className="ld-out" />}
        <p className="ld-came" aria-live="polite">{all ? last && `${cap(last)}!` : "It's empty!"}</p>
      </div>
      <div className="ld-rows">
        {spec.colours.map((c) => {
          const [n, got] = [work.in[c] ?? 0, work.got?.[c] ?? 0];
          return (
            <div key={c} className="ld-row" role="group" aria-label={c}>
              <Ball colour={c} />
              {!spec.fixed && <Button className="btn btn-soft" aria-label={`take out a ${c}`} disabled={!n} onClick={() => alter(c, -1)}>−</Button>}
              <b aria-label={`${n} ${c} in the ${spinner ? "spinner" : "bag"}`}>{n}</b>
              {!spec.fixed && <Button className="btn btn-soft" aria-label={`put in a ${c}`} disabled={all >= MOST} onClick={() => alter(c, 1)}>+</Button>}
              {spec.tries && (
                <span className="ld-got" role="img" aria-label={`${c} came up ${got} times`}>
                  <i style={{ width: `calc((100% - 86px) * ${got / most})` }} data-colour={c} />
                  {tried > 0 && <em>{got === 1 ? "once" : `${got} times`}</em>}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {spec.line && (
        <div className="ld-line" role="img" aria-label={word ? `${spec.line} is ${word}` : `${spec.line}: nothing to pick yet`}>
          <div>{all > 0 && <Ball colour={spec.line} style={{ left: `${((work.in[spec.line] ?? 0) / all) * 100}%` }} />}</div>
          <p>
            {LIKELY.map((w) => <span key={w} data-on={w === word || undefined}>{w === "an even chance" ? "even" : w}</span>)}
          </p>
        </div>
      )}
      {spec.fraction && all > 0 && (
        <p className="ld-says" aria-live="polite">
          <span>{`${cap(spec.fraction)}: ${work.in[spec.fraction] ?? 0} out of ${all}`}</span>
        </p>
      )}
      <div className="w-check">
        {spec.tries?.map((n) => (
          <Button key={n} className="btn btn-soft ld-try" disabled={!all || tried + n > 5000} onClick={() => go(n)}>
            {`${spinner ? "Spin" : "Dip"} ${n === 1 ? "once" : spec.tries!.includes(100) ? n : `${n} times`}`}
          </Button>
        ))}
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** Each colour has its letter on it too, for children who can't tell the colours apart. */
const Ball = ({ colour, ...rest }: { colour: Colour; className?: string; style?: React.CSSProperties }) => (
  <span aria-hidden="true" {...rest} className={`ld-ball ${rest.className ?? ""}`} data-colour={colour}>{colour[0].toUpperCase()}</span>
);

function Bag({ balls }: { balls: Colour[] }) {
  const rows = [balls.slice(0, 4), balls.slice(4, 7), balls.slice(7, 10)]; // fullest at the bottom
  return (
    <svg className="ld-bag" viewBox="0 0 100 78" role="img" aria-label={`a bag with ${balls.length} balls`}>
      <path d="M26 12 Q50 20 74 12 L80 20 Q104 74 78 75 L22 75 Q-4 74 20 20Z" />
      <path className="ld-tie" d="M24 13 Q50 22 76 13" />
      {rows.flatMap((row, r) => row.map((c, i) => <Dot key={`${r}${i}`} colour={c} x={50 + (i - (row.length - 1) / 2) * 16.5} y={65 - r * 16} />))}
    </svg>
  );
}
const Dot = ({ colour, x, y }: { colour: Colour; x: number; y: number }) => (
  <g className="ld-dot" data-colour={colour}>
    <circle cx={x} cy={y} r={7.6} />
    <text x={x} y={y + 2.8}>{colour[0].toUpperCase()}</text>
  </g>
);

function Spinner({ parts, turn }: { parts: Colour[]; turn: number }) {
  const n = parts.length;
  const on = (i: number, r: number) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)] as const;
  };
  return (
    <svg className="ld-spinner" viewBox="0 0 100 100" role="img" aria-label={`a spinner with ${n} equal parts`}>
      <circle className="ld-rim" cx={50} cy={50} r={46} />
      {parts.map((c, i) => {
        const [x, y] = on(i + 0.5, 34);
        return (
          <g key={i} className="ld-dot" data-colour={c}>
            {n === 1 ? <circle cx={50} cy={50} r={46} /> : <path d={`M50 50 L${on(i, 46).join(" ")} A46 46 0 0 1 ${on(i + 1, 46).join(" ")}Z`} />}
            <text x={x} y={y + 2.8}>{c[0].toUpperCase()}</text>
          </g>
        );
      })}
      <g className="ld-arrow" style={{ transform: `rotate(${turn}deg)` }}>
        <path d="M50 14 L56 28 L52 27 L52 56 L48 56 L48 27 L44 28Z" />
        <circle cx={50} cy={50} r={4.5} />
      </g>
    </svg>
  );
}
