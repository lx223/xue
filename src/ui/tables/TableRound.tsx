// Runs a times-table round and shows whatever step it asks for. The order and the scoring live in src/core/tables.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";
import { THEMES } from "../../content/themes";
import { answerOf, factKey, factText, type Question } from "../../core/tables/facts";
import { wardrobe } from "../../core/pip/wardrobe";
import type { RoundPlan } from "../../core/tables/memory";
import { type RoundResult, runTableRound, type TableReply, type TableStep } from "../../core/tables/round";
import { makeRng } from "../../core/util/rng";
import { useKeys } from "../../widgets/keys";
import { Keypad, pressKey } from "../../widgets/NumberPad";
import { BuddySays } from "../SpeechBubble";
import { StepDots } from "../StepDots";
import { sessionSeed } from "../checks";
import { canDressUp } from "../pip-look";
import { type Profile, services } from "../services";
import { stopSpeaking } from "../speech";
import { useLearningTime } from "../time/learning-time";
import { ArrayPicture } from "./ArrayPicture";

const MAX_DIGITS = 2;

function newRound(plan: RoundPlan, profile: Profile) {
  const gen = runTableRound(plan, { log: services.log, clock: services.clock, rng: makeRng(sessionSeed()), childName: profile.name });
  return { gen, first: gen.next({ type: "next" }).value as TableStep };
}

interface RoundProps {
  plan: RoundPlan;
  profile: Profile;
  onDress: () => void;
  onExit: () => void;
  onAgain: () => void;
}

const choicesNow = () => wardrobe(services.log.all()).choices;

export function TableRound({ plan, profile, onDress, onExit, onAgain }: RoundProps) {
  const [choicesBefore] = useState(choicesNow);
  const [{ gen, first }] = useState(() => newRound(plan, profile));
  const [{ step, n }, setShown] = useState({ step: first, n: 0 });
  useEffect(() => stopSpeaking, []);
  useLearningTime("MA");

  const send = (reply: TableReply) => {
    const res = gen.next(reply);
    if (!res.done) setShown({ step: res.value, n: n + 1 });
  };
  const next = () => send({ type: "next" });
  const shape = THEMES[profile.theme].shape;
  const stop = () => {
    if (step.kind !== "end") services.log.append({ type: "tables_ended", stopped: true }, services.clock.now());
    onExit();
  };

  return (
    <div className="session tt-round">
      <Button className="btn-exit" aria-label="stop" onClick={stop}>
        ✕
      </Button>

      {step.kind === "say" && (
        <div className="screen-center" key={n}>
          <BuddySays line={step.line} mood="wave" size={160} />
          <NextButton onNext={next}>Let's go! ▶</NextButton>
        </div>
      )}

      {step.kind === "show" && (
        <div className="screen-center tt-show" key={n}>
          <BuddySays line={step.line} size={110} />
          <ArrayPicture fact={step.fact} shape={shape} totals />
          <Equation question={{ ...step.fact, form: "product" }} value={String(step.fact.a * step.fact.b)} />
          <NextButton onNext={next}>I'm ready ▶</NextButton>
        </div>
      )}

      {step.kind === "ask" && (
        <div className="tt-ask" key={n}>
          <StepDots value={step.progress.done} max={step.progress.total} label="Question progress" />
          <BuddySays line={step.line} mood="thinking" size={96} />
          <AskFact question={step.question} onAnswer={(value, ms) => send({ type: "answer", value, ms })}>
            {step.attempt === 2 && <ArrayPicture fact={step.question} shape={shape} />}
          </AskFact>
        </div>
      )}

      {step.kind === "right" && (
        <div className="screen-center feedback good" key={n}>
          <BuddySays line={step.line} mood="wow" size={150} />
          <Equation question={step.question} value={String(answerOf(step.question))} />
          <NextButton onNext={next}>Next ▶</NextButton>
        </div>
      )}

      {step.kind === "answer" && (
        <div className="screen-center feedback oops tt-show" key={n}>
          <BuddySays line={step.line} size={110} />
          <ArrayPicture fact={step.question} shape={shape} totals />
          <Equation question={step.question} value={String(answerOf(step.question))} />
          <NextButton onNext={next}>Next ▶</NextButton>
        </div>
      )}

      {step.kind === "end" && (
        <div className="screen-center celebrate" key={n}>
          <BuddySays line={step.line} mood="wow" size={170} />
          <Won result={step.result} />
          {canDressUp() && choicesNow() > choicesBefore && (
            <Button className="btn btn-choice" onClick={onDress}>
              🎁 Choose something for Pip
            </Button>
          )}
          <div className="tt-actions">
            <NextButton onNext={onExit}>All done ✓</NextButton>
            <Button className="btn btn-soft" onClick={onAgain}>
              One more round
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The question with an on-screen keypad; what the child types goes straight into the gap. */
function AskFact({ question, onAnswer, children }: { question: Question; onAnswer: (value: number, ms: number) => void; children?: React.ReactNode }) {
  const [typed, setTyped] = useState("");
  const [shownAt] = useState(() => Date.now());
  const type = (d: string) => setTyped((x) => pressKey(x, d, MAX_DIGITS));
  const rubOut = () => setTyped((x) => x.slice(0, -1));
  const check = () => typed && onAnswer(Number(typed), Date.now() - shownAt);
  useKeys((e) => {
    if (/^\d$/.test(e.key)) type(e.key);
    else if (e.key === "Backspace") rubOut();
    else if (e.key === "Enter" && !e.repeat) check();
    else return;
    e.preventDefault();
  });
  return (
    <div className="tt-question">
      <div className="tt-sum">
        {children}
        <Equation question={question} value={typed} asking />
      </div>
      <Keypad onKey={type} onDelete={rubOut}>
        <Button className="key tt-check" aria-label="check" disabled={!typed} onClick={check}>
          ✓
        </Button>
      </Keypad>
    </div>
  );
}

function Equation({ question: { a, b, form }, value, asking = false }: { question: Question; value: string; asking?: boolean }) {
  const gap = (
    <output className={`tt-gap ${asking ? "" : "filled"}`} aria-label={value || "empty"}>
      {value || "?"}
    </output>
  );
  return (
    <div className="tt-equation">
      <span>{a}</span>
      <span>×</span>
      {form === "missing" ? gap : <span>{b}</span>}
      <span>=</span>
      {form === "missing" ? <span>{a * b}</span> : gap}
    </div>
  );
}

function NextButton({ onNext, children }: { onNext: () => void; children: React.ReactNode }) {
  useKeys((e) => {
    if (e.key === "Enter" && !e.repeat) onNext();
  });
  return (
    <Button className="btn btn-go btn-big" onClick={onNext}>
      {children}
    </Button>
  );
}

function Won({ result }: { result: RoundResult }) {
  const won = [...result.learnt.map((f) => ({ f, state: "growing" })), ...result.remembered.map((f) => ({ f, state: "strong" }))];
  if (!won.length) return null;
  return (
    <ul className="tt-won">
      {won.map(({ f, state }) => (
        <li key={factKey(f)} data-state={state}>
          {factText(f)}
        </li>
      ))}
    </ul>
  );
}
