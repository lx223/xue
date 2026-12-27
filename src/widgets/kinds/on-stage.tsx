// The stage: choose what to say, how loud, how fast and in what mood. It is said just like that, and the listeners react.
// Each line that works opens the next. It serves for performing, for telling a story again, and for talking with somebody.
import { Button } from "@ui-sdk/react/button";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { canSay, choicesOf, type Dial, dialsOf, isSaidRight, MOODS, type Mood, offKey, reactionTo, type Said, type StageWork } from "../../core/making/acting";
import type { IconName } from "../../core/content/icon-names";
import { speak, stopSpeaking } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { defineWidget } from "../types";

const ASKS: Record<Dial, string> = { words: "What should you say?", pause: "Before it?", volume: "How loud?", pace: "How fast?", mood: "What mood?" };
const SIGNS: Record<string, IconName> = { whisper: "shushing-face", normal: "speaking-head", loud: "loudspeaker", slowly: "snail", steadily: "person-walking", quickly: "rabbit", "straight on": "right-arrow", "stop first": "raised-hand" };
const VOLUME: Record<string, number> = { whisper: 0.35, normal: 0.7, loud: 1 };
const RATE: Record<string, number> = { slowly: 0.8, steadily: 1, quickly: 1.3 };
const STOP_MS = 900;

