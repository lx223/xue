// Who eats whom. In `chain` the child puts living things in a row, turns the arrows round, and lets the sun shine: food goes from the
// plants along the arrows, as far as it can. In `web` they take living things out of a place, or put them back, and let years go by.
import { s } from "../schema";
import { THING_NAMES, THINGS } from "./things";

interface Life {
  /** What it eats. Nothing at all: it makes its own food, or grows on something else (`from`). */
  eats: string[];
  /** How many there are when all is well: fewer of those that hunt. */
  usual: number;
  many: string;
  /** All of these have to be there: a home, or a bee to visit the flowers. */
  from?: string[];
  /** It dies if its pond dries up. */
  wet?: true;
  /** A tree: it lives for years and years, whoever nibbles it. */
  tree?: true;
  /** It isn't alive: it is made from what is in `eats`. Only for a chain. */
  made?: true;
}
const plant = (many: string, more: Partial<Life> = {}): Life => ({ eats: [], usual: 5, many, ...more });
const eater = (many: string, usual: number, eats: string, more: Partial<Life> = {}): Life => ({ eats: eats.split(" "), usual, many, ...more });
export const LIVES: Record<string, Life> = {
  grass: plant("grass"),
  wheat: plant("wheat"),
  lettuce: plant("lettuces"),
  daisy: plant("daisies"),
  oak: plant("oak trees", { usual: 3, tree: true }),
  "apple-tree": plant("apple trees", { usual: 3, tree: true }),
  carrot: plant("carrots"),
  pondweed: plant("pondweed", { wet: true }),
  seaweed: plant("seaweed"),
  apples: plant("apples", { from: ["apple-tree", "bee"] }),
  acorns: plant("acorns", { from: ["oak"] }),
  berries: plant("berries", { from: ["bee"] }),
  rabbit: eater("rabbits", 4, "grass lettuce carrot daisy"),
  mouse: eater("mice", 4, "wheat berries acorns"),
  cow: eater("cows", 3, "grass"),
  zebra: eater("zebras", 4, "grass"),
  squirrel: eater("squirrels", 3, "acorns"),
  caterpillar: eater("caterpillars", 4, "oak lettuce"),
  snail: eater("snails", 4, "lettuce grass daisy pondweed"),
  worm: eater("worms", 4, "oak"),
  bee: eater("bees", 4, "daisy apple-tree"),
  tadpole: eater("tadpoles", 4, "pondweed", { wet: true }),
  prawn: eater("prawns", 4, "seaweed", { wet: true }),
  hen: eater("hens", 3, "wheat worm"),
  robin: eater("robins", 3, "worm caterpillar berries"),
  blackbird: eater("blackbirds", 3, "worm snail apples berries caterpillar"),
  frog: eater("frogs", 3, "caterpillar snail fly", { wet: true }),
  fly: eater("flies", 4, "apples"),
  spider: eater("spiders", 3, "fly"),
  trout: eater("trout", 3, "tadpole snail prawn", { wet: true }),
  hedgehog: eater("hedgehogs", 2, "worm snail caterpillar"),
  snake: eater("snakes", 2, "frog mouse"),
  owl: eater("owls", 2, "mouse", { from: ["oak"] }),
  fox: eater("foxes", 2, "rabbit mouse hen"),
  hawk: eater("hawks", 1, "snake rabbit robin blackbird squirrel"),
  otter: eater("otters", 1, "trout frog"),
  seal: eater("seals", 2, "trout"),
  "polar-bear": eater("polar bears", 1, "seal"),
  shark: eater("sharks", 1, "seal trout"),
  lion: eater("lions", 2, "zebra"),
  milk: eater("milk", 3, "cow", { made: true }),
  cheese: eater("cheese", 3, "milk", { made: true }),
  egg: eater("eggs", 3, "hen", { made: true }),
  flour: eater("flour", 3, "wheat", { made: true }),
  bread: eater("bread", 3, "flour", { made: true }),
  child: eater("children", 2, "carrot apples bread milk cheese egg lettuce berries"),
};
export const LIFE_NAMES = Object.keys(LIVES);

