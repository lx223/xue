// A small search engine over a small, made-up web. The child picks search words, sends a crawler along the links to fill the
// index, or chooses what counts when the results are put in order. Only pages in the index can be found.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

export interface FindPage {
  id: string;
  title: string;
  /** The line under the title. Its words count, and so do the title's. */
  text: string;
  icon?: IconName;
  /** Pages it links to. */
  links?: string[];
  /** Somebody paid for it to come first, whatever was searched for. */
  ad?: boolean;
  /** When it was changed: a bigger number is newer. */
  year?: number;
}
/** What makes a page come higher: the word is in the title, many pages link to it, it is new, or it says the word often. */
export const COUNTS = ["title", "links", "new", "often"] as const;
export type Counts = (typeof COUNTS)[number];
export interface FindWork {
  /** The search words. */
  words: string[];
  /** The pages that the crawler has been to, in order. */
  been?: string[];
  counts?: Counts[];
}
export interface FindGoal {
  /** This page comes first (adverts aside). */
  top?: string;
  /** These pages are among the results, and these aren't. */
  finds?: string[];
  without?: string[];
  /** At most so many results. */
  most?: number;
  /** At most so many search words, and these are among them. */
  mostWords?: number;
  words?: string[];
  /** The crawler has been to these pages, or hasn't. */
  been?: string[];
  notBeen?: string[];
  key?: string;
}
export interface FindProps {
  pages: FindPage[];
  /** The words to choose from. */
  words: string[];
  /** The child sends a crawler from page to page, starting here. */
  crawl?: string;
  /** What the child may count. Without it, all pages with the most of the words come first. */
  counting?: Counts[];
}

const bare = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
const same = (a: string, b: string) => a === b || a === `${b}s` || b === `${a}s`;
const timesIn = (word: string, text: string) => bare(text).filter((w) => same(w, word.toLowerCase())).length;
const linksTo = (spec: FindProps, id: string) => spec.pages.filter((p) => p.links?.includes(id)).length;

/** The results, best first. A page must have every word of the search. Adverts come before the rest. */
export function results(spec: FindProps, work: FindWork): FindPage[] {
  if (!work.words.length) return [];
  const words = work.words.flatMap(bare);
  const all = (p: FindPage) => `${p.title} ${p.text}`;
  const score = (p: FindPage) =>
    (work.counts ?? (spec.counting ? [] : ["title", "often"])).reduce(
      (n, c) => n + { title: words.filter((w) => timesIn(w, p.title)).length * 3, links: linksTo(spec, p.id) * 3, new: Math.max(0, (p.year ?? 2000) - 2015), often: words.reduce((m, w) => m + timesIn(w, all(p)), 0) * 2 }[c as Counts],
      0,
    );
  const found = spec.pages.filter((p) => (spec.crawl === undefined || work.been?.includes(p.id)) && words.every((w) => timesIn(w, all(p))));
  return [...spec.pages.filter((p) => p.ad), ...found.filter((p) => !p.ad).sort((a, b) => score(b) - score(a))];
}
/** Where the crawler can go now. */
export const canCrawl = (spec: FindProps, been: string[]) => spec.pages.filter((p) => !been.includes(p.id) && (been.length ? spec.pages.some((q) => been.includes(q.id) && q.links?.includes(p.id)) : p.id === spec.crawl)).map((p) => p.id);
/** The index: which of the words are on which of the pages the crawler has been to. */
export const indexOf = (spec: FindProps, been: string[]) =>
  spec.words.map((word) => ({ word, pages: spec.pages.filter((p) => been.includes(p.id) && bare(word).every((w) => timesIn(w, `${p.title} ${p.text}`))).map((p) => p.id) })).filter((x) => x.pages.length);

export function findIs(work: FindWork, g: FindGoal, spec: FindProps): boolean {
  const found = results(spec, work).filter((p) => !p.ad).map((p) => p.id);
  if (g.top && found[0] !== g.top) return false;
  if (g.finds?.some((x) => !found.includes(x))) return false;
  if (g.without && (!work.words.length || g.without.some((x) => found.includes(x)))) return false;
  if (g.most !== undefined && !(found.length && found.length <= g.most)) return false;
  if (g.words?.some((x) => !work.words.includes(x))) return false;
  if (g.been?.some((x) => !work.been?.includes(x))) return false;
  if (g.notBeen?.some((x) => work.been?.includes(x))) return false;
  return work.words.length <= (g.mostWords ?? Infinity);
}

/** What is wrong with a search in a lesson. */
export function findProblems(spec: FindProps & { start: FindWork; goals: FindGoal[] }, answer: FindWork): string[] {
  const out: string[] = [];
  const ids = spec.pages.map((p) => p.id);
  const known = (id: string) => ids.includes(id) || out.push(`there is no page "${id}"`);
  if (new Set(ids).size < ids.length) out.push("two pages have the same id");
  for (const p of spec.pages) p.links?.forEach(known);
  if (spec.crawl) known(spec.crawl);
  for (const g of spec.goals) [g.top ?? [], g.finds ?? [], g.without ?? [], g.been ?? [], g.notBeen ?? []].flat().forEach(known);
  for (const w of [...spec.start.words, ...answer.words, ...spec.goals.flatMap((g) => g.words ?? [])]) if (!spec.words.includes(w)) out.push(`"${w}" isn't one of the words to choose from`);
  for (const c of answer.counts ?? []) if (!spec.counting?.includes(c)) out.push(`the answer counts "${c}", which can't be chosen`);
  if (spec.crawl)
    (answer.been ?? []).forEach((id, i) => {
      if (!canCrawl(spec, answer.been!.slice(0, i)).includes(id)) out.push(`the crawler can't get to "${id}" then`);
    });
  else if (answer.been?.length) out.push("the answer crawls, but this search has no crawler");
  return out;
}

const IDS = s.arr(s.text(), 1, 9);
const COUNTED = s.arr(s.str(COUNTS), 0, 4);
export const FIND_WORK = s.obj({ words: s.arr(s.text(), 0, 8), been: s.opt(s.arr(s.text(), 0, 9)), counts: s.opt(COUNTED) });
export const FIND_GOAL = s.obj({ top: s.opt(s.text()), finds: s.opt(IDS), without: s.opt(IDS), most: s.opt(s.int(1, 9)), mostWords: s.opt(s.int(0, 9)), words: s.opt(IDS), been: s.opt(IDS), notBeen: s.opt(IDS), key: s.opt(s.text()) });
export const FIND_PROPS = {
  pages: s.arr(s.obj({ id: s.text(), title: s.text(), text: s.text(), icon: s.opt(s.str(ICON_NAMES)), links: s.opt(IDS), ad: s.opt(s.bool()), year: s.opt(s.int(1990, 2100)) }), 2, 8),
  words: s.arr(s.text(), 1, 10),
  crawl: s.opt(s.text()),
  counting: s.opt(COUNTED),
};
