// The tunes in the piano course. Every one is either ours or out of copyright in the UK, the EU and the US, and every
// arrangement (notes, chords, fingering) is our own. Before adding a tune, check who wrote it and when they died: in the
// UK a tune is protected until 70 years after that. John Thompson died in 1963, so nothing can be copied from his books.
import { type Midi } from "./notes";
import { parseScore, type Score } from "./score";

export type SongId = string;

export interface Song {
  id: SongId;
  title: string;
  /** The Chinese children's song with this tune, or the Chinese name. */
  chinese?: string;
  /** Where the tune comes from: shown under the song, and the reason it may be used. */
  source: string;
  /** Beats a minute at Pip's normal speed. */
  bpm: number;
  score: Score;
  /** Pip's accompaniment, one entry for each full bar: "C", or "C-G" for a change part-way. */
  chords: string[];
}

interface Written extends Omit<Song, "score" | "chords"> {
  time?: number;
  tune: string;
  words?: string;
  chords: string;
}

const PIP = "Written for Pip";

const BUNS = "Hot cross buns, hot cross buns, one a pen- ny, two a pen- ny, hot cross buns!";
const LAMB = "Ma- ry had a lit- tle lamb, lit- tle lamb, lit- tle lamb. Ma- ry had a lit- tle lamb, its fleece was white as snow.";

