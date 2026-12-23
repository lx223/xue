// The piano course: what each lesson shows, what it asks, and the songs that use it.
// The order is the usual one for beginners' books: both thumbs on middle C, then one new finger at a time.
import type { Rng } from "../util/rng";
import type { Midi } from "./notes";
import type { SongId } from "./songs";

/** `tune` is written as in score.ts. */
export type LessonStep =
  /** Something new to look at: written notes, keys on the piano, or both. `hear` plays the tune. */
  | { kind: "look"; line: string; tune?: string; time?: number; keys?: Midi[]; hear?: true }
  /** Play the note shown. In a `find` step the child works out which key it is; otherwise the key is pointed out. */
  | { kind: "press" | "find"; line: string; tune: string }
  | { kind: "beats"; line: string; tune: string; answer: number };

export interface Lesson {
  id: string;
  title: string;
  /** What is new, in a few words, for the list and for grown-ups. */
  about: string;
  steps: LessonStep[];
  /** Notes met for the first time, as written in a tune. */
  newNotes: string[];
  songs: SongId[];
}

const press = (tune: string, line: string): LessonStep => ({ kind: "press", tune, line });

export const LESSONS: Lesson[] = [
  {
    id: "middle-c",
    title: "Find middle C",
    about: "Middle C, and long and short notes",
    newNotes: ["C", "c"],
    steps: [
      { kind: "look", line: "This is a piano! Look at the black keys. They come in twos and threes.", keys: [61, 63, 66, 68, 70] },
      { kind: "look", line: "Find the two black keys in the middle. The white key just left of them is called middle C.", keys: [60] },
      press("C", "Play middle C with your right thumb."),
      press("c", "Now play the same key with your left thumb. Your thumbs share it!"),
      { kind: "look", line: "This is how middle C is written. Right-hand notes go on the top lines. Left-hand notes go on the bottom lines.", tune: "C c" },
      { kind: "look", line: "This note is a crotchet. It lasts for 1 beat.", tune: "C", hear: true },
      { kind: "look", line: "This one is a minim. It lasts for 2 beats, so hold the key down while you count.", tune: "C2", hear: true },
      { kind: "look", line: "And this is a semibreve. It lasts for 4 beats!", tune: "C4", hear: true },
      { kind: "beats", line: "How many beats does this note last?", tune: "C2", answer: 2 },
      { kind: "beats", line: "How many beats does this one last?", tune: "C", answer: 1 },
    ],
    songs: ["hello-c"],
  },
  {
    id: "steps",
    title: "Step up, step down",
    about: "D and B, on each side of middle C",
    newNotes: ["D", "b"],
    steps: [
      { kind: "look", line: "This is D. It hangs just under the top lines, one step up from middle C.", tune: "D", keys: [62] },
      press("D", "Play D with your right hand, finger 2. That's your pointing finger."),
      { kind: "look", line: "This is B. It sits just above the bottom lines, one step down from middle C.", tune: "b", keys: [59] },
      press("b", "Play B with your left hand, finger 2."),
      { kind: "look", line: "Notes that go up the page go to the right on the piano. Notes that go down go to the left.", tune: "b C D", hear: true },
    ],
    songs: ["up-a-step"],
  },
  {
    id: "e",
    title: "Three in a row",
    about: "E, and your first real songs",
    newNotes: ["E"],
    steps: [
      { kind: "look", line: "This is E. It sits on the bottom line of the top lines.", tune: "E", keys: [64] },
      press("E", "Play E with your right hand, finger 3. That's your longest finger."),
      { kind: "look", line: "C, D, E are three keys in a row for your thumb, finger 2 and finger 3.", tune: "C D E", keys: [60, 62, 64], hear: true },
    ],
    songs: ["hot-cross-buns", "mary", "au-clair"],
  },
  {
    id: "left-hand",
    title: "Left hand, let's go",
    about: "Low A and low G, and a rest",
    newNotes: ["a", "g"],
    steps: [
      { kind: "look", line: "This is low A. It's on the very top line of the bottom lines.", tune: "a", keys: [57] },
      press("a", "Play low A with your left hand, finger 3."),
      { kind: "look", line: "This is low G. It's in the space just under that line.", tune: "g", keys: [55] },
      press("g", "Play low G with your left hand, finger 4."),
      { kind: "look", line: "This squiggle is a rest. It means: play nothing for 1 beat.", tune: "C z C z", hear: true },
    ],
    songs: ["old-macdonald", "twinkle"],
  },
  {
    id: "right-hand",
    title: "All five fingers",
    about: "F and G for the right hand",
    newNotes: ["F", "G"],
    steps: [
      { kind: "look", line: "This is F. It's in the first space of the top lines.", tune: "F", keys: [65] },
      press("F", "Play F with your right hand, finger 4."),
      { kind: "look", line: "This is G. It's on the second line up.", tune: "G", keys: [67] },
      press("G", "Play G with your right little finger."),
      { kind: "look", line: "Now every finger of your right hand has its own key!", tune: "C D E F | G4", keys: [60, 62, 64, 65, 67], hear: true },
    ],
    songs: ["ode-to-joy", "lightly-row", "jingle-bells", "yankee-doodle"],
  },
  {
    id: "quavers",
    title: "Quick notes",
    about: "Quavers: two notes in one beat",
    newNotes: [],
    steps: [
      { kind: "look", line: "These two notes are quavers. They hold hands and share 1 beat, so they go quickly.", tune: "C/ C/", hear: true },
      { kind: "look", line: "Listen: walk, walk, running, walk.", tune: "C C C/ C/ C", hear: true },
      { kind: "beats", line: "How many beats do these two last together?", tune: "E/ E/", answer: 1 },
    ],
    songs: ["skip-to-my-lou", "jasmine-flower"],
  },
  {
    id: "waltz",
    title: "Three in a bar",
    about: "Counting in threes, like a waltz",
    newNotes: [],
    steps: [
      { kind: "look", line: "The lines going down cut the music into bars. A 4 at the start means 4 beats in every bar.", tune: "C D E F | G4" },
      { kind: "look", line: "This one starts with a 3. Count 1, 2, 3. 1, 2, 3.", tune: "C E E | D F F", time: 3, hear: true },
      { kind: "look", line: "A minim with a dot after it lasts for 3 beats.", tune: "C3", time: 3, hear: true },
      { kind: "beats", line: "How many beats does this note last?", tune: "G3", answer: 3 },
    ],
    songs: ["happy-new-year", "happy-birthday"],
  },
  {
    id: "dots",
    title: "Long, short",
    about: "A crotchet with a dot",
    newNotes: [],
    steps: [
      { kind: "look", line: "A dot makes a crotchet half a beat longer. The quaver after it is quick: long, short!", tune: "D. E/ D C", hear: true },
      { kind: "look", line: "Here's long, short twice.", tune: "E. D/ C. D/", hear: true },
      { kind: "beats", line: "How many beats do these two last together?", tune: "D. E/", answer: 2 },
    ],
    songs: ["london-bridge", "new-world"],
  },
  {
    id: "stretch",
    title: "Stretch up high",
    about: "A, with a stretch of the little finger",
    newNotes: ["A"],
    steps: [
      { kind: "look", line: "This is A. It's in the second space, one step up from G.", tune: "A", keys: [69] },
      press("A", "Stretch your right little finger up to play A."),
      { kind: "look", line: "Little finger on G, stretch to A, and back to G.", tune: "G A G2", keys: [67, 69], hear: true },
    ],
    songs: ["frere-jacques", "auld-lang-syne"],
  },
];

