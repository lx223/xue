// Inside a subject: its page (SubjectPage.tsx), then a topic from the child's year, then a lesson in one of its journeys. Also
// the page of the year's story. The subjects themselves are on the home screen (SubjectPicker.tsx).
// A lesson already learnt can be practised without the teaching, and a topic with enough of those has a check.
import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from "@ui-sdk/react/dialog";
import { type ReactNode, useEffect, useState } from "react";
import { type JourneyView, startedJourneys, viewJourney } from "../../core/journeys/journeys";
import { nextChapter, storylinesFor } from "../../core/journeys/storylines";
import { computeMastery, isSecureOrBetter, type Mastery } from "../../core/learner/mastery";
import { latestChecks, type Topic, type TopicCheck, topicsFor } from "../../core/planner/topics";
import { SUBJECTS } from "../../core/curriculum/ids";
import type { Unit, UnitId } from "../../core/curriculum/types";
import { Icon, JourneyPath } from "../journey/JourneyPath";
import { BuddySays } from "../SpeechBubble";
import type { Activity } from "../route";
import { Loading } from "../Loading";
import { type Profile, scopeFor, services } from "../services";
import { StoryPage } from "./StoryPage";
import { SubjectPage, whatNext } from "./SubjectPage";

interface ChooseProps {
  profile: Profile;
  /** Whether the lessons have downloaded. */
  ready: boolean;
  /** The subject ("EN"), topic ("EN.WR") or storyline ("ST.Y2.penguin-in-the-post") that is open. It is part of the screen's link, so a child comes back to it after a lesson. */
  place: string;
  onPlace: (id: string) => void;
  onStart: (activity: Activity) => void;
  onTables: () => void;
  /** What the child can do in a subject. */
  onCanDo: (subject: string) => void;
  /** Back to where this place was opened from. */
  onExit: () => void;
}

export function ChooseScreen({ profile, ready, place, ...rest }: ChooseProps) {
  if (ready) return <Loaded profile={profile} place={place} {...rest} />;
  const [subject] = place.split(".");
  // Times tables need no lessons, so maths can be used straight away.
  return SUBJECTS[subject] ? <SubjectPage subject={subject} {...rest} /> : <Loading />;
}

function Loaded({ profile, place, onStart, onExit, ...rest }: Omit<ChooseProps, "ready">) {
  const events = services.log.all();
  const scope = scopeFor(profile);
  const [mastery] = useState(() => computeMastery(events, services.curriculum));
  const [topics] = useState(() => topicsFor(services.curriculum, mastery, scope, (u) => services.packs[u] !== undefined, services.clock.now(), events));
  const topic = topics.find((t) => t.id === place);
  if (topic) {
    const lastCheck = latestChecks(events).find((c) => c.topic === topic.id && c.year === scope.year);
    return <Lessons key={topic.id} topic={topic} mastery={mastery} lastCheck={lastCheck} onStart={onStart} onBack={onExit} />;
  }
  const story = storylinesFor(services.curriculum, scope).find((s) => s.id === place);
  if (story) {
    const view = viewJourney(services.curriculum, story, mastery, events, nextChapter(story, mastery));
    return <StoryPage view={view} started={startedJourneys(events).has(story.id)} name={profile.name} onStart={onStart} onBack={onExit} />;
  }
  const [subject] = place.split("."); // of a topic that isn't there, too
  if (!scope.subjects.includes(subject)) return <Gone onExit={onExit} />;
  return (
    <SubjectPage key={subject} subject={subject} line={whatNext(profile, subject, mastery)} topics={topics.filter((t) => t.subject === subject)} onStart={onStart} onExit={onExit} {...rest} />
  );
}

/** A link to a story that isn't there, or that another child has. */
function Gone({ onExit }: { onExit: () => void }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once
  useEffect(onExit, []);
  return null;
}

interface LessonsProps {
  topic: Topic;
  mastery: Map<UnitId, Mastery>;
  lastCheck?: TopicCheck;
  onStart: (activity: Activity) => void;
  onBack: () => void;
}

