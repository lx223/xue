// The reading detective: tap the words in a passage that are clues, and each gets a sticker that shows what it tells. With
// enough clues, choose the idea that fits them all. A second pen marks a second sort of thing.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import { clueAt, cluesFound, type HuntWork, huntPieces, isRight, markWith } from "../../core/making/hunting";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { TapPassage } from "../tap-passage";
import { defineWidget } from "../types";

export const widget = defineWidget("clue-hunt", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<HuntWork>(spec.start);
  const [pen, setPen] = useState(0);
  const [last, setLast] = useState<string>();
  const { pieces, units } = huntPieces(spec.text);
  const found = cluesFound(spec, work);
  const left = Math.max(0, (spec.need ?? 0) - (spec.quiet ? Object.keys(work.marks).length : found.length));
  const change = (next: HuntWork, unit?: string) => {
    setWork(next);
    setLast(unit);
    onWork?.(next);
  };
  const ideas = useRef<HTMLDivElement>(null);
  const ready = !!spec.need && !left;
  useEffect(() => {
    if (ready) ideas.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [ready]);

  const clue = last ? clueAt(spec, last) : undefined;
  const marked = !!last && last in work.marks;
  const right = marked && isRight(spec, work, last);
  const wrongIdea = !spec.quiet && spec.ideas?.find((i) => i.name === work.idea)?.no;
  const chosen = !spec.quiet && !!work.idea && !wrongIdea;
  const note = () => {
    if (wrongIdea) return wrongIdea;
    if (chosen) return "That fits every clue!";
    if (!marked || spec.quiet) return spec.pens.length > 1 ? "Choose a pen, then tap the text." : spec.pens[0].cut ? "Tap what you want to cross out." : `Tap ${spec.pens[0].name}.`;
    if (right) return clue?.says ?? "Found one!";
    return spec.traps?.find((t) => t.mark === last)?.says ?? (clue ? "Yes, but that's a job for another pen." : "Hmm, I don't think that helps us.");
  };
  const cut = (unit: string) => spec.pens.find((p) => p.name === work.marks[unit])?.cut;
  const read = pieces.filter((p) => p.unit === undefined || !cut(p.text)).map((p) => p.text).join("").replace(/\s+/g, " ").trim();

  return (
    <div className="widget-choice hu" data-ideas={!!spec.ideas || undefined}>
      <div className="hu-page">
        {spec.title && <h3>{spec.title}</h3>}
        <TapPassage
          pieces={pieces}
          label={spec.title ?? "the text"}
          className="hu-text"
          isOn={(u) => units[u] in work.marks}
          onTap={(u) => change(markWith(work, units[u], spec.pens[pen].name), units[u])}
          look={(u) => {
            if (!(units[u] in work.marks)) return;
            if (cut(units[u])) return "cut";
            return spec.quiet || isRight(spec, work, units[u]) ? String(spec.pens.findIndex((p) => p.name === work.marks[units[u]])) : "no";
          }}
          after={(u) => {
            const sticker = !spec.quiet && isRight(spec, work, units[u]) && clueAt(spec, units[u])?.picture;
            return sticker && <img className="hu-sticker" src={iconUrl(sticker)} alt="" />;
          }}
        />
      </div>
      <div className="hu-case">
        {spec.pens.length > 1 && (
          <div className="hu-pens" role="group" aria-label="pens">
            {spec.pens.map((p, i) => (
              <button key={p.name} type="button" data-look={p.cut ? "cut" : i} aria-pressed={i === pen} onClick={() => setPen(i)}>
                {p.name}
              </button>
            ))}
          </div>
        )}
        <div className="hu-note" data-tone={wrongIdea || (marked && !right && !spec.quiet) ? "no" : chosen || (right && !spec.quiet) ? "yes" : undefined} aria-live="polite">
          {!spec.quiet && <img key={last} src={iconUrl(chosen ? "check-mark-button" : wrongIdea ? "thinking-face" : (right && clue?.picture) || (marked && !right ? "thinking-face" : "magnifying-glass-tilted-left"))} alt="" />}
          <p>{note()}</p>
        </div>
      </div>
      {spec.ideas && (
        <div className="hu-ideas" ref={ideas} role="group" aria-label="ideas">
          {!!left && <p>{`Find ${left}${found.length && !spec.quiet ? " more" : ""}, then choose.`}</p>}
          {spec.ideas.map((i) => (
            <button key={i.name} type="button" disabled={!!left} aria-pressed={work.idea === i.name} data-no={(work.idea === i.name && !!wrongIdea) || undefined} onClick={() => change({ ...work, idea: i.name })}>
              {i.picture && <img src={iconUrl(i.picture)} alt="" />}
              {i.name}
            </button>
          ))}
        </div>
      )}
      <div className="w-check">
        <Button className="btn btn-soft" onClick={() => void speak(read)}>
          🔊 Read it
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
