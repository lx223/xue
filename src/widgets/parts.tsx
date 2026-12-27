// Shared building blocks for widgets: the "respond" area (options / text / number pad), a time entry,
// a maths input with symbol keys, tap-to-place tiles, and SVG pointer helpers.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { Answer, ChoiceOption, Respond } from "../core/content/types";
import { MathError, parseEquation, parseExpression, type ParseOptions } from "../core/grader/algebra";
import { readInTurn, speak } from "../ui/speech";
import { useSayTile } from "./CardFace";
import { VisualView } from "../visuals/views";
import { useKeys } from "./keys";
import { Keypad, NumberPad } from "./NumberPad";

export { useKeys };
export { svgPoint } from "../visuals/layout";

/** What a choice option says aloud: its `say`, or (with readOptions) its label. */
export const spokenText = (o: ChoiceOption, readLabels?: boolean) => o.say ?? (readLabels ? o.label : undefined);
/** Accessible name: label, alt, say, value. */
export const optionName = (o: ChoiceOption) => o.label ?? o.alt ?? o.say ?? o.value;

/** Whether Pip reads these options aloud (and a tap selects instead of answering, so the child can listen first). */
export const listensFor = (options: ChoiceOption[], readOptions?: boolean) =>
  readOptions !== false && (readOptions === true || options.some((o) => o.say !== undefined));

/**
 * Option buttons shared by the choice widgets. Pictures may stand alone (no text label). Options with something to
 * say are spoken on tap and on keyboard focus, and — when `listen` — read in turn after the question, each one
 * highlighted as Pip says it.
 */
