// A network to build: join devices with cables, then send something and see which way it goes. Only routers (and other parts
// that pass things on) let a message through. A picture can travel in packets, which go different ways and arrive muddled up.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

export interface NetPart {
  id: string;
  name: string;
  icon: IconName;
  /** Where it stands on the board: 0 to 100 across, 0 to 100 down. */
  at: [number, number];
  /** It passes messages on, as a router does. */
  passes?: boolean;
}
export interface NetSend {
  id: string;
  from: string;
  to: string;
  icon: IconName;
  /** What the button says: "Send the picture". */
  text: string;
  /** What happens when it gets there. */
  says: string;
  /** It is cut into so many packets, which the child puts back in order. */
  packets?: number;
}
/** Cables are written "a-b", with the two ids in alphabetical order. */
export interface NetWork {
  links: string[];
  /** What was sent and got there, by id. */
  sent?: string[];
  /** The packets as the child put them together. */
  order?: number[];
}
export interface NetGoal {
  /** A message can get from the first of each pair to the second. */
  joined?: string[][];
  /** It can't. */
  apart?: string[][];
  /** Every part can reach every other part. */
  all?: boolean;
  /** Whichever one cable breaks, a message can still get from the first to the second. */
  safe?: string[][];
  /** The way from the first to the second goes through the third. */
  through?: string[][];
  most?: number;
  sent?: string[];
  /** The packets are back in order. */
  whole?: boolean;
  key?: string;
}
export interface NetProps {
  parts: NetPart[];
  sends?: NetSend[];
  /** Cables that are there and can't be taken away. */
  fixed?: string[];
  /** Cables that are broken: nothing gets through, and they can't be mended. */
  broken?: string[];
  /** The child can't change the cables. */
  locked?: boolean;
  /** Packets that go along this cable get lost, and have to be asked for again. */
  loses?: string;
}

export const linkOf = (a: string, b: string) => [a, b].sort().join("-");
const live = (spec: NetProps, links: string[]) => [...links, ...(spec.fixed ?? [])];
/** Join two parts, or take the cable between them away. What was sent is forgotten, because the way has changed. */
export function toggleLink(spec: NetProps, work: NetWork, a: string, b: string): NetWork {
  const link = linkOf(a, b);
  if (a === b || spec.locked || spec.fixed?.includes(link) || spec.broken?.includes(link)) return work;
  return { links: work.links.includes(link) ? work.links.filter((x) => x !== link) : [...work.links, link] };
}
/** The shortest way from one part to another, as ids, or none. */
export function wayFrom(spec: NetProps, links: string[], from: string, to: string): string[] | undefined {
  const all = live(spec, links);
  const ways = [[from]];
  const been = new Set([from]);
  for (const way of ways) {
    const here = way.at(-1)!;
    if (here === to) return way;
    if (here !== from && !spec.parts.find((p) => p.id === here)?.passes) continue;
    for (const { id } of spec.parts)
      if (!been.has(id) && all.includes(linkOf(here, id))) {
        been.add(id);
        ways.push([...way, id]);
      }
  }
}
const cablesOf = (way: string[]) => way.slice(1).map((id, i) => linkOf(way[i], id));

export interface Packet {
  n: number;
  way: string[];
  lost: boolean;
}
/** The packets in the order they arrive. They share out the ways that have no cable in common; a longer way takes longer. */
export function packetsOf(spec: NetProps, work: NetWork, send: NetSend): Packet[] {
  const ways: string[][] = [];
  let left = work.links;
  let fixed = spec.fixed ?? [];
  for (;;) {
    const way = wayFrom({ ...spec, fixed }, left, send.from, send.to);
    if (!way) break;
    ways.push(way);
    const used = cablesOf(way);
    left = left.filter((x) => !used.includes(x));
    fixed = fixed.filter((x) => !used.includes(x));
  }
  if (!ways.length) return [];
  const all = Array.from({ length: send.packets ?? 1 }, (_, i): Packet => {
    const way = ways[ways.length - 1 - (i % ways.length)]; // the first one takes the longest way
    return { n: i + 1, way, lost: !!spec.loses && cablesOf(way).includes(spec.loses) };
  });
  const time = (p: Packet) => p.n + p.way.length * 2 + (p.lost ? 100 : 0); // a lost one is sent again at the end
  return all.sort((a, b) => time(a) - time(b));
}

