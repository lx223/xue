// Parent view: derived entirely from the event log. Never touches the child's flow.
import type { Curriculum, UnitId } from "../curriculum/types";
import { findUnit, unitsInOrder } from "../curriculum/graph";
import type { ContentPack } from "../content/types";
import type { TutorEvent } from "../events/types";
import type { Mastery, MasteryState } from "../learner/mastery";
import { computeMastery } from "../learner/mastery";
import { latestChecks, TOPIC_LABELS } from "../planner/topics";
import { SUBJECTS } from "../curriculum/ids";
import { DAY } from "../util/clock";

export interface UnitReport {
  unit: UnitId;
  subject: string;
  title: string;
  goal: string;
  state: MasteryState;
  taughtAt?: number;
  securedAt?: number;
  lastRevisitAt?: number;
  stillKnew?: boolean; // result of the latest re-check
  nextReview?: number;
  flagged: boolean;
}

export interface HardSpot {
  unit: UnitId;
  misconception: string;
  description: string;
  count: number;
}

/** The latest check of one topic. */
export interface TopicCheckReport {
  id: string;
  subject: string;
  topic: string;
  year: string;
  at: number;
  correct: number;
  total: number;
  revisit: string[]; // titles of the lessons with a wrong answer
}

export interface ParentReport {
  units: UnitReport[];
  topicChecks: TopicCheckReport[]; // newest first
  hardSpots: HardSpot[];
  sessionsThisWeek: number;
  minutesThisWeek: number;
  learntCount: number;
  weeklyNote: string;
}

const fmt = (t: number) => new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function parentReport(
  events: TutorEvent[],
  c: Curriculum,
  packs: Record<UnitId, ContentPack>,
  now: number,
  childName: string,
): ParentReport {
  const mastery = computeMastery(events, c);
  const flagged = new Set(events.filter((e) => e.type === "flagged_for_parent").map((e) => (e as { unit: string }).unit));

  // Only units a child can meet (have content) or has met; the map may hold thousands of knowledge points.
  const shown = unitsInOrder(c).filter((u) => packs[u.id] || mastery.get(u.id)?.state !== "unknown");
  const units: UnitReport[] = shown.map((u) => {
    const m = mastery.get(u.id) as Mastery;
    return {
      unit: u.id,
      subject: u.subject,
      title: u.title,
      goal: u.goal,
      state: m.state,
      taughtAt: m.taughtAt,
      securedAt: m.securedAt,
      lastRevisitAt: m.lastRevisitAt,
      stillKnew: m.lastRevisitPassed,
      nextReview: m.nextReview,
      flagged: flagged.has(u.id) && m.state !== "secure" && m.state !== "learnt",
    };
  });

  const topicChecks = latestChecks(events).map((e) => ({
    id: e.id,
    subject: SUBJECTS[e.topic.split(".")[0]],
    topic: TOPIC_LABELS[e.topic]?.title ?? e.topic,
    year: e.year,
    at: e.at,
    correct: e.correct,
    total: e.total,
    revisit: e.revisit.flatMap((id) => findUnit(c, id)?.title ?? []),
  }));

  const hardSpots: HardSpot[] = [];
  for (const m of mastery.values()) {
    for (const [mis, count] of Object.entries(m.misconceptions)) {
      const desc = packs[m.unit]?.misconceptions.find((x) => x.id === mis)?.description ?? mis;
      hardSpots.push({ unit: m.unit, misconception: mis, description: desc, count });
    }
  }
  hardSpots.sort((a, b) => b.count - a.count);

  // Sessions and time in the last 7 days.
  const weekAgo = now - 7 * DAY;
  let sessionsThisWeek = 0;
  let ms = 0;
  let open: number | undefined;
  for (const e of [...events].sort((a, b) => a.at - b.at)) {
    if (e.at < weekAgo) continue;
    if (e.type === "session_started") {
      sessionsThisWeek++;
      open = e.at;
    }
    if (e.type === "session_ended" && open !== undefined) {
      ms += e.at - open;
      open = undefined;
    }
  }

  const learntCount = units.filter((u) => u.state === "secure" || u.state === "learnt").length;
  const weeklyNote = buildNote(childName, units, hardSpots, sessionsThisWeek, weekAgo, packs);
  return { units, topicChecks, hardSpots, sessionsThisWeek, minutesThisWeek: Math.round(ms / 60000), learntCount, weeklyNote };
}

function buildNote(
  name: string,
  units: UnitReport[],
  hard: HardSpot[],
  sessions: number,
  since: number,
  packs: Record<UnitId, ContentPack>,
): string {
  const parts: string[] = [];
  parts.push(`${name} did ${sessions} session${sessions === 1 ? "" : "s"} this week.`);
  const newly = units.filter((u) => u.securedAt && u.securedAt >= since);
  if (newly.length) parts.push(`New this week: ${newly.map((u) => u.title.toLowerCase()).join(", ")}.`);
  const kept = units.filter((u) => u.lastRevisitAt && u.lastRevisitAt >= since && u.stillKnew);
  if (kept.length)
    parts.push(
      `Still remembered days later: ${kept.map((u) => `${u.title.toLowerCase()} (taught ${fmt(u.securedAt ?? u.taughtAt ?? 0)})`).join(", ")}.`,
    );
  const forgot = units.filter((u) => u.lastRevisitAt && u.lastRevisitAt >= since && u.stillKnew === false);
  if (forgot.length) parts.push(`Got wobbly and will be practised again: ${forgot.map((u) => u.title.toLowerCase()).join(", ")}.`);
  if (hard[0]) parts.push(`Tricky bit: ${hard[0].description.toLowerCase()}.`);
  parts.push(`Try together: ${tryTogether(units, packs)}`);
  return parts.join(" ");
}

/** The tip comes from the current unit's pack (`parentTip`), so new units bring their own. */
function tryTogether(units: UnitReport[], packs: Record<UnitId, ContentPack>): string {
  const taught = units.filter((u) => packs[u.unit]);
  const current =
    taught.find((u) => u.state === "learning" || u.state === "needs_review") ?? taught.find((u) => u.state === "unknown");
  return (
    (current && packs[current.unit]?.parentTip) ??
    "ask them to teach you what they learnt with Pip — explaining it back is great practice."
  );
}
