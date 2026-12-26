// A small word processor. Tap a word to pick it, or slide across several; then a button changes how they look. A real
// text cursor is too fiddly for small fingers, and a phone puts its own menu over picked text, so the page is made of
// words that behave like buttons, and typing happens a line at a time.
import { Button } from "@ui-sdk/react/button";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";
import type { IconName } from "../../core/content/icon-names";
import { addLine, allMarked, type Doc, erase, hasWords, type Ink, INKS, isIn, type Line, lineText, makePlain, type Mark, moveLine, type Place, places, readDoc, resize, retype, setColour, toggleMark, type Word } from "../../core/doc/doc";
import type { DocTool } from "../../core/doc/schema";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const MARK_BUTTONS: { mark: Mark; letter: string; key: string }[] = [
  { mark: "bold", letter: "B", key: "b" },
  { mark: "italic", letter: "I", key: "i" },
  { mark: "underline", letter: "U", key: "u" },
];
const MAX_LINES = 10;
const NOTHING_PICKED = "Tap a word first. Then press a button.";

const placeOf = (el: Element | null): Place | undefined => {
  const at = el?.closest<HTMLElement>("[data-place]")?.dataset.place?.split(".").map(Number);
  return at && { line: at[0], word: at[1] };
};

/** The first and last places of a line, as indexes into `all`. */
const lineRange = (all: Place[], line: number): [number, number] => {
  const from = all.findIndex((p) => p.line === line);
  return [from, from + all.filter((p) => p.line === line).length - 1];
};

