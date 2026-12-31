// The subject curriculum in curriculum/: outcomes, the official statements behind them, and the lessons that teach them.
import { describe, expect, it } from "vitest";

interface Outcome { id: string; text: string; sources: string[] }
interface Node { code: string; title: string; subSubjects?: Node[]; strands?: Node[]; subStrands?: Node[]; outcomes?: Outcome[] }
interface Subject extends Omit<Node, "code"> { subject: string }
interface Statement { id: string; text: string; parts?: Statement[]; pointsTo?: string }
interface Source { label: string; sections: { id: string; years: string[]; url: string; statements: Statement[] }[] }
interface Lessons { subject: string; lessons: Record<string, string[]>; partly: Record<string, string> }
interface MapFile { subject: string; year: string; objectives: { knowledge_points: { id: string }[] }[] }

const all = <T>(files: Record<string, unknown>) => Object.values(files) as T[];
const SUBJECTS = all<Subject>(import.meta.glob("../curriculum/*.json", { eager: true, import: "default" }));
const SOURCES = all<Source>(import.meta.glob("../curriculum/sources/*.json", { eager: true, import: "default" }));
const LESSONS = all<Lessons>(import.meta.glob("../curriculum/lessons/*.json", { eager: true, import: "default" }));
const MAPS = all<MapFile>(import.meta.glob("../src/curriculum/data/{maths,english,science}/{r,y1,y2,y3,y4,y5,y6}.json", { eager: true, import: "default" }));

const under = (n: Omit<Node, "code">): Outcome[] => [
  ...(n.outcomes ?? []),
  ...[...(n.subSubjects ?? []), ...(n.strands ?? []), ...(n.subStrands ?? [])].flatMap(under),
];
const OUTCOMES = SUBJECTS.flatMap(under);
const STATEMENTS = SOURCES.flatMap((s) => s.sections.flatMap((x) => x.statements));
const repeated = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);

describe("subject curriculum", () => {
  it("has maths, English and science, each with outcomes, sources and lessons", () => {
    const three = ["EN", "MA", "SC"];
    expect(SUBJECTS.map((s) => s.subject).sort()).toEqual(three);
    expect(LESSONS.map((s) => s.subject).sort()).toEqual(three);
    expect(SOURCES).toHaveLength(3);
    for (const s of SUBJECTS) expect(under(s).length).toBeGreaterThan(100);
  });

  it("gives every outcome its own id, without a year in it", () => {
    expect(repeated(OUTCOMES.map((o) => o.id))).toEqual([]);
    for (const s of SUBJECTS) for (const o of under(s)) expect(o.id).toMatch(new RegExp(`^${s.subject}\\.[A-Z]{3,4}\\.[1-9]\\d*$`));
    expect(OUTCOMES.filter((o) => !o.text.trim() || !o.sources.length)).toEqual([]);
  });

  it("traces every outcome to official statements, and every official statement to an outcome", () => {
    const official = STATEMENTS.flatMap((s) => [s, ...(s.parts ?? [])]).map((s) => s.id);
    expect(repeated(official)).toEqual([]);
    const used = new Set(OUTCOMES.flatMap((o) => o.sources));
    expect([...used].filter((id) => !official.includes(id))).toEqual([]);
    // A statement with parts is covered when it is, or when all of its parts are. One that only points elsewhere needs nothing.
    const covered = (s: Statement): boolean => used.has(s.id) || s.pointsTo !== undefined || !!s.parts?.every(covered);
    const missing = STATEMENTS.filter((s) => !covered(s)).map((s) => s.id);
    expect(missing).toEqual([]);
  });

  it("links every section of the sources to its page, and gives its years", () => {
    const years = ["R", "Y1", "Y2", "Y3", "Y4", "Y5", "Y6"];
    for (const x of SOURCES.flatMap((s) => s.sections)) {
      expect(x.url).toMatch(/^https:\/\//);
      expect(x.years.length).toBeGreaterThan(0);
      expect(x.years.filter((y) => !years.includes(y))).toEqual([]);
    }
  });

  it("names the outcomes of every Reception to Year 6 lesson, and nothing that doesn't exist", () => {
    const outcomes = new Set(OUTCOMES.map((o) => o.id));
    for (const { subject, lessons, partly } of LESSONS) {
      const map = MAPS.filter((f) => f.subject === subject).flatMap((f) => f.objectives.flatMap((o) => o.knowledge_points.map((k) => k.id)));
      expect(Object.keys(lessons).sort()).toEqual(map.sort());
      const taught = Object.values(lessons).flat();
      expect(taught.filter((id) => !outcomes.has(id))).toEqual([]);
      expect(Object.keys(partly).filter((id) => !taught.includes(id))).toEqual([]);
    }
  });
});
