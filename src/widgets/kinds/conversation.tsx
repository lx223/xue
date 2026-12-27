// A conversation: somebody speaks, the child chooses what to say or do next, and hears what they make of it. A reply that
// fits keeps the talk going; one that doesn't falls flat, and can be taken back.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { IconName } from "../../core/content/icon-names";
import { fitsAll, fitsNow, isAnswered, needOf, type Pin, pickIn, type Reply, type TalkWork } from "../../core/making/talking";
import { speak, stopSpeaking } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { defineWidget } from "../types";

/** A line of the talk. `who` is a person, "you", or nobody for what is going on. */
interface Line {
  who?: number | "you";
  text: string;
  picture?: IconName;
  face?: IconName;
  pin?: Pin;
  does?: boolean;
  slip?: boolean;
}

export const widget = defineWidget("conversation", ({ spec, onAnswer, onWork }) => {
  const { turns, people, board, quiet } = spec;
  const [work, setWork] = useState<TalkWork>(spec.start);
  // A reply that fell flat: it is shown with its answer until another one is chosen.
  const [slip, setSlip] = useState<{ turn: number; reply: Reply }>();
  const [tried, setTried] = useState<string[]>([]);
  const at = turns.findIndex((t, i) => !(quiet ? isAnswered : fitsAll)(t, work.said[i]));

  const last = (upTo: number) => turns.slice(0, upTo + 1).flatMap((t) => t.heard ?? []).at(-1)?.who ?? 0;
  const linesOf = (w: TalkWork, off = slip): Line[] => {
    const out: Line[] = [];
    for (const [i, t] of turns.entries()) {
      if (i && !(quiet ? isAnswered : fitsAll)(turns[i - 1], w.said[i - 1])) break;
      if (t.cue) out.push({ text: t.cue });
      out.push(...(t.heard ?? []));
      const say = (r: Reply, flat?: boolean) => {
        out.push({ who: "you", text: r.text, picture: r.picture, does: t.does, slip: flat, pin: flat || quiet ? undefined : r.pin });
        // for things to do in order, what comes back is only for doing them too soon
        if (!quiet && r.back && (flat || !t.order)) out.push({ who: r.by ?? last(i), text: r.back, face: r.face ?? (flat ? "confused-face" : "grinning-face"), slip: flat });
      };
      for (const x of w.said[i]) say(t.replies.find((r) => r.text === x)!);
      if (off?.turn === i) say(off.reply, true);
    }
    return out;
  };
  const lines = linesOf(work);
  const [shown, setShown] = useState(lines.length); // how many have been said so far
  const [now, setNow] = useState<number>(); // the one being said
  const heardAll = shown >= lines.length;

  const run = useRef(0);
  const report = useRef(onWork);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    report.current = onWork;
  });
  useEffect(
    () => () => {
      run.current = -1; // it has left the screen: stop what it was saying
      stopSpeaking();
    },
    [],
  );
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [shown, lines.length]);

  /** Says the lines from here on, one by one. What to choose next is there as soon as the last one starts. */
  const tell = async (all: Line[], from: number, done?: () => void, repeat = false) => {
    const mine = ++run.current;
    for (let i = from; i < all.length; i++) {
      setShown((s) => (repeat ? Math.max(s, i + 1) : i + 1));
      setNow(i);
      if (!all[i].does) await speak(all[i].text);
      if (run.current !== mine) return;
    }
    setNow(undefined);
    done?.();
  };
  const choose = (reply: Reply) => {
    const t = turns[at] ?? turns.at(-1)!;
    const i = turns.indexOf(t);
    const said = work.said[i];
    if (quiet) {
      const next = { said: work.said.map((x, k) => (k === i ? pickIn(t, said, reply.text) : x)) };
      setWork(next);
      onWork?.(next);
      const all = linesOf(next);
      if (all.length > lines.length) void tell(all, lines.length);
      else {
        run.current++;
        setNow(undefined);
        setShown(all.length);
        if (next.said[i].includes(reply.text)) void speak(reply.text);
        else stopSpeaking();
      }
      return;
    }
    const base = linesOf(work, undefined).length;
    if (!fitsNow(t, said, reply.text)) {
      const flat = { turn: i, reply };
      setSlip(flat);
      setTried([...tried, reply.text]);
      void tell(linesOf(work, flat), base);
      return;
    }
    const next = { said: work.said.map((x, k) => (k === i ? [...x, reply.text] : x)) };
    setSlip(undefined);
    setWork(next);
    if (fitsAll(t, next.said[i]) || t.order) setTried([]);
    // the work is handed on once it has been heard, or a lesson would move on before the answer
    void tell(linesOf(next, undefined), base, () => report.current?.(next));
  };

  // In a question, the last turn stays open, so that its answer can be changed.
  const open = at >= 0 ? at : quiet ? turns.length - 1 : -1;
  const turn = turns[open];
  const chosen = turn ? work.said[open] : [];
  const visible = lines.slice(0, shown);
  const faceOf = (i: number) => visible.filter((l) => l.who === i).at(-1)?.face;
  const pins = visible.flatMap((l) => l.pin ?? []);
  const passes = work.said.flat().length;
  const again = () => {
    const from = visible.map((l) => l.who).lastIndexOf("you") + 1;
    void tell(lines, visible[from] ? from : 0, () => report.current?.(work), true);
  };
  // In a question: back to the turn before.
  const undo = () => {
    const i = work.said.map((x) => x.length > 0).lastIndexOf(true);
    const next = { said: work.said.map((x, k) => (k === i ? [] : x)) };
    run.current++;
    stopSpeaking();
    setNow(undefined);
    setWork(next);
    setShown(linesOf(next).length);
    onWork?.(next);
  };

  return (
    <div className="widget-choice cv">
      <div className="cv-room" data-place={spec.place ?? "school"}>
        {spec.title && <h3>{spec.title}</h3>}
        <div className="cv-people">
          {people.map((p, i) => (
            <figure key={p.name} data-now={(now !== undefined && lines[now]?.who === i) || undefined}>
              <img src={iconUrl(p.picture)} alt="" />
              {faceOf(i) && <img className="cv-face" key={faceOf(i)} src={iconUrl(faceOf(i)!)} alt="" />}
              <figcaption>{p.name}</figcaption>
            </figure>
          ))}
          {spec.rally && (
            <p className="cv-ball" data-flat={!!slip || undefined} data-side={passes % 2}>
              <img src={iconUrl("soccer-ball")} alt="" />
              {slip ? "Oops!" : `${passes} in a row`}
            </p>
          )}
          <figure className="cv-you" data-now={(now !== undefined && lines[now]?.who === "you") || undefined}>
            <img src={iconUrl(spec.you ?? "child")} alt="" />
            <figcaption>You</figcaption>
          </figure>
        </div>
        <div className="cv-log" ref={log} role="log" aria-label="What was said" tabIndex={0}>
          {visible.map((l, i) => (
            <p key={i} className={l.who === undefined ? "cv-cue" : l.who === "you" ? "cv-mine" : "cv-theirs"} data-now={now === i || undefined} data-does={l.does || undefined} data-slip={l.slip || undefined}>
              {typeof l.who === "number" && people.length > 1 && <b>{people[l.who].name}</b>}
              {l.picture && <img src={iconUrl(l.picture)} alt="" />}
              <span>{l.text}</span>
            </p>
          ))}
        </div>
      </div>
      {board && (
        <div className="cv-board" style={{ gridTemplateColumns: `repeat(${board.length}, minmax(0, 1fr))` }}>
          {board.map((name, i) => (
            <section key={name} aria-label={name}>
              <h4>{name}</h4>
              {pins
                .filter((p) => p.on === i)
                .map((p, k) => (
                  <p key={k}>
                    {p.picture && <img src={iconUrl(p.picture)} alt="" />}
                    {p.text}
                  </p>
                ))}
            </section>
          ))}
        </div>
      )}
      {turn && (
        <div className="cv-replies" role="group" aria-label="replies" data-pictures={turn.replies.every((r) => r.picture && r.text.length < 22) || undefined}>
          <p>
            {turn.ask ?? (turn.does ? "What do you do?" : "What do you say?")}
            {needOf(turn) > 1 && ` ${chosen.length} of ${needOf(turn)}`}
          </p>
          {turn.replies.map((r) => {
            const n = chosen.indexOf(r.text);
            return (
              <button
                key={r.text}
                type="button"
                disabled={!heardAll || (!quiet && n >= 0)}
                aria-pressed={n >= 0}
                data-no={(!quiet && tried.includes(r.text) && n < 0) || undefined}
                onClick={() => choose(r)}
              >
                {r.picture && <img src={iconUrl(r.picture)} alt="" />}
                <span>{r.text}</span>
                {n >= 0 && turn.order && <b aria-hidden>{n + 1}</b>}
              </button>
            );
          })}
        </div>
      )}
      <div className="w-check">
        <Button className="btn btn-soft" onClick={again}>
          🔊 Hear it
        </Button>
        {quiet && turns.length > 1 && (
          <Button className="btn btn-soft" disabled={!passes} onClick={undo}>
            ↩️ Undo
          </Button>
        )}
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