export function lessonById(id: string): Lesson {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) throw new Error(`no piano lesson called "${id}"`);
  return lesson;
}

/** Notes a child has met by the end of a lesson. Middle C counts once for each hand, because it is written in two places. */
export const notesMetBy = (lesson: Lesson) => LESSONS.slice(0, LESSONS.indexOf(lesson) + 1).flatMap((l) => l.newNotes);

const OLD_NOTES = 3;
const FIND_LINES = ["Which key is this?", "Can you play this one?", "Find this note!"];

/** The lesson's steps, then notes to read: each new one twice, mixed in with a few from before. */
export function stepsFor(lesson: Lesson, rng: Rng): LessonStep[] {
  const met = notesMetBy(lesson);
  if (met.length <= 2) return lesson.steps; // only middle C so far, so there is nothing to tell apart
  const old = rng.shuffle(met.filter((n) => !lesson.newNotes.includes(n))).slice(0, OLD_NOTES + (lesson.newNotes.length ? 0 : 2));
  const [first, again] = [rng.shuffle([...lesson.newNotes, ...old]), rng.shuffle(lesson.newNotes)];
  if (again.length > 1 && again[0] === first.at(-1)) again.reverse();
  else if (again.length === 1 && again[0] === first.at(-1)) first.reverse();
  return [...lesson.steps, ...[...first, ...again].map((tune): LessonStep => ({ kind: "find", tune, line: rng.pick(FIND_LINES) }))];
}