export function OptionTiles({
  options,
  picked = [],
  onTap,
  listen,
  readLabels,
  className = "choices",
  tileClass = "",
  pressable,
}: {
  options: ChoiceOption[];
  /** Tiles toggle (multi) or select-then-check: expose aria-pressed. */
  pressable?: boolean;
  picked?: string[];
  onTap: (value: string) => void;
  listen?: boolean;
  readLabels?: boolean;
  className?: string;
  tileClass?: string;
}) {
  const [reading, setReading] = useState(-1);
  const lines = options.map((o) => spokenText(o, readLabels));
  const key = lines.join("|");
  useEffect(() => {
    if (!listen) return;
    const idx = lines.map((l, i) => (l ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return;
    return readInTurn(
      idx.map((i) => lines[i] as string),
      (k) => setReading(k < 0 ? -1 : idx[k]),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listen, key]);
  const say = (i: number) => {
    const l = lines[i];
    if (l) void speak(l);
  };
  return (
    <div className={className}>
      {options.map((o, i) => (
        <Button
          key={o.value}
          className={`btn btn-choice ${tileClass} ${o.visual ? "has-visual" : ""} ${o.label === undefined && o.visual ? "picture-only" : ""} ${picked.includes(o.value) ? "picked" : ""} ${reading === i ? "reading" : ""}`}
          aria-label={o.label === undefined || o.alt ? optionName(o) : undefined}
          aria-pressed={pressable ? picked.includes(o.value) : undefined}
          onFocus={(e: React.FocusEvent<HTMLElement>) => {
            if (e.currentTarget.matches?.(":focus-visible")) say(i);
          }}
          onClick={() => {
            setReading(-1);
            say(i);
            onTap(o.value);
          }}
        >
          {o.visual && <VisualView visual={o.visual} />}
          {o.label !== undefined && <span>{o.label}</span>}
        </Button>
      ))}
    </div>
  );
}

/**
 * One answer from a list of options. Normally a tap answers. When the options are spoken (`say`, or readOptions),
 * a tap selects and says the option, and "Check" answers — so a pre-reader can listen before choosing.
 */
export function ChoiceList({
  options,
  onPick,
  readOptions,
  className,
  tileClass,
}: {
  options: ChoiceOption[];
  onPick: (v: string) => void;
  readOptions?: boolean;
  className?: string;
  tileClass?: string;
}) {
  const listen = listensFor(options, readOptions);
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <>
      <OptionTiles
        options={options}
        listen={listen}
        readLabels={readOptions}
        pressable={listen}
        picked={picked === null ? [] : [picked]}
        onTap={(v) => (listen ? setPicked(v) : onPick(v))}
        className={className}
        tileClass={tileClass}
      />
      {listen && (
        <Button className="btn btn-go" disabled={picked === null} onClick={() => picked !== null && onPick(picked)}>
          Check ✓
        </Button>
      )}
    </>
  );
}

/** Several answers from a list of options (multi-choice, shape-pick with `multiple`). */
export function MultiChoiceList({
  options,
  onPick,
  readOptions,
  className,
  tileClass,
}: {
  options: ChoiceOption[];
  onPick: (vs: string[]) => void;
  readOptions?: boolean;
  className?: string;
  tileClass?: string;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (v: string) => setPicked((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));
  return (
    <>
      <p className="widget-help">Pick all the right ones.</p>
      <OptionTiles
        options={options}
        listen={listensFor(options, readOptions)}
        readLabels={readOptions}
        pressable
        picked={picked}
        onTap={toggle}
        className={className}
        tileClass={tileClass}
      />
      <Button className="btn btn-go" disabled={!picked.length} onClick={() => onPick(options.map((o) => o.value).filter((v) => picked.includes(v)))}>
        Check ✓
      </Button>
    </>
  );
}

/** Options under a picture (respond widgets, clock-read): spoken like single-choice's when they have `say` or
 * `readOptions` (round 9). */
export function Choices({ options, onPick, readOptions }: { options: ChoiceOption[]; onPick: (v: string) => void; readOptions?: boolean }) {
  return <ChoiceList options={options} onPick={onPick} readOptions={readOptions} />;
}

export function TextAnswer({ placeholder, onSubmit, maxLength = 120 }: { placeholder?: string; onSubmit: (t: string) => void; maxLength?: number }) {
  const [v, setV] = useState("");
  return (
    <form
      className="text-entry"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onSubmit(v);
      }}
    >
      <input
        className="answer-box text-input"
        value={v}
        maxLength={maxLength}
        placeholder={placeholder ?? "Type here"}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="your answer"
        onChange={(e) => setV(e.target.value)}
      />
      <Button className="btn btn-go" type="submit" disabled={!v.trim()}>
        Check ✓
      </Button>
    </form>
  );
}

/** How a "read and answer" widget takes the answer: options, typed text, or the number pad. */
export function RespondArea({ spec, onAnswer }: { spec: Respond; onAnswer: (a: Answer) => void }) {
  if (spec.options) return <Choices options={spec.options} onPick={onAnswer} readOptions={spec.readOptions} />;
  if (spec.input === "text") return <TextAnswer placeholder={spec.placeholder} onSubmit={onAnswer} />;
  return <NumberPad onSubmit={onAnswer} maxDigits={spec.maxDigits} allowDecimal={spec.allowDecimal} allowNegative={spec.allowNegative} unit={spec.unit} />;
}

/** Visual + respond, laid out side by side for the number pad and stacked for options/text. */
export function ReadLayout({ visual, spec, onAnswer, extra }: { visual: React.ReactNode; spec: Respond; onAnswer: (a: Answer) => void; extra?: React.ReactNode }) {
  const side = !spec.options && spec.input !== "text";
  return (
    <div className={side ? "widget-split" : "widget-choice"}>
      <div className="w-read-visual">
        {extra}
        {visual}
      </div>
      <RespondArea spec={spec} onAnswer={onAnswer} />
    </div>
  );
}

/** Type a time: hours and minutes boxes with the keypad (or a physical keyboard). Submits {h, m}. */
export function TimeEntry({ hour24, onSubmit }: { hour24?: boolean; onSubmit: (t: { h: number; m: number }) => void }) {
  const [hh, setHh] = useState("");
  const [mm, setMm] = useState("");
  const [focus, setFocus] = useState<"h" | "m">("h");
  const h = Number(hh);
  const m = Number(mm);
  const valid = hh !== "" && mm.length === 2 && m < 60 && (hour24 ? h <= 23 : h >= 1 && h <= 12);
  const key = (d: string) => {
    if (focus === "h") {
      setHh((x) => {
        const next = x.length >= 2 ? d : x + d;
        if (next.length === 2 || Number(next) > (hour24 ? 2 : 1)) setFocus("m");
        return next;
      });
    } else setMm((x) => (x.length >= 2 ? x : x + d));
  };
  const del = () => {
    if (focus === "m" && mm === "") setFocus("h");
    (focus === "m" && mm !== "" ? setMm : setHh)((x) => x.slice(0, -1));
  };
  useKeys((e) => {
    if (/^\d$/.test(e.key)) key(e.key);
    else if (e.key === "Backspace") del();
    else if (e.key === ":" || e.key === "." || e.key === "Tab") {
      if (focus === "h") {
        e.preventDefault();
        setFocus("m");
      }
    } else if (e.key === "Enter" && valid) onSubmit({ h, m });
  });
  return (
    <div className="answer-pad">
      <div className="to-boxes w-time-boxes">
        <Button className={`answer-box ${focus === "h" ? "focus" : ""}`} aria-pressed={focus === "h"} aria-label="hours" onClick={() => setFocus("h")}>
          {hh || "–"}
        </Button>
        <span className="w-time-colon">:</span>
        <Button className={`answer-box ${focus === "m" ? "focus" : ""}`} aria-pressed={focus === "m"} aria-label="minutes" onClick={() => setFocus("m")}>
          {mm || "––"}
        </Button>
      </div>
      <Keypad onKey={key} onDelete={del} />
      <Button className="btn btn-go" disabled={!valid} onClick={() => onSubmit({ h, m })}>
        Check ✓
      </Button>
    </div>
  );
}

/** Typed maths with symbol keys that insert at the cursor. Shows a gentle "can't read that yet" hint. */
export function MathInput({
  keys,
  prefix,
  placeholder,
  equation,
  vars,
  parse,
  validate,
  onSubmit,
}: {
  keys: string[];
  prefix?: string;
  placeholder?: string;
  equation: boolean;
  vars?: string[];
  parse?: ParseOptions;
  /** Replaces the expression/equation check (throws MathError with a reason when the text can't be read). */
  validate?: (s: string) => void;
  onSubmit: (s: string) => void;
}) {
  const [v, setV] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  let problem = "";
  if (v.trim()) {
    try {
      if (validate) validate(v);
      else if (equation) parseEquation(v, vars, parse);
      else parseExpression(v, vars, parse);
    } catch (e) {
      problem = e instanceof MathError ? e.message : "can't read that";
    }
  }
  const insert = (k: string) => {
    const el = ref.current;
    const text = k === "x²" ? "²" : k === "xⁿ" ? "^" : k === "√" ? "√(" : k === "or" || k === "and" ? ` ${k} ` : k;
    const at = el?.selectionStart ?? v.length;
    const end = el?.selectionEnd ?? v.length;
    const next = v.slice(0, at) + text + v.slice(end);
    setV(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + text.length, at + text.length);
    });
  };
  return (
    <form
      className="w-math"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim() && !problem) onSubmit(v.trim());
      }}
    >
      <div className="w-math-line">
        {prefix && <span className="w-math-prefix">{prefix}</span>}
        <input
          ref={ref}
          className="answer-box w-math-input"
          value={v}
          placeholder={placeholder ?? (equation ? "e.g. 3 + 4 = 7" : "e.g. 2x + 3")}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          aria-label="your answer"
          aria-invalid={!!problem}
          aria-describedby="w-math-hint"
          onChange={(e) => setV(e.target.value)}
        />
      </div>
      <p id="w-math-hint" className="widget-help" aria-live="polite">
        {problem ? `Not finished: ${problem}` : " "}
      </p>
      <div className="w-math-keys">
        {keys.map((k) => (
          <Button key={k} type="button" className="key w-math-key" onClick={() => insert(k)} aria-label={k === "−" ? "minus" : k === "×" ? "times" : k === "÷" ? "divide" : k}>
            {k}
          </Button>
        ))}
        <Button type="button" className="key key-del" aria-label="delete" onClick={() => setV((x) => x.slice(0, -1))}>
          ⌫
        </Button>
      </div>
      <Button className="btn btn-go" type="submit" disabled={!v.trim() || !!problem}>
        Check ✓
      </Button>
    </form>
  );
}

