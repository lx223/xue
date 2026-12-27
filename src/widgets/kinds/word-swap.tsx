// Being the editor: tap words in a piece of writing, then swap them for others or take them out. Pip reads it the way it is
// now, and where the words change what happens, the pictures change too, or a little theatre plays it.
import { Button } from "@ui-sdk/react/button";
import { Fragment, useState } from "react";
import { sceneOf } from "../../core/making/scenes";
import { countWords, fits, swapText, type SwapWork } from "../../core/making/swapping";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { LittleTheatre } from "../little-theatre";
import { defineWidget } from "../types";

/** The marks that come straight after a box. They stay on the same line as the box. */
const marksOf = (part: string | string[] | undefined) => (typeof part === "string" ? /^[.,!?;:”"]*/.exec(part)![0] : "");

export const widget = defineWidget("word-swap", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<SwapWork>(spec.start);
  const [open, setOpen] = useState<number>();
  const text = swapText(spec.parts, work);
  const most = spec.goals.find((g) => g.atMost)?.atMost;
  const meaning = spec.means?.find((m) => fits(work, m.when));
  const place = (part: number) => spec.parts.slice(0, part).filter((p) => typeof p !== "string").length;
  const choices = spec.parts.filter((p) => typeof p !== "string")[open ?? -1];
  const swap = (word: string) => {
    const next = { picked: work.picked.map((w, i) => (i === open ? word : w)) };
    setWork(next);
    onWork?.(next);
  };

  return (
    <div className="widget-choice sw">
      {spec.show && <VisualView visual={spec.show} />}
      {spec.scene && <LittleTheatre scene={sceneOf(spec.scene, work.picked)} says={meaning?.says} />}
      {spec.means && !spec.scene && (
        <div className="pu-means sw-means" data-size={meaning?.size} aria-live="polite">
          {meaning ? (
            <>
              <span>{meaning.pictures.map((p, i) => <img key={i} src={iconUrl(p)} alt="" />)}</span>
              <p>{meaning.says}</p>
            </>
          ) : (
            <p>What happens now?</p>
          )}
        </div>
      )}
      <div className="sw-page" role="group" aria-label="the writing">
        {spec.parts.map((p, i) => {
          if (typeof p === "string") return <span key={i}>{i ? p.slice(marksOf(p).length) : p}</span>;
          const n = place(i);
          const word = work.picked[n];
          return (
            <Fragment key={i}>
              {word.startsWith(" ") && " "}
              <span className="sw-place">
                <button type="button" aria-pressed={open === n} aria-label={word.trim() || "put words back here"} data-out={word ? undefined : true} onClick={() => setOpen(open === n ? undefined : n)}>
                  {word.trim() || "✂"}
                </button>
                {!word.endsWith(" ") && marksOf(spec.parts[i + 1])}
              </span>
              <wbr />
              {word.endsWith(" ") && ` ${marksOf(spec.parts[i + 1])}`}
            </Fragment>
          );
        })}
      </div>
      {most && (
        <p className="sw-count">
          {countWords(text)} words. Aim for {most} or fewer.
        </p>
      )}
      <div className="sw-choices" role="group" aria-label="words to swap in">
        {choices?.map((w) => (
          <button key={w} type="button" aria-pressed={work.picked[open!] === w} onClick={() => swap(w)}>
            {w.trim() || "✂ Take it out"}
          </button>
        )) ?? <p>Tap words in a box to change them.</p>}
      </div>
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
