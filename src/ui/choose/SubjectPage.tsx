// A subject's own page: one big button that goes on from where the child is, and its topics for a child who would rather choose.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { finalesDue, placeOf, startedJourneys } from "../../core/journeys/journeys";
import { findUnit } from "../../core/curriculum/graph";
import { SUBJECTS } from "../../core/curriculum/ids";
import type { UnitId } from "../../core/curriculum/types";
import type { Mastery } from "../../core/learner/mastery";
import { hasOutcomes } from "../../curriculum/outcomes";
import { nextUp } from "../../core/planner/planner";
import type { Topic } from "../../core/planner/topics";
import { placementDone, placementScope } from "../../core/session/placement";
import { computeFacts, factReport } from "../../core/tables/memory";
import type { Activity } from "../route";
import { type Profile, scopeFor, services } from "../services";
import { BuddySays } from "../SpeechBubble";
import { Card } from "./cards";

/** What "Let's learn!" would do in this subject, in Pip's words. */
export function whatNext(profile: Profile, subject: string, mastery: Map<UnitId, Mastery>): string {
  const { curriculum: c, packs, log, clock } = services;
  const events = log.all();
  const scope = scopeFor(profile);
  const placement = placementScope({ ...scope, subjects: [subject] });
  if (placement.subjects.length && !placementDone(events, placement)) return "Let's start with a little warm-up!";
  const next = nextUp(c, mastery, events, clock.now(), { teachable: (u) => packs[u] !== undefined, scope }, subject).learn[0];
  const finale = next?.flow === "relearn" ? undefined : finalesDue(c, mastery, events, [subject])[0];
  if (finale) return `The big finish of “${finale.title}” is ready!`;
  if (!next) return "You've learnt everything here! Shall we see what you remember?";
  const journey = placeOf(c, next.unit)?.journey;
  if (!journey) return `Next up: “${findUnit(c, next.unit)!.title}”`;
  return startedJourneys(events).has(journey.id) ? `Let's carry on with “${journey.title}”!` : `Next up: “${journey.title}”`;
}

interface SubjectProps {
  subject: string;
  /** Pip's words about what comes next. Missing, like the topics, while the lessons are downloading. */
  line?: string;
  topics?: Topic[];
  /** Open a topic. */
  onPlace: (topic: string) => void;
  onStart: (activity: Activity) => void;
  onTables: () => void;
  /** Open what the child can do in this subject. */
  onCanDo: (subject: string) => void;
  onExit: () => void;
}

export function SubjectPage({ subject, line, topics, onPlace, onStart, onTables, onCanDo, onExit }: SubjectProps) {
  const [tables] = useState(() => (subject === "MA" ? factReport(computeFacts(services.log.all())) : undefined));
  return (
    <div className="ch-page">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>{SUBJECTS[subject]}</h1>
      <BuddySays line={line ?? "Getting your lessons ready…"} quietly={!line} mood={line ? "happy" : "thinking"} size={110} />
      <Button className="btn btn-go btn-big" onClick={() => onStart({ kind: "subject", subject })}>
        Let's learn! ▶
      </Button>
      {hasOutcomes(subject) && (
        <Button className="btn btn-soft" onClick={() => onCanDo(subject)}>
          ⭐ What I can do
        </Button>
      )}
      <h2 className="ch-or">Or choose a topic</h2>
      <div className="ch-grid">
        {tables && <Card title="Times tables" icon="3 × 4" progress={tables} onPick={onTables} />}
        {topics?.map((t) => (
          <Card key={t.id} title={t.title} icon={t.icon} progress={{ learnt: t.learnt, total: t.units.length }} onPick={() => onPlace(t.id)} />
        ))}
      </div>
    </div>
  );
}
