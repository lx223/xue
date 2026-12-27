// Guess my number: type a guess, hear if it is too big or too small, and see what is left on the line.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { guessNote, type GuessWork, isFound, left, secretOf } from "../../core/making/guessing";
import { speak } from "../../ui/speech";
import { VisualView } from "../../visuals/views";
import { playNote } from "../studio-sounds";
import { defineWidget } from "../types";

export const widget = defineWidget("guess-number", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<GuessWork>(spec.start);
  const [typed, setTyped] = useState("");
  const { to } = spec;
  const found = isFound(spec, work);
  const [from, until] = left(spec, work);
  const secret = secretOf(spec, work);
  const go = (next: GuessWork) => {
    setTyped("");
    setWork(next);
    onWork?.(next);
    void speak(guessNote(spec, next));
  };
  const guess = Number(typed);
  const x = (n: number) => ((n - 1) / to) * 100;
  return (
    <div className="widget-choice gn">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="gn-line">
        <div className="gn-bar" role="img" aria-label={found ? `it's ${secret}` : `${from} to ${until} are left`}>
          <div style={{ left: `${x(from)}%`, width: `${Math.max(1.5, x(until + 1) - x(from))}%` }} />
        </div>
        <p><b>{from}</b><span>{found ? "" : `${until - from + 1} left`}</span><b>{until}</b></p>
        <ol aria-label="your guesses">
          {work.guesses.map((g, i) => <li key={i} data-ok={g === secret || undefined}>{g}{g === secret ? " ✓" : g > secret ? " ▼" : " ▲"}</li>)}
        </ol>
      </div>
      <p className="gn-note" aria-live="polite" data-ok={found || undefined}>{guessNote(spec, work)}</p>
      <div className="nm-pad" role="group" aria-label="the keys">
        <output aria-label="your guess">{typed}</output>
        <Button className="btn btn-soft" aria-label="rub out" disabled={!typed} onClick={() => setTyped(typed.slice(0, -1))}>⌫</Button>
        <Button className="btn nm-go" disabled={found || !guess || guess > to} onClick={() => { playNote(guess === secret ? 660 : guess > secret ? 440 : 262, 0.3, 0.4); go({ ...work, guesses: [...work.guesses, guess].slice(-100) }); }}>Guess!</Button>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <Button key={d} className="btn btn-soft" disabled={found || typed.length >= String(to).length} onClick={() => setTyped(typed + d)}>{d}</Button>
        ))}
      </div>
      <div className="w-check">
        <Button className="btn btn-soft" disabled={!work.guesses.length} onClick={() => go({ game: work.game + 1, guesses: [] })}>New game</Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>Check ✓</Button>
      </div>
    </div>
  );
});
