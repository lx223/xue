// The spelling shop: write a label with letter tiles and send it. What comes back is exactly what was written. With `cover`,
// the word is seen, then covered, and written from memory. After a slip it is shown again, above what was written.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { IconName } from "../../core/content/icon-names";
import { GAP, rub, send, sentenceFor, type SpellWork, write, written } from "../../core/making/spelling";
import { speak, stopSpeaking } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { defineWidget } from "../types";

interface Note {
  text: string;
  pictures?: IconName[];
  bad?: boolean;
}

/** "bec[au]se", with its hard part marked. */
function Tricky({ text }: { text: string }) {
  const [before, hard, after] = text.split(/[[\]]/);
  return (
    <b className="sp-word">
      {before}
      {hard && <mark>{hard}</mark>}
      {after}
    </b>
  );
}

export const widget = defineWidget("spell-shop", ({ spec, onAnswer, onWork }) => {
  const { orders, keys, line, cover, quiet } = spec;
  const [work, setWork] = useState<SpellWork>(spec.start);
  const isDone = (w: SpellWork, i: number) => written(w, i) === orders[i].word;
  const [sent, setSent] = useState(() => orders.map((_, i) => !quiet && isDone(spec.start, i))); // these came back right
  const [at, setAt] = useState(() => Math.max(0, sent.indexOf(false)));
  const [shown, setShown] = useState(!!cover); // the word can be seen, so it can't be written yet
  const [good, setGood] = useState<number>(); // so many letters were right when it was sent
  const [held, setHeld] = useState<number>(); // the tile to change
  const [note, setNote] = useState<Note>();
  const [now, setNow] = useState(false); // something is being said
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

  const order = orders[at];
  const wrote = work.wrote[at];
  const finished = !quiet && sent[at];
  const locked = shown || finished;
  const change = (next: SpellWork) => {
    run.current++;
    stopSpeaking();
    setNow(false);
    setWork(next);
    setGood(undefined);
    setNote(undefined);
    if (quiet) onWork?.(next);
  };
  const press = (key: string) => {
    if (held === undefined && wrote.length >= 16) return;
    change(write(work, at, key, held));
    setHeld(undefined);
  };
  const erase = () => {
    change(rub(work, at, held));
    setHeld(undefined);
  };
  const go = (i: number) => {
    setAt(i);
    setHeld(undefined);
    setGood(undefined);
    setShown(!!cover && !sent[i]);
  };
  const post = async () => {
    const mine = ++run.current;
    const back = send(spec, work, at);
    setHeld(undefined);
    setGood(back.good);
    setNote({ text: back.text, pictures: back.pictures, bad: !back.right });
    setNow(true);
    const all = sent.map((x, i) => x || (i === at && back.right));
    if (back.right) setSent(all);
    else if (cover) setShown(true);
    await speak(back.text);
    if (run.current !== mine) return;
    if (!back.right) return setNow(false);
    const next = all.indexOf(false);
    if (next >= 0) {
      setNote(undefined);
      go(next);
    } else if (line) {
      setNote({ text: sentenceFor(spec, 0) });
      await speak(sentenceFor(spec, 0));
      if (run.current !== mine) return;
    }
    setNow(false);
    report.current?.(work);
    if (next >= 0 && !line) void speak(sentenceFor(spec, next));
  };

  // the sentence, with what was written in its gaps
  const gap = (i: number, k: number) => <b key={k} className="sp-gap" data-here={(i === at && !finished) || undefined}>{written(work, i) || "?"}</b>;
  const lineOf = (text: string, first: number) => text.split(GAP).flatMap((part, k) => (k ? [gap(first + k - 1, k), part] : [part]));
  const wanted = line ? <p>{lineOf(line, 0)}</p> : order.clue ? <p>{lineOf(order.clue, at)}</p> : undefined;

  return (
    <div className="widget-choice sp-shop" data-cover={cover || undefined}>
      <div className="sp-note" aria-live="polite" data-bad={note?.bad} data-right={finished || undefined} data-now={now || undefined}>
        {(note?.pictures ?? (!note && order.pictures)) && <span>{(note?.pictures ?? order.pictures)!.map((p, i) => <img key={`${p}${i}`} src={iconUrl(p)} alt="" />)}</span>}
        {shown && <Tricky text={order.tricky ?? order.word} />}
        {note ? <p>{note.text}</p> : shown ? <p>Look at it well. Then cover it up.</p> : (wanted ?? <p>{cover ? "Now write it from memory." : (order.pictures?.length ?? 0) > 1 ? "What can you see? Write the word." : "What is it? Write its name."}</p>)}
      </div>
      {orders.length > 1 && (
        <div className="sp-slips" role="group" aria-label="words to write">
          {orders.map(({ word }, i) => (
            <button key={word} type="button" className="sp-slip" data-order={i} data-done={sent[i] || undefined} aria-pressed={i === at} aria-label={sent[i] ? `${word}, done` : `word ${i + 1}`} disabled={!quiet && i !== at} onClick={() => go(i)}>
              {sent[i] ? word : quiet ? written(work, i) || i + 1 : i + 1}
            </button>
          ))}
        </div>
      )}
      <div className="sp-label" role="group" aria-label={`you wrote: ${wrote.join("") || "nothing yet"}`}>
        {wrote.map((key, i) => {
          const from = wrote.slice(0, i).join("").length;
          return (
            <button key={i} type="button" aria-label={`change ${key}`} aria-pressed={held === i} data-state={good === undefined ? undefined : from + key.length <= good ? "good" : from <= good ? "look" : undefined} disabled={locked} onClick={() => setHeld(held === i ? undefined : i)}>
              {key}
            </button>
          );
        })}
        {!wrote.length && <i aria-hidden="true" />}
        {!finished && (
          <button type="button" className="sp-rub" aria-label="rub out" disabled={locked || !wrote.length} onClick={erase}>
            ⌫
          </button>
        )}
      </div>
      {!finished && (
        <div className="sp-keys" role="group" aria-label="letters" data-many={keys.length > 10 || undefined}>
          {keys.map((key) => (
            <button key={key} type="button" disabled={locked} onClick={() => press(key)}>
              {key}
            </button>
          ))}
        </div>
      )}
      <div className="w-check">
        {shown ? (
          <Button
            className="btn btn-go"
            onClick={() => {
              setShown(false);
              setNote(undefined);
              setGood(undefined);
            }}
          >
            🙈 Cover it
          </Button>
        ) : (
          <Button className="btn btn-soft" onClick={() => void speak(sentenceFor(spec, at))}>
            🔊 Hear it
          </Button>
        )}
        {quiet ? (
          <Button className="btn btn-go" onClick={() => onAnswer(work)}>
            Check ✓
          </Button>
        ) : (
          !shown && (
            <Button className="btn btn-go" disabled={!wrote.length || finished} onClick={() => void post()}>
              Send it 🚚
            </Button>
          )
        )}
      </div>
    </div>
  );
});
