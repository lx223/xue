// The piano course, for a beginner of about 6: what each lesson asks the child to do, and the songs that use it.
// Playing comes first. Pip plays something, the child plays it back, and only then does Pip name it or show how it is written:
//   1. play and listen: high and low, the black keys by finger number, copying, making up tunes
//   2. keys with letters: middle C and the keys around it, shown as bubbles with letters in them
//   3. reading: the same keys, one or two at a time, on the stave
// This is the order of beginners' books for 5 and 6-year-olds, which also leave the stave until later.
import type { Rng } from "../util/rng";
import type { Midi } from "./notes";
import type { SongId } from "./songs";

/** Which keys count when the child tries things out. "low" and "high" are either side of the middle. */
export type Group = "any" | "low" | "high" | "black" | "c";

export interface Option {
  icon: string;
  text: string;
}

/** `tune` is written as in score.ts, and `time` is the beats in its bars (4 if left out). */
export type LessonStep =
  /** Play any `count` keys of a group. */
  | { kind: "try"; line: string; among: Group; count: number }
  /** Play the keys that light up, one after the other. */
  | { kind: "press"; line: string; tune: string }
  /** Pip plays, and then the child does. The keys light up while Pip plays, and again if the child slips. */
  | { kind: "copy"; line: string; tune: string; time?: number }
  /** Pip plays one of the keys in `from`, unseen. The child finds it by ear. */
  | { kind: "ear"; line: string; tune: string; from: string }
  /** A question about what Pip plays, with an answer to tap. `written` shows the music too. */
  | { kind: "pick"; line: string; tune: string; time?: number; options: Option[]; answer: number; written?: true }
  /** Make up a tune, with Pip playing along, and hear it again. Any keys of the group are right. */
  | { kind: "make"; line: string; among: Group; count: number }
  /** Which finger has which number. */
  | { kind: "hand"; line: string; fingers: number[] }
  /** How something is written. Only for what the child has just played. */
  | { kind: "look"; line: string; tune: string; time?: number }
  /** Read the notes and play them. */
  | { kind: "read"; line: string; tune: string };

export interface Lesson {
  id: string;
  title: string;
  /** What is new, in a few words, for the list and for grown-ups. */
  about: string;
  steps: LessonStep[];
  /** Notes the child reads for the first time, as written in a tune. */
  newNotes?: string[];
  /** None for a lesson that ends with the child's own tune. */
  songs: SongId[];
}

export interface Part {
  title: string;
  about: string;
  /** The songs are shown on a stave. Until then they are bubbles: longer for longer notes, higher for higher ones. */
  written?: true;
  lessons: Lesson[];
}

const BEAR_OR_BIRD: Option[] = [{ icon: "🐻", text: "Bear" }, { icon: "🐦", text: "Bird" }];
const UP_OR_DOWN: Option[] = [{ icon: "⬆️", text: "Up" }, { icon: "⬇️", text: "Down" }];
const LONG_OR_SHORT: Option[] = [{ icon: "🐍", text: "Long" }, { icon: "🐞", text: "Short" }];
const BEATS: Option[] = [1, 2, 3, 4].map((n) => ({ icon: String(n), text: n === 1 ? "beat" : "beats" }));