export interface FeedProps {
  game: "chain" | "web";
  /** `chain`: what can go in the row. `web`: what lives here. */
  lives: string[];
  /** `chain`: how many places there are in the row. */
  places?: number;
  /** `chain`: the arrows can be turned round. */
  turn?: true;
  /** `chain`: the living things stay where they are. */
  fixed?: true;
  /** `web`: what may be taken out and put back. Every one of them, if it isn't given. */
  may?: string[];
  /** `web`: it can stop raining here. */
  drought?: true;
}
export interface FeedWork {
  /** What the child did, in order: "0:grass" puts grass in the first place, "0:" takes it away, "flip:0" turns the first arrow round, "sun" lets
   *  the sun shine; "-fox" and "+fox" take out and put back, "dry" and "rain" change the weather, "year" lets a year go by. */
  did: string[];
}
export interface ChainNow {
  row: (string | undefined)[];
  /** Which way each arrow points. Food goes this way. */
  arrows: ("right" | "left")[];
  /** Those that got food, in the order it came to them; undefined until the sun has shone. */
  fed?: string[];
  note: string;
}
export const placesOf = (spec: FeedProps) => spec.places ?? spec.lives.length;
const The = (id: string) => `The ${THINGS[id].name}`;
const a = (id: string) => (LIVES[id].many === THINGS[id].name && id !== "trout" ? "" : /^[aeiou]/.test(THINGS[id].name) ? "an " : "a ") + THINGS[id].name;
export const isPlant = (id: string) => LIVES[id].eats.length === 0;

export function chainNow(spec: FeedProps, { did }: FeedWork): ChainNow {
  const n = placesOf(spec);
  const now: ChainNow = { row: Array.from({ length: n }), arrows: Array.from({ length: n - 1 }, () => "right"), note: "" };
  for (const d of did) {
    if (d === "sun") {
      shine(now);
      continue;
    }
    now.fed = undefined;
    now.note = "";
    const [at, id] = d.split(":");
    if (at === "flip") now.arrows[Number(id)] = now.arrows[Number(id)] === "right" ? "left" : "right";
    else {
      now.row = now.row.map((x) => (x === id ? undefined : x));
      now.row[Number(at)] = id || undefined;
    }
  }
  return now;
}
/** Food starts in the plants, and goes along the arrows to whoever eats what is before them. */
function shine(now: ChainNow) {
  const { row, arrows } = now;
  const fed = row.filter((x): x is string => !!x && isPlant(x));
  let stopped = "";
  for (let more = true; more; ) {
    more = false;
    arrows.forEach((way, i) => {
      const [from, to] = way === "right" ? [row[i], row[i + 1]] : [row[i + 1], row[i]];
      if (!from || !to || !fed.includes(from) || fed.includes(to)) return;
      if (LIVES[to].eats.includes(from)) {
        fed.push(to);
        more = true;
      } else stopped = `The food stops! ${cap(a(to))} ${LIVES[to].made ? "isn't made from" : "doesn't eat"} ${a(from)}.`;
    });
  }
  now.fed = fed;
  const hungry = row.filter((x): x is string => !!x && !fed.includes(x));
  if (fed.length === 0) now.note = "Nothing here can make food from sunlight!";
  else if (hungry.length) now.note = stopped || `${The(hungry[0])} got nothing. No arrow brings it any food.`;
  else now.note = "The food got all the way along!";
}

export interface WebNow {
  years: number;
  dry: boolean;
  /** How many of each there are, year by year; the last is now. */
  counts: Record<string, number>[];
  note: string;
}
/** How far it is from the sun: plants, then those that eat them, and so on. */
export function levelOf(id: string, lives: string[]): number {
  const below = isPlant(id) ? (LIVES[id].from ?? []).filter((x) => lives.includes(x)) : foodsOf(id, lives);
  return below.length ? 1 + Math.max(...below.map((x) => levelOf(x, lives))) : 0;
}
/** Those here that eat it. */
export const eatersOf = (id: string, lives: string[]) => lives.filter((x) => LIVES[x].eats.includes(id));
export const foodsOf = (id: string, lives: string[]) => lives.filter((x) => LIVES[id].eats.includes(x));