export const widget = defineWidget("on-stage", ({ spec, onAnswer, onWork }) => {
  const { moments, quiet } = spec;
  const [work, setWork] = useState<StageWork>(spec.start);
  const [at, setAt] = useState(() => Math.max(0, moments.findIndex((m, i) => !isSaidRight(m, spec.start.said[i]))));
  // What is on: the listener's question, the line being said, or nothing any more, so that the listeners react.
  const [on, setOn] = useState<"asks" | "line">();
  const turn = useRef(0);
  const report = useRef(onWork);
  useEffect(() => {
    report.current = onWork;
  });
  useEffect(
    () => () => {
      turn.current = -1; // it has left the screen: stop what it was saying
      stopSpeaking();
    },
    [],
  );

  const m = moments[at];
  const said = work.said[at];
  const line = m.line ?? said.words;
  const ready = canSay(m, said);
  const right = isSaidRight(m, said);
  const off = ready && !on ? offKey(m, said) : undefined;
  const reacting = ready && !on && !quiet;
  const allRight = moments.every((x, i) => (quiet ? canSay(x, work.said[i]) : isSaidRight(x, work.said[i])));

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const perform = async (i: number, how: Said, next: StageWork) => {
    const mine = ++turn.current;
    setOn("line");
    if (how.pause === "stop first") await wait(STOP_MS);
    if (turn.current !== mine) return;
    await speak(moments[i].line ?? how.words!, { how: { volume: VOLUME[how.volume ?? "loud"], rate: RATE[how.pace ?? "steadily"] } });
    if (turn.current !== mine) return;
    setOn(undefined);
    report.current?.(next);
  };
  const choose = (dial: Dial, value: string) => {
    const now = { ...said, [dial]: value };
    const next = { said: work.said.map((x, i) => (i === at ? now : x)) };
    setWork(next);
    if (canSay(m, now)) void perform(at, now, next);
    else {
      turn.current++;
      setOn(undefined);
      onWork?.(next);
    }
  };
  const goTo = (i: number) => {
    turn.current++;
    stopSpeaking();
    setOn(undefined);
    setAt(i);
  };
  const hearAsk = async () => {
    const mine = ++turn.current;
    setOn("asks");
    await speak(m.asks!.text);
    if (turn.current === mine) setOn(undefined);
  };

  const mood = said.mood && MOODS[said.mood as Mood];
  const face: IconName = !reacting ? "thinking-face" : right ? (m.feel ?? "clapping-hands") : off === "words" || off === "mood" ? "confused-face" : said.volume === "loud" && off === "volume" ? "astonished-face" : "yawning-face";
  const props = moments.filter((x, i) => x.prop && !quiet && isSaidRight(x, work.said[i]) && (i !== at || !on)).map((x) => x.prop!);
  const words = line?.split(" ") ?? [];

  return (
    <div className="widget-choice os">
      <div className="os-stage" data-place={spec.place ?? "stage"} role="img" aria-label={`${m.name ?? "Somebody"} on the ${spec.place === "stage" || !spec.place ? "stage" : "scene"}${line ? `, saying: ${line}` : ""}`}>
        {spec.title && <h3>{spec.title}</h3>}
        <div className="os-props">
          {props.map((p, i) => (
            <img key={`${p}${i}`} src={iconUrl(p)} alt="" />
          ))}
        </div>
        <div className="os-scene">
          <div className="os-actor" data-now={on === "line" || undefined} data-volume={said.volume} data-pace={said.pace}>
            <img src={iconUrl(m.who)} alt="" />
            {mood && <img className="os-mood" src={iconUrl(mood)} alt="" />}
            {m.name && <span>{m.name}</span>}
          </div>
          <div className="os-say">
            {m.asks && (
              <p className="os-asks" data-now={on === "asks" || undefined}>
                <img src={iconUrl(m.asks.who)} alt="" />
                {m.asks.text}
              </p>
            )}
            <p className="os-line" key={on === "line" ? `${at}-${turn.current}` : "still"} data-now={on === "line" || undefined} data-volume={said.volume} data-pace={said.pace} data-empty={!line || undefined}>
              {said.pause === "stop first" && <i>. . . </i>}
              {line ? words.map((w, i) => <span key={i} style={{ "--n": i } as CSSProperties}>{`${w} `}</span>) : "?"}
            </p>
          </div>
        </div>
        {spec.listeners && (
          <div className="os-seats">
            {spec.listeners.map((l, i) => (
              <span key={i} style={{ "--n": i } as CSSProperties} data-tone={reacting ? (right ? "yes" : "no") : undefined}>
                <img src={iconUrl(l)} alt="" />
                {reacting && <img className="os-face" src={iconUrl(face)} alt="" />}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="os-desk">
        {(m.cue || reacting) && (
          <div className="os-note" data-tone={reacting ? (right ? "yes" : "no") : undefined} aria-live="polite">
            <img src={iconUrl(reacting ? (right ? (m.feel ?? "clapping-hands") : face) : "scroll")} alt="" />
            <p>{reacting ? reactionTo(m, said) : m.cue}</p>
          </div>
        )}
        {moments.length > 1 && (
          <div className="os-lines" role="group" aria-label="lines">
            {moments.map((x, i) => {
              const done = quiet ? canSay(x, work.said[i]) : isSaidRight(x, work.said[i]);
              const open = i === at || done || moments.slice(0, i).every((y, k) => (quiet ? canSay(y, work.said[k]) : isSaidRight(y, work.said[k])));
              return (
                <button key={i} type="button" aria-pressed={i === at} disabled={!open} data-done={done || undefined} data-next={(!done && open && i !== at) || undefined} onClick={() => goTo(i)}>
                  {`Line ${i + 1}`}
                  {done && <span aria-hidden>{quiet ? " •" : "⭐"}</span>}
                </button>
              );
            })}
          </div>
        )}
        {dialsOf(m).map((d) => (
          <div key={d} className="os-dial" data-dial={d} role="group" aria-label={ASKS[d]}>
            <p>{ASKS[d]}</p>
            {choicesOf(spec, m, d).map((v) => (
              <button key={v} type="button" aria-pressed={said[d] === v} data-no={(reacting && off === d && said[d] === v) || undefined} onClick={() => choose(d, v)}>
                {d !== "words" && <img src={iconUrl(d === "mood" ? MOODS[v as Mood] : SIGNS[v])} alt="" />}
                {v}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="w-check">
        {m.asks && !ready && (
          <Button className="btn btn-soft" onClick={() => void hearAsk()}>
            🔊 Hear them
          </Button>
        )}
        {ready && (
          <Button className="btn btn-soft" onClick={() => void perform(at, said, work)}>
            🔊 Again
          </Button>
        )}
        {allRight || moments.length === 1 || !(quiet ? ready : right) ? (
          <Button className="btn btn-go" onClick={() => onAnswer(work)}>
            Check ✓
          </Button>
        ) : (
          <Button className="btn btn-go" disabled={!!on} onClick={() => goTo(moments.findIndex((x, i) => (quiet ? !canSay(x, work.said[i]) : !isSaidRight(x, work.said[i]))))}>
            Next line ▶
          </Button>
        )}
      </div>
    </div>
  );
});
