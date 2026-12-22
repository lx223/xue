// Loader: knowledge-point files (research/knowledge-points/SPEC.md format) → curriculum graph.
// Pure: no file system, no bundler. Callers pass parsed JSON (see src/curriculum/index.ts).
import { KP_ID, OBJECTIVE_ID, SUBJECTS, yearRank } from "./ids";
import type { Curriculum, Objective, Unit } from "./types";
import { isInteraction, isRepresentation, plainInteraction, plainRepresentation, type Interaction, type Representation } from "./vocab";

export interface KnowledgePointJson {
  id: string;
  title: string;
  description: string;
  prerequisites?: string[];
  prerequisites_maybe?: string[];
  interactions?: string[];
  representations?: string[];
  difficulty_band?: number;
  refs?: unknown[]; // planning cross-references; the import script strips them
  ref_count?: number; // set by the import script when it strips `refs`
  source?: string; // "nc-only": a curriculum statement with no `refs`
}

export interface ObjectiveJson {
  id: string;
  legacy_id?: string;
  strand: string;
  statement_id?: string;
  statement_text: string;
  statutory?: boolean;
  knowledge_points: KnowledgePointJson[];
}

export interface KnowledgePointFile {
  subject: string;
  year: string;
  source?: string;
  objectives: ObjectiveJson[];
  unmapped_refs?: unknown[];
  /** A year whose content is another year's (e.g. EN Y13 = Y12): no objectives, just refs. */
  same_as_year?: string;
  knowledge_point_refs?: string[];
}

export interface LoadResult {
  curriculum: Curriculum;
  /** Errors: the file breaks the SPEC. Tests fail on these. */
  problems: string[];
  /** Expected while the map is partial: prerequisites into files that aren't loaded, unmapped refs. */
  warnings: string[];
}

const SUBJECT_ORDER = Object.keys(SUBJECTS);
const subjectRank = (s: string) => {
  const i = SUBJECT_ORDER.indexOf(s);
  return i < 0 ? SUBJECT_ORDER.length : i;
};

/**
 * Build the curriculum graph. Order: year (R → Y13), then subject (MA, EN, SC, CO), then file order
 * of objectives and knowledge points. Prerequisites that point outside the loaded files are kept
 * as `externalPrereqs` (warning, not error), so loading one year on its own works.
 */
