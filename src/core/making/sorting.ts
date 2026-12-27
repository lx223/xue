// Sorting things out, in five games. They all use the same things and questions (things.ts), so nothing has to be marked by hand.
//   boxes   look closely at each thing, and put it in the right box
//   hoops   one or two rules, and a hoop for each. A thing that fits both rules goes in the middle
//   tree    ask yes or no questions, until every thing is by itself: make a key
//   key     the key is made already. Send each thing the right way
//   rule    a machine with a secret rule. Feed it things, then say what the rule is
//   who     somebody is hiding. Ask as few questions as you can
import { s } from "../schema";
import { answers, ASK_NAMES, ASKS, finds, LOOK_NAMES, type LookName, ROCKS, THING_NAMES, THINGS } from "./things";

export const SORT_GAMES = ["boxes", "hoops", "tree", "key", "rule", "who"] as const;
export type SortGame = (typeof SORT_GAMES)[number];
export interface SortProps {
  game: SortGame;
  things: string[];
  /** The questions that can be asked; in `boxes` and `hoops`, what is written on them. */
  asks: string[];
  /** Ways to find something out about the thing that is held. */
  looks?: LookName[];
  /** `rule`: the question that the machine asks. `who`: the thing that is hiding. */
  secret?: string;
  /** `key`: the question at each place. The first is at "", and "yn" is where a yes and then a no get to. */
  key?: Record<string, string>;
  /** `key`: the name that is written at each end. The things then have no names on them. */
  ends?: Record<string, string>;
}
export interface SortWork {
  /** What the child did, in order: "bat?skin" looks at the bat, "bat>mammal" puts it in a box (a hoop: a, b, ab or out), "y:fur" asks a
   *  question of the group at "y", "bat:n" sends the bat down the "no" way, "bat" feeds it to the machine, and "=fur" asks or guesses. */
  did: string[];
}

export interface SortNow {
  /** Where each thing is: a box, a hoop, a place in the tree, or "in" or "out" of the machine. */
  at: Record<string, string>;
  /** The question at each place in the tree. */
  tree: Record<string, string>;
  /** The questions asked so far, with those that didn't sort anything. */
  asked: string[];
  /** What was found out, thing by thing. */
  found: Record<string, LookName[]>;
  /** `who`: those it could still be. */
  left: string[];
  /** The guess that was right, or the thing that was found. */
  solved?: string;
  note: string;
}
export const HOOPS = ["a", "ab", "b", "out"] as const;
/** Where a thing belongs in the hoops. */
export function hoopOf(id: string, asks: string[]): string {
  const at = asks.map((q, i) => (answers(id, q) ? "ab"[i] : "")).join("");
  return at || "out";
}
export const the = (id: string) => `the ${THINGS[id].name}`;
const The = (id: string) => `The ${THINGS[id].name}`;
/** The things that have got to a place in the tree, or gone past it. */
export const groupAt = (now: SortNow, things: string[], path: string) => things.filter((t) => (now.at[t] ?? "").startsWith(path));

