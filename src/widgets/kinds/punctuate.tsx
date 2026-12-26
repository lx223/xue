// A sentence to mend. Tap a word, then a pen: a capital, a mark, a gap. Pip reads it the way it is written now, and where
// the marks change the meaning, the pictures change too.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { mark, type Pen, PEN_NAMES, putInside, type SentenceWork, takeApostrophe, wordsOf, wordText } from "../../core/making/punctuation";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const FACES: Partial<Record<Pen, string>> = { capital: "Aa", gap: "gap", close: "close gap", unhyphen: "take out -" };

export const widget = defineWidget("punctuate", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<SentenceWork>(spec.start);
  const [before, setBefore] = useState<SentenceWork[]>([]); // for Undo
  const [picked, setPicked] = useState<number>();
  const [inside, setInside] = useState<" " | "'">(); // choosing where between the letters
  const words = wordsOf(work.text);
  const change = (next: SentenceWork, undoing = false) => {
    if (next.text === work.text) return; // nothing to join it to
    setBefore(undoing ? before.slice(0, -1) : [...before, work]);
    setWork(next);
    setInside(undefined);
    if (undoing || wordsOf(next.text).length !== words.length) setPicked(undefined);
    onWork?.(next);
  };
  const use = (pen: Pen) => {
    if (picked === undefined) return;
    if (pen === "gap") return setInside(" ");
    if (pen === "'") return words[picked].core.includes("'") ? change(takeApostrophe(work, picked)) : setInside("'");
    change(mark(work, picked, pen));
  };
  const meaning = spec.means?.find((m) => m.text.includes(work.text));
  const letters = picked === undefined ? [] : [...words[picked].core];

  return (
    <div className="widget-choice pu">
      {spec.show && <VisualView visual={spec.show} />}
      {spec.means && (
        <div className="pu-means" aria-live="polite">
          {meaning ? (
            <>
              <span>{meaning.pictures.map((p, i) => <img key={i} src={iconUrl(p)} alt="" />)}</span>
              <p>{meaning.says}</p>
            </>
          ) : (
            <p>What does it mean now?</p>
          )}
        </div>
      )}
      <div className="pu-page" role="group" aria-label="the sentence">
        {words.map((w, i) => (
          <button key={i} type="button" aria-pressed={picked === i} onClick={() => (setPicked(picked === i ? undefined : i), setInside(undefined))}>
            {wordText(w)}
          </button>
        ))}
      </div>
      {inside ? (
        <div className="pu-inside" role="group" aria-label={`where does the ${inside === " " ? "gap" : "apostrophe"} go?`}>
          {letters.map((c, i) => (
            <span key={i}>
              {i > 0 && <button type="button" aria-label={`between ${letters[i - 1]} and ${c}, place ${i}`} onClick={() => change(putInside(work, picked!, i, inside))} />}
              <b>{c}</b>
              {inside === "'" && i === letters.length - 1 && <button type="button" aria-label={`after ${c}, at the end`} onClick={() => change(putInside(work, picked!, i + 1, inside))} />}
            </span>
          ))}
        </div>
      ) : (
        <div className="pu-pens" role="group" aria-label="pens">
          {spec.pens.map((p) => (
            <button key={p} type="button" aria-label={PEN_NAMES[p]} disabled={picked === undefined} data-word={FACES[p] ? true : undefined} onClick={() => use(p)}>
              {FACES[p] ?? p}
            </button>
          ))}
        </div>
      )}
      <p className="pu-help">{inside ? "Tap the place where it goes." : picked === undefined ? "Tap a word first." : "Now pick a pen."}</p>
      <div className="w-check">
        <Button className="btn btn-soft" disabled={!before.length} onClick={() => change(before.at(-1)!, true)}>
          Undo
        </Button>
        <Button className="btn btn-soft" onClick={() => void speak(work.text)}>
          🔊 Read it
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