export function webNow({ lives }: FeedProps, { did }: FeedWork): WebNow {
  const now: WebNow = { years: 0, dry: false, counts: [Object.fromEntries(lives.map((id) => [id, LIVES[id].usual]))], note: "" };
  for (const d of did) {
    const last = now.counts.at(-1)!;
    if (d === "year") {
      const next = Object.fromEntries(lives.map((id) => [id, nextYear(id, lives, last, now.dry)]));
      now.note = tell(lives, last, next);
      now.counts.push(next);
      now.years++;
      continue;
    }
    now.note = "";
    if (d === "dry" || d === "rain") now.dry = d === "dry";
    else {
      const id = d.slice(1);
      now.counts[now.counts.length - 1] = { ...last, [id]: d[0] === "-" ? 0 : LIVES[id].usual };
    }
  }
  return now;
}
const total = (ids: string[], of: (id: string) => number) => ids.reduce((n, id) => n + of(id), 0);
/** Numbers move towards what the food can feed, and what the hunters leave. */
function nextYear(id: string, lives: string[], was: Record<string, number>, dry: boolean): number {
  const { usual, from, wet, tree } = LIVES[id];
  const now = was[id];
  if (tree) return dry ? Math.max(0, now - 1) : now;
  if (now === 0 && !(from && isPlant(id))) return 0; // none left to have young; fruit comes back with its tree
  const foods = foodsOf(id, lives);
  const base = (x: string) => LIVES[x].usual;
  let food = foods.length ? total(foods, (x) => was[x]) / total(foods, base) : 1;
  for (const x of from ?? []) if (lives.includes(x)) food = Math.min(food, was[x] / base(x));
  if (dry && isPlant(id)) food = 0;
  if (dry && wet) food = 0;
  const hunters = eatersOf(id, lives);
  // a hunter that has lost one of its foods eats more of the others
  const share = (h: string) => {
    const f = foodsOf(h, lives);
    return (was[h] / base(h)) * (total(f, base) / Math.max(1, total(f, (x) => (was[x] ? base(x) : 0))));
  };
  const hunted = hunters.length ? total(hunters, share) / hunters.length : 1;
  const target = food === 0 ? 0 : Math.max(0, Math.min(8, Math.round(usual * (1 + food - hunted))));
  return target > now ? Math.min(target, now + 2) : Math.max(target, now - 2);
}
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0]);
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
function tell(lives: string[], was: Record<string, number>, is: Record<string, number>): string {
  const names = (ids: string[]) => list(ids.map((x) => LIVES[x].many));
  const counted = (id: string) => LIVES[id].many !== THINGS[id].name || !isPlant(id);
  const gone = lives.filter((x) => was[x] && !is[x]);
  const more = lives.filter((x) => is[x] > was[x]);
  const less = lives.filter((x) => is[x] < was[x] && is[x]);
  const parts = [gone.length && `No ${names(gone)} left!`, more.length && `More ${names(more)}.`, less.some(counted) && `Fewer ${names(less.filter(counted))}.`, less.some((x) => !counted(x)) && `Less ${names(less.filter((x) => !counted(x)))}.`].filter(Boolean);
  return parts.length ? parts.join(" ") : cap("nothing changed this year.");
}

export function canFeed(spec: FeedProps, work: FeedWork, did: string): boolean {
  if (spec.game === "chain") {
    if (did === "sun") return chainNow(spec, work).row.some(Boolean);
    const [at, id] = did.split(":");
    if (at === "flip") return !!spec.turn && Number(id) < placesOf(spec) - 1;
    return !spec.fixed && Number(at) < placesOf(spec) && (id === "" || spec.lives.includes(id));
  }
  const { counts, dry } = webNow(spec, work);
  if (did === "year") return true;
  if (did === "dry" || did === "rain") return !!spec.drought && (did === "dry") !== dry;
  const id = did.slice(1);
  return (spec.may ?? spec.lives).includes(id) && did[0] === (counts.at(-1)![id] ? "-" : "+");
}

