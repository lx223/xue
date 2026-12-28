// Checks on journeys and storylines when lessons load. One with a problem is left out, and its lessons are taught without it.
import { ICON_NAMES } from "../content/icon-names";
import { normaliseWidget, widgetProblems } from "../content/schemas";
import type { ContentPack } from "../content/types";
import { effectivePrereqs, findUnit } from "../curriculum/graph";
import type { Curriculum, UnitId } from "../curriculum/types";
import { grade } from "../grader/grade";
import type { GeneratorDef } from "../items/types";
import { TOPIC_LABELS } from "../planner/topics";
import { check, s } from "../schema";
import { makeRng } from "../util/rng";
import { FINALE_BAND } from "../session/finale";
import { SCENES, STORY, type Chapter, type FinaleStep, type Journey, type Storyline, type Tale } from "./types";
import { subjectOf, topicOf } from "./journeys";

export const MIN_LESSONS = 3;
export const MAX_LESSONS = 9;

const icon = s.str(ICON_NAMES);
const LESSON = { unit: s.text(), link: s.opt(s.text()), next: s.opt(s.text()) };
const TALE = {
  id: s.text(),
  title: s.text(),
  icon,
  question: s.text(),
  open: s.text(),
  finale: s.obj({
    title: s.text(),
    intro: s.text(),
    win: s.text(),
    steps: s.arr(
      s.obj({
        say: s.text(),
        piece: icon,
        unit: s.text(),
        item: s.opt(s.obj({ generator: s.text(), params: s.opt(s.record(s.any())), band: s.opt(s.int(1, 3)) })),
      }),
      3,
      8,
    ),
  }),
};
const JOURNEY = s.obj({ ...TALE, area: s.text(), lessons: s.arr(s.obj(LESSON), MIN_LESSONS, MAX_LESSONS) });
const PERCENT = s.num({ min: 0, max: 100 });
const WINS = s.obj({ icon, line: s.text(), at: s.tuple(PERCENT, PERCENT), size: s.num({ min: 5, max: 50 }) });
const STORYLINE = s.obj({ ...TALE, scene: s.str(SCENES), lessons: s.arr(s.obj({ ...LESSON, wins: WINS }), MIN_LESSONS, MAX_LESSONS) });
const ID = /^([A-Z]{2})\.(R|Y\d{1,2})\.[a-z0-9]+(-[a-z0-9]+)*$/;

export interface JourneyContext {
  curriculum: Curriculum;
  packs: Record<UnitId, ContentPack>;
  generators: Record<string, GeneratorDef>;
  /** Questions made from each finale step to check their answers. 0: check the shape only (app start-up). */
  samples: number;
}

/** Problems with one journey on its own. `folder`: the "<SUBJECT>.<YEAR>" of its file. */
export function journeyProblems(j: Journey, folder: string, ctx: JourneyContext): string[] {
  const out = check(JOURNEY, j, "journey");
  if (out.length) return out;
  const id = ID.exec(j.id);
  if (!id || `${id[1]}.${id[2]}` !== folder) out.push(`id must be ${folder}.<slug>`);
  if (!TOPIC_LABELS[topicOf(j)]) out.push(`area: ${topicOf(j)} has no name in TOPIC_LABELS`);

  for (const l of j.lessons) {
    const u = findUnit(ctx.curriculum, l.unit);
    if (u && `${u.subject}.${u.year}` !== folder) out.push(`${l.unit}: not in ${folder}`);
  }
  return [...out, ...taleProblems(j, ctx)];
}

/** Problems with one storyline. `year`: the one its file is named after. The lessons it borrows must be in teaching order. */
export function storylineProblems(story: Storyline, year: string, ctx: JourneyContext): string[] {
  const out = check(STORYLINE, story, "storyline");
  if (out.length) return out;
  if (!story.id.startsWith(`${STORY}.${year}.`) || !ID.test(story.id)) out.push(`id must be ${STORY}.${year}.<slug>`);
  if (new Set(story.lessons.map((l) => subjectOf(l.unit))).size < 2) out.push("lessons: all of one subject. Make it a journey");
  const before = new Set<UnitId>();
  for (const { unit } of story.lessons) {
    const u = findUnit(ctx.curriculum, unit);
    if (u && u.year !== year) out.push(`${unit}: not a ${year} lesson`);
    for (const p of u ? effectivePrereqs(ctx.curriculum, u, (id) => !!ctx.packs[id]) : [])
      if (findUnit(ctx.curriculum, p)?.year === year && !before.has(p)) out.push(`${unit}: builds on ${p}, which has to come before it in the story`);
    before.add(unit);
  }
  return [...out, ...taleProblems(story, ctx)];
}

