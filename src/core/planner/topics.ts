// What a child can choose from: the taught units of their year, grouped into topics. A topic is a curriculum strand, or the
// journeys listed under it, which can also have lessons from other strands.
// Each topic also has a check, which opens once enough of its lessons are learnt (session/topic-check.ts runs it).
import type { Curriculum, Unit, UnitId } from "../curriculum/types";
import type { TutorEvent } from "../events/types";
import { placeOf, topicOf, viewJourney, type JourneyView } from "../journeys/journeys";
import { isSecureOrBetter, type Mastery } from "../learner/mastery";
import { eligible } from "./planner";
import { yearUnits, type LearnerScope } from "./scope";

/** Child-facing name and picture for each strand with content, by "<subject>.<strand>". */
export const TOPIC_LABELS: Record<string, { title: string; icon: string }> = {
  "MA.N": { title: "Numbers", icon: "123" },
  "MA.NP": { title: "Counting and patterns", icon: "🐾" },
  "MA.NPV": { title: "Numbers", icon: "123" },
  "MA.AS": { title: "Adding and taking away", icon: "+ −" },
  "MA.MD": { title: "Multiplying and sharing", icon: "× ÷" },
  "MA.F": { title: "Fractions", icon: "½" },
  "MA.RAT": { title: "Ratio", icon: "1:2" },
  "MA.ALG": { title: "Algebra", icon: "x + y" },
  "MA.M": { title: "Measuring, money and time", icon: "📏" },
  "MA.GS": { title: "Shapes", icon: "🔺" },
  "MA.GP": { title: "Position and patterns", icon: "🧭" },
  "MA.S": { title: "Charts and tables", icon: "📊" },
  "MA.EXT": { title: "Extra adventures", icon: "🚀" },
  "EN.SPK": { title: "Listening and talking", icon: "👂" },
  "EN.WR": { title: "Reading words", icon: "abc" },
  "EN.RC": { title: "Stories and reading", icon: "📖" },
  "EN.TR": { title: "Spelling", icon: "✏️" },
  "EN.CMP": { title: "Writing", icon: "📝" },
  "EN.GRM": { title: "Sentences and punctuation", icon: "!?" },
  "EN.EXT": { title: "Extra adventures", icon: "🚀" },
  "SC.NW": { title: "The world around us", icon: "🌍" },
  "SC.WS": { title: "Being a scientist", icon: "🔎" },
  "SC.PLT": { title: "Plants", icon: "🌱" },
  "SC.ANM": { title: "Animals and us", icon: "🦊" },
  "SC.LIV": { title: "Living things", icon: "🐞" },
  "SC.MAT": { title: "Materials", icon: "🧱" },
  "SC.SEA": { title: "Seasons and weather", icon: "⛅" },
  "SC.RCK": { title: "Rocks and fossils", icon: "🪨" },
  "SC.LGT": { title: "Light", icon: "💡" },
  "SC.FRC": { title: "Forces and magnets", icon: "🧲" },
  "SC.SND": { title: "Sound", icon: "🔔" },
  "SC.ELC": { title: "Electricity", icon: "🔌" },
  "SC.ESP": { title: "Earth and space", icon: "🌍" },
  "SC.EVO": { title: "Evolution", icon: "🦕" },
  "SC.EXT": { title: "Extra adventures", icon: "🚀" },
  "CO.ALG": { title: "Step by step", icon: "👣" },
  "CO.PRG": { title: "Making programs", icon: "🧩" },
  "CO.DAT": { title: "Information", icon: "📊" },
  "CO.SYS": { title: "Computers and networks", icon: "🖥️" },
  "CO.CRE": { title: "Making things on a computer", icon: "🎨" },
  "CO.SAF": { title: "Staying safe online", icon: "🔒" },
};

/** Child-facing picture for each subject; its name is in SUBJECTS. */
export const SUBJECT_ICONS: Record<string, string> = { MA: "123", EN: "Aa", SC: "🔬", CO: "💻" };

export interface Topic {
  id: string; // "<subject>.<strand>"
  title: string;
  icon: string;
  subject: string;
  units: Unit[];
  /** The topic's journeys, in teaching order. Lessons with no journey are only in `units`. */
  journeys: JourneyView[];
  learnt: number;
  /** What Pip would teach next in this topic. Missing once everything in it is learnt. */
  next?: Unit;
  /** How many more lessons to learn before the topic check opens: 0 = open. Missing for a topic too small to have one. */
  lessonsToCheck?: number;
}

/** A topic check opens after this many lessons, or all of them in a smaller topic. */
const CHECK_OPENS_AT = 4;

export type TopicCheck = Extract<TutorEvent, { type: "topic_checked" }>;

/** The latest check of each topic, newest first. A topic starts afresh in a new school year. */
export function latestChecks(events: TutorEvent[]): TopicCheck[] {
  const latest = new Map<string, TopicCheck>();
  for (const e of events) if (e.type === "topic_checked") latest.set(`${e.year} ${e.topic}`, e);
  return [...latest.values()].sort((a, b) => b.at - a.at);
}

export function topicsFor(
  c: Curriculum,
  mastery: Map<UnitId, Mastery>,
  scope: LearnerScope,
  teachable: (id: UnitId) => boolean,
  now: number,
  events: TutorEvent[] = [],
): Topic[] {
  const byStrand = new Map<string, Unit[]>();
  for (const u of yearUnits(c, scope, teachable)) {
    const journey = placeOf(c, u.id)?.journey;
    const id = journey ? topicOf(journey) : `${u.subject}.${u.strand}`;
    byStrand.set(id, [...(byStrand.get(id) ?? []), u]);
  }
  const ready = new Set(eligible(c, mastery, now, { teachable, scope }).learn.map((l) => l.unit));
  return [...byStrand].map(([id, units]) => {
    const todo = units.filter((u) => !isSecureOrBetter(mastery.get(u.id)));
    const learnt = units.length - todo.length;
    return {
      id,
      ...(TOPIC_LABELS[id] ?? { title: units[0].strand, icon: "⭐" }),
      subject: units[0].subject,
      units,
      journeys: [...new Set(units.flatMap((u) => placeOf(c, u.id)?.journey ?? []))].map((j) => viewJourney(c, j, mastery, events)),
      learnt,
      next: todo.find((u) => ready.has(u.id)) ?? todo[0],
      lessonsToCheck: units.length > 1 ? Math.max(0, Math.min(CHECK_OPENS_AT, units.length) - learnt) : undefined,
    };
  });
}
