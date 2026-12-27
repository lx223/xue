// A test bench: turn the dials, press Go and watch. The results draw a bar chart by themselves.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import { type Reading, rigOf, type RigName, runTest, type Settings, type TestWork, timesBefore, turnDial } from "../../core/making/experiment";
import { still } from "../../solids/Turn3D";
import { VisualView } from "../../visuals/views";
import { RIG_VIEWS, watchFor } from "../rigs";
import { playNoise, playNote } from "../studio-sounds";
import { defineWidget } from "../types";

const MOST_TESTS = 12;
const SHOWN = 4;
/** A dial with more letters than this gets its name on a row of its own. */
const ONE_ROW = 34;

export const widget = defineWidget("test-bench", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<TestWork>(spec.start);
  const [phase, setPhase] = useState<"ready" | "going" | "done">("ready");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const { dials, measures, most, read, says } = rigOf(spec);
  const { set, tests } = work;
  const change = (next: TestWork) => {
    setWork(next);
    onWork?.(next);
  };
  const before = phase === "done" ? timesBefore(tests, tests.length - 1) : timesBefore([...tests, set], tests.length);
  const ms = watchFor(spec.rig, set, before);
  const go = () => {
    setPhase("going");
    sound(spec.rig, set);
    timer.current = setTimeout(
      () => {
        setPhase("done");
        change(runTest(work));
      },
      still() ? 0 : ms + 100,
    );
  };
  const Rig = RIG_VIEWS[spec.rig];
  const busy = phase === "going";
  const moving = Object.entries(dials).filter(([id]) => !spec.stuck?.includes(id));
  // a bar is named after the dials that were turned, or after all of them if none was
  const turned = moving.filter(([id]) => tests.some((t) => t[id] !== tests[0][id]));
  const named = (t: Settings) => (turned.length ? turned : moving).map(([id, d]) => labelOf(d.name, d.options[t[id]])).join(", ");
  const bars = tests.flatMap((t, i) => read(t, timesBefore(tests, i)).map((r) => ({ ...r, i, name: r.of ?? (named(t) || `test ${i + 1}`) })));

  return (
    <div className="widget-choice tb">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="tb-rig">
        <svg viewBox="0 0 300 130" role="img" aria-label={Object.entries(dials).map(([id, d]) => `${d.name}: ${d.options[set[id]]}`).join("; ")}>
          <Rig key={phase === "ready" ? `ready ${JSON.stringify(set)}` : tests.length + (busy ? 1 : 0)} set={set} on={phase !== "ready"} ms={ms} before={before} />
        </svg>
        <p className="tb-says" aria-live="polite">
          {phase === "done" ? says(set, before) : ""}
        </p>
      </div>
      <div className="tb-dials">
        {moving.map(([id, { name, options }]) => (
          <div key={id} role="group" aria-label={name} data-long={(name + Object.values(options).join("")).length > ONE_ROW || undefined}>
            <span>{name}</span>
            {Object.entries(options).map(([x, label]) => (
              <button
                key={x}
                type="button"
                data-dial={id}
                data-to={x}
                aria-pressed={set[id] === x}
                disabled={busy}
                onClick={() => {
                  setPhase("ready");
                  change(turnDial(work, id, x));
                }}
              >
                {label}
              </button>
            ))}
          </div>
        ))}
      </div>
      {bars.length > 0 && (
        <ol className="tb-bars" aria-label={measures}>
          <li aria-hidden="true">{measures}</li>
          {bars.slice(-SHOWN).map((b, k) => (
            <li key={`${b.i} ${k}`}>
              <span>{b.name}</span>
              <i style={{ width: `${(b.value / most) * 100}%` }} />
              <b>{reading(b)}</b>
            </li>
          ))}
        </ol>
      )}
      <div className="w-check">
        <Button className={`btn ${tests.length > spec.start.tests.length ? "btn-soft" : "btn-go"}`} disabled={busy || tests.length >= MOST_TESTS} onClick={go}>
          ▶ Go
        </Button>
        <Button className={`btn ${tests.length > spec.start.tests.length ? "btn-go" : "btn-soft"}`} disabled={busy} onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** "3" on a dial called "Blocks" is "3 blocks". */
const labelOf = (dial: string, option: string) => (/^\d+$/.test(option) ? `${option} ${option === "1" ? dial.toLowerCase().replace(/s$/, "") : dial.toLowerCase()}` : option);
const reading = ({ value, unit }: Reading) => `${value} ${unit}`.trim();

function sound(rig: RigName, set: Settings) {
  if (rig === "ruler") playNote(rigOf({ rig }).read(set)[0].value, set.pluck === "hard" ? 1 : 0.2, 0.9);
  if (rig === "string") playNote(rigOf({ rig }).read(set)[0].value, 0.7, 0.9);
  if (rig === "drum") playNoise(set.hit === "hard" ? "bang" : "tap");
  if (rig === "bell" && set.through !== "none") playNote(880, 0.6, 1);
  if (rig === "walk") playNote(880, { 1: 1, 10: 0.25, 100: 0.05 }[set.far]! * (set.hit === "gentle" ? 0.3 : 1), 1);
}