/** Tap tiles from the pool to build a word or sentence; tap a placed tile to put it back. Submits tile texts. */
export function TileBuilder({ tiles, slots, joiner, onSubmit }: { tiles: string[]; slots?: number; joiner: "word" | "sentence"; onSubmit: (xs: string[]) => void }) {
  // word cards are spoken on tap (primary); letter/grapheme tiles aren't — a letter's name isn't its sound
  const sayTile = useSayTile();
  const hear = (t: string) => joiner === "sentence" && sayTile(t);
  const [placed, setPlaced] = useState<number[]>([]);
  const full = slots !== undefined && placed.length >= slots;
  return (
    <div className="w-tiles">
      <div className={`w-tile-line w-tile-line-${joiner}`} aria-label="your answer" role="group">
        {placed.map((ti, k) => (
          <Button key={`${ti}-${k}`} className="btn btn-card w-tile placed" aria-label={`${tiles[ti]}, remove`} onClick={() => setPlaced((p) => p.filter((_, j) => j !== k))}>
            {tiles[ti]}
          </Button>
        ))}
        {slots !== undefined && Array.from({ length: Math.max(0, slots - placed.length) }, (_, k) => <span key={`s${k}`} className="w-tile-slot" aria-hidden />)}
        {!placed.length && slots === undefined && <span className="widget-help">Tap the {joiner === "word" ? "letters" : "words"} in order.</span>}
      </div>
      <div className="w-tile-pool" role="group" aria-label={joiner === "word" ? "letters" : "words"}>
        {tiles.map((t, i) => (
          <Button key={i} className="btn btn-card w-tile" disabled={placed.includes(i) || full} onClick={() => {
              hear(t);
              setPlaced((p) => [...p, i]);
            }}>
            {t}
          </Button>
        ))}
      </div>
      <Button className="btn btn-go" disabled={!placed.length} onClick={() => onSubmit(placed.map((i) => tiles[i]))}>
        Check ✓
      </Button>
    </div>
  );
}