/** Every filled-in part has to be so. */
export interface FeedGoal {
  /** The sun has shone, and food got to these; `true` for a full row where everybody got some. */
  fed?: string[] | true;
  /** The sun has shone, and this one got nothing. */
  hungry?: string;
  /** `web`: at least this many years went by. */
  years?: number;
  /** In some year there were more, or fewer, of these than usual; or none. */
  more?: string[];
  fewer?: string[];
  gone?: string[];
  /** This was taken out at some time. */
  took?: string[];
  /** The last thing was a year when it rained, and everything that lives here is still here. */
  all?: true;
  key?: string;
}
export function feedIs(w: FeedWork, g: FeedGoal, spec: FeedProps): boolean {
  if (spec.game === "chain") {
    const { row, fed } = chainNow(spec, w);
    if (!fed) return false;
    if (g.fed === true && !row.every((x) => x && fed.includes(x))) return false;
    if (Array.isArray(g.fed) && !g.fed.every((x) => fed.includes(x))) return false;
    return !g.hungry || (row.includes(g.hungry) && !fed.includes(g.hungry));
  }
  const { years, counts, dry } = webNow(spec, w);
  const some = (ids: string[] | undefined, so: (n: number, usual: number) => boolean) => !ids || ids.every((id) => counts.some((c) => so(c[id], LIVES[id].usual)));
  if (years < (g.years ?? 0)) return false;
  if (g.took?.some((id) => !w.did.includes(`-${id}`))) return false;
  if (!some(g.more, (n, u) => n > u) || !some(g.fewer, (n, u) => n < u) || !some(g.gone, (n) => n === 0)) return false;
  return !g.all || (!dry && w.did.at(-1) === "year" && spec.lives.every((id) => counts.at(-1)![id] > 0));
}

/** What is wrong with a food chain or a food web in a lesson. */
export function feedProblems(spec: FeedProps & { start: FeedWork; goals: FeedGoal[] }, answer: FeedWork): string[] {
  const { game, lives } = spec;
  const out: string[] = [];
  if (new Set(lives).size < lives.length) out.push(`something lives there twice`);
  if (game === "web") for (const id of lives) if (LIVES[id].made) out.push(`"${id}" isn't alive`);
  if (game === "web") for (const id of lives) if (!isPlant(id) && foodsOf(id, lives).length === 0) out.push(`"${id}" has nothing to eat here`);
  if (spec.turn && placesOf(spec) > 3) out.push(`arrows that turn need room: at most 3 places`);
  if (game === "chain" && placesOf(spec) > 4) out.push(`a chain has at most 4 places`);
  if (game === "chain" && placesOf(spec) > lives.length) out.push(`there are more places than living things`);
  for (const g of spec.goals) for (const id of [...(Array.isArray(g.fed) ? g.fed : []), g.hungry ?? [], g.more ?? [], g.fewer ?? [], g.gone ?? [], g.took ?? []].flat()) if (!lives.includes(id)) out.push(`"${id}" doesn't live here`);
  // what is there from the start needn't be something that the child could do
  const before: FeedProps = { ...spec, fixed: undefined, turn: true, may: undefined };
  for (const w of [spec.start, answer]) w.did.forEach((d, i) => canFeed(i < spec.start.did.length ? before : spec, { did: w.did.slice(0, i) }, d) || out.push(`"${d}" can't be done`));
  return out;
}

const IDS = s.arr(s.str(LIFE_NAMES.filter((x) => THING_NAMES.includes(x))), 1);
export const FEED_WORK = s.obj({ did: s.arr(s.text(), 0, 40) });
export const FEED_GOAL = s.obj({ fed: s.opt(s.union(s.lit(true), IDS)), hungry: s.opt(s.text()), years: s.opt(s.int(1, 8)), more: s.opt(IDS), fewer: s.opt(IDS), gone: s.opt(IDS), took: s.opt(IDS), all: s.opt(s.lit(true)), key: s.opt(s.text()) });
export const FEED_PROPS = { game: s.str(["chain", "web"]), lives: s.arr(IDS.t === "array" ? IDS.of : IDS, 2, 8), places: s.opt(s.int(2, 4)), turn: s.opt(s.lit(true)), fixed: s.opt(s.lit(true)), may: s.opt(IDS), drought: s.opt(s.lit(true)) };
