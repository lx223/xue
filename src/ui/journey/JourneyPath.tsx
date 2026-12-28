// A journey drawn as stepping stones: one for each lesson, then the finale. Also the screens Pip shows it on, where a
// storyline has its picture instead.
import { Button } from "@ui-sdk/react/button";
import type { JourneyView } from "../../core/journeys/journeys";
import { storyView } from "../../core/journeys/storylines";
import type { IconName } from "../../core/content/icon-names";
import type { Step } from "../../core/stages/types";
import { iconUrl } from "../../visuals/more";
import { BuddySays } from "../SpeechBubble";
import { StoryScene } from "./StoryScene";
import "./journey.css";

export const Icon = ({ name, className }: { name: IconName; className?: string }) => <img className={className} src={iconUrl(name)} alt="" draggable={false} />;

const LABEL = { learnt: "learnt", now: "now", ahead: "to come" } as const;

export function JourneyPath({ view }: { view: JourneyView }) {
  const { journey, lessons, finale } = view;
  return (
    <ol className="jn-path" aria-label={`${view.learnt} of ${lessons.length} lessons learnt`}>
      {lessons.map((l, i) => (
        <li key={l.unit} className="jn-stone" data-state={l.state} aria-label={`${l.title}, ${LABEL[l.state]}`} aria-current={l.state === "now" ? "step" : undefined}>
          {l.state === "learnt" ? "✓" : i + 1}
        </li>
      ))}
      <li className="jn-stone jn-end" data-state={finale} aria-label={`${journey.finale.title}, ${finale === "done" ? "done" : finale === "open" ? "ready" : "to come"}`}>
        <Icon name={journey.icon} />
      </li>
    </ol>
  );
}

/** Before and after a lesson: where the child is on the journey. */
export function JourneyScreen({ step, onDone }: { step: Extract<Step, { kind: "journey" }>; onDone: () => void }) {
  const { view } = step;
  const story = storyView(view);
  const now = view.lessons.findIndex((l) => l.state === "now");
  return (
    <div className={`screen-center jn-screen ${story ? "st-screen" : ""}`}>
      <header>
        <p className="jn-name">
          <Icon name={view.journey.icon} /> {view.journey.title}
        </p>
        <h1>{view.journey.question}</h1>
      </header>
      {story ? <StoryScene view={story} won={step.won} /> : <JourneyPath view={view} />}
      {now >= 0 && !step.won && (
        <p className="jn-now">
          {story ? `Chapter ${now + 1}: ` : `${now + 1}. `}
          {view.lessons[now].title}
        </p>
      )}
      <BuddySays line={step.line} mood={step.mood} size={150} />
      <Button className="btn btn-go btn-big" onClick={onDone}>
        {step.cta}
      </Button>
    </div>
  );
}

/** What the child has added to the finale so far. The rest are shadows. */
export function Pieces({ pieces, won }: { pieces: IconName[]; won: number }) {
  return (
    <div className="jn-pieces" role="img" aria-label={`${won} of ${pieces.length} pieces`}>
      {pieces.map((p, i) => (
        <span key={i} className="jn-piece" data-won={i < won || undefined} data-now={i === won || undefined}>
          <Icon name={p} />
        </span>
      ))}
    </div>
  );
}

/** The first and last screens of a finale. */
export function FinaleScreen({ step, onDone }: { step: Extract<Step, { kind: "finale" }>; onDone: () => void }) {
  const end = step.at === "end";
  const story = storyView(step.view);
  return (
    <div className={`screen-center jn-screen ${story ? "st-screen" : ""} ${end ? "jn-won" : ""}`}>
      <header>
        <p className="jn-name">
          <Icon name={step.icon} /> {step.title}
        </p>
        <h1>{step.question}</h1>
      </header>
      {story ? <StoryScene view={story} lit={end} /> : <Pieces pieces={step.pieces} won={end ? step.pieces.length : 0} />}
      <BuddySays line={step.line} mood={step.mood} size={150} />
      <Button className="btn btn-go btn-big" onClick={onDone}>
        {end ? "Hooray! ▶" : "Let's go! ▶"}
      </Button>
    </div>
  );
}