function taleProblems(j: Tale, ctx: JourneyContext): string[] {
  const out: string[] = [];
  const units = new Set<UnitId>();
  j.lessons.forEach((l, i) => {
    const where = `lessons[${i}] (${l.unit})`;
    if (units.has(l.unit)) out.push(`${where}: listed twice`);
    units.add(l.unit);
    if (findUnit(ctx.curriculum, l.unit)?.id !== l.unit) out.push(`${where}: not a knowledge point`);
    if (!ctx.packs[l.unit]) out.push(`${where}: no pack`);
    if ((i > 0) !== (l.link !== undefined)) out.push(`${where}: ${i ? "needs a link" : "the first lesson has no link: Pip says `open`"}`);
    if (i < j.lessons.length - 1 !== (l.next !== undefined)) out.push(`${where}: ${l.next ? "the last lesson has no next: Pip points to the finale" : "needs a next"}`);
  });

  const lines = [j.open, j.finale.intro, j.finale.win, ...j.lessons.flatMap((l) => [l.link, l.next, "wins" in l ? (l as Chapter).wins.line : undefined]), ...j.finale.steps.map((x) => x.say)];
  for (const line of lines) for (const m of (line ?? "").matchAll(/\{(\w*)\}/g)) if (m[1] !== "name") out.push(`unknown slot ${m[0]} in "${line}" (allowed: {name})`);

  j.finale.steps.forEach((step, i) => {
    const where = `finale.steps[${i}]`;
    if (!units.has(step.unit)) out.push(`${where}: ${step.unit} isn't one of the lessons`);
    if (step.item) out.push(...itemProblems(step.item, step.unit, where, ctx));
  });
  return out;
}

function itemProblems(spec: NonNullable<FinaleStep["item"]>, unit: UnitId, where: string, ctx: JourneyContext): string[] {
  const g = ctx.generators[spec.generator];
  if (!g) return [`${where}: unknown generator ${spec.generator}`];
  const params = spec.params ?? {};
  const out = check(g.params, params, `${where}.params`);
  if (out.length) return out;
  const known = new Set(ctx.packs[unit]?.misconceptions.map((m) => m.id));
  for (const id of g.emits(params)) if (!known.has(id)) out.push(`${where}: misconception "${id}" isn't explained in ${unit}'s pack`);
  const rng = makeRng(77);
  for (let k = 0; k < ctx.samples; k++) {
    try {
      const item = g.generate({ rng, unit, params, seq: k, band: spec.band ?? FINALE_BAND });
      item.widget = normaliseWidget(item.widget);
      const problems = widgetProblems(item.widget, `${where}.widget`, item.answer, (t) => out.push(`${where}: "${t}" has no widget`));
      if (!problems.length && !grade(item, item.answer).correct) problems.push(`${where}: its own answer ${JSON.stringify(item.answer)} grades as wrong`);
      if (problems.length) return [...out, ...problems.slice(0, 3)];
    } catch (e) {
      return [...out, `${where}: ${(e as Error).message}`];
    }
  }
  return out;
}

/**
 * Problems between journeys: a lesson in two of them, or taught before something it builds on. Lessons are taught in the
 * order the journeys are listed. Returned by journey id.
 */
export function orderProblems(journeys: Journey[], c: Curriculum): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const add = (id: string, problem: string) => out.set(id, [...(out.get(id) ?? []), problem]);
  const at = new Map<UnitId, number>();
  const ids = new Set<string>();
  let n = 0;
  for (const j of journeys) {
    if (ids.has(j.id)) add(j.id, `second journey with this id`);
    ids.add(j.id);
    for (const l of j.lessons) {
      if (at.has(l.unit)) add(j.id, `${l.unit} is in another journey too`);
      else at.set(l.unit, n++);
    }
  }
  for (const j of journeys)
    for (const l of j.lessons)
      for (const p of findUnit(c, l.unit)?.prereqs ?? []) {
        const u = findUnit(c, l.unit)!;
        const pu = findUnit(c, p);
        if (pu && pu.subject === u.subject && pu.year === u.year && (at.get(pu.id) ?? -1) > at.get(l.unit)!) add(j.id, `${l.unit} comes before ${pu.id}, which it builds on`);
      }
  return out;
}
