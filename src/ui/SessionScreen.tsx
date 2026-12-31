// Runs a session generator and renders whatever step it asks for. The UI never decides the flow.
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { Answer } from "../core/content/types";
import type { SessionEnd } from "../core/session/session";
import type { Step, StepResponse } from "../core/stages/types";
import { THEMES } from "../content/themes";
import { letterClass, levelForUnit, Widget } from "../widgets/Widget";
import { Buddy } from "./Buddy";
import { EpisodePlayer } from "./EpisodePlayer";
import { BuddySays } from "./SpeechBubble";
import { StepDots } from "./StepDots";
import { Cheer } from "./cheer/Cheer";
import { Confetti } from "./cheer/Confetti";
import { UI_CHECKS } from "./checks";
import { FinaleScreen, JourneyScreen, Pieces } from "./journey/JourneyPath";
import { isStoryId, type JourneyId } from "../core/journeys/types";
import type { Activity } from "./route";
import { type Profile, services, subjectsFor } from "./services";
import { startSession } from "./session-deps";
import { stopSpeaking } from "./speech";
import { useLearningTime } from "./time/learning-time";

const STAGE_LABEL: Record<string, string> = {
  placement: "Warm-up",
  check: "Warm-up",
  practise: "Practice",
  quiz: "Show me!",
  revisit: "Remember?",
  topic: "Topic check",
  finale: "Big finish",
};

const FACES = [
  { value: 3, face: "😄", label: "Easy!" },
  { value: 2, face: "🙂", label: "OK" },
  { value: 1, face: "😕", label: "Tricky" },
] as const;

/** What Pip says with a question. A finale's story is read before the first try only. */
function itemLine({ item, hint, story, attempt }: Extract<Step, { kind: "item" }>): string {
  if (hint) return `${item.say} Hint: ${hint}`;
  return story && attempt === 1 ? `${story.text} ${item.say}` : item.say;
}

/** Whether this step teaches or tests the session's lesson, rather than something from before it. */
const isLesson = (s: Step) => s.kind === "episode" || (s.kind === "item" && ["check", "practise", "quiz"].includes(s.stage));

interface SessionProps {
  profile: Profile;
  /** What the child chose to do. Without it, or with only a subject, Pip picks the lesson. */
  activity?: Activity;
  /** The lesson Pip picked has begun, or the next chapter of a storyline. */
  onPicked: (activity: Activity) => void;
  /** Called without an end when the child stops part-way. */
  onExit: (end?: SessionEnd) => void;
}

