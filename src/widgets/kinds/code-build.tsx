// Put a program together: tap a block to add it at the marked place, tap a placed block to move, change or remove it.
// Run shows what the program does, as often as the child likes, before Check hands it in. When the program is tried
// with several inputs or answers, each press of Run moves on to the next one.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";
import { blockText, codeRows, inputsText, runProgram, type CodeBlock, type CodeRow, type RunResult } from "../../core/code/program";
import { bump, insertAt, moveBlock, removeAt, slotAfter, type Slot } from "../../core/code/edit";
import { speak } from "../../ui/speech";
import { BlockFace, blockClass, CodeList, poseOf, WorldSVG, worldWidth } from "../../visuals/code";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const STEP_MS = 450;
const keyOf = (s: Slot) => `${s.list}#${s.index}`;

export const widget = defineWidget("code-build", ({ spec, onAnswer }) => {
  const { palette, world } = spec;
  const [code, setCode] = useState<CodeBlock[]>(spec.start ?? []);
  const [slot, setSlot] = useState<Slot>({ list: "", index: spec.start?.length ?? 0 });
  const [picked, setPicked] = useState<string>();
  const [run, setRun] = useState<{ result: RunResult; step: number; test?: string }>();
  const [tries, setTries] = useState(0);
  const [stuck, setStuck] = useState(false); // a block uses a variable that nothing has set yet

  useEffect(() => {
    if (!run || run.step >= run.result.trace.length) return;
    const t = setTimeout(() => setRun({ ...run, step: run.step + 1 }), STEP_MS);
    return () => clearTimeout(t);
  }, [run]);

  const change = (next: CodeBlock[]) => {
    setCode(next);
    setRun(undefined);
    setStuck(false);
  };
  const add = (b: CodeBlock) => {
    void speak(blockText(b));
    const { code: next, slot: to } = insertAt(code, slot, b);
    change(next);
    setSlot(to);
    setPicked(undefined);
  };
  const tapBlock = (r: CodeRow) => setPicked(picked === r.path ? undefined : r.path);
  const remove = () => {
    const { code: next, slot: to } = removeAt(code, picked!);
    change(next);
    setSlot(to);
    setPicked(undefined);
  };
  const shift = (by: -1 | 1) => {
    const moved = moveBlock(code, picked!, by);
    if (!moved) return;
    change(moved.code);
    setPicked(moved.path);
    setSlot(slotAfter(moved.path));
  };
  const nudge = (by: -1 | 1) => {
    const next = bump(code, picked!, by);
    if (next) change(next);
  };

  const start = () => {
    const cases = spec.cases ?? [];
    const now = cases.length ? tries % cases.length : 0;
    const given = [inputsText(cases[now]?.inputs), cases[now]?.answers?.length ? `you type ${cases[now].answers.join(", then ")}` : ""].filter(Boolean).join(", ");
    setTries(tries + 1);
    try {
      setRun({ result: runProgram(code, { world, ...cases[now] }), step: 0, test: given && `${cases.length > 1 ? `Test ${now + 1} of ${cases.length}: ` : ""}${given}` });
    } catch {
      setStuck(true);
    }
  };

  const at = run && run.step > 0 ? run.result.trace[run.step - 1] : undefined;
  const done = run && run.step >= run.result.trace.length;
  const said = stuck ? "It stopped. A block uses something that isn't set yet." : done && run.result.endless ? "It never stops!" : done && run.result.bumped ? "Bump! The robot hit something." : (at?.out.join("  •  ") || (done && !world ? "Nothing happens." : undefined));
  const pickedBlock = codeRows(code).find((r) => r.path === picked)?.block;
  const hasNumber = !!picked && (bump(code, picked, 1) !== undefined || bump(code, picked, -1) !== undefined);

  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="w-code">
        {world && (
          <div className="v-world" style={{ width: worldWidth(world) }}>
            <WorldSVG world={world} robot={at && poseOf(at)} trail={at?.trail} taken={at?.stars} />
          </div>
        )}
        <div className="w-code-side">
          <div className="w-script" role="group" aria-label="your program">
            <Script code={code} slot={slot} onSlot={(s) => { setSlot(s); setPicked(undefined); }} picked={picked} now={at?.path} onTap={tapBlock} />
          </div>
          <div className="w-tools" aria-live="polite">
            {pickedBlock ? (
              <>
                <Button className="btn btn-soft" aria-label="move up" onClick={() => shift(-1)}>▲</Button>
                <Button className="btn btn-soft" aria-label="move down" onClick={() => shift(1)}>▼</Button>
                {hasNumber && <Button className="btn btn-soft" aria-label="smaller number" onClick={() => nudge(-1)}>−</Button>}
                {hasNumber && <Button className="btn btn-soft" aria-label="bigger number" onClick={() => nudge(1)}>+</Button>}
                <Button className="btn btn-soft" aria-label="remove block" onClick={remove}>✕</Button>
              </>
            ) : (
              <span className="widget-help">{code.length ? "Tap a block to change it." : "Tap blocks to build your program."}</span>
            )}
          </div>
        </div>
        <div className="w-palette" role="group" aria-label="blocks to use">
          {palette.map((b, i) => (
            <button key={i} type="button" className={blockClass(b)} aria-label={`add ${blockText(b)}`} onClick={() => add(b)}>
              <BlockFace block={b} />
              {b.do === "if" && b.else && <span className="cb-text">… else</span>}
            </button>
          ))}
        </div>
      </div>
      {run?.test && <p className="cb-in">{run.test}</p>}
      <p className="w-code-said" aria-live="polite">{said}</p>
      <div className="w-code-go">
        <Button className="btn btn-soft" disabled={!code.length} onClick={start}>
          ▶ Run
        </Button>
        <Button className="btn btn-go" disabled={!code.length} onClick={() => onAnswer(code)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** The program with a marked place where the next block goes. Empty loops and ifs always show their place. */
function Script({ code, slot, onSlot, picked, now, onTap }: { code: CodeBlock[]; slot: Slot; onSlot: (s: Slot) => void; picked?: string; now?: string; onTap: (r: CodeRow) => void }) {
  const list = (blocks: CodeBlock[], at: string): React.ReactNode => (
    <div className="cb-list">
      {blocks.map((b, i) => {
        const path = `${at}${i}`;
        const here: Slot = { list: at, index: i };
        return (
          <div key={path} className="w-block">
            {keyOf(slot) === keyOf(here) && <Place slot={here} on onSlot={onSlot} />}
            <CodeList code={[{ ...b, ...("body" in b ? { body: [] } : {}), ...(b.do === "if" ? { then: [], else: undefined } : {}) } as CodeBlock]} picked={picked === path ? "0" : undefined} highlight={now === path ? "0" : undefined} onTap={(r) => onTap({ ...r, path })} />
            {(b.do === "repeat" || b.do === "until") && <div className="w-inside">{list(b.body, `${path}.`)}</div>}
            {b.do === "if" && <div className="w-inside">{list(b.then, `${path}.`)}</div>}
            {b.do === "if" && b.else && (
              <>
                <span className="cb cb-control cb-else">else</span>
                <div className="w-inside">{list(b.else, `${path}.e`)}</div>
              </>
            )}
          </div>
        );
      })}
      {(at !== "" || keyOf(slot) === keyOf({ list: at, index: blocks.length }) || !blocks.length) && (
        <Place slot={{ list: at, index: blocks.length }} on={keyOf(slot) === keyOf({ list: at, index: blocks.length })} onSlot={onSlot} />
      )}
      {at === "" && blocks.length > 0 && keyOf(slot) !== keyOf({ list: "", index: blocks.length }) && <Place slot={{ list: "", index: blocks.length }} onSlot={onSlot} />}
    </div>
  );
  return <>{list(code, "")}</>;
}

function Place({ slot, on, onSlot }: { slot: Slot; on?: boolean; onSlot: (s: Slot) => void }) {
  return (
    <button type="button" className="w-script-slot" data-slot={keyOf(slot)} aria-pressed={!!on} onClick={() => onSlot(slot)}>
      {on ? "next block goes here" : "add here"}
    </button>
  );
}
