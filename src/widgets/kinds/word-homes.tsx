// Homes for words: tap a word, then tap where it belongs (or drag it there). On the way it says and shows what it means.
// A word that is put in the wrong box or row says what goes wrong, and comes back out. On a ladder it stays, and its bar
// shows how strong it is: in the wrong order, the bars go up and down.
import { Button } from "@ui-sdk/react/button";
import { type DragEvent, useEffect, useRef, useState } from "react";
import type { IconName } from "../../core/content/icon-names";
import { belongs, homeCount, homesAre, type HomesWork, putHome } from "../../core/making/homes";
import { speak, stopSpeaking } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { defineWidget } from "../types";

interface Note {
  text: string;
  pictures?: IconName[];
  bad?: boolean;
}

export const widget = defineWidget("word-homes", ({ spec, onAnswer, onWork }) => {
  const { look, words, homes = [], quiet, ends = [] } = spec;
  const count = homeCount(spec);
  const [work, setWork] = useState<HomesWork>(spec.start);
  const [held, setHeld] = useState<number>();
  const [note, setNote] = useState<Note>();
  const [now, setNow] = useState(false); // the note is being said
  const run = useRef(0);
  const report = useRef(onWork);
  useEffect(() => {
    report.current = onWork;
  });
  useEffect(
    () => () => {
      run.current = -1;
      stopSpeaking();
    },
    [],
  );

  /** Says a note, and hands the work on once it has been heard, or a lesson would talk over it. */
  const tell = async (n: Note, next?: HomesWork) => {
    const mine = ++run.current;
    setNote(n);
    setNow(true);
    await speak(n.text);
    if (run.current !== mine) return;
    setNow(false);
    if (next) report.current?.(next);
  };
  const take = (i: number) => {
    setHeld(held === i ? undefined : i);
    if (held !== i) void speak(words[i].text);
  };
  const put = (i: number, home: number) => {
    const w = words[i];
    setHeld(undefined);
    if (work.in[i] === home) return;
    const next = putHome(spec, work, i, home);
    if (quiet) {
      setWork(next);
      onWork?.(next);
      return;
    }
    if (look !== "ladder" && home >= 0 && !belongs(w, home)) {
      void tell({ text: w.no ?? `Hmm. "${w.text}" doesn't belong there.`, bad: true });
      return;
    }
    setWork(next);
    if (home < 0) return report.current?.(next);
    const muddled = look === "ladder" && !next.in.includes(-1) && !homesAre(next, {}, spec);
    void tell(muddled ? { text: "The bars go up and down! Which word is stronger?", bad: true } : { text: w.says ?? w.text, pictures: w.pictures ?? (w.picture && [w.picture]) }, next);
  };
  const tap = (home: number) => {
    const there = look === "boxes" ? -1 : work.in.indexOf(home);
    if (held !== undefined && held !== there) put(held, home);
    else if (there >= 0) take(there);
  };
  const drop = (home: number) => ({
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const i = Number(e.dataTransfer.getData("text/plain") || Number.NaN);
      if (words[i]) put(i, home);
    },
  });
  const drag = (i: number) => ({ draggable: true, onDragStart: (e: DragEvent) => e.dataTransfer.setData("text/plain", String(i)) });
  const face = (i: number) => (
    <>
      {words[i].picture && <img src={iconUrl(words[i].picture)} alt="" />}
      <span>{words[i].text}</span>
    </>
  );
  const tile = (i: number) => (
    <button key={words[i].text} type="button" className="ho-word" aria-pressed={held === i} onClick={() => take(i)} {...drag(i)}>
      {face(i)}
    </button>
  );
  /** A place with room for one word. */
  const slot = (home: number, name: string) => {
    const i = work.in.indexOf(home);
    return (
      <button type="button" className="ho-slot" data-home={home} data-full={i >= 0 || undefined} aria-pressed={i >= 0 && held === i} aria-label={i >= 0 ? `${name}: ${words[i].text}` : name} onClick={() => tap(home)} {...(i >= 0 && drag(i))} {...drop(home)}>
        {i >= 0 ? face(i) : <span aria-hidden>?</span>}
      </button>
    );
  };
  const strength = (home: number) => {
    const i = work.in.indexOf(home);
    if (i < 0) return 0;
    return (((quiet ? home : words[i].at[0]) + 1) / count) * 100;
  };
  /** Long names or a long tie need the width: the tie goes under the name. */
  const stacked = (spec.tie ?? "").length > 8 || homes.some((h) => h.name.length > 12) || words.some((w) => w.text.length > 14);
  const loose = words.map((_, i) => i).filter((i) => work.in[i] < 0);

  return (
    <div className="widget-choice ho" data-look={look} data-held={held === undefined ? undefined : true}>
      {spec.title && <h3>{spec.title}</h3>}
      {!quiet && (
        <div className="ho-note" aria-live="polite" data-bad={note?.bad} data-now={now || undefined}>
          {note?.pictures && <span>{note.pictures.map((p, i) => <img key={i} src={iconUrl(p)} alt="" />)}</span>}
          <p>{note?.text ?? "Tap a word, then tap where it belongs."}</p>
        </div>
      )}
      {look === "ladder" && (
        <div className="ho-ladder" role="group" aria-label="the ladder">
          <b>▲ {ends[1]}</b>
          {Array.from({ length: count }, (_, k) => count - 1 - k).map((home) => (
            <div key={home} className="ho-rung">
              {slot(home, `rung ${home + 1}`)}
              <i aria-hidden style={{ width: `${strength(home)}%` }} />
            </div>
          ))}
          <b>▼ {ends[0]}</b>
        </div>
      )}
      {look === "links" && (
        <div className="ho-links" data-stacked={stacked || undefined} role="group" aria-label="the pairs">
          {homes.map((h, home) => (
            <div key={h.name} className="ho-row">
              <p>
                {h.picture && <img src={iconUrl(h.picture)} alt="" />}
                {h.name}
              </p>
              <small>{spec.tie ?? "and"}</small>
              {slot(home, `next to ${h.name}`)}
            </div>
          ))}
        </div>
      )}
      {look === "boxes" && (
        <div className="ho-boxes">
          {homes.map((h, home) => (
            <section key={h.name} aria-label={h.name} {...drop(home)}>
              <button type="button" className="ho-box" data-home={home} aria-label={`put in: ${h.name}`} onClick={() => (held === undefined ? void speak(h.name) : tap(home))}>
                {h.picture && <img src={iconUrl(h.picture)} alt="" />}
                <span>{h.name}</span>
              </button>
              <div>{words.map((_, i) => i).filter((i) => work.in[i] === home).map(tile)}</div>
            </section>
          ))}
        </div>
      )}
      <div className="ho-tray" role="group" aria-label="words to move" {...drop(-1)}>
        {held !== undefined && work.in[held] >= 0 && (
          <button type="button" className="ho-back" onClick={() => put(held, -1)}>
            ↩ Take it out
          </button>
        )}
        {loose.map(tile)}
        {!loose.length && held === undefined && <p>{quiet ? "All the words have a place. Tap one to move it." : "Every word has a place!"}</p>}
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