export const widget = defineWidget("text-editor", ({ spec, onAnswer, onWork }) => {
  const { tools, pictures, goals } = spec;
  const [doc, setDoc] = useState<Doc>(() => readDoc(spec.start));
  const [past, setPast] = useState<Doc[]>([]);
  const [range, setRange] = useState<[number, number]>(); // where picking began and where it has got to, as indexes into `all`
  const [typing, setTyping] = useState<number>(); // the line being typed
  const [choosing, setChoosing] = useState(false); // the pictures are open
  const [note, setNote] = useState("");
  const page = useRef<HTMLDivElement>(null);
  const sliding = useRef(false);

  const all = places(doc);
  const picked = range ? all.slice(Math.min(...range), Math.max(...range) + 1) : [];
  const has = (t: DocTool) => tools.includes(t);
  const line = picked[0]?.line;

  const change = (next: Doc) => {
    if (next === doc) return;
    setPast([...past, doc]);
    setDoc(next);
    setNote("");
    onWork?.(next);
  };
  const undo = () => {
    const before = past.at(-1);
    if (!before) return;
    setPast(past.slice(0, -1));
    setDoc(before);
    setRange(undefined);
    onWork?.(before);
  };
  /** Do something to the picked words, or say that some have to be picked first. */
  const withPicked = (f: (picked: Place[]) => void) => (picked.length ? f(picked) : setNote(NOTHING_PICKED));
  const restyle = (f: (doc: Doc, picked: Place[]) => Doc) => withPicked((p) => change(f(doc, p)));

  // ---- picking: tap one word, slide over several, or shift and the arrow keys
  const indexOf = (p: Place | undefined) => (p ? all.findIndex((x) => x.line === p.line && x.word === p.word) : -1);
  const pickFrom = (e: PointerEvent) => {
    const i = indexOf(placeOf(e.target as Element));
    if (i < 0) return setRange(undefined);
    setNote("");
    if (e.shiftKey && range) return setRange([range[0], i]);
    if (range && range[0] === i && range[1] === i) return setRange(undefined); // a second tap lets it go
    sliding.current = true;
    setRange([i, i]);
  };
  const slide = (e: PointerEvent) => {
    if (!sliding.current || !range) return;
    const i = indexOf(placeOf(document.elementFromPoint(e.clientX, e.clientY)));
    if (i >= 0 && i !== range[1]) setRange([range[0], i]);
  };
  /** Safari on a Mac doesn't focus a button that is pressed, and the keyboard shortcuts need the focus in here. */
  const letGo = (e: PointerEvent) => {
    sliding.current = false;
    (e.target as Element).closest<HTMLElement>("[data-place]")?.focus({ preventScroll: true });
  };
  const pickLine = (n: number) => {
    setNote("");
    setRange(lineRange(all, n));
  };
  const onKey = (e: KeyboardEvent) => {
    const mark = (e.ctrlKey || e.metaKey) && MARK_BUTTONS.find((m) => m.key === e.key.toLowerCase() && has(m.mark));
    if (mark) {
      e.preventDefault();
      return restyle((d, p) => toggleMark(d, p, mark.mark));
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      return undo();
    }
    const i = indexOf(placeOf(e.target as Element));
    if (i < 0) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setRange(range && range[0] === i && range[1] === i ? undefined : [i, i]);
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const to = Math.min(all.length - 1, Math.max(0, i + (e.key === "ArrowRight" ? 1 : -1)));
      page.current?.querySelector<HTMLElement>(`[data-place="${all[to].line}.${all[to].word}"]`)?.focus();
      if (e.shiftKey) setRange([range?.[0] ?? i, to]);
    }
  };

  // ---- typing: the picked line, or a new one at the end
  const startTyping = () => {
    setNote("");
    if (line !== undefined && hasWords(doc[line])) return setTyping(line);
    if (doc.length >= MAX_LINES) return setNote("The page is full. Tap a line to change it.");
    setTyping(line === undefined ? doc.length : line + 1);
  };
  const isNew = typing !== undefined && (typing >= doc.length || typing !== line);
  const stopTyping = (text: string) => {
    if (typing === undefined) return;
    setTyping(undefined);
    setRange(undefined);
    if (!isNew) {
      if (text.trim() !== lineText(doc[typing])) change(retype(doc, typing, text));
    } else if (text.trim()) change(addLine(doc, typing - 1, readDoc([text])[0]));
  };
  const addPicture = (picture: IconName) => {
    setChoosing(false);
    if (doc.length >= MAX_LINES) return setNote("The page is full. Take something off first.");
    change(addLine(doc, line ?? doc.length - 1, { picture }));
    setRange(undefined);
  };
  const shift = (by: 1 | -1) =>
    withPicked(([p]) => {
      const next = moveLine(doc, p.line, by);
      if (next === doc) return;
      change(next);
      setRange(lineRange(places(next), p.line + by)); // it stays picked, to move again
    });

  const editing = typing !== undefined && <TypeLine key="typing" text={isNew ? "" : lineText(doc[typing])} onDone={stopTyping} />;
  const tool = (t: DocTool, label: string, face: ReactNode, onClick: () => void, pressed?: boolean) =>
    has(t) && (
      <button key={label} type="button" className="te-tool" data-tool={t} aria-label={label} title={label} aria-pressed={pressed} disabled={typing !== undefined} onClick={onClick}>
        {face}
      </button>
    );

  return (
    <div className="widget-choice te">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="te-app" tabIndex={-1} onKeyDown={onKey}>
        <div className="te-bar" role="toolbar" aria-label="change the page">
          {MARK_BUTTONS.map(({ mark, letter }) => tool(mark, mark, <span className={`te-${mark}`}>{letter}</span>, () => restyle((d, p) => toggleMark(d, p, mark)), allMarked(doc, picked, mark)))}
          {tool("size", "smaller", <span className="te-a-small">A<sup>−</sup></span>, () => restyle((d, p) => resize(d, p, -1)))}
          {tool("size", "bigger", <span className="te-a-big">A<sup>+</sup></span>, () => restyle((d, p) => resize(d, p, 1)))}
          {has("colour") && (
            <span className="te-inks" role="group" aria-label="colours">
              {INKS.map((ink: Ink) => tool("colour", ink, <i className={`te-ink te-ink-${ink}`} />, () => restyle((d, p) => setColour(d, p, ink))))}
            </span>
          )}
          {tool("plain", "make it plain", <span className="te-word-tool">Plain</span>, () => restyle(makePlain))}
          {tool("type", "type words", <span className="te-word-tool">⌨ Type</span>, startTyping)}
          {tool("picture", "add a picture", <span className="te-word-tool">🖼 Picture</span>, () => setChoosing(!choosing), choosing)}
          {tool("move", "move up", "▲", () => shift(-1))}
          {tool("move", "move down", "▼", () => shift(1))}
          {tool("delete", "delete", "✕", () => withPicked((p) => { change(erase(doc, p)); setRange(undefined); }))}
          <button type="button" className="te-tool" aria-label="undo" title="undo" disabled={!past.length || typing !== undefined} onClick={undo}>↶</button>
        </div>
        {choosing && (
          <div className="te-pictures" role="group" aria-label="pictures">
            {pictures?.map((p) => (
              <button key={p} type="button" className="te-tool te-picture-tool" aria-label={`add ${nameOf(p)}`} onClick={() => addPicture(p)}>
                <img src={iconUrl(p)} alt="" />
              </button>
            ))}
          </div>
        )}
        <div className="te-page" ref={page} role="group" aria-label="your page" onPointerDown={pickFrom} onPointerMove={slide} onPointerUp={letGo} onPointerCancel={() => (sliding.current = false)}>
          {doc.map((l, n) =>
            typing === n && !isNew ? (
              editing
            ) : (
              <div key={n}>
                {typing === n && isNew && editing}
                <LineView line={l} n={n} picked={picked} onPickLine={pickLine} />
              </div>
            ),
          )}
          {typing !== undefined && typing >= doc.length && editing}
        </div>
      </div>
      <p className="widget-help te-note" aria-live="polite">
        {note}
      </p>
      <Button className="btn btn-go w-check" disabled={typing !== undefined} onClick={() => onAnswer(doc)}>
        {goals.length ? "Check ✓" : "I'm done ✓"}
      </Button>
    </div>
  );
});

