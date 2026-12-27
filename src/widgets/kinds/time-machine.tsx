// The time machine: go on or back with the lever or the buttons, look out of the window, and stop where Pip asks.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { A_DAY, type ClockPart, DAYS, digits, go, MONTHS, momentAt, SEASONS, seasonOf, type TimeProps, type TimeWork, timeNow, TRIPS } from "../../core/making/time-travel";
import { speak } from "../../ui/speech";
import { CLOCK_SIZE, ClockSVG } from "../../visuals/clock";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { ClueSign } from "../parts";
import { defineWidget } from "../types";

const INK = { stroke: "#1e293b", strokeWidth: 3, strokeLinejoin: "round" } as const;
/** The colour of the sky through the day, by the minute. */
const SKY: [at: number, rgb: [number, number, number]][] = [
  [0, [30, 41, 89]],
  [330, [30, 41, 89]],
  [420, [253, 200, 150]],
  [455, [254, 240, 214]],
  [510, [186, 230, 253]],
  [1050, [186, 230, 253]],
  [1085, [254, 226, 190]],
  [1145, [251, 160, 116]],
  [1185, [120, 90, 150]],
  [1230, [30, 41, 89]],
  [A_DAY, [30, 41, 89]],
];
function skyAt(at: number): string {
  const i = SKY.findIndex(([from]) => from > at);
  const [[a, from], [b, to]] = [SKY[i - 1], SKY[i]];
  return `rgb(${from.map((v, k) => Math.round(v + ((to[k] - v) * (at - a)) / (b - a))).join(" ")})`;
}
const isDark = (at: number) => at < 390 || at >= 1200;
const STARS = [[40, 30], [84, 58], [140, 24], [196, 50], [250, 28], [290, 66], [22, 82]];
const RISES = 360;
const SETS = 1200;

function Day({ at }: { at: number }) {
  const way = (at - RISES) / (SETS - RISES);
  return (
    <>
      <rect width={320} height={190} fill={skyAt(at)} />
      {isDark(at) && STARS.map(([x, y]) => <circle key={x} cx={x} cy={y} r={2.5} fill="#fef9c3" />)}
      {way >= 0 && way < 1 && <circle cx={20 + way * 280} cy={125 - Math.sin(way * Math.PI) * 98} r={17} fill="#fde047" stroke="#f59e0b" strokeWidth={3} />}
      {isDark(at) && <path d="M262 26 a22 22 0 1 0 22 32 a18 18 0 0 1 -22 -32Z" fill="#fef9c3" />}
      <path d="M0 150 Q80 128 160 146 T320 140 V190 H0Z" fill={isDark(at) ? "#166534" : "#86efac"} />
      <path d="M34 156 V112 L68 86 L102 112 V156Z" fill="#fecaca" {...INK} />
      <rect x={58} y={118} width={20} height={18} fill={isDark(at) || at >= 1050 ? "#fde047" : "#e0f2fe"} {...INK} strokeWidth={2} />
    </>
  );
}
/** The apple tree in each season. */
function Tree({ season }: { season: number }) {
  const leaves = [[64, 78], [104, 56], [146, 80], [84, 104], [126, 106], [104, 84]];
  return (
    <>
      <rect width={320} height={190} fill={["#dbeafe", "#bae6fd", "#ffedd5", "#cbd5e1"][season]} />
      {season === 1 && <circle cx={284} cy={34} r={20} fill="#fde047" stroke="#f59e0b" strokeWidth={3} />}
      <path d="M0 156 Q160 138 320 156 V190 H0Z" fill={["#a3e635", "#4ade80", "#d9a066", "#f8fafc"][season]} />
      <path d="M96 166 V120 L66 86 M96 128 L104 60 M112 166 V126 L144 88 M104 140 V166 M84 107 L88 78 M126 112 L124 74" fill="none" stroke="#78350f" strokeWidth={9} strokeLinecap="round" />
      {season < 3 && leaves.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={25} fill={["#bbf7d0", "#22c55e", "#fb923c"][season]} />)}
      {season === 0 && leaves.flatMap(([x, y]) => [<circle key={`a${x}${y}`} cx={x - 9} cy={y - 6} r={6} fill="#f9a8d4" />, <circle key={`b${x}${y}`} cx={x + 10} cy={y + 7} r={6} fill="#fbcfe8" />])}
      {season === 1 && leaves.map(([x, y]) => <circle key={`c${x}${y}`} cx={x + 5} cy={y + 5} r={4.5} fill="#bef264" />)}
      {season === 2 && [...leaves.map(([x, y]) => <circle key={`d${x}${y}`} cx={x - 4} cy={y + 5} r={6} fill="#dc2626" />), ...[[46, 150], [160, 144], [182, 160], [70, 170], [140, 172]].map(([x, y]) => <ellipse key={`e${x}`} cx={x} cy={y} rx={8} ry={4} fill="#ea580c" />)]}
      {season === 3 && [[30, 30], [180, 24], [212, 70], [250, 36], [292, 88], [40, 110], [172, 116]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={5} fill="#fff" />)}
    </>
  );
}
function Out({ spec, at }: { spec: TimeProps; at: number }) {
  const { icon } = momentAt(spec, at);
  return (
    <>
      {spec.trip === "day" ? <Day at={at} /> : spec.trip === "week" ? <Day at={720} /> : <Tree season={spec.trip === "year" ? seasonOf(at) : at} />}
      <circle cx={232} cy={110} r={46} fill="#fff" fillOpacity={0.85} />
      <image href={iconUrl(icon)} x={196} y={74} width={72} height={72} />
    </>
  );
}
function Clock({ part, at }: { part: ClockPart; at: number }) {
  if (part !== "face") return <b className="tm-digits">{digits(at, part)}</b>;
  return (
    <svg className="tm-face" viewBox={`0 0 ${CLOCK_SIZE} ${CLOCK_SIZE}`} aria-hidden>
      <ClockSVG h={Math.floor(at / 60)} m={at % 60} width={CLOCK_SIZE} height={CLOCK_SIZE} />
    </svg>
  );
}
const MARKS = { day: ["🌙", "6", "12", "6", "🌙"], week: DAYS.map((d) => d.name.slice(0, 3)), year: MONTHS.map((x) => x.name[0]), seasons: SEASONS.map((x) => x.name) };

