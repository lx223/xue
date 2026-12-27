// The squasher: tap a letter to pop it out. The words move together and an apostrophe marks the place. Tap the apostrophe and
// the letters come back.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { pop, squashed, squashText, type SquashWork } from "../../core/making/words";
import { speak } from "../../ui/speech";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("word-squash", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<SquashWork>(spec.start);
  const text = squashText(spec, work);
  // One word at a time, so that a line never breaks inside one.
  const words = squashed(spec, work).reduce<ReturnType<typeof squashed>[]>((all, p) => (p.text === " " ? [...all, []] : [...all.slice(0, -1), [...all.at(-1)!, p]]), [[]]);
  const tap = (at: number[]) => {
    const next = pop(work, at);
    setWork(next);
    onWork?.(next);
  };
  return (
    <div className="widget-choice wq">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="wq-words" role="group" aria-label="the words">
        {words.map((word) => (
          <span key={word[0].at[0]}>
            {word.map(({ text: c, at }) => <button key={at[0]} type="button" data-at={at[0]} data-mark={c === "'" || undefined} aria-label={c === "'" ? "put the letters back" : c} onClick={() => tap(at)}>{c === "'" ? "’" : c}</button>)}
          </span>
        ))}
      </div>
      <p className="wq-out" aria-live="polite">
        {work.out.length ? <>Popped out: {work.out.map((i) => <b key={i}>{spec.words[i]}</b>)}</> : "Tap a letter to pop it out."}
        {spec.means?.[text] && <span>{spec.means[text]}</span>}
      </p>
      <div className="w-check">
        <Button className="btn btn-soft" onClick={() => void speak(text)}>
          🔊 Read it
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