export const PARTS: Part[] = [
  {
    title: "Play and listen",
    about: "No notes to read. Copy Pip, and play real tunes on the black keys.",
    lessons: [
      {
        id: "high-low",
        title: "Bears and birds",
        about: "High and low sounds",
        steps: [
          { kind: "try", line: "Hello, piano! Press some keys. Any keys you like!", among: "any", count: 5 },
          { kind: "try", line: "Now play some low sounds, like a big bear. They're on the left.", among: "low", count: 4 },
          { kind: "try", line: "Now some high sounds, like a little bird. They're on the right.", among: "high", count: 4 },
          { kind: "pick", line: "My turn! Is this a bear or a bird?", tune: "c, c, c,2", options: BEAR_OR_BIRD, answer: 0 },
          { kind: "pick", line: "And who is this?", tune: "C' C' C'2", options: BEAR_OR_BIRD, answer: 1 },
          { kind: "make", line: "Play me a story! A bear wakes up, and then a bird sings.", among: "any", count: 8 },
        ],
        songs: [],
      },
      {
        id: "two-black-keys",
        title: "Two black keys",
        about: "Finger numbers, and copying Pip",
        steps: [
          { kind: "try", line: "Can you see the black keys? Play some!", among: "black", count: 4 },
          { kind: "press", line: "Black keys come in twos and threes. Play this two!", tune: "C# D#" },
          { kind: "hand", line: "Your fingers have numbers. Wiggle finger 2. Now wiggle finger 3!", fingers: [2, 3] },
          { kind: "copy", line: "My turn, then your turn. Use fingers 2 and 3.", tune: "C# D#" },
          { kind: "copy", line: "Listen again. Now you!", tune: "C# C# D#2" },
          { kind: "ear", line: "Close your eyes and listen. Which one did I play?", tune: "D#", from: "C# D#" },
          { kind: "copy", line: "Hop, hop, hop, like a frog!", tune: "C# D# C#2" },
        ],
        songs: ["two-frogs"],
      },
      {
        id: "three-black-keys",
        title: "Three black keys",
        about: "Fingers 2, 3 and 4, and going up and down",
        steps: [
          { kind: "press", line: "Here's a three! Use fingers 2, 3 and 4.", tune: "F# G# A#" },
          { kind: "copy", line: "My turn, then your turn. Down we go!", tune: "A# G# F#2" },
          { kind: "pick", line: "Listen. Does this go up or down?", tune: "F# G# A#2", options: UP_OR_DOWN, answer: 0 },
          { kind: "copy", line: "Copy me!", tune: "F# F# G# G#" },
          { kind: "ear", line: "Close your eyes and listen. Which one did I play?", tune: "A#", from: "F# G# A#" },
          { kind: "copy", line: "Do you know this one? Listen, then you play it.", tune: "A#2 G#2 | F#4" },
        ],
        songs: ["black-key-buns"],
      },
      {
        id: "long-short",
        title: "Long and short",
        about: "Holding a key down for a long note",
        steps: [
          { kind: "pick", line: "Listen. Is this note long or short?", tune: "F#4", options: LONG_OR_SHORT, answer: 0 },
          { kind: "copy", line: "Short, short, long! Hold the long one down.", tune: "F# F# F#2" },
          { kind: "pick", line: "What about this one?", tune: "A#/", options: LONG_OR_SHORT, answer: 1 },
          { kind: "copy", line: "Long, short, short!", tune: "A#2 G# F#" },
          { kind: "copy", line: "This is how a song begins. Do you know it?", tune: "A# G# F# G#" },
        ],
        songs: ["black-key-lamb"],
      },
      {
        id: "make-a-tune",
        title: "Make your own tune",
        about: "Making up music on the black keys",
        steps: [
          { kind: "copy", line: "From the two to the three! Copy me.", tune: "C# D# F#2" },
          { kind: "make", line: "Make up a tune! Play any black keys. They all sound good together.", among: "black", count: 10 },
          { kind: "copy", line: "Here's a sleepy one. Copy me, very softly.", tune: "A#2 F#2 | D#4" },
          { kind: "make", line: "Now make up a sleepy tune, so I can have a nap.", among: "black", count: 8 },
        ],
        songs: [],
      },
    ],
  },
  {
    title: "Keys with letters",
    about: "Middle C and the keys around it, first one hand and then the other.",
    lessons: [
      {
        id: "find-c",
        title: "Find C",
        about: "The key called C, with both thumbs",
        steps: [
          { kind: "press", line: "This white key is called C. It's just left of the two black keys. Play it with your right thumb.", tune: "C" },
          { kind: "try", line: "There are more Cs! Look for the two black keys, and play two Cs.", among: "c", count: 2 },
          { kind: "press", line: "This one is middle C. Your thumbs share it. Right thumb, left thumb!", tune: "C c" },
          { kind: "copy", line: "My turn, then your turn. Right thumb!", tune: "C C C2" },
          { kind: "copy", line: "Now left, left, right, right!", tune: "c c C C" },
        ],
        songs: ["hello-c"],
      },
      {
        id: "c-d-e",
        title: "C, D and E",
        about: "Three keys in a row for the right hand",
        steps: [
          { kind: "press", line: "C, D, E! Three in a row. Thumb, finger 2, finger 3.", tune: "C D E" },
          { kind: "copy", line: "My turn, then your turn.", tune: "E D C2" },
          { kind: "ear", line: "Close your eyes and listen. Which one did I play?", tune: "E", from: "C D E" },
          { kind: "copy", line: "You played this on the black keys. Now try it here!", tune: "E2 D2 | C4" },
          { kind: "ear", line: "Listen again. Which one was that?", tune: "D", from: "C D E" },
          { kind: "copy", line: "And do you know this one?", tune: "E D C D" },
        ],
        songs: ["hot-cross-buns", "mary"],
      },
      {
        id: "f-g",
        title: "All five fingers",
        about: "F and G for the right hand",
        steps: [
          { kind: "press", line: "Every finger gets its own key! Start with your thumb.", tune: "C D E F G" },
          { kind: "copy", line: "My turn, then your turn.", tune: "G F E2" },
          { kind: "copy", line: "This one jumps!", tune: "C E G2" },
          { kind: "ear", line: "Close your eyes and listen. Which one did I play?", tune: "G", from: "C E G" },
          { kind: "copy", line: "This is how a very famous tune begins.", tune: "E E F G" },
        ],
        songs: ["ode-to-joy"],
      },
      {
        id: "left-b-a",
        title: "Left hand, let's go",
        about: "B and A for the left hand",
        steps: [
          { kind: "press", line: "Now your left hand! Thumb on C, then finger 2, then finger 3.", tune: "c b a" },
          { kind: "copy", line: "My turn, then your turn. Up we go!", tune: "a b c2" },
          { kind: "ear", line: "Close your eyes and listen. Which one did I play?", tune: "a", from: "c b a" },
          { kind: "copy", line: "Copy me!", tune: "c c b b" },
        ],
        songs: ["stairs"],
      },
      {
        id: "left-g",
        title: "Two hands take turns",
        about: "Low G, and a tune that swaps hands",
        steps: [
          { kind: "press", line: "One more step down with your left hand, to G!", tune: "c b a g" },
          { kind: "copy", line: "My turn, then your turn.", tune: "g a b c" },
          { kind: "press", line: "Left hand, then right hand!", tune: "g D" },
          { kind: "copy", line: "Left, left, right, right!", tune: "g g D D" },
          { kind: "copy", line: "Your right hand can do this bit.", tune: "E E D2" },
        ],
        songs: ["twinkle"],
      },
    ],
  },
  {
    title: "Read the notes",
    about: "How the keys you know are written down.",
    written: true,
    lessons: [
      {
        id: "middle-c",
        title: "Write it down",
        about: "How middle C is written, long and short",
        newNotes: ["C", "c"],
        steps: [
          { kind: "copy", line: "My turn, then your turn.", tune: "C C C2" },
          { kind: "look", line: "This is how you write what you played! The empty note is the long one.", tune: "C C C2" },
          { kind: "copy", line: "Now with your left thumb.", tune: "c c c2" },
          { kind: "look", line: "The top lines are for your right hand. The bottom lines are for your left.", tune: "C2 c2" },
          { kind: "read", line: "Can you read this? Play it!", tune: "C c" },
          { kind: "read", line: "And this one? Don't forget the long note!", tune: "c c C2" },
        ],
        songs: ["marching"],
      },
      {
        id: "steps",
        title: "Step up, step down",
        about: "Reading D and B, on each side of middle C",
        newNotes: ["D", "b"],
        steps: [
          { kind: "copy", line: "My turn, then your turn. One step up!", tune: "C D C2" },
          { kind: "look", line: "Look, D is a little higher than C. The notes step up, just like your fingers.", tune: "C D C2" },
          { kind: "copy", line: "Now one step down, with your left hand.", tune: "c b c2" },
          { kind: "look", line: "B is a little lower than C.", tune: "c b c2" },
        ],
        songs: ["up-a-step"],
      },
      {
        id: "e",
        title: "Three in a row",
        about: "Reading E",
        newNotes: ["E"],
        steps: [
          { kind: "copy", line: "My turn, then your turn.", tune: "C D E2" },
          { kind: "look", line: "Up, up, up! E sits on the lowest of the top lines.", tune: "C D E2" },
          { kind: "copy", line: "And back down!", tune: "E D C2" },
        ],
        songs: ["au-clair"],
      },
      {
        id: "left-hand",
        title: "Down to low G",
        about: "Reading low A and low G, and a rest",
        newNotes: ["a", "g"],
        steps: [
          { kind: "copy", line: "Left hand! My turn, then your turn.", tune: "c b a g" },
          { kind: "look", line: "Down, down, down! A has a line through it. G is just under that line.", tune: "c b a g" },
          { kind: "copy", line: "Play, shh! Play, shh!", tune: "C z C z" },
          { kind: "look", line: "This squiggle is a rest. It means shh, for 1 beat.", tune: "C z C z" },
        ],
        songs: ["old-macdonald"],
      },
      {
        id: "right-hand",
        title: "Up to G",
        about: "Reading F and G",
        newNotes: ["F", "G"],
        steps: [
          { kind: "copy", line: "My turn, then your turn.", tune: "E F G2" },
          { kind: "look", line: "F is in a space. G has a line through it.", tune: "E F G2" },
          { kind: "copy", line: "This one jumps over some notes!", tune: "C E G2" },
          { kind: "look", line: "See the jumps? Now you can read every key your fingers know!", tune: "C E G2" },
        ],
        songs: ["lightly-row", "jingle-bells", "yankee-doodle"],
      },
      {
        id: "quavers",
        title: "Quick notes",
        about: "Quavers: two notes in one beat",
        steps: [
          { kind: "copy", line: "Walk, walk, running, walk!", tune: "C C C/ C/ C" },
          { kind: "look", line: "The running notes hold hands. They're called quavers, and two of them share 1 beat.", tune: "C C C/ C/ C" },
          { kind: "copy", line: "Running up and down!", tune: "C/ D/ E/ D/ C2" },
          { kind: "pick", line: "How many beats do these two last together?", tune: "E/ E/", options: BEATS, answer: 0, written: true },
          { kind: "read", line: "Can you read this? Play it!", tune: "E E/ E/ G2" },
        ],
        songs: ["skip-to-my-lou", "jasmine-flower"],
      },
      {
        id: "waltz",
        title: "Three in a bar",
        about: "Counting in threes, like a waltz",
        steps: [
          { kind: "copy", line: "One, two, three! My turn, then your turn.", tune: "C E E", time: 3 },
          { kind: "look", line: "The 3 at the start says: count in threes. Each box is called a bar.", tune: "C E E | D F F", time: 3 },
          { kind: "copy", line: "Hold the last one for all three beats.", tune: "C E G | C3", time: 3 },
          { kind: "look", line: "The dot makes the empty note last for 3 beats.", tune: "C E G | C3", time: 3 },
          { kind: "pick", line: "How many beats does this note last?", tune: "G3", time: 3, options: BEATS, answer: 2, written: true },
        ],
        songs: ["happy-new-year", "happy-birthday"],
      },
      {
        id: "dots",
        title: "Long, short",
        about: "A crotchet with a dot",
        steps: [
          { kind: "copy", line: "Lo-ong, short! Lo-ong, short!", tune: "E. D/ C. D/" },
          { kind: "look", line: "The dot makes the note a bit longer. Then the next one is quick.", tune: "E. D/ C. D/" },
          { kind: "copy", line: "Here's how a song about a bridge begins.", tune: "D. E/ D C" },
          { kind: "pick", line: "How many beats do these two last together?", tune: "D. E/", options: BEATS, answer: 1, written: true },
        ],
        songs: ["london-bridge", "new-world"],
      },
      {
        id: "stretch",
        title: "Stretch up high",
        about: "Reading A, with a stretch of the little finger",
        newNotes: ["A"],
        steps: [
          { kind: "press", line: "Little finger on G. Now stretch it up to A!", tune: "G A" },
          { kind: "copy", line: "Stretch, and back again!", tune: "G A G2" },
          { kind: "look", line: "A is in the space just above G.", tune: "G A G2" },
        ],
        songs: ["frere-jacques", "auld-lang-syne"],
      },
    ],
  },
];

