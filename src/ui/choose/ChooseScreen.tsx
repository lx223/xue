// The child picks what to learn: a subject, then a topic from their year (or times tables), then a lesson in it. Or the piano.
// A lesson already learnt can be practised without the teaching, and a topic with enough of those has a check.
import { Button } from "@ui-sdk/react/button";
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from "@ui-sdk/react/dialog";
import { useState } from "react";
import { computeMastery, isSecureOrBetter, type Mastery } from "../../core/learner/mastery";
import { latestChecks, SUBJECT_ICONS, type Topic, type TopicCheck, topicsFor } from "../../core/planner/topics";
import { SUBJECTS } from "../../core/curriculum/ids";
import type { Unit, UnitId } from "../../core/curriculum/types";
import { computePiano, pianoReport } from "../../core/piano/progress";
import { computeFacts, factReport } from "../../core/tables/memory";
import { BuddySays } from "../SpeechBubble";
import type { Activity } from "../session-deps";
import { type Profile, scopeFor, services, subjectsFor } from "../services";

interface ChooseProps {
  profile: Profile;
  /** Whether the lessons have downloaded. Times tables and the piano need none, so they are offered straight away. */
  ready: boolean;
  /** The subject ("EN") or topic ("EN.WR") that is open, kept by the app so that a child comes back to it after a lesson. */
  place: string | null;
  onPlace: (id: string | null) => void;
  onStart: (activity: Activity) => void;
  onTables: () => void;
  onPiano: () => void;
  onExit: () => void;
}

export function ChooseScreen({ profile, ready, ...rest }: ChooseProps) {
  const enabled = subjectsFor(profile);
  if (!ready) return <Places subjects={enabled} only={enabled.length === 1} topics={null} {...rest} />;
  return <Loaded profile={profile} {...rest} />;
}

function Loaded({ profile, onStart, ...rest }: Omit<ChooseProps, "ready">) {
  const [mastery] = useState(() => computeMastery(services.log.all(), services.curriculum));
  const [topics] = useState(() =>
    topicsFor(services.curriculum, mastery, scopeFor(profile), (u) => services.packs[u] !== undefined, services.clock.now()),
  );
  const open = topics.find((t) => t.id === rest.place);
  if (open) {
    const lastCheck = latestChecks(services.log.all()).find((c) => c.topic === open.id && c.year === scopeFor(profile).year);
    return <Lessons key={open.id} topic={open} mastery={mastery} lastCheck={lastCheck} onStart={onStart} onBack={() => rest.onPlace(open.subject)} />;
  }
  // A subject with nothing for this year yet isn't offered. Maths always has times tables.
  const enabled = subjectsFor(profile);
  const subjects = enabled.filter((s) => s === "MA" || topics.some((t) => t.subject === s));
  return <Places subjects={subjects} only={enabled.length === 1} topics={topics} {...rest} />;
}

interface PlacesProps extends Pick<ChooseProps, "place" | "onPlace" | "onTables" | "onPiano" | "onExit"> {
  subjects: string[];
  /** The child has one subject, so there is no subject to choose. */
  only: boolean;
  /** Null while the lessons are downloading. */
  topics: Topic[] | null;
}

/** The subjects, or the topics of the open one. */
function Places({ subjects, only, topics, place, onPlace, onTables, onPiano, onExit }: PlacesProps) {
  const subject = only ? subjects[0] : subjects.find((s) => s === place);
  const [tables] = useState(() => factReport(computeFacts(services.log.all())));
  const [piano] = useState(() => pianoReport(computePiano(services.log.all())));
  return (
    <div className="ch-page">
      <Button className="btn-exit" aria-label="back" onClick={() => (subject && !only ? onPlace(null) : onExit())}>
        ✕
      </Button>
      <h1>{subject && !only ? SUBJECTS[subject] : "What shall we learn?"}</h1>
      <div className="ch-grid">
        {!subject && subjects.map((s) => <SubjectCard key={s} subject={s} topics={topics?.filter((t) => t.subject === s)} onPick={() => onPlace(s)} />)}
        {subject === "MA" && <Card title="Times tables" icon="3 × 4" progress={tables} onPick={onTables} />}
        {topics
          ?.filter((t) => t.subject === subject)
          .map((t) => (
            <Card key={t.id} title={t.title} icon={t.icon} progress={{ learnt: t.learnt, total: t.units.length }} onPick={() => onPlace(t.id)} />
          ))}
        {(!subject || only) && <Card title="Piano" icon="🎹" progress={piano} onPick={onPiano} />}
      </div>
      {!topics && subject && (
        <p className="ch-wait" role="status">
          Getting your lessons ready…
        </p>
      )}
    </div>
  );
}

function SubjectCard({ subject, topics, onPick }: { subject: string; topics?: Topic[]; onPick: () => void }) {
  const sum = (n: (t: Topic) => number) => topics?.reduce((total, t) => total + n(t), 0) ?? 0;
  const progress = topics?.length ? { learnt: sum((t) => t.learnt), total: sum((t) => t.units.length) } : undefined;
  return <Card title={SUBJECTS[subject]} icon={SUBJECT_ICONS[subject]} progress={progress} onPick={onPick} />;
}

interface CardProps {
  title: string;
  icon: string;
  /** Left out until the lessons have downloaded. */
  progress?: { learnt: number; total: number };
  onPick: () => void;
}

function Card({ title, icon, progress, onPick }: CardProps) {
  return (
    <Button className="ch-card" aria-label={progress ? `${title}, ${progress.learnt} of ${progress.total} learnt` : title} onClick={onPick}>
      <span className="ch-icon">{icon}</span>
      <span className="ch-title">{title}</span>
      <span className="ch-bar">
        <span style={{ width: `${progress ? (progress.learnt / progress.total) * 100 : 0}%` }} />
      </span>
    </Button>
  );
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
          <Button className={next ? "btn btn-soft" : "btn btn-go btn-big"} onClick={() => onStart({ kind: "topic_check", topic })}>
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
      <ul className="ch-lessons">
        {topic.units.map((u) => {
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

function badgeFor(m: Mastery | undefined): { mark: string; label: string } | undefined {
  if (m?.state === "learnt") return { mark: "⭐", label: "learnt and remembered" };
  if (isSecureOrBetter(m)) return { mark: "✅", label: "learnt" };
  if (m?.state === "learning" || m?.state === "needs_review") return { mark: "🌱", label: "still learning" };
  return undefined;
}