function Lessons({ topic, mastery, lastCheck, onStart, onBack }: LessonsProps) {
  const { next, lessonsToCheck } = topic;
  const [again, setAgain] = useState<Unit | null>(null);
  const [asking, setAsking] = useState(false); // apart from `again`, so the title stays while the dialog fades out
  const pick = (u: Unit) => {
    if (!isSecureOrBetter(mastery.get(u.id))) return onStart({ kind: "lesson", unit: u.id });
    setAgain(u);
    setAsking(true);
  };
  const inJourney = new Set(topic.journeys.flatMap((view) => view.lessons.map((l) => l.unit)));
  const openFirst = topic.journeys.find((view) => (next ? view.lessons.some((l) => l.unit === next.id) : view.finale === "open"));
  const list = (ids: UnitId[]) =>
    ids.length > 0 && (
      <ul className="ch-lessons">
        {topic.units
          .filter((u) => ids.includes(u.id))
          .map((u) => {
            const badge = badgeFor(mastery.get(u.id));
            return (
              <li key={u.id}>
                <Button className="ch-lesson" data-next={u === next || undefined} onClick={() => pick(u)}>
                  <span>{u.title}</span>
                  {badge && (
                    <span className="ch-badge" role="img" aria-label={badge.label}>
                      {badge.mark}
                    </span>
                  )}
                </Button>
              </li>
            );
          })}
      </ul>
    );
  return (
    <div className="ch-page">
      <Button className="btn-exit" aria-label="back" onClick={onBack}>
        ✕
      </Button>
      <h1>{topic.title}</h1>
      <BuddySays line={next ? `Shall we do “${next.title}”? Or choose another one!` : "You've learnt all of these! Choose one to do again."} size={110} />
      <div className="ch-actions">
        {next && (
          <Button className="btn btn-go btn-big" onClick={() => onStart({ kind: "lesson", unit: next.id })}>
            Start ▶
          </Button>
        )}
        {lessonsToCheck === 0 && (
          <Button className={next ? "btn btn-soft" : "btn btn-go btn-big"} onClick={() => onStart({ kind: "topic_check", topic: topic.id })}>
            Topic check
          </Button>
        )}
      </div>
      {lastCheck && lessonsToCheck === 0 && (
        <p className="ch-note">
          Last topic check: {lastCheck.correct} out of {lastCheck.total}
        </p>
      )}
      {!!lessonsToCheck && (
        <p className="ch-note">
          Learn {lessonsToCheck} {topic.learnt ? "more " : ""}
          {lessonsToCheck === 1 ? "lesson" : "lessons"} to open the topic check.
        </p>
      )}
      {topic.journeys.length > 0 && (
        <div className="jn-list">
          {topic.journeys.map((view) => (
            <JourneyCard key={view.journey.id} view={view} open={view === openFirst} onFinale={() => onStart({ kind: "finale", journey: view.journey.id })}>
              {list(view.lessons.map((l) => l.unit))}
            </JourneyCard>
          ))}
        </div>
      )}
      {list(topic.units.flatMap((u) => (inJourney.has(u.id) ? [] : [u.id])))}
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogBackdrop className="kid-backdrop" />
        <DialogContent className="kid-dialog">
          {again && (
            <>
              <DialogTitle>{again.title}</DialogTitle>
              <div className="ch-again">
                <Button className="btn btn-go" onClick={() => onStart({ kind: "practice", unit: again.id })}>
                  Just practise ▶
                </Button>
                <Button className="btn btn-soft" onClick={() => onStart({ kind: "lesson", unit: again.id })}>
                  Watch the lesson again
                </Button>
                <DialogClose className="btn btn-soft">Not now</DialogClose>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** One journey: its big question, and when opened its lessons and finale. */
function JourneyCard({ view, open, onFinale, children }: { view: JourneyView; open: boolean; onFinale: () => void; children: ReactNode }) {
  const { journey, lessons, learnt, finale } = view;
  return (
    <Collapsible className="jn-card" defaultOpen={open} data-next={open || undefined}>
      <CollapsibleTrigger className="jn-open">
        <Icon name={journey.icon} />
        <span className="jn-title">{journey.title}</span>
        <span className="jn-count">{finale === "done" ? "🏆" : `${learnt} of ${lessons.length}`}</span>
        <span className="jn-question">{journey.question}</span>
      </CollapsibleTrigger>
      <CollapsiblePanel className="jn-inside">
        <JourneyPath view={view} />
        {children}
        {finale === "locked" ? (
          <p className="ch-note">Learn every lesson here to open “{journey.finale.title}”.</p>
        ) : (
          <Button className={`btn jn-finale ${finale === "open" ? "btn-go" : "btn-soft"}`} onClick={onFinale}>
            {journey.finale.title} ▶
          </Button>
        )}
      </CollapsiblePanel>
    </Collapsible>
  );
}

function badgeFor(m: Mastery | undefined): { mark: string; label: string } | undefined {
  if (m?.state === "learnt") return { mark: "⭐", label: "learnt and remembered" };
  if (isSecureOrBetter(m)) return { mark: "✅", label: "learnt" };
  if (m?.state === "learning" || m?.state === "needs_review") return { mark: "🌱", label: "still learning" };
  return undefined;
}
