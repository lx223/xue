// The word machine: tap a tile under a column and it drops into the window, so a new word is made. Pip reads the words he
// knows, and shows what they are.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { inWindow, machineIs, type MachineWork, roll } from "../../core/making/words";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("word-machine", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<MachineWork>(spec.start);
  const { word, known, wrong, pictures, says } = inWindow(spec, work);
  const [before, after] = spec.line?.split("__") ?? [];
  const counted = spec.goals.some((g) => g.made || g.through);
  const placed = before === "" ? word[0].toUpperCase() + word.slice(1) : word; // the first word of its sentence
  const line = spec.line && known && !wrong ? before + placed + after : word;
  const change = (column: number, tile: string) => {
    if (work.tiles[column] === tile) return;
    const next = roll(spec, work, column, tile);
    setWork(next);
    onWork?.(next);
    const now = inWindow(spec, next);
    if (now.known && !now.wrong && !spec.goals.every((g) => machineIs(next, g, spec))) void speak(now.word); // once it is right, Pip has something to say
  };
  const loose = spec.columns.filter((tiles) => tiles.length > 1);
  const only = loose.length === 1 ? loose[0] : undefined; // its tiles go in a row, under the whole word
  const choices = (tiles: string[], column: number) => (
    <div className="wm-choices" role="group" aria-label={`part ${column + 1} of the word`} data-column={column} data-many={(!only && loose.length < 3 && tiles.length > 3) || undefined}>
      {tiles.map((t) => <button key={t} type="button" aria-label={t || "nothing"} aria-pressed={t === work.tiles[column]} onClick={() => change(column, t)}>{t}</button>)}
    </div>
  );

  return (
    <div className="widget-choice wm">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="wm-screen" data-odd={!known || wrong || undefined} aria-live="polite">
        <div key={word}>
          {known && !wrong ? pictures?.map((p, i) => <img key={i} src={iconUrl(p)} alt="" />) : <img src={iconUrl(known ? "cross-mark" : "red-question-mark")} alt="" />}
        </div>
        <p>
          {spec.line && <span>{before}<b>{placed}</b>{after} </span>}
          {known ? says ?? (spec.line ? "" : word) : `${word[0].toUpperCase() + word.slice(1)}? I don't know that word.`}
        </p>
      </div>
      <div className="wm-machine">
        <div className="wm-columns">
          {spec.columns.map((tiles, i) => (
            <div key={i} className="wm-column">
              <b key={work.tiles[i]} className="wm-tile" data-empty={!work.tiles[i] || undefined}>{work.tiles[i]}</b>
              {!only && tiles.length > 1 && choices(tiles, i)}
            </div>
          ))}
        </div>
        {only && choices(only, spec.columns.indexOf(only))}
      </div>
      {counted && <ul className="wm-made" aria-label="words made so far">{work.made.map((w) => <li key={w}>{w}</li>)}</ul>}
      <div className="w-check">
        <Button className="btn btn-soft" disabled={!known || wrong} onClick={() => void speak(line)}>
          🔊 Read it
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