export function SessionScreen({ profile, activity, onPicked, onExit }: SessionProps) {
  const gen = useRef<Generator<Step, SessionEnd, StepResponse> | null>(null);
  const [step, setStep] = useState<Step | null>(null);
  const [n, setN] = useState(0); // forces remount of step UI
  const [stopping, setStopping] = useState(false); // "Stop for today?" is open
  const shownAt = useRef(Date.now());
  const over = useRef(false);

  // Pip's words between questions count towards the subject before them.
  const subject = useRef(activity?.kind === "subject" ? activity.subject : subjectsFor(profile)[0]);
  const unit = step?.kind === "item" ? step.item.unit : step?.kind === "episode" ? step.unit.id : undefined;
  if (unit) subject.current = unit.split(".")[0];
  useLearningTime(subject.current);

  const advance = (r: StepResponse) => {
    const res = gen.current!.next(r);
    if (res.done) {
      over.current = true;
      stopSpeaking();
      onExit(res.value);
      return;
    }
    shownAt.current = Date.now();
    setStep(res.value);
    setN((x) => x + 1);
  };

  useEffect(() => {
    const session = startSession(profile, activity);
    if (!session) return onExit();
    gen.current = session;
    advance({ type: "continue" });
    return () => {
      stopSpeaking();
      if (!over.current) services.log.append({ type: "session_ended", stopped: true }, services.clock.now()); // with ✕ or the back button
      if (UI_CHECKS) (window as unknown as { __step?: Step | null }).__step = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // From here on, a refresh should bring back this lesson. Pip might pick another one, now that this one has been started.
  // In a storyline, it brings back the story.
  const story = useRef<JourneyId | undefined>(undefined);
  if (step?.kind === "journey" && isStoryId(step.view.journey.id)) story.current = step.view.journey.id;
  const pipPicks = !activity || activity.kind === "subject";
  const picked = !pipPicks || !step ? undefined : (story.current ?? (isLesson(step) ? unit : undefined));
  useEffect(() => {
    if (picked) onPicked(isStoryId(picked) ? { kind: "story", storyline: picked } : { kind: "lesson", unit: picked });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each lesson
  }, [picked]);

  if (UI_CHECKS) (window as unknown as { __step?: Step | null }).__step = step; // for automated UI checks
  if (!step) return null;
  const cont = () => advance({ type: "continue" });

  return (
    <div className={`session ${step.kind === "item" ? letterClass(step.item.unit) : step.kind === "episode" ? letterClass(step.unit.id) : ""}`}>
      <AlertDialog onOpenChange={setStopping}>
        <AlertDialogTrigger className="btn-exit" aria-label="stop">
          ✕
        </AlertDialogTrigger>
        <AlertDialogBackdrop className="kid-backdrop" />
        <AlertDialogContent className="kid-dialog">
          <Buddy mood="thinking" size={110} />
          <AlertDialogTitle>Stop for today?</AlertDialogTitle>
          <AlertDialogDescription>We can carry on next time.</AlertDialogDescription>
          <div className="kid-dialog-actions">
            <AlertDialogClose className="btn btn-go">Keep going</AlertDialogClose>
            <AlertDialogClose value="confirm" className="btn btn-soft" onClick={() => onExit()}>
              Stop
            </AlertDialogClose>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {step.kind === "say" && (
        <div className="screen-center" key={n}>
          <BuddySays line={step.line} mood={step.mood} size={200} />
          <Button className="btn btn-go btn-big" onClick={cont}>
            {step.cta ?? "OK ▶"}
          </Button>
        </div>
      )}

      {step.kind === "journey" && <JourneyScreen key={n} step={step} onDone={cont} />}
      {step.kind === "finale" && <FinaleScreen key={n} step={step} onDone={cont} />}

      {step.kind === "episode" && (
        <EpisodePlayer
          key={n}
          episode={step.episode}
          theme={THEMES[profile.theme]}
          childName={profile.name}
          onDone={(yourTurns) => advance({ type: "episode_done", yourTurns })}
        />
      )}

      {step.kind === "item" && (
        <div className="item-screen" key={n}>
          <div className="item-top">
            <BuddySays line={itemLine(step)} mood="thinking" />
            <div className="item-meta">
              <span className="pill">{STAGE_LABEL[step.stage] ?? step.stage}</span>
              {step.story ? (
                <Pieces pieces={step.story.pieces} won={step.progress[0] - 1} />
              ) : (
                <StepDots value={step.progress[0] - 1} max={step.progress[1]} label="Question progress" />
              )}
            </div>
          </div>
          <h2 className="prompt">{step.item.prompt}</h2>
          <Widget
            spec={step.item.widget}
            level={levelForUnit(step.item.unit)}
            onAnswer={(value: Answer) => advance({ type: "answer", value, ms: Date.now() - shownAt.current })}
            onSkip={(reason) => advance({ type: "skip", reason })}
          />
        </div>
      )}

      {step.kind === "feedback" && step.correct && <Cheer key={n} line={step.line} hold={stopping} onDone={cont} />}
      {step.kind === "feedback" && !step.correct && (
        <div className="screen-center feedback oops" key={n}>
          <BuddySays line={step.line} mood={step.mood} size={200} />
          <Button className="btn btn-go btn-big" onClick={cont}>
            Next ▶
          </Button>
        </div>
      )}

      {step.kind === "reflect" && (
        <div className="screen-center" key={n}>
          <BuddySays line={step.line} mood="happy" size={180} />
          <div className="faces">
            {FACES.map((f) => (
              <Button key={f.value} className="btn btn-face" onClick={() => advance({ type: "confidence", value: f.value })}>
                <span aria-hidden>{f.face}</span>
                <small>{f.label}</small>
              </Button>
            ))}
          </div>
        </div>
      )}

      {step.kind === "celebrate" && (
        <div className="screen-center celebrate" key={n}>
          <Confetti />
          <div className="stars" aria-hidden>
            {"⭐".repeat(step.stars)}
          </div>
          <BuddySays line={step.line} mood="wow" size={220} />
          <Button className="btn btn-go btn-big" onClick={cont}>
            Yay! ▶
          </Button>
        </div>
      )}

      {step.kind === "results" && (
        <div className="screen-center results" key={n}>
          <BuddySays line={step.line} mood={step.mood} size={160} />
          <p className="results-score">
            <strong>{step.correct}</strong> out of {step.total}
          </p>
          {step.revisit.length > 0 && (
            <section>
              <h2>Good ones to practise</h2>
              <ul className="ch-lessons">
                {step.revisit.map((r) => (
                  <li key={r.unit}>
                    <Button className="ch-lesson" onClick={() => advance({ type: "practise", unit: r.unit })}>
                      <span>{r.title}</span>
                      <span aria-hidden>▶</span>
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Button className="btn btn-go btn-big" onClick={cont}>
            Done
          </Button>
        </div>
      )}

      {step.canSkip && step.kind !== "feedback" && (
        <Button className="btn btn-soft btn-skip" onClick={() => advance({ type: "skip_warmup" })}>
          Skip warm-up
        </Button>
      )}
    </div>
  );
}
