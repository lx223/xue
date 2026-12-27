// Who survives: a group of living things that aren't all the same. Some are caught, or can't get through a hard year; the others have young that
// look like them. After some generations, the group has changed, and no animal in it ever did. The same thing happens every time.
import { s } from "../schema";

interface Kind {
  many: string;
  /** The two sorts there are, and what to call one of each. */
  sorts: Record<string, string>;
  /** Where they can be ("They live …"), and which sort does better there; without `fits`, both do as well. */
  places: Record<string, { name: string; fits?: string; now: string }>;
  /** The hard thing that happens, on its button, and what is said about those it takes. */
  hard: string;
  took: string;
  /** A year without it. */
  easy: string;
  /** The child can do the hunting: tap one to catch it. */
  hunt?: true;
}
export const KINDS = {
  beetles: {
    many: "beetles",
    sorts: { green: "green", brown: "brown" },
    places: { bark: { name: "on brown bark", fits: "brown", now: "Now they live on brown bark." }, leaves: { name: "on green leaves", fits: "green", now: "Now they live on green leaves." } },
    hard: "🐦 Let the birds hunt",
    took: "The birds caught",
    easy: "A year with no birds",
    hunt: true,
  },
  moths: {
    many: "moths",
    sorts: { pale: "pale", dark: "dark" },
    places: { clean: { name: "on pale bark", fits: "pale", now: "The air is clean, and the bark is pale." }, sooty: { name: "on sooty, black bark", fits: "dark", now: "Smoke has made the bark black." } },
    hard: "🐦 Let the birds hunt",
    took: "The birds caught",
    easy: "A year with no birds",
    hunt: true,
  },
  bears: {
    many: "bears",
    sorts: { thin: "thin fur", thick: "thick fur" },
    places: { ice: { name: "on icy land", fits: "thick", now: "Now they live in the ice and snow." }, mild: { name: "where winters are mild", now: "Now the winters are mild." } },
    hard: "❄️ Let the winter come",
    took: "The winter was too cold for",
    easy: "A year with no winter",
  },
  giraffes: {
    many: "giraffes",
    sorts: { short: "short necks", long: "long necks" },
    places: { high: { name: "where the only leaves are high up", fits: "long", now: "Now the only leaves are high up." }, low: { name: "where there are leaves everywhere", now: "Now there are leaves everywhere." } },
    hard: "☀️ Let the dry season come",
    took: "There wasn't enough food for",
    easy: "A year with lots of rain",
  },
  finches: {
    many: "finches",
    sorts: { small: "small beaks", big: "big beaks" },
    places: { nuts: { name: "where the seeds are big and hard", fits: "big", now: "Now there are only big, hard seeds." }, soft: { name: "where the seeds are tiny and soft", fits: "small", now: "Now there are only tiny, soft seeds." } },
    hard: "☀️ Let a dry year come",
    took: "There wasn't enough food for",
    easy: "A year with lots of rain",
  },
} satisfies Record<string, Kind>;
export type KindName = keyof typeof KINDS;
export const kindOf = (spec: { kind: KindName }): Kind => KINDS[spec.kind];

/** This many live here, and this many of them don't get through a year. */
export const FULL = 12;
const LOST = 6;

export interface LiveProps {
  kind: KindName;
  /** Where they start, and where else the child can move them. */
  place: string;
  also?: string;
  /** How many of the first sort there are to start with; an even number. The rest are of the second sort. */
  first: number;
  /** An easy year can be chosen. */
  calm?: true;
}
/** What the child did, in order: `"tap:3"` (catch the one in that spot), `"hard"`, `"easy"`, `"young"` (the others have young) and `"move"`. */
export interface LiveWork {
  did: string[];
}
export interface LiveNow {
  place: string;
  /** Who is in each spot; nobody, if it was taken. */
  spots: (string | undefined)[];
  /** How many there were of the first sort in each generation. The last is now. */
  firsts: number[];
  /** This year's losses are over: next they have young. */
  over: boolean;
  /** How many the child caught. */
  caught: number;
  note: string;
}

