// Side by side: make two things fair to compare, then say which is more. Slide ribbons and towers until they start together,
// tap to join two rows one to one, pour a full jug into the other, cut and colour bars, or move numbers until their places
// line up and look for the first place where they differ, tap coins to count two purses, or hop two sums along a line.
import { Button } from "@ui-sdk/react/button";
import { type PointerEvent, type ReactNode, useRef, useState } from "react";
import { type Bar, barIs, barsFor, columnsOf, type CompareProps, type CompareWork, countedSoFar, digitAt, fits, isFair, levels, type Look, namesOf, onSpot, type Pair, type Pick, readFraction, sizes, SPACE } from "../../core/making/comparing";
import { type Hop, hopsOf, SIGNS } from "../../core/making/hops";
import { speak } from "../../ui/speech";
import { MoneySVG, moneyLabel } from "../../visuals/coins";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { playNote } from "../studio-sounds";
import { defineWidget } from "../types";

type Of<K extends Look["kind"]> = Look & { kind: K };
interface Part<K extends Look["kind"]> {
  look: Of<K>;
  names: Pair<string>;
  work: CompareWork;
  /** They can be compared now. */
  fair: boolean;
  change: (next: Partial<CompareWork>) => void;
}
const BOTH = [0, 1] as const;
const swap = <T,>(p: Pair<T>, i: 0 | 1, x: T): Pair<T> => (i ? [p[0], x] : [x, p[1]]);

