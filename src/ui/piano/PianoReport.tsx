// Grown-ups → Progress: which piano lessons are done, and how well each song goes.
import type { TutorEvent } from "../../core/events/types";
import { LESSONS } from "../../core/piano/course";
import { computePiano, pianoReport, starsFor } from "../../core/piano/progress";
import { songById } from "../../core/piano/songs";
import { Stars } from "./Stars";

export function PianoReport({ events }: { events: TutorEvent[] }) {
  const progress = computePiano(events);
  const { learnt, total } = pianoReport(progress);
  const songs = LESSONS.flatMap((l) => l.songs).filter((s) => starsFor(progress, s));
  return (
    <section className="gu-card">
      <h2>Piano</h2>
      {learnt === 0 && songs.length === 0 ? (
        <p className="gu-fine">Not started yet.</p>
      ) : (
        <>
          <p className="gu-note">
            {learnt} of {total} lessons done.
          </p>
          {songs.length > 0 && (
            <ul className="gu-list">
              {songs.map((s) => (
                <li key={s}>
                  {songById(s).title} <Stars won={starsFor(progress, s)} />
                </li>
              ))}
            </ul>
          )}
          <p className="gu-fine">Each song has three stars: played with help, read from the notes alone, and played in time.</p>
          <p className="gu-fine">
            Piano sounds: <a href="https://archive.org/details/SalamanderGrandPianoV3">Salamander Grand Piano</a> by Alexander Holm,{" "}
            <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.
          </p>
        </>
      )}
    </section>
  );
}