export function sortNow(spec: SortProps, work: SortWork): SortNow {
  const { game, things, secret } = spec;
  const now: SortNow = { at: {}, tree: game === "key" ? { ...spec.key } : {}, asked: [], found: {}, left: things, note: "" };
  if (game === "tree" || game === "key") for (const t of things) now.at[t] = "";
  for (const did of work.did) step(did);
  return now;

  function feed(id: string) {
    now.at[id] = answers(id, secret!) ? "in" : "out";
  }
  function step(did: string) {
    now.note = "";
    if (did.includes("?")) {
      const [id, look] = did.split("?");
      now.found[id] = [...new Set([...(now.found[id] ?? []), look as LookName])];
      now.note = finds(id, look) ?? "";
    } else if (did.includes(">")) {
      const [id, box] = did.split(">");
      now.at[id] = box;
    } else if (did.startsWith("=")) guess(did.slice(1));
    else if (game === "key") {
      const [id, way] = did.split(":");
      now.at[id] += way;
    } else if (did.includes(":")) {
      const [path, q] = did.split(":");
      split(path, q);
    } else {
      feed(did);
      now.note = `${The(did)} ${now.at[did] === "in" ? "goes in!" : "has to stay out."}`;
    }
  }
  function split(path: string, q: string) {
    const group = groupAt(now, things, path);
    now.asked.push(q);
    const said = group.map((t) => answers(t, q));
    if (said.includes(undefined)) {
      now.note = "People would say different things! So that doesn't sort them.";
      return;
    }
    if (said.every((x) => x === said[0])) {
      now.note = `They all say ${said[0] ? "yes" : "no"}! So that doesn't sort them.`;
      return;
    }
    // a new question here undoes everything below it
    for (const p of Object.keys(now.tree)) if (p.startsWith(path)) delete now.tree[p];
    now.tree[path] = q;
    group.forEach((t, i) => (now.at[t] = path + (said[i] ? "y" : "n")));
  }
  function guess(q: string) {
    now.asked.push(q);
    if (game === "who") {
      const yes = answers(secret!, q);
      if (yes === undefined) {
        now.note = "Hmm. People would say different things about that!";
        return;
      }
      const before = now.left.length;
      now.left = now.left.filter((t) => answers(t, q) === yes);
      now.note = `${yes ? "Yes!" : "No!"} ${before === now.left.length ? "But that ruled nobody out." : now.left.length === 1 ? `It's ${the(now.left[0])}!` : `Now it's one of ${now.left.length}.`}`;
      if (now.left.length === 1) now.solved = now.left[0];
      return;
    }
    const wrong = (t: string) => answers(t, q) !== answers(t, secret!);
    const seen = things.find((t) => now.at[t] && wrong(t));
    const next = seen ?? things.find(wrong);
    if (next === undefined) {
      now.solved = q;
      now.note = `Yes! The rule is: ${ASKS[secret!].yes}.`;
      return;
    }
    if (!seen) feed(next);
    const went = now.at[next] === "in" ? "went in" : "stayed out";
    now.note = seen ? `It can't be that. Look: ${the(next)} ${went}.` : `It could have been! But look: ${the(next)} ${went}.`;
  }
}

/** Do this now: what it says in `did`, or nothing if it can't be done. */
export function canSort(spec: SortProps, now: SortNow, did: string): boolean {
  const { game, things, asks, looks } = spec;
  if (did.includes("?")) {
    const [id, look] = did.split("?");
    return things.includes(id) && !!looks?.includes(look as LookName) && finds(id, look) !== undefined;
  }
  if (game === "boxes" || game === "hoops") {
    const [id, box] = did.split(">");
    return things.includes(id) && (game === "boxes" ? asks : HOOPS.filter((h) => asks.length > 1 || !h.includes("b"))).includes(box);
  }
  if (game === "tree") {
    const [path, q] = did.split(":");
    return asks.includes(q) && groupAt(now, things, path).length > 1 && (path === "" || path.slice(0, -1) in now.tree);
  }
  if (game === "key") {
    const [id, way] = did.split(":");
    return things.includes(id) && (way === "y" || way === "n") && now.at[id] in now.tree;
  }
  if (did.startsWith("=")) return asks.includes(did.slice(1)) && !now.solved;
  return game === "rule" && things.includes(did) && !now.at[did];
}

/** Every filled-in part has to be so. */
export interface SortGoal {
  /** These are where they belong; `true` for all of them. */
  placed?: string[] | true;
  /** Every thing is by itself. */
  alone?: true;
  /** The first question makes two groups of the same size. */
  even?: true;
  /** These were found out: "bat?skin", or "bat" for anything about it. */
  looked?: string[];
  /** These questions were asked. */
  asked?: string[];
  /** This many things were fed to the machine before the rule was found. */
  fed?: number;
  /** The rule, or the one who is hiding, was found; `true`, or in at most this many questions. */
  solved?: true | number;
  key?: string;
}
export function sortIs(w: SortWork, g: SortGoal, spec: SortProps): boolean {
  const now = sortNow(spec, w);
  if (g.placed && !(g.placed === true ? spec.things : g.placed).every((t) => belongs(spec, now, t))) return false;
  if (g.alone && new Set(Object.values(now.at)).size < spec.things.length) return false;
  if (g.even) {
    if (!now.tree[""]) return false;
    if (spec.things.filter((t) => now.at[t].startsWith("y")).length * 2 !== spec.things.length) return false;
  }
  if (g.looked?.some((x) => !w.did.some((d) => (x.includes("?") ? d === x : d.startsWith(`${x}?`))))) return false;
  if (g.asked?.some((q) => !now.asked.includes(q))) return false;
  if (g.fed && Object.keys(now.at).length < g.fed) return false;
  if (g.solved && !now.solved) return false;
  return typeof g.solved !== "number" || now.asked.length <= g.solved;
}
export function belongs(spec: SortProps, now: SortNow, id: string): boolean {
  const at = now.at[id];
  if (spec.game === "boxes") return at !== undefined && answers(id, at) === true;
  if (spec.game === "hoops") return at === hoopOf(id, spec.asks);
  if (spec.game !== "key") return at !== undefined;
  for (let i = 0; i < at.length; i++) if (answers(id, spec.key![at.slice(0, i)]) !== (at[i] === "y")) return false;
  return !(at in spec.key!);
}

