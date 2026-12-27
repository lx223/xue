// Pack it: choose how many go in a row, pack, and see if any are left over. Then say what that tells you about the number.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { type Pack, packNote, pairsFound, type PackWork } from "../../core/making/packing";
import { speak } from "../../ui/speech";
import { VisualView } from "../../visuals/views";
import { playNoise, playNote } from "../studio-sounds";
import { defineWidget } from "../types";

export const widget = defineWidget("pack-it", ({ spec, onAnswer, onWork }) => {
  const { numbers, by, rows, words } = spec;
  const [work, setWork] = useState<PackWork>(spec.start);
  const [open, setOpen] = useState(0); // the number on show
  const [size, setSize] = useState(2); // how many in a row
  const n = numbers[open];
  const last = work.did.filter((p) => p.n === n).at(-1);
  const change = (next: PackWork) => {
    setWork(next);
    onWork?.(next);
  };
  const pack = (k: number) => {
    const p = { n, by: k };
    if (n % k) playNoise("tap");
    else playNote(523, 0.3, 0.5);
    void speak(packNote(p));
    change({ ...work, did: [...work.did, p].slice(-60) });
  };
  const said = work.said ?? numbers.map(() => -1);
  const say = (w: number) => {
    void speak(words![w]);
    change({ ...work, said: said.map((x, i) => (i === open ? w : x)) });
    // on to the next one that nothing was said about
    if (numbers.length > 1) {
      const next = numbers.findIndex((_, i) => i !== open && said[i] < 0);
      if (next >= 0) setOpen(next);
    }
  };
  const found = numbers.length === 1 && !words ? pairsFound(n, work.did) : [];
  return (
    <div className="widget-choice pk">
      {spec.show && <VisualView visual={spec.show} />}
      {numbers.length > 1 && (
        <div className="pk-numbers" role="group" aria-label="the numbers">
          {numbers.map((x, i) => (
            <Button key={x} className="btn btn-soft" aria-pressed={i === open} onClick={() => setOpen(i)}>
              {x}
              {words && <small>{said[i] >= 0 ? words[said[i]] : "?"}</small>}
            </Button>
          ))}
        </div>
      )}
      <div className="pk-show">
        <Dots n={n} by={last?.by} key={`${n} ${last?.by} ${work.did.length}`} />
        <p aria-live="polite" data-ok={(last && last.n % last.by === 0) || undefined}>{last ? packNote(last) : by ? `${n} of them. Pack them in rows of ${by}!` : `${n} of them. Pack them in equal rows!`}</p>
      </div>
      {found.length > 0 && <p className="pk-found">{found.map(([a, b]) => `${a} × ${b}`).join("   ")}</p>}
      <div className="pk-tools">
        {by ? (
          <Button className="btn pk-do" onClick={() => pack(by)}>{`Pack in ${by}s`}</Button>
        ) : rows ? (
          <>
            <span>In a row:</span>
            {rows.map((k) => <Button key={k} className="btn btn-soft" aria-label={`rows of ${k}`} aria-pressed={last?.by === k} onClick={() => pack(k)}>{k}</Button>)}
          </>
        ) : (
          <>
            <Button className="btn btn-soft" aria-label="one fewer in a row" disabled={size < 2} onClick={() => setSize(size - 1)}>−</Button>
            <span><b>{size}</b> in a row</span>
            <Button className="btn btn-soft" aria-label="one more in a row" disabled={size >= n} onClick={() => setSize(size + 1)}>+</Button>
            <Button className="btn pk-do" onClick={() => pack(size)}>Pack it!</Button>
          </>
        )}
      </div>
      {words && (
        <div className="pk-words" role="group" aria-label={`what is ${n}?`}>
          <span>{`${n} is`}</span>
          {words.map((w, i) => <Button key={w} className="btn btn-soft" aria-pressed={said[open] === i} onClick={() => say(i)}>{w}</Button>)}
        </div>
      )}
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>Check ✓</Button>
      </div>
    </div>
  );
});

/** The things in rows, with the ones left over in the last row in another colour. Before they are packed they lie in a heap. */
function Dots({ n, by }: { n: number; by?: Pack["by"] }) {
  const wide = by ?? Math.ceil(Math.sqrt(n * 1.8));
  const rows = Math.ceil(n / wide);
  const full = by ? n - (n % by) : 0;
  const heap = (i: number) => (by ? [0, 0] : [0.28 * Math.sin(i * 7.3), 0.28 * Math.cos(i * 4.1)]);
  return (
    <svg viewBox={by ? `0 0 ${wide} ${rows}` : `-0.2 -0.2 ${wide + 0.4} ${rows + 0.4}`} style={{ aspectRatio: `${wide} / ${rows}`, maxWidth: `${wide * 34}px` }} role="img" aria-label={by ? packNote({ n, by }) : `${n} in a heap`}>
      {Array.from({ length: n }, (_, i) => {
        const [dx, dy] = heap(i);
        const over = !!by && i >= full;
        return <circle key={i} cx={(i % wide) + 0.5 + dx} cy={Math.floor(i / wide) + 0.5 + dy} r={by ? 0.4 : 0.32} fill={over ? "#fca5a5" : by ? "#86efac" : "#fcd34d"} stroke={over ? "#b91c1c" : by ? "#15803d" : "#b45309"} strokeWidth={0.07} />;
      })}
    </svg>
  );
}