export function loadKnowledgePoints(files: KnowledgePointFile[], aliases: Record<string, string> = {}): LoadResult {
  const problems: string[] = [];
  const warnings: string[] = [];
  const objectives: Objective[] = [];
  const units: Unit[] = [];
  const raw = new Map<string, KnowledgePointJson>();
  const seen = new Set<string>();

  const sorted = [...files].sort(
    (a, b) => yearRank(a.year) - yearRank(b.year) || subjectRank(a.subject) - subjectRank(b.subject),
  );

  const yearRefs: NonNullable<Curriculum["yearRefs"]> = [];
  for (const f of sorted) {
    const where = `${f.subject}/${f.year}`;
    if (f.same_as_year !== undefined || f.knowledge_point_refs !== undefined) {
      if (yearRank(f.same_as_year ?? "") === Number.MAX_SAFE_INTEGER) problems.push(`${where}: bad same_as_year "${f.same_as_year}"`);
      if (!Array.isArray(f.knowledge_point_refs)) problems.push(`${where}: knowledge_point_refs must be an array`);
      yearRefs.push({ subject: f.subject, year: f.year, sameAsYear: f.same_as_year ?? "", refs: f.knowledge_point_refs ?? [] });
    }
    if (!/^[A-Z]{2}$/.test(f.subject ?? "")) problems.push(`${where}: bad subject code "${f.subject}"`);
    if (yearRank(f.year) === Number.MAX_SAFE_INTEGER) problems.push(`${where}: bad year "${f.year}"`);
    if (!Array.isArray(f.objectives)) {
      problems.push(`${where}: objectives must be an array`);
      continue;
    }
    if (f.unmapped_refs?.length) warnings.push(`${where}: ${f.unmapped_refs.length} unmapped refs`);
    for (const o of f.objectives) {
      const om = OBJECTIVE_ID.exec(o.id ?? "");
      if (!om) problems.push(`${where}: bad objective id "${o.id}"`);
      else if (om[1] !== f.subject || om[2] !== f.year)
        problems.push(`${o.id}: id says ${om[1]}.${om[2]} but file is ${f.subject}.${f.year}`);
      else if (om[3] !== o.strand) problems.push(`${o.id}: strand "${o.strand}" doesn't match id`);
      if (seen.has(o.id)) problems.push(`duplicate id ${o.id}`);
      seen.add(o.id);
      if (!o.statement_text) problems.push(`${o.id}: missing statement_text`);
      objectives.push({
        id: o.id,
        subject: f.subject,
        year: f.year,
        strand: o.strand,
        statement: o.statement_text,
        source: f.source ?? "",
        statutory: o.statutory !== false,
        legacyId: o.legacy_id,
      });
      if (!Array.isArray(o.knowledge_points)) {
        problems.push(`${o.id}: knowledge_points must be an array`);
        continue;
      }
      for (const kp of o.knowledge_points) {
        if (!KP_ID.test(kp.id ?? "") || !kp.id.startsWith(`${o.id}.k`)) problems.push(`${o.id}: bad knowledge-point id "${kp.id}"`);
        if (seen.has(kp.id)) problems.push(`duplicate id ${kp.id}`);
        seen.add(kp.id);
        if (!kp.title) problems.push(`${kp.id}: missing title`);
        if (!kp.description) problems.push(`${kp.id}: missing description`);
        const band = kp.difficulty_band;
        if (band !== undefined && ![1, 2, 3].includes(band)) problems.push(`${kp.id}: difficulty_band ${band} not 1–3`);
        const interactions = (kp.interactions ?? []).map(plainInteraction);
        const representations = (kp.representations ?? []).map(plainRepresentation);
        for (const i of interactions) if (!isInteraction(i)) problems.push(`${kp.id}: unknown interaction "${i}"`);
        for (const r of representations) if (!isRepresentation(r)) problems.push(`${kp.id}: unknown representation "${r}"`);
        raw.set(kp.id, kp);
        units.push({
          id: kp.id,
          objective: o.id,
          subject: f.subject,
          year: f.year,
          strand: o.strand,
          order: units.length + 1,
          title: kp.title,
          goal: kp.description,
          prereqs: [],
          representations: representations as Representation[],
          interactions: interactions as Interaction[],
          band,
          ...(kp.source === "nc-only" ? { ncOnly: true } : {}),
        });
      }
    }
  }

  // Resolve prerequisites now that every file is loaded. Renamed ids are followed through aliases.
  const resolve = (id: string) => {
    let cur = id;
    for (let hops = 0; hops < 10 && aliases[cur] !== undefined && !raw.has(cur); hops++) cur = aliases[cur];
    return cur;
  };
  for (const u of units) {
    const kp = raw.get(u.id)!;
    const ext: string[] = [];
    for (const p0 of kp.prerequisites ?? []) {
      const p = resolve(p0);
      if (p === u.id) problems.push(`${u.id}: lists itself as a prerequisite`);
      else if (raw.has(p)) u.prereqs.push(p);
      else if (KP_ID.test(p)) ext.push(p);
      else problems.push(`${u.id}: prerequisite "${p0}" is not a knowledge-point id`);
    }
    if (ext.length) {
      u.externalPrereqs = ext;
      warnings.push(`${u.id}: prerequisites not loaded: ${ext.join(", ")}`);
    }
    const maybe = (kp.prerequisites_maybe ?? []).map(resolve).filter((p) => raw.has(p));
    if (maybe.length) u.prereqsMaybe = maybe;
  }

  for (const r of yearRefs) {
    const missing = r.refs.filter((id) => !raw.has(resolve(id)));
    if (missing.length) warnings.push(`${r.subject}/${r.year}: ${missing.length} knowledge_point_refs not loaded (${missing.slice(0, 3).join(", ")}…)`);
  }

  return { curriculum: { objectives, units, aliases, yearRefs }, problems, warnings };
}
