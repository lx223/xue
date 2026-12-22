// The child picks what to learn: a subject, then a topic from their year (or times tables), then a lesson in it.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { computeMastery, isSecureOrBetter, type Mastery } from "../../core/learner/mastery";
import { SUBJECT_ICONS, type Topic, topicsFor } from "../../core/planner/topics";
import { SUBJECTS } from "../../core/curriculum/ids";
import type { UnitId } from "../../core/curriculum/types";
import { computeFacts, factReport } from "../../core/tables/memory";
import { BuddySays } from "../SpeechBubble";
import { type Profile, scopeFor, services, subjectsFor } from "../services";

interface ChooseProps {
  profile: Profile;
  /** Whether the lessons have downloaded. Times tables needs none, so it is offered straight away. */
  ready: boolean;
  /** The subject ("EN") or topic ("EN.WR") that is open, kept by the app so that a child comes back to it after a lesson. */
  place: string | null;
  onPlace: (id: string | null) => void;
  onLesson: (unit: UnitId) => void;
  onTables: () => void;
  onExit: () => void;
}

export function ChooseScreen({ profile, ready, ...rest }: ChooseProps) {
  const enabled = subjectsFor(profile);
  if (!ready) return <Places subjects={enabled} only={enabled.length === 1} topics={null} {...rest} />;
  return <Loaded profile={profile} {...rest} />;
}

function Loaded({ profile, onLesson, ...rest }: Omit<ChooseProps, "ready">) {
  const [mastery] = useState(() => computeMastery(services.log.all(), services.curriculum));
  const [topics] = useState(() =>
    topicsFor(services.curriculum, mastery, scopeFor(profile), (u) => services.packs[u] !== undefined, services.clock.now()),
  );
  const open = topics.find((t) => t.id === rest.place);
  if (open) return <Lessons key={open.id} topic={open} mastery={mastery} onLesson={onLesson} onBack={() => rest.onPlace(open.subject)} />;
  // A subject with nothing for this year yet isn't offered. Maths always has times tables.
  const enabled = subjectsFor(profile);
  const subjects = enabled.filter((s) => s === "MA" || topics.some((t) => t.subject === s));
  return <Places subjects={subjects} only={enabled.length === 1} topics={topics} {...rest} />;
}

interface PlacesProps extends Pick<ChooseProps, "place" | "onPlace" | "onTables" | "onExit"> {
  subjects: string[];
  /** The child has one subject, so there is no subject to choose. */
  only: boolean;
  /** Null while the lessons are downloading. */
  topics: Topic[] | null;
}

/** The subjects, or the topics of the open one. */
function Places({ subjects, only, topics, place, onPlace, onTables, onExit }: PlacesProps) {
  const subject = only ? subjects[0] : subjects.find((s) => s === place);
  const [tables] = useState(() => factReport(computeFacts(services.log.all())));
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
  onLesson: (unit: UnitId) => void;
  onBack: () => void;
}

function Lessons({ topic, mastery, onLesson, onBack }: LessonsProps) {
  const { next } = topic;
  return (
    <div className="ch-page">
      <Button className="btn-exit" aria-label="back" onClick={onBack}>
        ✕
      </Button>
      <h1>{topic.title}</h1>
      <BuddySays line={next ? `Shall we do “${next.title}”? Or choose another one!` : "You've learnt all of these! Choose one to do again."} size={110} />
      {next && (
        <Button className="btn btn-go btn-big" onClick={() => onLesson(next.id)}>
          Start ▶
        </Button>
      )}
      <ul className="ch-lessons">
        {topic.units.map((u) => {
          const badge = badgeFor(mastery.get(u.id));
          return (
            <li key={u.id}>
              <Button className="ch-lesson" data-next={u === next || undefined} onClick={() => onLesson(u.id)}>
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
    </div>
  );
}

function badgeFor(m: Mastery | undefined): { mark: string; label: string } | undefined {
  if (m?.state === "learnt") return { mark: "⭐", label: "learnt and remembered" };
  if (isSecureOrBetter(m)) return { mark: "✅", label: "learnt" };
  if (m?.state === "learning" || m?.state === "needs_review") return { mark: "🌱", label: "still learning" };
  return undefined;
}