export const widget = defineWidget("side-by-side", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<CompareWork>(spec.start);
  const names = namesOf(spec);
  const fair = isFair(spec, work);
  const change = (next: Partial<CompareWork>) => {
    const now = { ...work, ...next };
    setWork(now);
    onWork?.(now);
  };
  const props = { names, work, fair, change };
  const { look } = spec;
  return (
    <div className="widget-choice sb" data-kind={look.kind}>
      {spec.show && <VisualView visual={spec.show} />}
      {look.kind === "lengths" && <Lengths look={look} {...props} />}
      {look.kind === "line" && <NumberLine look={look} {...props} />}
      {look.kind === "rows" && <Rows look={look} {...props} />}
      {look.kind === "jugs" && <Jugs look={look} {...props} />}
      {look.kind === "bars" && <Bars look={look} {...props} />}
      {look.kind === "places" && <Places look={look} {...props} />}
      {look.kind === "hops" && <Hops look={look} {...props} />}
      {look.kind === "coins" && <Coins look={look} {...props} />}
      {spec.goals.some((g) => g.pick) && <Picks spec={spec} names={names} pick={work.pick} onPick={(pick) => change({ pick })} />}
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** 1050000 as 1,050,000. */
const commas = (name: string) => (/^\d{4,}$/.test(name) ? Number(name).toLocaleString("en-GB") : name);

function Picks({ spec, names, pick, onPick }: { spec: CompareProps; names: Pair<string>; pick?: Pick; onPick: (p: Pick) => void }) {
  const { words, ask } = spec;
  const all: [Pick, string][] = words ? words.map((w, i) => [(["a", "b", "same"] as const)[i], w]) : [["a", ">"], ["same", "="], ["b", "<"]];
  const sign = all.find(([p]) => p === pick)?.[1];
  const SAY: Record<string, string> = { ">": "is greater than", "=": "is equal to", "<": "is less than" };
  return (
    <div className="sb-picks">
      {ask && <p>{ask}</p>}
      {!words && (
        <p className="sb-says" aria-live="polite">
          <span>{commas(names[0])}</span> <b>{sign ?? "?"}</b> <span>{commas(names[1])}</span>
        </p>
      )}
      <div role="group" aria-label={ask ?? "which is it?"}>
        {all.map(([p, label]) => (
          <Button
            key={p}
            className="btn btn-soft"
            data-sign={!words || undefined}
            aria-pressed={pick === p}
            aria-label={words ? undefined : SAY[label]}
            onClick={() => {
              onPick(p);
              if (words) void speak(label);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

const TONE: Pair<string> = ["#0369a1", "#c2410c"];
const PALE: Pair<string> = ["#7dd3fc", "#fdba74"];

/** Follows a finger that pulls something along. `unit`: how much of the drawing's width one step is. `onPull` gets where it is now, in steps. */
function usePull(onStart: (i: 0 | 1) => number, onPull: (i: 0 | 1, to: number) => void, axis: "x" | "y", unit: number) {
  const held = useRef<{ i: 0 | 1; from: number; was: number; px: number }>(undefined);
  return (i: 0 | 1) => ({
    onPointerDown: (e: PointerEvent<SVGGElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      held.current = { i, from: axis === "x" ? e.clientX : -e.clientY, was: onStart(i), px: e.currentTarget.ownerSVGElement!.getBoundingClientRect().width * unit };
    },
    onPointerMove: (e: PointerEvent<Element>) => {
      const h = held.current;
      if (h?.i === i) onPull(i, h.was + ((axis === "x" ? e.clientX : -e.clientY) - h.from) / h.px);
    },
    onPointerUp: () => (held.current = undefined),
    onPointerCancel: () => (held.current = undefined),
  });
}

function Lengths({ look, names, work, fair, change }: Part<"lengths">) {
  const at = work.at!;
  const { long, up, cubes } = look;
  const space = Math.min(SPACE, Math.max(...BOTH.map((i) => long[i] + at[i]), Math.max(...long) + 3));
  const [size] = useState(space); // it stays the same size while they are moved
  const move = (i: 0 | 1, to: number) => {
    const next = Math.max(0, Math.min(size - long[i], Math.round(to)));
    if (next !== at[i]) change({ at: swap(at, i, next) });
  };
  const short = Math.min(...long);
  const [W, H] = up ? [250, 264] : [420, 132];
  const u = (up ? H - 24 : W - 20) / size;
  const pull = usePull((i) => at[i], move, up ? "y" : "x", u / W);
  const blocks = (i: 0 | 1) => Array.from({ length: Math.ceil(long[i]) }, (_, n) => n);
  return (
    <div className="sb-move" data-up={up || undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={names.map((n, i) => `${n} starts at ${at[i]}`).join(", ")}>
        {up ? <path d={`M6 ${H - 12} H${W - 6}`} stroke="#334155" strokeWidth={5} strokeLinecap="round" /> : <path d={`M10 4 V${H - 4}`} stroke="#334155" strokeWidth={4} strokeLinecap="round" />}
        {BOTH.map((i) => {
          const box = up ? { x: 40 + i * 104, y: H - 12 - (at[i] + long[i]) * u, width: 66, height: long[i] * u } : { x: 10 + at[i] * u, y: 14 + i * 58, width: long[i] * u, height: 46 };
          return (
            <g key={names[i]}>
              {up && at[i] > 0 && <rect x={28 + i * 104} y={H - 12 - at[i] * u} width={90} height={at[i] * u} fill="#d6b88a" stroke="#7c5a2a" strokeWidth={2.5} />}
              <Pulled {...pull(i)} axis={up ? "y" : "x"}>
                <rect {...box} rx={cubes || up ? 4 : 12} fill={PALE[i]} stroke={TONE[i]} strokeWidth={3} />
                {(cubes || up) && blocks(i).slice(1).map((n) => (up ? <path key={n} d={`M${box.x} ${box.y + box.height - n * u} h${box.width}`} stroke={TONE[i]} strokeWidth={2} /> : <path key={n} d={`M${box.x + n * u} ${box.y} v${box.height}`} stroke={TONE[i]} strokeWidth={2} />))}
                <text x={box.x + box.width / 2} y={box.y + (up ? 24 : box.height / 2 + 7)} textAnchor="middle" fontSize={20} fontWeight={900} fill="#1c1917" stroke={PALE[i]} strokeWidth={cubes || up ? 5 : 0} paintOrder="stroke">{names[i]}</text>
              </Pulled>
            </g>
          );
        })}
        {fair && (up
          ? <path d={`M20 ${H - 12 - (at[0] + short) * u} H${W - 20}`} stroke="#be123c" strokeWidth={3} strokeDasharray="7 6" />
          : <path d={`M${10 + (at[0] + short) * u} 4 V${H - 4}`} stroke="#be123c" strokeWidth={3} strokeDasharray="7 6" />)}
      </svg>
      <Nudges names={names} up={up} can={(i, way) => (way < 0 ? at[i] > 0 : at[i] + long[i] < size)} go={(i, way) => move(i, at[i] + way)} />
    </div>
  );
}
const Pulled = ({ children, axis, ...on }: { children: ReactNode; axis: "x" | "y" } & ReturnType<ReturnType<typeof usePull>>) => (
  <g className="sb-pull" style={{ touchAction: axis === "x" ? "pan-y" : "none" }} {...on}>{children}</g>
);

function NumberLine({ look, names, work, change }: Part<"line">) {
  const at = work.at!;
  const { min, max, every, mark = every, snap } = look;
  const [W, L] = [440, 26];
  const u = (W - 2 * L) / (max - min);
  const x = (n: number) => L + (n - min) * u;
  const tidy = (n: number) => Math.round(n * 1000) / 1000;
  const move = (i: 0 | 1, to: number) => {
    const next = Math.max(min, Math.min(max, tidy(min + Math.round((to - min) / snap) * snap)));
    if (next !== at[i]) change({ at: swap(at, i, next) });
  };
  const pull = usePull((i) => at[i], move, "x", u / W);
  const ticks = (step: number) => Array.from({ length: Math.floor((max - min) / step + 1e-6) + 1 }, (_, n) => tidy(min + n * step));
  return (
    <div className="sb-move">
      <svg viewBox={`0 0 ${W} 156`} role="img" aria-label={names.map((n, i) => `the flag for ${n} is at ${at[i]}`).join(", ")}>
        <path d={`M8 78 H${W - 8}`} stroke="#334155" strokeWidth={4} strokeLinecap="round" />
        {ticks(mark).map((n) => <path key={n} d={`M${x(n)} 71 V85`} stroke="#64748b" strokeWidth={2} />)}
        {ticks(every).map((n) => (
          <g key={n}>
            <path d={`M${x(n)} 67 V89`} stroke="#334155" strokeWidth={3.5} />
            <text x={x(n)} y={106} textAnchor="middle" fontSize={16} fontWeight={800} fill="#1c1917">{n}</text>
          </g>
        ))}
        {BOTH.map((i) => {
          const right = onSpot(look, work, i);
          const wide = Math.max(40, names[i].length * 13 + 14);
          const left = Math.max(2, Math.min(W - 2 - wide, x(at[i]) - wide / 2));
          return (
            <Pulled key={i} {...pull(i)} axis="x">
              <rect x={left - 6} y={i ? 108 : 4} width={wide + 12} height={44} fill="transparent" />
              <path d={i ? `M${x(at[i])} 80 V122` : `M${x(at[i])} 76 V34`} stroke={TONE[i]} strokeWidth={4} />
              <circle cx={x(at[i])} cy={78} r={6.5} fill={TONE[i]} stroke="#fff" strokeWidth={2} />
              <rect x={left} y={i ? 118 : 6} width={wide} height={32} rx={8} fill={right ? "#bbf7d0" : PALE[i]} stroke={right ? "#15803d" : TONE[i]} strokeWidth={3} />
              <text x={left + wide / 2} y={i ? 141 : 29} textAnchor="middle" fontSize={20} fontWeight={900} fill="#1c1917">{names[i]}</text>
            </Pulled>
          );
        })}
      </svg>
      <Nudges names={names} can={(i, way) => (way < 0 ? at[i] > min : at[i] < max)} go={(i, way) => move(i, at[i] + way * snap)} />
    </div>
  );
}

/** Buttons that move each of the two a little: left and right, or up and down. */
function Nudges({ names, up, can, go }: { names: Pair<string>; up?: boolean; can: (i: 0 | 1, way: number) => boolean; go: (i: 0 | 1, way: number) => void }) {
  const ways: [string, string, number][] = up ? [["▲", "up", 1], ["▼", "down", -1]] : [["◀", "left", -1], ["▶", "right", 1]];
  return (
    <div className="sb-nudge">
      {BOTH.map((i) => (
        <div key={i} role="group" aria-label={`move ${names[i]}`}>
          {ways.map(([arrow, name, way]) => <Button key={name} className="btn btn-soft" aria-label={`${names[i]} ${name}`} disabled={!can(i, way)} onClick={() => go(i, way)}>{arrow}</Button>)}
        </div>
      ))}
    </div>
  );
}

function Rows({ look, names, work, fair, change }: Part<"rows">) {
  const pairs = work.pairs ?? 0;
  const { count, pictures, gap = [1, 1] } = look;
  const most = Math.min(...count);
  const wide = Math.max(...BOTH.map((i) => count[i] * gap[i]), Math.max(...count));
  // Joined things stand close together, one above the other. The others stay spread out as they were, after them.
  const x = (i: 0 | 1, n: number) => (n < pairs || fair ? n : Math.max(n, pairs + (n - pairs) * gap[i]));
  return (
    <div className="sb-rows" style={{ "--wide": wide } as React.CSSProperties}>
      {BOTH.map((i) => (
        <div key={i} className="sb-row" role="group" aria-label={`${count[i]} ${names[i]}`}>
          {Array.from({ length: count[i] }, (_, n) => (
            <Button
              key={n}
              className="sb-thing"
              style={{ left: `${(100 * x(i, n)) / wide}%` }}
              aria-label={n < pairs ? `${names[i]}, joined` : names[i]}
              data-over={(fair && n >= most) || undefined}
              disabled={n < pairs || fair}
              onClick={() => change({ pairs: pairs + 1 })}
            >
              <img src={iconUrl(pictures[i])} alt="" draggable={false} />
            </Button>
          ))}
        </div>
      ))}
      <div className="sb-joins" aria-hidden="true">
        {Array.from({ length: pairs }, (_, n) => <i key={n} style={{ left: `${(100 * (n + 0.5)) / wide}%` }} />)}
      </div>
      <p aria-live="polite">{fair ? (count[0] === count[1] ? "Every one has a partner." : `${Math.abs(count[0] - count[1])} left with no partner.`) : `Tap to join them, one to one. ${pairs} joined.`}</p>
    </div>
  );
}

function Jugs({ look, names, work, change }: Part<"jugs">) {
  const { size } = look;
  const { poured } = work;
  const inside = levels({ look }, poured);
  const u = 200 / Math.max(...size.map(([, h]) => h), Math.max(...size.map(([w]) => w)) * 1.1);
  const [from, to] = poured === "b" ? [1, 0] : [0, 1];
  const called = names.map((n) => (/^[A-Z][a-z]+$/.test(n) ? `the ${n.toLowerCase()}` : n)); // "Bucket", but not "Jug B"
  const big = (x: string) => x[0].toUpperCase() + x.slice(1);
  const said = !poured
    ? "Fill one, and pour it all into the other."
    : inside[from] > 0.001
      ? `${big(called[to])} is full, and there's still some left in ${called[from]}!`
      : inside[to] > 0.999
        ? `It fits exactly!`
        : `It's all in, and ${called[to]} isn't full yet!`;
  return (
    <div className="sb-jugs">
      <svg viewBox="0 0 420 246" role="img" aria-label={said}>
        <path d="M6 222 H414" stroke="#334155" strokeWidth={5} strokeLinecap="round" />
        {BOTH.map((i) => {
          const [w, h] = [size[i][0] * u, size[i][1] * u];
          const [left, top] = [(i ? 312 : 108) - w / 2, 219 - h];
          return (
            <g key={i}>
              <g className="sb-water" style={{ transform: `scaleY(${inside[i]})`, transformOrigin: `0 219px` }}><rect x={left} y={top + 6} width={w} height={h - 6} fill="#38bdf8" /></g>
              <path d={`M${left} ${top} V219 H${left + w} V${top}`} fill="none" stroke="#475569" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
              <text x={i ? 312 : 108} y={243} textAnchor="middle" fontSize={20} fontWeight={900} fill="#1c1917">{names[i]}</text>
            </g>
          );
        })}
      </svg>
      <p aria-live="polite">{said}</p>
      <div className="sb-pours">
        {(["a", "b"] as const).map((p, i) => (
          <Button key={p} className="btn btn-soft" aria-pressed={poured === p} onClick={() => change({ poured: p })}>{`Fill ${called[i]}, pour into ${called[1 - i]}`}</Button>
        ))}
      </div>
    </div>
  );
}

function Bars({ look, names, work, change }: Part<"bars">) {
  const bars: Pair<Bar> = work.bars ?? [{ cut: 1, on: 0 }, { cut: 1, on: 0 }];
  const most = Math.max(...look.make.map(barsFor));
  const W = 400;
  const one = W / most;
  const set = (i: 0 | 1, bar: Bar) => change({ bars: swap(bars, i, bar) });
  return (
    <div className="sb-bars" data-many={most > 1 || undefined}>
      {BOTH.map((i) => {
        const { cut, on } = bars[i];
        const wholes = barsFor(look.make[i]);
        const { d } = readFraction(look.make[i])!;
        return (
          <div key={i} className="sb-bar" role="group" aria-label={`the bar for ${names[i]}`} data-right={barIs(look, work, i) || undefined}>
            <b>{names[i]}</b>
            <div className="sb-strip">
              {Array.from({ length: wholes }, (_, w) => (
                <span key={w} style={{ width: `${(100 * one) / W}%` }}>
                  {Array.from({ length: cut }, (_, p) => {
                    const n = w * cut + p;
                    return <Button key={p} aria-label={`part ${n + 1}`} aria-pressed={n < on} style={{ backgroundColor: n < on ? PALE[i] : undefined }} onClick={() => set(i, { cut, on: on === n + 1 ? n : n + 1 })} />;
                  })}
                </span>
              ))}
            </div>
            <div className="sb-cuts" role="group" aria-label={`cut ${names[i]} into`}>
              ✂️
              {[...new Set([...look.cuts, d])].sort((a, b) => a - b).map((c) => (
                <Button key={c} className="btn btn-soft" aria-label={`cut ${names[i]} into ${c}`} aria-pressed={cut === c} onClick={() => set(i, { cut: c, on: 0 })}>{c}</Button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const PLACES: Record<number, [string, string]> = { 7: ["TM", "ten millions"], 6: ["M", "millions"], 5: ["HTh", "hundred thousands"], 4: ["TTh", "ten thousands"], 3: ["Th", "thousands"], 2: ["H", "hundreds"], 1: ["T", "tens"], 0: ["O", "ones"], [-1]: ["¹⁄₁₀", "tenths"], [-2]: ["¹⁄₁₀₀", "hundredths"], [-3]: ["¹⁄₁₀₀₀", "thousandths"] };
function Places({ look, names, work, change }: Part<"places">) {
  const at: Pair<number> = work.at ?? [0, 0];
  const cols = columnsOf(look.numbers);
  const [loose] = useState(at.some(Boolean)); // they have to be moved first
  const move = (i: 0 | 1, by: number) => change({ at: swap(at, i, at[i] + by) });
  return (
    <div className="sb-places" style={{ "--cols": cols.length } as React.CSSProperties}>
      {cols.map((c) => (
        <Button key={c} className="sb-place" aria-label={`look at the ${PLACES[c][1]}`} aria-pressed={work.col === c} onClick={() => change({ col: work.col === c ? undefined : c })}>{PLACES[c][0]}</Button>
      ))}
      {BOTH.map((i) => (
        <div key={i} className="sb-number" role="group" aria-label={`${names[i]}: ${cols.map((c) => digitAt(look.numbers[i], c + at[i]) && `${digitAt(look.numbers[i], c + at[i])} ${PLACES[c][1]}`).filter(Boolean).join(", ")}`}>
          {cols.map((c) => (
            <span key={c} data-look={work.col === c || undefined} style={{ color: TONE[i] }}>
              {digitAt(look.numbers[i], c + at[i])}
              {c + at[i] === 0 && look.numbers[i].includes(".") && <em>.</em>}
            </span>
          ))}
        </div>
      ))}
      {loose && <Nudges names={names} can={(i, way) => fits(look.numbers, i, at[i] + way)} go={(i, way) => move(i, way)} />}
      <p>{loose && at.some(Boolean) ? "Move them until the ones are in the O column." : "From the left, tap the first place where they are different."}</p>
    </div>
  );
}

/** Tap each coin to count it. It joins a bar that is as long as the money is worth, so 5 little coins can be shorter than one. */
function Coins({ look, names, work, fair, change }: Part<"coins">) {
  const counted: Pair<number[]> = work.counted ?? [[], []];
  const worth = sizes(look);
  const most = Math.max(...worth);
  const count = (i: 0 | 1, n: number) => {
    const next = [...counted[i], n];
    void speak(moneyLabel(countedSoFar(look.piles[i] as number[], next)));
    change({ counted: swap(counted, i, next) });
  };
  return (
    <div className="sb-coins">
      {BOTH.map((i) => {
        const pile = look.piles[i];
        const price = typeof pile === "number";
        const now = price ? pile : countedSoFar(pile, counted[i]);
        return (
          <div key={i} className="sb-purse" role="group" aria-label={names[i]}>
            <p>
              <b>{names[i]}</b> <span aria-live="polite">{moneyLabel(now)}</span>
            </p>
            {!price && (
              <div className="sb-money">
                {pile.map((c, n) => (
                  <Button key={n} disabled={counted[i].includes(n)} aria-label={`count ${moneyLabel(c)}`} onClick={() => count(i, n)}>
                    <MoneySVG value={c} size={c >= 500 ? 0.55 : 0.5} />
                  </Button>
                ))}
              </div>
            )}
            <div className="sb-worth" aria-hidden="true">
              {price ? <i style={{ width: `${(100 * pile) / most}%`, background: PALE[i], borderColor: TONE[i] }} /> : counted[i].map((n) => <i key={n} style={{ width: `${(100 * pile[n]) / most}%`, background: PALE[i], borderColor: TONE[i] }} />)}
              {fair && <u style={{ left: `${(100 * Math.min(...worth)) / most}%` }} />}
            </div>
          </div>
        );
      })}
      {!fair && <p className="sb-tip">Tap the coins to count them. Biggest first is easiest!</p>}
    </div>
  );
}

/** Two sums on one number line, one above it and one below. Each press is one hop. */
function Hops({ look, work, change }: Part<"hops">) {
  const { sums, signs, hide, from = 0 } = look;
  const { sign } = work;
  const done: Pair<number> = work.hops ?? [0, 0];
  const hops = sums.map((t) => hopsOf(t, sign));
  const reach = (sign || !signs ? [sign] : signs).flatMap((x) => sums.flatMap((t) => hopsOf(t, x)?.map((h) => h.to) ?? []));
  const to = look.to ?? Math.max(...reach);
  const [W, L, MID] = [440, 32, 88];
  const x = (n: number) => L + (Math.max(0, Math.min(1, (n - from) / (to - from || 1)))) * (W - 2 * L);
  const step = tickStep(to - from);
  const ticks = Array.from({ length: Math.floor(to / step + 1e-9) - Math.ceil(from / step - 1e-9) + 1 }, (_, k) => (Math.ceil(from / step - 1e-9) + k) * step);
  const big = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 3 });
  const go = (i: 0 | 1) => {
    playNote(i ? 330 : 392, 0.25, 0.5);
    change({ hops: swap(done, i, done[i] + 1) });
  };
  const at = (i: 0 | 1) => (done[i] ? (hops[i]?.[done[i] - 1]?.to ?? 0) : 0);
  return (
    <div className="sb-hops">
      {signs && (
        <div className="sb-signs" role="group" aria-label="the missing sign">
          {SIGNS.filter((t) => signs.includes(t)).map((t) => (
            <Button key={t} className="btn btn-soft" aria-label={SIGN_NAMES[t]} aria-pressed={sign === t} onClick={() => change({ sign: t, hops: sums.map((q, i) => (q.includes("?") ? 0 : done[i])) as Pair<number> })}>{t}</Button>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${hide ? 186 : 204}`} role="img" aria-label={BOTH.map((i) => (done[i] && !hide ? `${sums[i]} is at ${big(at(i))}` : `${sums[i]}: ${done[i]} hops`)).join(", ")}>
        <path d={`M8 ${MID} H${W - 8}`} stroke="#334155" strokeWidth={4} strokeLinecap="round" />
        {!hide && ticks.map((n) => (
          <g key={n}>
            <path d={`M${x(n)} ${MID - 7} V${MID + 7}`} stroke="#334155" strokeWidth={3} />
            <text x={x(n)} y={MID + 23} textAnchor="middle" fontSize={15} fontWeight={800} fill="#475569">{big(n)}</text>
          </g>
        ))}
        {BOTH.map((i) => {
          const base = i ? MID + (hide ? 24 : 42) : MID - 5;
          const up = i ? 1 : -1;
          const seen = (hops[i] ?? []).slice(0, done[i]);
          const mid = apart(seen.map((h) => ({ x: (x(h.from) + x(h.to)) / 2, wide: h.label.length * 10 + 6 })), W);
          return (
            <g key={i}>
              {seen.map((h, k) => <Arcs key={`${k} ${h.label}`} hop={h} x={x} mid={mid[k]} base={base} up={up} tone={TONE[i]} />)}
              <circle cx={x(at(i))} cy={base} r={8} fill={PALE[i]} stroke={TONE[i]} strokeWidth={3} />
            </g>
          );
        })}
      </svg>
      {BOTH.map((i) => {
        const next = hops[i]?.[done[i]];
        return (
          <div key={i} className="sb-sum" role="group" aria-label={sums[i]} style={{ borderColor: TONE[i] }}>
            <b>{sums[i].replace("?", sign ?? "▢")}</b>
            {next ? <Button className="btn btn-soft" aria-label={`hop ${next.label}`} onClick={() => go(i)}>{`Hop ${next.label}`}</Button> : <span aria-live="polite">{!hops[i] ? "Choose a sign" : hide ? "✓" : `= ${big(at(i))}`}</span>}
          </div>
        );
      })}
    </div>
  );
}
const SIGN_NAMES = { "+": "plus", "−": "minus", "×": "times", "÷": "divided by" };
/** A round number that leaves at most 6 numbers on the line. */
function tickStep(span: number): number {
  const ten = 10 ** Math.floor(Math.log10(Math.max(span, 1e-6) / 5));
  return [1, 2, 5, 10].map((k) => k * ten).find((k) => span / k <= 5.001)!;
}
/** Where to write the hops' labels, so that two hops over the same bit of line don't write on top of each other. */
function apart(labels: { x: number; wide: number }[], width: number): number[] {
  const at = labels.map((t) => t.x);
  const order = at.map((_, i) => i).sort((a, b) => at[a] - at[b]);
  let from = 0;
  for (const i of order) {
    at[i] = Math.max(at[i], from + labels[i].wide / 2);
    from = at[i] + labels[i].wide / 2;
  }
  let to = width;
  for (const i of [...order].reverse()) {
    at[i] = Math.min(at[i], to - labels[i].wide / 2);
    to = at[i] - labels[i].wide / 2;
  }
  return at;
}
function Arcs({ hop, x, mid, base, up, tone }: { hop: Hop; x: (n: number) => number; mid: number; base: number; up: number; tone: string }) {
  const one = (hop.to - hop.from) / hop.arcs;
  const high = Math.min(58, 16 + Math.abs(x(hop.from + one) - x(hop.from)) * 0.5);
  return (
    <g className="sb-arc">
      {Array.from({ length: hop.arcs }, (_, k) => {
        const [a, b] = [x(hop.from + k * one), x(hop.from + (k + 1) * one)];
        return <path key={k} d={`M${a} ${base} Q${(a + b) / 2} ${base + up * high * 1.6} ${b} ${base}`} fill="none" stroke={tone} strokeWidth={3} />;
      })}
      <text x={mid} y={base + up * high * 0.8 + (up > 0 ? 17 : -5)} textAnchor="middle" fontSize={16} fontWeight={900} fill={tone} stroke="#fff" strokeWidth={4} paintOrder="stroke">{hop.label}</text>
    </g>
  );
}