/** A +/− stepper for small counts (rows, cols, tallies, bar heights). Big targets, arrow keys on focus. */
export function Stepper({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  show,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (n: number) => void;
  show?: React.ReactNode;
}) {
  const set = (n: number) => onChange(Math.round(Math.min(max, Math.max(min, n)) * 1e6) / 1e6);
  return (
    <div
      className="w-stepper"
      role="spinbutton"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") set(value + step);
        else if (e.key === "ArrowDown" || e.key === "ArrowLeft") set(value - step);
        else return;
        e.preventDefault();
      }}
    >
      <Button className="btn btn-round" tabIndex={-1} aria-label={`less ${label}`} disabled={value <= min} onClick={() => set(value - step)}>
        −
      </Button>
      <span className="w-stepper-val">{show ?? value}</span>
      <Button className="btn btn-round" tabIndex={-1} aria-label={`more ${label}`} disabled={value >= max} onClick={() => set(value + step)}>
        +
      </Button>
    </div>
  );
}

/**
 * A sign that says what to do next, for a game with several turns. The first one is read out after Pip's question; the game
 * itself reads the others. A tap reads it again.
 */
export function ClueSign({ say, many, done }: { say: string; many: boolean; done: boolean }) {
  useEffect(() => {
    if (many && !done) return readInTurn([say], () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the first
  }, []);
  if (done) return <p className="clue-sign" data-done>All done!</p>;
  return (
    <button type="button" className="clue-sign" onClick={() => void speak(say)}>
      <span aria-hidden>🔊</span> {say}
    </button>
  );
}
