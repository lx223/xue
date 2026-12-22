// The child picks what to learn: times tables, or a topic from their year and then a lesson in it.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { computeMastery, isSecureOrBetter, type Mastery } from "../../core/learner/mastery";
import { type Topic, topicsFor } from "../../core/planner/topics";
import type { UnitId } from "../../core/curriculum/types";
import { computeFacts, factReport } from "../../core/tables/memory";
import { BuddySays } from "../SpeechBubble";
import { type Profile, scopeFor, services } from "../services";

interface ChooseProps {
  profile: Profile;
  /** Whether the lessons have downloaded. Times tables needs none, so it is offered straight away. */
  ready: boolean;
  /** The topic that is open, kept by the app so that a child comes back to it after a lesson. */
  topic: string | null;
  onTopic: (id: string | null) => void;
  onLesson: (unit: UnitId) => void;
  onTables: () => void;
  onExit: () => void;
}

export function ChooseScreen({ profile, ready, topic, onTopic, onLesson, onTables, onExit }: ChooseProps) {
  if (!ready) return <TopicGrid topics={null} onTopic={onTopic} onTables={onTables} onExit={onExit} />;
  return <Topics profile={profile} topic={topic} onTopic={onTopic} onLesson={onLesson} onTables={onTables} onExit={onExit} />;
}

function Topics({ profile, topic, onTopic, onLesson, onTables, onExit }: Omit<ChooseProps, "ready">) {
  const [mastery] = useState(() => computeMastery(services.log.all(), services.curriculum));
  const [topics] = useState(() =>
    topicsFor(services.curriculum, mastery, scopeFor(profile), (u) => services.packs[u] !== undefined, services.clock.now()),
  );
  const open = topics.find((t) => t.id === topic);
  if (open) return <Lessons key={open.id} topic={open} mastery={mastery} onLesson={onLesson} onBack={() => onTopic(null)} />;
  return <TopicGrid topics={topics} onTopic={onTopic} onTables={onTables} onExit={onExit} />;
}

interface TopicGridProps {
  topics: Topic[] | null;
  onTopic: (id: string) => void;
  onTables: () => void;
  onExit: () => void;
}

function TopicGrid({ topics, onTopic, onTables, onExit }: TopicGridProps) {
  const [tables] = useState(() => factReport(computeFacts(services.log.all())));
  return (
    <div className="ch-page">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>What shall we learn?</h1>
      <div className="ch-grid">
        <TopicCard title="Times tables" icon="3 × 4" learnt={tables.learnt} total={tables.total} onPick={onTables} />
        {topics?.map((t) => (
          <TopicCard key={t.id} title={t.title} icon={t.icon} learnt={t.learnt} total={t.units.length} onPick={() => onTopic(t.id)} />
        ))}
      </div>
      {!topics && (
        <p className="ch-wait" role="status">
          Getting your other topics ready…
        </p>
      )}
    </div>
  );
}

interface TopicCardProps {
  title: string;
  icon: string;
  learnt: number;
  total: number;
  onPick: () => void;
}

function TopicCard({ title, icon, learnt, total, onPick }: TopicCardProps) {
  return (
    <Button className="ch-card" aria-label={`${title}, ${learnt} of ${total} learnt`} onClick={onPick}>
      <span className="ch-icon">{icon}</span>
      <span className="ch-title">{title}</span>
      <span className="ch-bar">
        <span style={{ width: `${(learnt / total) * 100}%` }} />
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
