// The subjects, on the home screen. One is Pip's pick, and the child may choose any. The piano has a
// card beside them. The story of the year is here too when it is offered (offered.ts).
import { lazy, Suspense, useMemo } from "react";
import { startedJourneys, viewJourney } from "../../core/journeys/journeys";
import { nextChapter, storylinesFor } from "../../core/journeys/storylines";
import { SUBJECTS } from "../../core/curriculum/ids";
import type { UnitId } from "../../core/curriculum/types";
import { computeMastery } from "../../core/learner/mastery";
import { computePiano, pianoReport } from "../../core/piano/progress";
import { suggestedSubject } from "../../core/planner/planner";
import { SUBJECT_ICONS, topicsFor } from "../../core/planner/topics";
import { pianoOffered } from "../offered";
import { type Profile, scopeFor, services, subjectsFor } from "../services";
import { Card } from "./cards";

// Its pictures are only downloaded if there is a story to show.
const StoryCard = lazy(() => import("./StoryPage").then((m) => ({ default: m.StoryCard })));

interface PickerProps {
  profile: Profile;
  /** Whether the lessons have downloaded. The subjects can be opened before that. */
  ready: boolean;
  /** Open a subject ("EN") or a storyline. */
  onPlace: (place: string) => void;
  onPiano: () => void;
}

/** What the child has done, and what Pip would go on with. */
function look(profile: Profile) {
  const { curriculum, packs, log, clock } = services;
  const events = log.all();
  const now = clock.now();
  const scope = scopeFor(profile);
  const teachable = (u: UnitId) => packs[u] !== undefined;
  const mastery = computeMastery(events, curriculum);
  const progress = new Map<string, { learnt: number; total: number }>();
  for (const { subject, learnt, units } of topicsFor(curriculum, mastery, scope, teachable, now, events)) {
    const p = progress.get(subject) ?? { learnt: 0, total: 0 };
    progress.set(subject, { learnt: p.learnt + learnt, total: p.total + units.length });
  }
  return {
    progress,
    suggested: scope.subjects.length > 1 ? suggestedSubject(curriculum, mastery, events, now, { teachable, scope }) : undefined,
    stories: storylinesFor(curriculum, scope).map((s) => viewJourney(curriculum, s, mastery, events, nextChapter(s, mastery))),
    started: startedJourneys(events),
  };
}

export function SubjectPicker({ profile, ready, onPlace, onPiano }: PickerProps) {
  const seen = useMemo(() => (ready ? look(profile) : undefined), [ready, profile]);
  const piano = useMemo(() => (pianoOffered() ? pianoReport(computePiano(services.log.all())) : undefined), []);
  // A subject with nothing for this year yet isn't offered. Maths always has times tables.
  const subjects = subjectsFor(profile).filter((s) => !seen || s === "MA" || seen.progress.has(s));
  return (
    <>
      <div className="ch-grid ch-subjects" role="group" aria-label="Subjects">
        {subjects.map((s) => (
          <Card key={s} title={SUBJECTS[s]} icon={SUBJECT_ICONS[s]} progress={seen?.progress.get(s)} suggested={s === seen?.suggested} onPick={() => onPlace(s)} />
        ))}
        {piano && <Card title="Piano" icon="🎹" progress={piano} onPick={onPiano} />}
      </div>
      <Suspense>
        {seen?.stories.map((view) => (
          <StoryCard key={view.journey.id} view={view} started={seen.started.has(view.journey.id)} onOpen={() => onPlace(view.journey.id)} />
        ))}
      </Suspense>
    </>
  );
}