const nameOf = (p: IconName) => p.replaceAll("-", " ");

function LineView({ line, n, picked, onPickLine }: { line: Line; n: number; picked: Place[]; onPickLine: (n: number) => void }) {
  const at = (word: number) => ({ "data-place": `${n}.${word}`, "aria-pressed": isIn({ line: n, word }, picked) });
  return (
    <div className="te-line">
      <button type="button" className="te-handle" aria-label={`pick line ${n + 1}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => onPickLine(n)}>
        ▸
      </button>
      {hasWords(line) ? (
        <span className="te-words">
          {line.words.map((w, i) => (
            <button key={i} type="button" {...at(i)} className={`te-word ${lookClass(w)}`}>
              {w.t}
            </button>
          ))}
        </span>
      ) : (
        <button type="button" {...at(0)} className="te-picture" aria-label={`picture: ${nameOf(line.picture)}`}>
          <img src={iconUrl(line.picture)} alt="" draggable={false} />
        </button>
      )}
    </div>
  );
}

const lookClass = (w: Word) => [w.bold && "te-bold", w.italic && "te-italic", w.underline && "te-underline", `te-${w.size ?? "normal"}`, `te-text-${w.colour ?? "black"}`].filter(Boolean).join(" ");

function TypeLine({ text, onDone }: { text: string; onDone: (text: string) => void }) {
  const [value, setValue] = useState(text);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  return (
    <form
      className="te-typing"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onSubmit={(e) => {
        e.preventDefault();
        onDone(value);
      }}
    >
      <input ref={input} value={value} maxLength={40} aria-label="type your words" autoComplete="off" onChange={(e) => setValue(e.target.value)} />
      <button type="submit" className="te-tool">
        OK
      </button>
    </form>
  );
}
