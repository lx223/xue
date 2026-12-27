// A step of a lesson that Pip and the child do together: the widget is on screen while Pip talks. A miss gets a hint and
// another go at the same work. A widget that reports its work as it changes (`onWork`) lets Pip react the moment the step
// is right, without Check.
import { Button } from "@ui-sdk/react/button";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { fill } from "../core/buddy/lines";
import { defaultCheck, takesStart } from "../core/content/schemas";
import type { Answer, AnswerCheck, WidgetSpec, YourTurn } from "../core/content/types";
import { expectedAnswer } from "../core/content/your-turn";
import { answersEqual, missingGoal } from "../core/grader/grade";
import type { Mood } from "../core/stages/types";
import { Widget } from "../widgets/Widget";
import { BuddySays } from "./SpeechBubble";

export interface YourTurnResult {
  correct: boolean;
  reaction: string;
}

/** Which of the your-turn's `react` lines fits this response. */
export function reactionKey(yt: YourTurn, response: Answer, check: AnswerCheck | undefined = yt.check ?? defaultCheck(yt.widget)): { key: string; correct: boolean } {
  if (answersEqual(expectedAnswer(yt), response, check)) return { key: "correct", correct: true };
  const goal = check && ("goals" in check || check.kind === "made") ? missingGoal(check, response)?.key : undefined;
  const key = goal ?? yt.diagnose?.find((x) => answersEqual(x.response, response, check))?.key;
  return { key: key && yt.react[key] ? key : "other", correct: false };
}

/** Misses before Pip offers to show how. */
const TRIES = 2;

interface TogetherProps {
  yourTurn: YourTurn;
  line: string;
  vars: Record<string, string>;
  /** What the child made in the step before, to carry on from. */
  from?: Answer;
  progress: ReactNode;
  onDone: (turn: YourTurnResult, work: Answer | undefined) => void;
}

export function Together({ yourTurn, line, vars, from, progress, onDone }: TogetherProps) {
  const [start, setStart] = useState(from);
  const [said, setSaid] = useState<{ n: number; line: string; mood: Mood }>({ n: 0, line, mood: "happy" });
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const work = useRef(from);
  const firstMiss = useRef<string>(undefined);

  useEffect(() => {
    window.scrollTo(0, 0); // the last step may have ended far down the page
  }, []);

  const widget = (start === undefined ? yourTurn.widget : { ...yourTurn.widget, start }) as WidgetSpec;
  const check = yourTurn.check ?? defaultCheck(widget);
  const begins = (widget as { start?: Answer }).start;
  const rightAlready = begins !== undefined && reactionKey(yourTurn, begins, check).correct; // then only Check ends the step

  const say = (text: string, mood: Mood) => setSaid((s) => ({ n: s.n + 1, line: fill(text, vars), mood }));
  const finish = () => {
    say(yourTurn.react.correct, "wow");
    setDone(true);
  };
  const onWork = (a: Answer) => {
    work.current = a;
    if (!done && !rightAlready && reactionKey(yourTurn, a, check).correct) finish();
  };
  const onAnswer = (a: Answer) => {
    if (done) return;
    work.current = a;
    const { key, correct } = reactionKey(yourTurn, a, check);
    if (correct) return finish();
    firstMiss.current ??= key;
    setMisses((m) => m + 1);
    say(yourTurn.react[key], "oops");
  };
  const showMe = () => {
    const answer = expectedAnswer(yourTurn);
    const shows = takesStart(widget.type);
    if (shows) {
      work.current = answer;
      setStart(answer);
    }
    say(`Like this! ${shows ? yourTurn.react.other : yourTurn.react.correct}`, "happy"); // what can't be shown has to be said
    setDone(true);
  };

  return (
    <div className="episode">
      <div className="episode-top">
        <BuddySays key={said.n} line={said.line} mood={said.mood} />
        {progress}
      </div>
      <div className="your-turn together" data-done={done || undefined}>
        <Widget key={start === from ? "child" : "pip"} spec={widget} onAnswer={onAnswer} onWork={onWork} />
      </div>
      <div className="episode-actions">
        {!done && misses >= TRIES && (
          <Button className="btn btn-soft" onClick={showMe}>
            Show me
          </Button>
        )}
        {done && (
          <Button className="btn btn-go" onClick={() => onDone({ correct: firstMiss.current === undefined, reaction: firstMiss.current ?? "correct" }, work.current)}>
            Next ▶
          </Button>
        )}
      </div>
    </div>
  );
}