const WRITTEN: Written[] = [
  {
    id: "two-frogs",
    title: "Two Little Frogs",
    source: PIP,
    bpm: 84,
    tune: "C# D# C#2 | C# D# C#2 | D# D# C# C# | C#4",
    words: "Hop, hop, hop! Hop, hop, stop! One frog, two frogs, plop!",
    chords: "F# F# B-F# F#",
  },
  {
    id: "black-key-buns",
    title: "Buns on the Black Keys",
    source: "“Hot Cross Buns”: English street cry, 1700s",
    bpm: 88,
    tune: "A#2 G#2 | F#4 | A#2 G#2 | F#4 | F# F# F# F# | G# G# G# G# | A#2 G#2 | F#4",
    words: BUNS,
    chords: "F#-C# F# F#-C# F# F# C# F#-C# F#",
  },
  {
    id: "black-key-lamb",
    title: "A Lamb on the Black Keys",
    source: "“Mary Had a Little Lamb”: words by Sarah Josepha Hale, 1830. Traditional tune",
    bpm: 92,
    tune: "A# G# F# G# | A# A# A#2 | G# G# G#2 | A# A# A#2 | A# G# F# G# | A# A# A# A# | G# G# A# G# | F#4",
    words: LAMB,
    chords: "F# F# C# F# F# F# C# F#",
  },
  {
    id: "hello-c",
    title: "Hello, Middle C",
    source: PIP,
    bpm: 84,
    tune: "C C C2 | c c c2 | C C c c | C4",
    words: "Hel- lo, C! Hel- lo, C! Right, right, left, left, C!",
    chords: "C F F C",
  },
  {
    id: "stairs",
    title: "Down the Stairs",
    source: PIP,
    bpm: 84,
    tune: "c b a2 | a b c2 | c c b b | a2 c2",
    words: "Walk- ing down, walk- ing up. Down the stairs and back up!",
    chords: "F F C-G F-C",
  },
  {
    id: "marching",
    title: "Marching on C",
    source: PIP,
    bpm: 92,
    tune: "C C C2 | c c c2 | C2 c2 | C4",
    words: "March, march, march! Stamp, stamp, stamp! Right, left, stop!",
    chords: "C F C-F C",
  },
  {
    id: "up-a-step",
    title: "Up a Step, Down a Step",
    source: PIP,
    bpm: 84,
    tune: "C D C2 | c b c2 | C D C b | C4 | D D C2 | b b c2 | D C b C | C4",
    words: "Up a step, down a step, up and down and home. Say hel- lo, wave good- bye, now we hop back home.",
    chords: "C C C-G C G-C G-C G C",
  },
  {
    id: "hot-cross-buns",
    title: "Hot Cross Buns",
    source: "English street cry, 1700s",
    bpm: 88,
    tune: "E2 D2 | C4 | E2 D2 | C4 | C C C C | D D D D | E2 D2 | C4",
    words: BUNS,
    chords: "C-G C C-G C C G C-G C",
  },
  {
    id: "mary",
    title: "Mary Had a Little Lamb",
    source: "Words by Sarah Josepha Hale, 1830. Traditional tune",
    bpm: 92,
    tune: "E D C D | E E E2 | D D D2 | E E E2 | E D C D | E E E E | D D E D | C4",
    words: LAMB,
    chords: "C C G C C C G C",
  },
  {
    id: "au-clair",
    title: "Au clair de la lune",
    source: "French folk song, 1700s",
    bpm: 92,
    tune: "C C C D | E2 D2 | C E D D | C4 | C C C D | E2 D2 | C E D D | C4",
    words: "Au clair de la lu- ne, mon a- mi Pier- rot, prê- te- moi ta plu- me, pour é- crire un mot.",
    chords: "C C-G C-G C C C-G C-G C",
  },
  {
    id: "old-macdonald",
    title: "Old MacDonald",
    source: "Traditional, printed by 1917",
    bpm: 100,
    tune: "C C C g | a a g2 | E E D D | C2 z g | C C C g | a a g2 | E E D D | C4",
    words: "Old Mac- Don- ald had a farm, E I E I O! And on that farm he had a cow, E I E I O!",
    chords: "C F-C C-G C C F-C C-G C",
  },
  {
    id: "twinkle",
    title: "Twinkle, Twinkle, Little Star",
    chinese: "小星星",
    source: "French tune, 1761. Words by Jane Taylor, 1806",
    bpm: 92,
    tune: "g g D D | E E D2 | C C b b | a a g2 | D D C C | b b a2 | D D C C | b b a2 | g g D D | E E D2 | C C b b | a a g2",
    words:
      "Twin- kle, twin- kle, lit- tle star, how I won- der what you are. Up a- bove the world so high, like a dia- mond in the sky. Twin- kle, twin- kle, lit- tle star, how I won- der what you are.",
    chords: "G C-G C-G D-G G-C G-D G-C G-D G C-G C-G D-G",
  },
  {
    id: "ode-to-joy",
    title: "Ode to Joy",
    source: "Ludwig van Beethoven, 1824",
    bpm: 96,
    tune: "E E F G | G F E D | C C D E | E D D2 | E E F G | G F E D | C C D E | D C C2",
    chords: "C C-G C C-G C C-G C G-C",
  },
  {
    id: "lightly-row",
    title: "Lightly Row",
    chinese: "小蜜蜂",
    source: "German folk song, 1800s",
    bpm: 100,
    tune: "G E E2 | F D D2 | C D E F | G G G2 | G E E2 | F D D2 | C E G G | C4 | D D D D | D E F2 | E E E E | E F G2 | G E E2 | F D D2 | C E G G | C4",
    words:
      "Light- ly row, light- ly row, o'er the glas- sy waves we go. Smooth- ly glide, smooth- ly glide, on the si- lent tide. Let the winds and wa- ters be min- gled with our mel- o- dy. Sing and float, sing and float, in our lit- tle boat.",
    chords: "C G C C C G C C G G C C C G C C",
  },
  {
    id: "jingle-bells",
    title: "Jingle Bells",
    source: "James Lord Pierpont, 1857",
    bpm: 108,
    tune: "E E E2 | E E E2 | E G C D | E4 | F F F F | F E E E | E D D E | D2 G2 | E E E2 | E E E2 | E G C D | E4 | F F F F | F E E E | G G F D | C4",
    words:
      "Jin- gle bells, jin- gle bells, jin- gle all the way! Oh what fun it is to ride in a_one- horse o- pen sleigh, hey! Jin- gle bells, jin- gle bells, jin- gle all the way! Oh what fun it is to ride in a_one- horse o- pen sleigh!",
    chords: "C C C C F C G G C C C C F C G C",
  },
  {
    id: "yankee-doodle",
    title: "Yankee Doodle",
    source: "Traditional, 1700s",
    bpm: 108,
    tune: "C C D E | C E D g | C C D E | C2 b2 | C C D E | F E D C | b g a b | C2 C2",
    words: "Yan- kee Doo- dle came to town, a- rid- ing on a po- ny. Stuck a fea- ther in his cap and called it mac- a- ro- ni.",
    chords: "C C-G C C-G C F G C",
  },
  {
    id: "skip-to-my-lou",
    title: "Skip to My Lou",
    source: "American folk song, 1800s",
    bpm: 96,
    tune: "E2 C2 | E E/ E/ G2 | D2 b2 | D D/ D/ F2 | E2 C2 | E E/ E/ G2 | D E/ F/ E D | C2 C2",
    words: "Lou, Lou, skip to my Lou! Lou, Lou, skip to my Lou! Lou, Lou, skip to my Lou! Skip to my Lou, my dar- ling.",
    chords: "C C G G C C G C",
  },
  {
    id: "jasmine-flower",
    title: "Jasmine Flower",
    chinese: "茉莉花",
    source: "Chinese folk song, 1700s: the opening",
    bpm: 76,
    tune: "b b/ D/ E/ G/ G/ E/ | D D/ E/ D2 | b b/ D/ E/ G/ G/ E/ | D D/ E/ D2 | D D D b/ D/ | E E D2 | b a/ b/ D b/ a/ | g g/ a/ g2",
    chords: "G-Em G G-Em G G C-G G-D G",
  },
  {
    id: "happy-new-year",
    title: "Happy New Year",
    chinese: "新年好",
    source: "American tune, printed 1884: “Oh My Darling, Clementine”",
    bpm: 96,
    time: 3,
    tune: "C/ C/ C g | E/ E/ E C | C/ E/ G G | F/ E/ D2 | D/ E/ F F | E/ D/ E C | C/ E/ D g | b/ D/ C2",
    chords: "C C C G G C G C",
  },
  {
    id: "happy-birthday",
    title: "Happy Birthday",
    source: "Patty and Mildred Hill, 1893. Free to use in the UK since 2017",
    bpm: 92,
    time: 3,
    tune: "g/ g/ | a g C | b2 g/ g/ | a g D | C2 g/ g/ | G E C | b a F/ F/ | E C D | C2 z",
    chords: "C G G C C F C-G C",
  },
  {
    id: "london-bridge",
    title: "London Bridge",
    source: "English nursery rhyme, 1700s",
    bpm: 96,
    tune: "D. E/ D C | b C D2 | a b C2 | b C D2 | D. E/ D C | b C D2 | a2 D2 | b g3",
    words: "Lon- don Bridge is fall- ing down, fall- ing down, fall- ing down. Lon- don Bridge is fall- ing down, my fair la- dy.",
    chords: "G G D G G G D G",
  },
  {
    id: "new-world",
    title: "Tune from the New World Symphony",
    source: "Antonín Dvořák, 1893, made simpler",
    bpm: 66,
    tune: "E. G/ G2 | E. D/ C2 | D. E/ G. E/ | D4 | E. G/ G2 | E. D/ C2 | D. E/ D. C/ | C4",
    chords: "C C G G C C G C",
  },
  {
    id: "frere-jacques",
    title: "Frère Jacques",
    chinese: "两只老虎",
    source: "French folk song, 1700s",
    bpm: 100,
    tune: "C D E C | C D E C | E F G2 | E F G2 | G/ A/ G/ F/ E C | G/ A/ G/ F/ E C | C g C2 | C g C2",
    words:
      "Frè- re Jac- ques, Frè- re Jac- ques, dor- mez- vous? Dor- mez- vous? Son- nez les ma- ti- nes, son- nez les ma- ti- nes, ding, dang, dong. Ding, dang, dong.",
    chords: "C C C C C C C C",
  },
  {
    id: "auld-lang-syne",
    title: "Auld Lang Syne",
    source: "Scottish folk tune. Words by Robert Burns, 1788",
    bpm: 84,
    tune: "g | C. C/ C E | D. C/ D E | C. C/ E G | A3 A | G. E/ E C | D. C/ D E | C. a/ a g | C3",
    words:
      "Should auld ac- quaint- ance be for- got, and nev- er brought to mind? Should auld ac- quaint- ance be for- got, and days of auld lang syne?",
    chords: "C G C F C G F-G C",
  },
];