export function liveNow(spec: LiveProps, { did }: LiveWork): LiveNow {
  const { sorts, places, took } = kindOf(spec);
  const [one, two] = Object.keys(sorts);
  // spread about: the first sort in every spot whose turn comes before `first`
  const spots = Array.from({ length: FULL }, (_, i): string | undefined => ((i * 5) % FULL < spec.first ? one : two));
  const now: LiveNow = { place: spec.place, spots, firsts: [spec.first], over: false, caught: 0, note: "" };
  const count = (sort: string) => now.spots.filter((x) => x === sort).length;
  const lose = (sort: string, n: number) => {
    for (let i = 0; i < FULL && n > 0; i++) if (now.spots[(i * 7) % FULL] === sort) (now.spots[(i * 7) % FULL] = undefined), n--;
  };
  const words = (a: number, b: number) => [a && `${a} ${withSort(sorts[one])}`, b && `${b} ${withSort(sorts[two])}`].filter(Boolean).join(" and ");
  for (const d of did) {
    const [a, b] = [count(one), count(two)];
    if (d === "move") {
      now.place = now.place === spec.place ? spec.also! : spec.place;
      now.note = places[now.place].now;
    } else if (d.startsWith("tap:")) {
      const spot = Number(d.slice(4));
      const sort = now.spots[spot]!;
      now.spots[spot] = undefined;
      now.caught++;
      now.over = a + b - 1 === FULL - LOST;
      now.note = now.over ? `That's enough! ${LOST} got away: ${words(count(one), count(two))}.` : `You caught a ${sorts[sort]} one!`;
    } else if (d === "hard") {
      const { fits } = places[now.place];
      let left = a + b - (FULL - LOST);
      if (fits) {
        // mostly those that suit the place less, but anybody can be unlucky
        const odd = fits === one ? two : one;
        const unlucky = count(fits) > 2 && count(odd) >= left ? 1 : 0;
        const n = Math.min(count(odd), left - unlucky);
        lose(odd, n);
        left -= n;
        lose(fits, left);
      } else {
        const n = Math.round((left * a) / (a + b));
        lose(one, n);
        lose(two, left - n);
      }
      now.over = true;
      now.note = `${took} ${words(a - count(one), b - count(two))}.`;
    } else if (d === "easy") {
      lose(one, Math.round(a / 2));
      lose(two, FULL - LOST - Math.round(a / 2));
      now.over = true;
      now.note = `An easy year. Some of the old ones have died: ${words(a - count(one), b - count(two))}.`;
    } else {
      const parents = now.spots.filter((x): x is string => !!x);
      now.spots = now.spots.map((x) => x ?? parents.shift());
      now.over = false;
      now.firsts.push(count(one));
      now.note = `Each young one looks like its parent. Now there are ${words(count(one), count(two))}.`;
    }
  }
  if (!now.note) now.note = `${words(count(one), count(two)).replace(/^./, (x) => x.toUpperCase())}. They live ${places[now.place].name}.`;
  return now;
}
const withSort = (name: string) => (name.includes(" ") ? `with ${name}` : name);

export function canLive(spec: LiveProps, work: LiveWork, did: string): boolean {
  const now = liveNow(spec, work);
  if (did === "young") return now.over;
  if (now.over) return false;
  if (did === "hard") return true;
  const fresh = !now.spots.includes(undefined);
  if (did === "easy") return !!spec.calm && fresh;
  if (did === "move") return !!spec.also && fresh;
  return !!kindOf(spec).hunt && /^tap:\d+$/.test(did) && !!now.spots[Number(did.slice(4))];
}

/** Every filled-in part has to be so. */
export interface LiveGoal {
  /** At least this many generations have been born. */
  born?: number;
  /** Nearly all of them (10 or more of 12) are of this sort now. */
  most?: string;
  /** There are none of this sort left. */
  gone?: string;
  /** There are as many of each sort as there were at the start. */
  same?: true;
  /** The child caught at least this many. */
  caught?: number;
  /** They live here now. */
  place?: string;
  key?: string;
}
export function liveIs(w: LiveWork, g: LiveGoal, spec: LiveProps): boolean {
  const { firsts, spots, caught, place } = liveNow(spec, w);
  const count = (sort: string) => spots.filter((x) => x === sort).length;
  if (firsts.length - 1 < (g.born ?? 0) || caught < (g.caught ?? 0)) return false;
  if ((g.most || g.gone || g.same) && w.did.at(-1) !== "young") return false;
  if (g.most && count(g.most) < FULL - 2) return false;
  if (g.gone && count(g.gone) > 0) return false;
  if (g.same && firsts.at(-1) !== spec.first) return false;
  return !g.place || g.place === place;
}

/** What is wrong with a group of living things in a lesson. */
export function liveProblems(spec: LiveProps & { start: LiveWork; goals: LiveGoal[] }, answer: LiveWork): string[] {
  const out: string[] = [];
  const { sorts, places } = kindOf(spec);
  for (const p of [spec.place, spec.also ?? spec.place, ...spec.goals.flatMap((g) => g.place ?? [])]) if (!places[p]) out.push(`${spec.kind} don't live in "${p}"`);
  if (out.length) return out;
  for (const g of spec.goals) for (const x of [g.most ?? [], g.gone ?? []].flat()) if (!sorts[x]) out.push(`there are no "${x}" ${spec.kind}`);
  if (spec.first % 2) out.push("an odd number can't have young in pairs");
  for (const w of [spec.start, answer]) w.did.forEach((d, i) => canLive(spec, { did: w.did.slice(0, i) }, d) || out.push(`"${d}" can't be done`));
  return out;
}

export const LIVE_WORK = s.obj({ did: s.arr(s.text(), 0, 60) });
export const LIVE_GOAL = s.obj({ born: s.opt(s.int(1, 8)), most: s.opt(s.text()), gone: s.opt(s.text()), same: s.opt(s.lit(true)), caught: s.opt(s.int(1, 24)), place: s.opt(s.text()), key: s.opt(s.text()) });
export const LIVE_PROPS = { kind: s.str(Object.keys(KINDS) as KindName[]), place: s.text(), also: s.opt(s.text()), first: s.int(0, FULL), calm: s.opt(s.lit(true)) };