/** What is wrong with a sorting game in a lesson. */
export function sortProblems(spec: SortProps & { start: SortWork; goals: SortGoal[] }, answer: SortWork): string[] {
  const { game, things, asks, looks, secret, key } = spec;
  const out: string[] = [];
  const used = game === "key" ? Object.values(key ?? {}) : asks;
  for (const t of things) {
    for (const q of used) if (q !== "like" && answers(t, q) === undefined) out.push(`"${t}" has no answer to "${q}"`);
    for (const l of looks ?? []) if (finds(t, l) === undefined) out.push(`there is nothing to say about the "${l}" of "${t}"`);
  }
  for (const end of Object.keys(spec.ends ?? {})) if (!(end.slice(0, -1) in (key ?? {})) || end in (key ?? {})) out.push(`"${end}" is not an end of the key`);
  if (new Set(things).size < things.length) out.push(`a thing is there twice`);
  else {
    const names = things.filter((t) => !ROCKS.has(t)).map((t) => THINGS[t].name);
    for (const n of new Set(names.filter((x, i) => names.indexOf(x) < i))) out.push(`two things are called "${n}"`);
  }
  if (game === "key" ? !key?.[""] : asks.length === 0) out.push(`there are no questions`);
  if (game === "hoops" && asks.length > 2) out.push(`there are only two hoops`);
  if (game === "boxes") for (const t of things) if (asks.filter((q) => answers(t, q)).length !== 1) out.push(`"${t}" doesn't belong in just one box`);
  if (game === "rule" && !(secret && asks.includes(secret))) out.push(`the rule has to be one of the questions`);
  if (game === "rule" && secret) for (const q of asks) if (q !== secret && q !== "like" && things.every((t) => answers(t, q) === answers(t, secret))) out.push(`"${q}" can't be told from the rule`);
  if (game === "who" && !(secret && things.includes(secret))) out.push(`nobody is hiding`);
  for (const work of [spec.start, answer]) {
    work.did.forEach((did, i) => {
      if (!canSort(spec, sortNow(spec, { did: work.did.slice(0, i) }), did)) out.push(`"${did}" can't be done`);
    });
  }
  return out;
}

export const SORT_WORK = s.obj({ did: s.arr(s.text(), 0, 40) });
export const SORT_GOAL = s.obj({
  placed: s.opt(s.union(s.lit(true), s.arr(s.str(THING_NAMES), 1))),
  alone: s.opt(s.lit(true)),
  even: s.opt(s.lit(true)),
  looked: s.opt(s.arr(s.text(), 1, 8)),
  asked: s.opt(s.arr(s.str(ASK_NAMES), 1)),
  fed: s.opt(s.int(1, 12)),
  solved: s.opt(s.union(s.lit(true), s.int(1, 8))),
  key: s.opt(s.text()),
});
export const SORT_PROPS = {
  game: s.str(SORT_GAMES),
  things: s.arr(s.str(THING_NAMES), 1, 12),
  asks: s.arr(s.str(ASK_NAMES), 0, 6),
  looks: s.opt(s.arr(s.str(LOOK_NAMES), 1, 6)),
  secret: s.opt(s.text()),
  key: s.opt(s.record(s.str(ASK_NAMES))),
  ends: s.opt(s.record(s.text())),
};