export const SONGS: Song[] = WRITTEN.map(({ tune, time, words, chords, ...song }) => ({ ...song, score: parseScore(tune, time, words), chords: chords.split(" ") }));

const byId = new Map(SONGS.map((s) => [s.id, s]));
export function songById(id: SongId): Song {
  const song = byId.get(id);
  if (!song) throw new Error(`no song called "${id}"`);
  return song;
}

/** A sound in Pip's accompaniment. `start` and `beats` as in Note. */
export interface BackingNote {
  midi: Midi;
  start: number;
  beats: number;
  bass: boolean;
}

/** Low note, then its chord just under the tune. */
const CHORDS: Record<string, { bass: Midi; chord: Midi[] }> = {
  B: { bass: 47, chord: [54, 59, 63] },
  "C#": { bass: 49, chord: [53, 56, 61] },
  "F#": { bass: 42, chord: [54, 58, 61] },
  C: { bass: 48, chord: [52, 55, 60] },
  D: { bass: 50, chord: [54, 57, 60] },
  Em: { bass: 52, chord: [55, 59, 64] },
  F: { bass: 53, chord: [57, 60, 65] },
  G: { bass: 43, chord: [50, 55, 59] },
};
export const isChord = (name: string) => name in CHORDS;

/** Low note on the first beat of each chord, the rest of the chord on the beats after it. */
export function backingFor({ score, chords }: Pick<Song, "score" | "chords">): BackingNote[] {
  const bars = score.pickup ? score.bars.slice(1) : score.bars;
  return bars.flatMap((bar, b) => {
    const names = chords[b].split("-");
    const change = Math.ceil(score.time / names.length); // where a second chord starts
    return Array.from({ length: Math.ceil(bar.beats) }, (_, beat) => {
      const { bass, chord } = CHORDS[names[Math.floor(beat / change)]];
      const at = { start: bar.start + beat, beats: 1 };
      return beat % change === 0 ? [{ ...at, midi: bass, bass: true }] : chord.map((midi) => ({ ...at, midi, bass: false }));
    }).flat();
  });
}
