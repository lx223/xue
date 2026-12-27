// The pattern maker: lay tiles until the row repeats, or find how many tiles go in the stamp that prints the whole row. The row
// can be played: each tile has its own note, and claps, stamps and jumps have their own sound.
import { Button } from "@ui-sdk/react/button";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { gapsOf, LARGEST, misfits, namesOf, patternNow, type PatternWork, type Tile } from "../../core/making/patterns";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { playNoise, playNote } from "../studio-sounds";
import { defineWidget } from "../types";

const EDGE = { stroke: "#1e293b", strokeWidth: 4, strokeLinejoin: "round" } as const;
const bead = (fill: string) => <circle cx={50} cy={50} r={38} fill={fill} {...EDGE} />;
const icon = (name: Parameters<typeof iconUrl>[0]) => <image href={iconUrl(name)} x={6} y={6} width={88} height={88} />;
const PICTURES: Record<Tile, ReactNode> = {
  circle: <circle cx={50} cy={50} r={38} fill="#fb923c" {...EDGE} />,
  square: <rect x={15} y={15} width={70} height={70} fill="#60a5fa" {...EDGE} />,
  triangle: <path d="M50 12 L90 84 H10Z" fill="#4ade80" {...EDGE} />,
  star: <path d="M50 8 L62 37 L93 39 L69 59 L77 90 L50 73 L23 90 L31 59 L7 39 L38 37Z" fill="#fde047" {...EDGE} />,
  heart: <path d="M50 88 C10 58 8 34 24 20 C36 11 47 18 50 30 C53 18 64 11 76 20 C92 34 90 58 50 88Z" fill="#f472b6" {...EDGE} />,
  moon: <path d="M62 10 A42 42 0 1 0 90 66 A34 34 0 0 1 62 10Z" fill="#c4b5fd" {...EDGE} />,
  red: bead("#ef4444"),
  blue: bead("#3b82f6"),
  yellow: bead("#facc15"),
  green: bead("#22c55e"),
  clap: icon("clapping-hands"),
  stamp: icon("footprints"),
  jump: icon("kangaroo"),
};
const NOTES: Partial<Record<Tile, number>> = { circle: 262, square: 330, triangle: 392, star: 523, heart: 440, moon: 294, red: 262, blue: 330, yellow: 392, green: 523, jump: 660 };
const sound = (t: Tile) => (NOTES[t] ? playNote(NOTES[t], 0.3, 0.5) : playNoise(t === "clap" ? "tap" : "bang"));
const BEAT_MS = 420;
const Pic = ({ t }: { t: Tile | null }) => (
  <svg viewBox="0 0 100 100" aria-hidden>
    {t && PICTURES[t]}
  </svg>
);

export const widget = defineWidget("pattern-maker", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<PatternWork>(spec.start);
  const [size, setSize] = useState(1); // tiles in the stamp
  const [lit, setLit] = useState<number>(); // the tile being played
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const change = (next: PatternWork) => {
    clearInterval(timer.current);
    setLit(undefined);
    setWork(next);
    onWork?.(next);
    const after = patternNow(spec, next);
    if (after.note && !after.ok) void speak(after.note);
  };
  const { by, tray = [], on, numbers } = spec;
  const now = patternNow(spec, work);
  const gaps = gapsOf(spec.row);
  const given = spec.row.map(Boolean);
  const pressed = by === "stamp" ? work.did?.at(-1) : undefined;
  const wrong = pressed ? misfits(now.row, pressed) : [];
  const play = () => {
    clearInterval(timer.current);
    let i = 0;
    const next = () => {
      if (i >= now.row.length) {
        clearInterval(timer.current);
        return setLit(undefined);
      }
      const t = now.row[i];
      if (t) sound(t);
      setLit(i++);
    };
    next();
    timer.current = window.setInterval(next, BEAT_MS);
  };
  const lay = (t: Tile) => {
    sound(t);
    change({ laid: [...work.laid, t] });
  };
  return (
    <div className="widget-choice pm">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="pm-row" data-on={on} data-ok={now.ok || undefined} style={{ ["--n" as string]: now.row.length }} role="img" aria-label={`the row: ${namesOf(now.row)}`}>
        {now.row.map((t, i) => (
          <span key={i} data-gap={!t || undefined} data-laid={(!given[i] && !!t) || undefined} data-lit={lit === i || undefined} data-first={(now.ok && now.unit && i > 0 && i % now.unit === 0) || undefined}>
            <Pic t={t} />
            {numbers && <b>{i + 1}</b>}
          </span>
        ))}
      </div>
      {by === "stamp" && (
        <div className="pm-row pm-print" style={{ ["--n" as string]: now.row.length }} role="img" aria-label={pressed ? `the stamp prints: ${namesOf(now.row.map((_, i) => now.row[i % pressed]))}` : "nothing is printed yet"}>
          {now.row.map((_, i) => (
            <span key={i} data-gap={!pressed || undefined} data-wrong={wrong.includes(i) || undefined} data-first={(pressed && i > 0 && i % pressed === 0) || undefined}>
              {pressed && <Pic t={now.row[i % pressed]} />}
            </span>
          ))}
        </div>
      )}
      <p className="pm-note" aria-live="polite" data-ok={now.ok || undefined}>
        {now.note || (by === "stamp" ? "How many go in the stamp?" : "Tap a tile to lay it.")}
      </p>
      {by === "stamp" ? (
        <div className="pm-tools">
          <Button className="btn btn-soft" aria-label="one fewer" disabled={size < 2} onClick={() => setSize(size - 1)}>
            −
          </Button>
          <span className="pm-stamp" role="img" aria-label={`the stamp: ${namesOf(now.row.slice(0, size))}`}>
            {now.row.slice(0, size).map((t, i) => (
              <Pic key={i} t={t} />
            ))}
          </span>
          <Button className="btn btn-soft" aria-label="one more" disabled={size >= LARGEST} onClick={() => setSize(size + 1)}>
            +
          </Button>
          <Button className="btn pm-do" onClick={() => change({ laid: [], did: [...(work.did ?? []), size].slice(-30) })}>
            Stamp it!
          </Button>
        </div>
      ) : (
        <div className="pm-tools" role="group" aria-label="the tiles">
          {tray.map((t) => (
            <Button key={t} className="btn btn-soft pm-tile" aria-label={t} disabled={work.laid.length >= gaps} onClick={() => lay(t)}>
              <Pic t={t} />
            </Button>
          ))}
        </div>
      )}
      <div className="w-check">
        <Button className="btn btn-soft" onClick={play}>
          ♪ Play it
        </Button>
        {by === "lay" && (
          <Button className="btn btn-soft" disabled={work.laid.length === 0} onClick={() => change({ laid: work.laid.slice(0, -1) })}>
            Undo
          </Button>
        )}
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