export function netIs(work: NetWork, g: NetGoal, spec: NetProps): boolean {
  const way = (a: string, b: string, links = work.links) => wayFrom(spec, links, a, b);
  if (g.joined?.some(([a, b]) => !way(a, b))) return false;
  if (g.apart?.some(([a, b]) => way(a, b))) return false;
  if (g.all && spec.parts.some((p) => spec.parts.some((q) => !way(p.id, q.id)))) return false;
  if (g.safe?.some(([a, b]) => !way(a, b) || live(spec, work.links).some((cut) => !wayFrom({ ...spec, fixed: spec.fixed?.filter((x) => x !== cut) }, work.links.filter((x) => x !== cut), a, b)))) return false;
  if (g.through?.some(([a, b, by]) => !way(a, b)?.includes(by))) return false;
  if (g.sent?.some((id) => !work.sent?.includes(id))) return false;
  if (g.whole && !(work.order?.length === spec.sends?.find((x) => x.packets)?.packets && work.order!.every((n, i) => n === i + 1))) return false;
  return work.links.length <= (g.most ?? Infinity);
}

/** What is wrong with a network in a lesson. */
export function netProblems(spec: NetProps & { start: NetWork; goals: NetGoal[] }, answer: NetWork): string[] {
  const out: string[] = [];
  const ids = spec.parts.map((p) => p.id);
  const known = (id: string) => ids.includes(id) || out.push(`there is no part "${id}"`);
  if (new Set(ids).size < ids.length) out.push("two parts have the same id");
  for (const link of [...spec.start.links, ...answer.links, ...(spec.fixed ?? []), ...(spec.broken ?? []), ...(spec.loses ? [spec.loses] : [])]) {
    const ends = link.split("-");
    if (ends.length !== 2 || linkOf(ends[0], ends[1]) !== link) out.push(`"${link}" isn't a cable: write the two ids in alphabetical order, with a - between them`);
    else ends.forEach(known);
  }
  for (const g of spec.goals) {
    for (const x of [...(g.joined ?? []), ...(g.apart ?? []), ...(g.safe ?? []), ...(g.through ?? [])]) x.forEach(known);
    for (const x of g.sent ?? []) if (!spec.sends?.some((y) => y.id === x)) out.push(`nothing to send is called "${x}"`);
  }
  for (const x of spec.sends ?? []) [x.from, x.to].forEach(known);
  if (spec.locked && [...spec.start.links].sort().join() !== [...answer.links].sort().join()) out.push("the answer changes cables that are locked");
  if (answer.links.some((x) => spec.broken?.includes(x))) out.push("the answer uses a broken cable");
  for (const x of answer.sent ?? []) {
    const send = spec.sends?.find((y) => y.id === x);
    if (!send || !wayFrom(spec, answer.links, send.from, send.to)) out.push(`the answer sends "${x}", which can't get there`);
  }
  if ((spec.sends ?? []).filter((x) => x.packets).length > 1) out.push("only one thing can go in packets");
  return out;
}

const ID = s.text();
const LINKS = s.arr(s.text(), 0, 20);
const PAIRS = s.arr(s.arr(ID, 2, 3), 1, 8);
const ICON = s.str(ICON_NAMES);
export const NET_WORK = s.obj({ links: LINKS, sent: s.opt(s.arr(ID, 0, 4)), order: s.opt(s.arr(s.int(1, 9), 0, 9)) });
export const NET_GOAL = s.obj({ joined: s.opt(PAIRS), apart: s.opt(PAIRS), all: s.opt(s.bool()), safe: s.opt(PAIRS), through: s.opt(PAIRS), most: s.opt(s.int(0, 20)), sent: s.opt(s.arr(ID, 1, 4)), whole: s.opt(s.bool()), key: s.opt(s.text()) });
export const NET_PROPS = {
  parts: s.arr(s.obj({ id: ID, name: s.text(), icon: ICON, at: s.tuple(s.num({ min: 0, max: 100 }), s.num({ min: 0, max: 100 })), passes: s.opt(s.bool()) }), 2, 9),
  sends: s.opt(s.arr(s.obj({ id: ID, from: ID, to: ID, icon: ICON, text: s.text(), says: s.text(), packets: s.opt(s.int(2, 6)) }), 1, 4)),
  fixed: s.opt(LINKS),
  broken: s.opt(LINKS),
  locked: s.opt(s.bool()),
  loses: s.opt(s.text()),
};
