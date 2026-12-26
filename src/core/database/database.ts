// A small database: one table, whose rows are records and whose columns are fields. The child sorts it, filters it, adds a
// record and points at its parts. Pure data and pure functions. The widget (src/widgets/kinds/database.tsx) draws it, and
// the grader marks it by what it shows (`unmetGoal`), so any filter that finds the right records is right.

export interface Table {
  /** The names of the fields. The first one names the record. */
  fields: string[];
  records: (string | number)[][];
}

export const OPS = ["=", "<", ">"] as const;
export type Op = (typeof OPS)[number];
export interface Filter {
  field: string;
  op: Op;
  value: string | number;
}

/** What the child has done to the table. */
export interface DataWork {
  sort?: { field: string; down?: boolean };
  filters?: Filter[];
  /** Records the child added. */
  added?: (string | number)[][];
  /** The record or the field pointed at. */
  record?: string;
  field?: string;
}

export const isNumberField = (t: Table, field: string) => typeof t.records[0]?.[t.fields.indexOf(field)] === "number";
/** The different values of a field, in order. */
export const valuesOf = (t: Table, field: string): (string | number)[] => [...new Set(t.records.map((r) => r[t.fields.indexOf(field)]))].sort(compare);

const compare = (a: string | number, b: string | number) => (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "en-GB"));
/** As typed by a child: capitals and spaces round the words don't matter. */
const tidy = (v: string | number) => (typeof v === "string" ? v.trim().toLowerCase() : v);
const passes = (t: Table, r: (string | number)[], { field, op, value }: Filter) => {
  const by = compare(r[t.fields.indexOf(field)], value);
  return op === "=" ? by === 0 : op === "<" ? by < 0 : by > 0;
};

/** The records on show, in order. */
export function shown(t: Table, { sort, filters = [], added = [] }: DataWork): (string | number)[][] {
  const kept = [...t.records, ...added].filter((r) => filters.every((f) => passes(t, r, f)));
  if (!sort) return kept;
  const i = t.fields.indexOf(sort.field);
  return kept.sort((a, b) => compare(a[i], b[i]) * (sort.down ? -1 : 1));
}

/** Tap the name of a field: sort by it, then the other way round. */
export const sortBy = (w: DataWork, field: string): DataWork => ({ ...w, sort: w.sort?.field === field ? { field, down: !w.sort.down } : { field } });

/**
 * One thing the table must show. `key` names the reaction to give while it doesn't.
 * - `shows`: these records and no others, by their first field, in any order. `top`: these come first, in this order.
 * - `sorted`: sorted by this field. `filters`: this many filters are on.
 * - `record`, `field`: the child is pointing at it. `added`: a record was added with these values.
 */
export interface DataGoal {
  shows?: string[];
  top?: string[];
  sorted?: string;
  filters?: number;
  record?: string;
  field?: string;
  added?: Record<string, string | number>;
  key?: string;
}

export function meets(t: Table, w: DataWork, g: DataGoal): boolean {
  const names = shown(t, w).map((r) => String(r[0]));
  if (g.shows && (names.length !== g.shows.length || g.shows.some((n) => !names.includes(n)))) return false;
  if (g.top?.some((n, i) => names[i] !== n)) return false;
  if (g.sorted && w.sort?.field !== g.sorted) return false;
  if (g.filters !== undefined && (w.filters?.length ?? 0) !== g.filters) return false;
  if ((g.record && w.record !== g.record) || (g.field && w.field !== g.field)) return false;
  return !g.added || !!w.added?.some((r) => Object.entries(g.added!).every(([f, v]) => compare(tidy(r[t.fields.indexOf(f)]), tidy(v)) === 0));
}

export const unmetGoal = (t: Table, w: DataWork, goals: readonly DataGoal[]): DataGoal | undefined => goals.find((g) => !meets(t, w, g));

const FIELDS = new Set(["sort", "filters", "added", "record", "field"]);
export const isDataWork = (v: unknown): v is DataWork => typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => FIELDS.has(k));
