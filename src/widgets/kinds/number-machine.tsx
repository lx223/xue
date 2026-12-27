// The number machine: press a number, and that many come out. A wrong number is worth making too: 602 shows what it really is.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { columns, madeNote, MOST, type NumberWork, turnOf } from "../../core/making/number-machine";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { ClueSign } from "../parts";
import { playNote } from "../studio-sounds";
import { defineWidget } from "../types";

export const widget = defineWidget("number-machine", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<NumberWork>(spec.start);
  const [typed, setTyped] = useState("");
  const { shows, thing, keys, rounds } = spec;
  const made = work.did.at(-1);
  const turn = turnOf(spec, work.did);
  const now = made === undefined ? undefined : madeNote(spec, work.did);
  const make = (n: number) => {
    const next = { did: [...work.did, n].slice(-40) };
    const { aloud } = madeNote(spec, next.did);
    setTyped("");
    setWork(next);
    onWork?.(next);
    playNote(262 + 24 * (n % 12), 0.3, 0.5);
    const after = rounds[turnOf(spec, next.did)];
    void speak(after ? `${aloud} ${after.say}` : aloud);
  };
  const longest = String(MOST[shows]).length;
  return (
    <div className="widget-choice nm">
      {spec.show && <VisualView visual={spec.show} />}
      <ClueSign say={rounds[Math.min(turn, rounds.length - 1)].say} many={rounds.length > 1} done={turn >= rounds.length} />
      <div className="nm-out" key={work.did.length} data-shows={shows} role="img" aria-label={now?.note ?? "nothing yet"}>
        {made === undefined ? <span className="nm-wait">?</span> : shows === "things" ? <Things icon={thing!.icon} n={made} /> : <Columns n={made} blocks={shows === "blocks"} />}
      </div>
      <p className="nm-note" aria-live="polite" data-ok={now?.ok || undefined}>{now?.note ?? "Press a number!"}</p>
      {keys ? (
        <div className="nm-keys" role="group" aria-label="the numbers">
          {keys.map((k) => <Button key={k} className="btn btn-soft" onClick={() => make(k)}>{k}</Button>)}
        </div>
      ) : (
        <div className="nm-pad" role="group" aria-label="the keys">
          <output aria-label="your number">{typed ? Number(typed).toLocaleString("en-GB") : ""}</output>
          <Button className="btn btn-soft" aria-label="rub out" disabled={!typed} onClick={() => setTyped(typed.slice(0, -1))}>⌫</Button>
          <Button className="btn nm-go" disabled={!typed} onClick={() => make(Number(typed))}>Make it!</Button>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
            <Button key={d} className="btn btn-soft nm-digit" disabled={typed.length >= longest} onClick={() => setTyped(typed === "0" ? String(d) : typed + d)}>{d}</Button>
          ))}
        </div>
      )}
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>Check ✓</Button>
      </div>
    </div>
  );
});

/** In rows of 5, with a space after 10, so that a number can be seen at a glance. */
function Things({ icon, n }: { icon: Parameters<typeof iconUrl>[0]; n: number }) {
  if (!n) return <span className="nm-none">None!</span>;
  return (
    <div className="nm-things">
      {[Math.min(n, 10), n - 10].filter((k) => k > 0).map((k, t) => (
        <div key={t}>
          {Array.from({ length: k }, (_, i) => <img key={i} src={iconUrl(icon)} alt="" draggable={false} style={{ animationDelay: `${(t * 10 + i) * 60}ms` }} />)}
        </div>
      ))}
    </div>
  );
}

/** Each digit over its blocks, or for bigger numbers a row for each digit: which place it is in and what it is worth there. */
function Columns({ n, blocks }: { n: number; blocks: boolean }) {
  if (!blocks)
    return (
      <div className="nm-rows">
        {columns(n).map(({ place, digit, worth }) => (
          <div key={place}>
            <b>{digit}</b>
            <span>{place}</span>
            <em>{worth.toLocaleString("en-GB")}</em>
          </div>
        ))}
      </div>
    );
  return (
    <div className="nm-cols">
      {columns(n).map(({ place, digit }) => (
        <div key={place} data-place={place}>
          <b>{digit}</b>
          <em>{place}</em>
          <div className="nm-blocks">{Array.from({ length: digit }, (_, i) => <Block key={i} place={place} />)}</div>
        </div>
      ))}
    </div>
  );
}
function Block({ place }: { place: string }) {
  const [w, h] = place === "ones" ? [1, 1] : place === "tens" ? [1, 10] : [10, 10];
  const deep = place === "thousands" ? 4 : 0;
  const tone = { ones: "#fbbf24", tens: "#34d399", hundreds: "#60a5fa", thousands: "#f472b6" }[place];
  return (
    <svg viewBox={`-0.3 ${-deep - 0.3} ${w + deep + 0.6} ${h + deep + 0.6}`} data-block={place} aria-hidden="true">
      {deep > 0 && <path d={`M0 0 L${deep} ${-deep} H${w + deep} V${h - deep} L${w} ${h}`} fill={tone} stroke="#334155" strokeWidth={0.4} />}
      <rect width={w} height={h} fill={tone} stroke="#334155" strokeWidth={w > 1 ? 0.4 : 0.2} />
      {w > 1 && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i + 1} 0 V10 M0 ${i + 1} H10`} stroke="#334155" strokeWidth={0.12} />)}
      {w === 1 && h > 1 && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${i + 1} H1`} stroke="#334155" strokeWidth={0.12} />)}
    </svg>
  );
}