export const LESSONS: Lesson[] = PARTS.flatMap((p) => p.lessons);

export function lessonById(id: string): Lesson {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) throw new Error(`no piano lesson called "${id}"`);
  return lesson;
}

/** Notes a child can read by the end of a lesson. Middle C counts once for each hand, because it is written in two places. */
export const notesReadBy = (lesson: Lesson) => LESSONS.slice(0, LESSONS.indexOf(lesson) + 1).flatMap((l) => l.newNotes ?? []);

const READ_LINES = ["Which key is this?", "Can you play this one?", "Find this note!"];

/** The lesson's steps. Once there are notes to tell apart, then some to read: each new one twice, mixed with one or two from before. */
export function stepsFor(lesson: Lesson, rng: Rng): LessonStep[] {
  const known = notesReadBy(lesson);
  if (known.length <= 2) return lesson.steps;
  const { newNotes = [], steps } = lesson;
  const old = rng.shuffle(known.filter((n) => !newNotes.includes(n))).slice(0, 3 - newNotes.length);
  const [first, again] = [rng.shuffle([...newNotes, ...old]), rng.shuffle(newNotes)];
  if (again.length > 1 && again[0] === first.at(-1)) again.reverse();
  else if (again.length === 1 && again[0] === first.at(-1)) first.reverse();
  return [...steps, ...[...first, ...again].map((tune): LessonStep => ({ kind: "read", tune, line: rng.pick(READ_LINES) }))];
}

const GROUPS: Record<Group, (m: Midi) => boolean> = {
  any: () => true,
  low: (m) => m < 60,
  high: (m) => m > 64,
  black: (m) => [1, 3, 6, 8, 10].includes(m % 12),
  c: (m) => m % 12 === 0,
};
export const inGroup = (group: Group, m: Midi) => GROUPS[group](m);