export const widget = defineWidget("time-machine", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<TimeWork>(spec.start);
  const { trip, step = 1, clocks = [], foggy, stops } = spec;
  const change = (next: TimeWork) => {
    setWork(next);
    onWork?.(next);
  };
  const now = timeNow(spec, work);
  const all = now.turn >= stops.length;
  const { at } = work;
  const moment = momentAt(spec, at);
  // on a foggy trip only the places where the machine stood still have a name
  const fog = foggy && !all && at !== (now.last ?? spec.start.at);
  const move = (by: number) => change({ ...work, at: go(trip, at, by) });
  const stop = () => {
    const next = { at, did: [...work.did, at] };
    change(next);
    const after = timeNow(spec, next);
    if (after.turn < stops.length) void speak(after.ok ? `${after.note} ${stops[after.turn].say}` : after.note);
  };
  const steps = trip === "day" && step < 60 ? [60, step] : [step];
  const called = (by: number) => (trip === "day" ? (by === 60 ? "1 hour" : `${by} min`) : "");
  const here = now.last === at ? now.note : "";
  return (
    <div className="widget-choice tm" data-trip={trip}>
      {spec.show && <VisualView visual={spec.show} />}
      <ClueSign say={stops[Math.min(now.turn, stops.length - 1)].say} many={stops.length > 1} done={all} />
      <div className="tm-window">
        <svg viewBox="0 0 320 190" role="img" aria-label={fog ? moment.news : `${moment.name}. ${moment.news}`}>
          <Out spec={spec} at={at} />
        </svg>
        {clocks.length > 0 ? (
          <div className="tm-clocks">
            {clocks.map((part) => (
              <Clock key={part} part={part} at={at} />
            ))}
          </div>
        ) : (
          <b className="tm-sign">{fog ? "?" : moment.name}</b>
        )}
      </div>
      <p className="tm-note" aria-live="polite" data-ok={(here && now.ok) || undefined}>
        {here || "Go there, then stop."}
      </p>
      <div className="tm-tools">
        <input
          type="range" className="tm-lever" aria-label="the lever" aria-valuetext={fog ? "?" : moment.name} min={trip === "day" ? spec.start.at % step : 0} max={TRIPS[trip] - 1} step={step} value={at} disabled={all}
          onChange={(e) => change({ ...work, at: Number(e.target.value) })}
        />
        <div className="tm-marks" aria-hidden>
          {MARKS[trip].map((x, i) => (
            <span key={i}>{foggy ? "•" : x}</span>
          ))}
        </div>
        <div className="tm-steps" data-four={steps.length > 1 || undefined}>
          {steps.map((by) => (
            <Button key={`b${by}`} className="btn btn-soft" aria-label={`${called(by)} back`.trim()} disabled={all} onClick={() => move(-by)}>
              <span aria-hidden>◀</span> {called(by) || "Back"}
            </Button>
          ))}
          {[...steps].reverse().map((by) => (
            <Button key={`f${by}`} className="btn btn-soft" aria-label={`${called(by)} on`.trim()} disabled={all} onClick={() => move(by)}>
              {called(by) || "On"} <span aria-hidden>▶</span>
            </Button>
          ))}
        </div>
      </div>
      <div className="w-check">
        <Button className="btn tm-stop" disabled={all} onClick={stop}>
          Stop here!
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
      {stops.length > 1 && (
        <p className="tm-turns" aria-label={`${now.turn} of ${stops.length} done`}>
          {stops.map((_, i) => (
            <i key={i} data-done={i < now.turn || undefined} />
          ))}
        </p>
      )}
    </div>
  );
});
