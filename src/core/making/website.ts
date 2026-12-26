// A small website of up to five pages: the first one is Home. A child visits it by its links, adds links and pictures, and
// sees which pages nobody can get to.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

/** What is on a page: words, a link (its words, and the page it goes to), or a picture. */
export type PageRow = { text: string } | { link: string; to: string } | { picture: IconName; credit?: boolean };
export interface WebPage {
  /** Its heading, which is also its name. */
  title: string;
  rows: PageRow[];
}
export interface SiteWork {
  pages: WebPage[];
  /** The page being looked at. */
  at: string;
  /** Pages the child went to by a link. */
  been?: string[];
}
/** A picture somebody made, and what they let others do with it. */
export interface WebPicture {
  icon: IconName;
  by: string;
  licence: (typeof LICENCES)[number];
}
export const LICENCES = ["CC BY", "all rights reserved"] as const;
/** Link words that don't say where the link goes. */
export const VAGUE = ["click here", "here", "link", "more", "this page"];

const page = (w: SiteWork, title: string) => w.pages.find((p) => p.title === title);
const edit = (w: SiteWork, title: string, rows: (r: PageRow[]) => PageRow[]): SiteWork => ({ ...w, pages: w.pages.map((p) => (p.title === title ? { ...p, rows: rows(p.rows) } : p)) });

export const follow = (w: SiteWork, to: string): SiteWork => ({ ...w, at: to, been: w.been?.includes(to) ? w.been : [...(w.been ?? []), to] });
export const open = (w: SiteWork, at: string): SiteWork => ({ ...w, at });
export const addRow = (w: SiteWork, row: PageRow): SiteWork => edit(w, w.at, (r) => [...r, row]);
export const removeRow = (w: SiteWork, i: number): SiteWork => edit(w, w.at, (r) => r.filter((_, j) => j !== i));
/** Write who made it under a picture. */
export const giveCredit = (w: SiteWork, i: number): SiteWork => edit(w, w.at, (r) => r.map((x, j) => (j === i && "picture" in x ? { ...x, credit: true } : x)));

export const linksFrom = (w: SiteWork, title: string): string[] => (page(w, title)?.rows ?? []).flatMap((r) => ("link" in r ? [r.to] : []));
/** Every page a visitor can get to from this one. */
export function reachable(w: SiteWork, from: string): string[] {
  const seen = [from];
  for (const p of seen) for (const to of linksFrom(w, p)) if (!seen.includes(to)) seen.push(to);
  return seen;
}

/**
 * One thing the site must be. `been`: the child went to these pages by links. `link`: there is a link from a page to
 * another. `found`: every page can be got to from Home. `home`: Home can be got to from every page. `clear`: no link says
 * only "Click here". `picture`: this page has one. `allowed`: no picture is one we may not use. `credit`: every picture
 * says who made it.
 */
export interface SiteGoal {
  been?: string[];
  link?: { from: string; to: string };
  found?: boolean;
  home?: boolean;
  clear?: boolean;
  picture?: string;
  allowed?: boolean;
  credit?: boolean;
  key?: string;
}

const yes = s.opt(s.lit(true));
export const SITE_WORK = s.obj({
  pages: s.arr(s.obj({ title: s.text(), rows: s.arr(s.union(s.obj({ text: s.text() }), s.obj({ link: s.text(), to: s.text() }), s.obj({ picture: s.str(ICON_NAMES), credit: s.opt(s.bool()) })), 0, 7) }), 1, 5),
  at: s.text(),
  been: s.opt(s.arr(s.text())),
});
export const SITE_GOAL = s.obj({ been: s.opt(s.arr(s.text(), 1)), link: s.opt(s.obj({ from: s.text(), to: s.text() })), found: yes, home: yes, clear: yes, picture: s.opt(s.text()), allowed: yes, credit: yes, key: s.opt(s.text()) });
export const SITE_PROPS = {
  address: s.text(),
  words: s.opt(s.arr(s.text(), 1, 5)),
  pictures: s.opt(s.arr(s.obj({ icon: s.str(ICON_NAMES), by: s.text(), licence: s.str(LICENCES) }), 1, 4)),
};

export function siteIs(w: SiteWork, g: SiteGoal, { pictures = [] }: { pictures?: WebPicture[] }): boolean {
  const rows = w.pages.flatMap((p) => p.rows);
  const home = w.pages[0].title;
  const shown = rows.filter((r) => "picture" in r);
  if (g.been?.some((p) => !w.been?.includes(p))) return false;
  if (g.link && !linksFrom(w, g.link.from).includes(g.link.to)) return false;
  if (g.found && w.pages.some((p) => !reachable(w, home).includes(p.title))) return false;
  if (g.home && w.pages.some((p) => !reachable(w, p.title).includes(home))) return false;
  if (g.clear && rows.some((r) => "link" in r && VAGUE.includes(r.link.toLowerCase()))) return false;
  if (g.picture && !page(w, g.picture)?.rows.some((r) => "picture" in r)) return false;
  if (g.allowed && shown.some((r) => pictures.find((p) => p.icon === r.picture)?.licence !== "CC BY")) return false;
  return !g.credit || shown.every((r) => r.credit);
}

/** What is wrong with a site, for the content check. */
export function siteProblems(w: SiteWork, words: readonly string[] = [], pictures: readonly WebPicture[] = [], start?: SiteWork): string[] {
  const out: string[] = [];
  const titles = w.pages.map((p) => p.title);
  if (new Set(titles).size !== titles.length) out.push(`two pages have the same title`);
  if (!titles.includes(w.at)) out.push(`there is no page "${w.at}"`);
  for (const [i, p] of w.pages.entries())
    for (const r of p.rows) {
      if ("link" in r && !titles.includes(r.to)) out.push(`a link goes to "${r.to}", which isn't a page`);
      if ("picture" in r && !pictures.some((x) => x.icon === r.picture)) out.push(`the picture "${r.picture}" isn't in pictures`);
      if (start && "link" in r && !words.includes(r.link) && !start.pages[i]?.rows.some((x) => "link" in x && x.link === r.link)) out.push(`the child can't choose the link words "${r.link}"`);
    }
  return out;
}
