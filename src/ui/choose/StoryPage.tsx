// The story of the child's year, in the chooser: its card, and the page with its picture and chapters. The chapters are
// lessons of several subjects, taken in order, so there is one button: the next thing to do.
import { Button } from "@ui-sdk/react/button";
import type { JourneyView } from "../../core/journeys/journeys";
import { subjectOf } from "../../core/journeys/journeys";
import type { Storyline } from "../../core/journeys/types";
import { SUBJECTS } from "../../core/curriculum/ids";
import { iconUrl } from "../../visuals/more";
import { StoryScene } from "../journey/StoryScene";
import type { Activity } from "../route";
import { BuddySays } from "../SpeechBubble";

type Story = JourneyView<Storyline>;

export function StoryCard({ view, started, onOpen }: { view: Story; started: boolean; onOpen: () => void }) {
  const { journey, learnt, lessons, finale } = view;
  const tag = finale === "done" ? "Story 🏆" : started ? `Story: ${learnt} of ${lessons.length}` : "New story ✨";
  return (
    <Button className="st-card" aria-label={`${journey.title}, ${tag}`} onClick={onOpen}>
      <StoryScene view={view} />
      <span className="st-about">
        <span className="st-tag">{tag}</span>
        <strong>{journey.title}</strong>
        <span>{journey.question}</span>
      </span>
    </Button>
  );
}

/** Keeps the card's place while the lessons download, so that the other cards don't move just as a child taps one. */
export const StoryCardSoon = () => (
  <div className="st-card st-soon" aria-hidden>
    <div className="st-scene" />
  </div>
);

interface StoryPageProps {
  view: Story;
  /** Whether the child has heard how it starts. */
  started: boolean;
  name: string;
  onStart: (activity: Activity) => void;
  onBack: () => void;
}

export function StoryPage({ view, started, name, onStart, onBack }: StoryPageProps) {
  const { journey, lessons, finale } = view;
  const next = lessons.findIndex((l) => l.state === "now");
  const [line, button] =
    finale === "done"
      ? [`We did it, ${name}! Shall we do the big finish again?`, journey.finale.title]
      : finale === "open"
        ? [`You have everything we need, ${name}! Are you ready for the big finish?`, journey.finale.title]
        : started
          ? [`Chapter ${next + 1} is next: “${lessons[next].title}”.`, "Carry on"]
          : [`It's a story in ${lessons.length} chapters! Each one wins you something for the picture.`, "Start the story"];
  return (
    <div className="ch-page st-page">
      <Button className="btn-exit" aria-label="back" onClick={onBack}>
        ✕
      </Button>
      <h1>{journey.title}</h1>
      <p className="st-question">{journey.question}</p>
      <StoryScene view={view} />
      <BuddySays line={line} mood={finale === "done" ? "wow" : "happy"} size={110} />
      <Button
        className={`btn btn-big ${finale === "done" ? "btn-soft" : "btn-go"}`}
        onClick={() => onStart(finale === "done" ? { kind: "finale", journey: journey.id } : { kind: "story", storyline: journey.id })}
      >
        {button} ▶
      </Button>
      <ol className="st-chapters" aria-label="Chapters">
        {lessons.map((l, i) => (
          <li key={l.unit} data-state={l.state}>
            <img src={iconUrl(journey.lessons[i].wins.icon)} alt="" draggable={false} />
            <span>{l.title}</span>
            <small>{SUBJECTS[subjectOf(l.unit)]}</small>
            <span role={l.state === "learnt" ? "img" : undefined} aria-label={l.state === "learnt" ? "learnt" : undefined}>
              {l.state === "learnt" ? "✅" : ""}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
