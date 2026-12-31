// How far a child has got with the piano, folded from the event log like times tables.
import type { TutorEvent } from "../events/types";
import { type Lesson, LESSONS, PARTS } from "./course";
import { isWhite } from "./notes";
import { type SongId, songById } from "./songs";

/** Three ways to play a song, easiest first. Each earns its own star. */
export const WAYS = ["help", "alone", "time"] as const;
export type Way = (typeof WAYS)[number];

/** Share of notes that earns the star. With help, reaching the end is enough. */
const ENOUGH: Record<Way, number> = { help: 0, alone: 0.75, time: 0.6 };

export const earnsStar = (way: Way, right: number, notes: number) => right >= ENOUGH[way] * notes;

export interface PianoProgress {
  lessons: Set<string>;
  stars: Map<SongId, Set<Way>>;
}

/** Pure: same events in, same progress out. */
export function computePiano(events: TutorEvent[]): PianoProgress {
  const out: PianoProgress = { lessons: new Set(), stars: new Map() };
  for (const e of events) {
    if (e.type === "piano_lesson_done") out.lessons.add(e.lesson);
    if (e.type === "piano_song_played" && earnsStar(e.way, e.right, e.notes)) out.stars.set(e.song, (out.stars.get(e.song) ?? new Set()).add(e.way));
  }
  return out;
}

export const starsFor = (p: PianoProgress, song: SongId) => p.stars.get(song)?.size ?? 0;

/** Songs from before the reading lessons are shown as bubbles, until the child can read every note in them. Black keys always are. */
export const isWritten = (p: PianoProgress, id: SongId) =>
  songById(id).score.notes.every((n) => isWhite(n.midi)) && (p.lessons.has(ALL_READ) || PARTS.some((part) => part.written && part.lessons.some((l) => l.songs.includes(id))));
/** The lesson after which a child has read every note from low G to G. */
const ALL_READ = "right-hand";

/** The easiest way still without a star; the hardest once all are won. */
export const nextWay = (p: PianoProgress, song: SongId): Way => WAYS.find((w) => !p.stars.get(song)?.has(w)) ?? "time";

export type PianoNext = { kind: "lesson"; lesson: Lesson } | { kind: "song"; song: SongId };

/** What Pip suggests: each lesson, then its songs, in order. After that, whichever song has the fewest stars. */
export function nextUp(p: PianoProgress): PianoNext {
  for (const lesson of LESSONS) {
    if (!p.lessons.has(lesson.id)) return { kind: "lesson", lesson };
    const song = lesson.songs.find((s) => !starsFor(p, s));
    if (song) return { kind: "song", song };
  }
  const songs = LESSONS.flatMap((l) => l.songs);
  return { kind: "song", song: songs.reduce((least, s) => (starsFor(p, s) < starsFor(p, least) ? s : least)) };
}

/** For the card in the chooser: lessons done, out of all of them. */
export const pianoReport = (p: PianoProgress) => ({ learnt: LESSONS.filter((l) => p.lessons.has(l.id)).length, total: LESSONS.length });
