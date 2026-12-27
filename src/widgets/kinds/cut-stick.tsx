// Cut and stick: tap a strip to stick it on the page, then move it up or down. Read it out, and the reader stops at the
// first thing that doesn't make sense. On a page of facts under headings, tap a strip, then its heading.
import { Button } from "@ui-sdk/react/button";
import { type DragEvent, useEffect, useRef, useState } from "react";
import type { IconName } from "../../core/content/icon-names";
import { firstTrouble, missing, sharedLetters, sheetCount, stick, type StripsWork, troubleWith } from "../../core/making/strips";
import { speak, stopSpeaking } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { defineWidget } from "../types";

interface Note {
  text: string;
  pictures?: IconName[];
  bad?: boolean;
}

export const widget = defineWidget("cut-stick", ({ spec, onAnswer, onWork }) => {
  const { look, strips, sheets, quiet } = spec;
  const many = sheetCount(spec) > 1;
  const [work, setWork] = useState<StripsWork>(spec.start);
  const [held, setHeld] = useState<number>();
  const [note, setNote] = useState<Note>();
  const [reading, setReading] = useState<number>(); // the strip that is being read out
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

  const say = async (mine: number, n: Note) => {
    setNote(n);
    setNow(true);
    await speak(n.text);
    return run.current === mine;
  };
  /** Reads the page out, and stops where it goes wrong. It only hands the work on once it was read to the end. */
  const read = async (w: StripsWork) => {
    const mine = ++run.current;
    const trouble = firstTrouble(spec, w);
    const all = w.on.flat();
    // straight to the trouble, with the strip before it, or it takes too long to hear what is wrong
    const from = trouble ? Math.max(0, all.indexOf(trouble.strip) - 1) : 0;
    setHeld(undefined);
    for (const i of all.slice(from, trouble ? all.indexOf(trouble.strip) + 1 : undefined)) {
      setReading(i);
      if (!(await say(mine, { text: strips[i].text, pictures: strips[i].pictures }))) return;
    }
    if (trouble) {
      if (!(await say(mine, { text: trouble.says, bad: true }))) return;
    } else {
      setReading(undefined);
      if (missing(spec, w).length && !(await say(mine, { text: "Something is missing! Look at the strips that are left.", bad: true }))) return;
    }
    setNow(false);
    report.current?.(w);
  };
  /** The strips changed places. `added`: one was just stuck on. */
  const change = (next: StripsWork, added?: number) => {
    setWork(next);
    setReading(undefined);
    if (quiet) return onWork?.(next);
    const done = !missing(spec, next).length;
    const fine = done && !firstTrouble(spec, next);
    if (many && added !== undefined) {
      const mine = ++run.current;
      void say(mine, { text: strips[added].text, pictures: strips[added].pictures }).then((still) => {
        if (!still) return;
        setNow(false);
        if (fine) report.current?.(next);
      });
    } else if (fine || (done && added !== undefined)) void read(next);
    else {
      // on the way there, nothing talks over the child, but the page has to be read again
      run.current++;
      stopSpeaking();
      setNow(false);
      setNote(done ? { text: "You moved it. Now read it again!" } : undefined);
    }
  };
  const put = (i: number, sheet: number, place?: number) => {
    setHeld(undefined);
    const next = stick(work, i, sheet, place);
    const wrong = many && !quiet && sheet >= 0 && troubleWith(spec, next, i);
    if (!wrong) return change(next, work.on.flat().includes(i) ? undefined : i);
    const mine = ++run.current;
    void say(mine, { text: wrong, bad: true }).then((still) => still && setNow(false));
  };
  const take = (i: number) => {
    if (!many && !work.on[0].includes(i)) return put(i, 0);
    setHeld(held === i ? undefined : i);
    if (many && held !== i) void speak(strips[i].text);
  };
  const move = (i: number, sheet: number, by: number) => {
    const place = work.on[sheet].indexOf(i) + by;
    if (place < 0 || place >= work.on[sheet].length) return;
    change(stick(work, i, sheet, place));
    setHeld(i);
  };
  const drop = (sheet: number, place?: number) => ({
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const i = Number(e.dataTransfer.getData("text/plain") || Number.NaN);
      if (strips[i]) put(i, sheet, place);
    },
  });
  const words = (i: number, sheet?: number) => {
    const { text } = strips[i];
    const above = sheet === undefined || look !== "shelf" || many ? undefined : work.on[sheet][work.on[sheet].indexOf(i) - 1];
    if (above === undefined || quiet) return <span>{text}</span>;
    const n = sharedLetters(strips[above].text, text); // this letter decides where it goes
    return (
      <span>
        {text.slice(0, n)}
        <mark>{text[n]}</mark>
        {text.slice(n + 1)}
      </span>
    );
  };
  const strip = (i: number, sheet?: number) => (
    <button key={strips[i].text} type="button" className="sk-strip" data-reading={reading === i || undefined} data-bad={(reading === i && note?.bad) || undefined} aria-pressed={held === i} onClick={() => take(i)} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}>
      {words(i, sheet)}
    </button>
  );
  const table = strips.map((_, i) => i).filter((i) => !work.on.flat().includes(i));
  const start = many ? "Tap a strip, then tap where it belongs." : !table.length ? "Tap a strip, then move it up or down." : look === "shelf" ? "Tap a word to put it on the list." : "Tap a strip to stick it on the page.";

  return (
    <div className="widget-choice sk" data-look={look} data-many={many || undefined}>
      {spec.title && <h3>{spec.title}</h3>}
      {!quiet && (
        <div className="sk-note" aria-live="polite" data-bad={note?.bad} data-now={now || undefined}>
          {note?.pictures && <span>{note.pictures.map((p, i) => <img key={i} src={iconUrl(p)} alt="" />)}</span>}
          <p>{note?.text ?? start}</p>
        </div>
      )}
      <div className="sk-sheets">
        {work.on.map((on, sheet) => (
          <section key={sheet} className="sk-sheet" aria-label={sheets?.[sheet].name ?? "the page"} {...drop(sheet)}>
            {many && (
              <button type="button" className="sk-name" data-held={held !== undefined || undefined} aria-label={`stick on: ${sheets![sheet].name}`} onClick={() => (held === undefined ? void speak(sheets![sheet].name) : put(held, sheet))}>
                {sheets![sheet].picture && <img src={iconUrl(sheets![sheet].picture)} alt="" />}
                <span>{sheets![sheet].name}</span>
              </button>
            )}
            <ol>
              {on.map((i, place) => (
                <li key={strips[i].text} data-right={strips[i].right || undefined} {...drop(sheet, place)}>
                  {strip(i, sheet)}
                  {held === i && (
                    <div className="sk-tools">
                      {!many && (
                        <>
                          <button type="button" aria-label="move it up" disabled={!place} onClick={() => move(i, sheet, -1)}>
                            ▲ Up
                          </button>
                          <button type="button" aria-label="move it down" disabled={place === on.length - 1} onClick={() => move(i, sheet, 1)}>
                            ▼ Down
                          </button>
                        </>
                      )}
                      <button type="button" aria-label="take it off" onClick={() => put(i, -1)}>
                        ✂ Off
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
            {!on.length && !many && <p>{look === "shelf" ? "Your list goes here." : "Your page is empty."}</p>}
          </section>
        ))}
      </div>
      <div className="sk-table" role="group" aria-label="strips to stick" {...drop(-1)}>
        {table.map((i) => strip(i))}
      </div>
      <div className="w-check">
        {!quiet && !many && (
          <button type="button" className="btn btn-soft" disabled={!work.on.flat().length} onClick={() => void read(work)}>
            🔊 Read it
          </button>
        )}
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
