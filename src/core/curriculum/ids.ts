// ID scheme (SPEC "IDs"): objective <SUBJ>.<YEAR>.<STRAND>.<n>, knowledge point <objective>.k<n>.
// A teachable unit IS a knowledge point, so unit ids are knowledge-point ids, e.g. "MA.Y2.NPV.2.k1".

/** Every subject, in teaching order. */
export const SUBJECTS: Record<string, string> = { MA: "Maths", EN: "English", SC: "Science", CO: "Computing" };
export const YEARS = ["R", "Y1", "Y2", "Y3", "Y4", "Y5", "Y6", "Y7", "Y8", "Y9", "Y10", "Y11", "Y12", "Y13"] as const;
export type YearCode = (typeof YEARS)[number];

const YEAR_RE = "(R|Y(?:[1-9]|1[0-3]))";
export const OBJECTIVE_ID = new RegExp(`^([A-Z]{2})\\.${YEAR_RE}\\.([A-Z]{1,5})\\.(\\d+[a-z]?)$`);
export const KP_ID = new RegExp(`^([A-Z]{2})\\.${YEAR_RE}\\.([A-Z]{1,5})\\.(\\d+[a-z]?)\\.k(\\d+)$`);

export interface ParsedId {
  subject: string;
  year: YearCode;
  strand: string;
  n: string;
  k?: number;
}

export function parseId(id: string): ParsedId | undefined {
  const kp = KP_ID.exec(id);
  if (kp) return { subject: kp[1], year: kp[2] as YearCode, strand: kp[3], n: kp[4], k: Number(kp[5]) };
  const o = OBJECTIVE_ID.exec(id);
  if (o) return { subject: o[1], year: o[2] as YearCode, strand: o[3], n: o[4] };
  return undefined;
}

export const yearRank = (y: string) => {
  const i = (YEARS as readonly string[]).indexOf(y);
  return i < 0 ? Number.MAX_SAFE_INTEGER : i;
};

/** "y2" / "r" (file names) → "Y2" / "R". */
export const yearFromFile = (s: string) => s.toUpperCase();

/** Follow an alias chain (old id → new id) to the current id. Unknown ids come back unchanged. */
export function resolveAlias(aliases: Record<string, string> | undefined, id: string): string {
  if (!aliases) return id;
  let cur = id;
  for (let hops = 0; hops < 10 && aliases[cur] !== undefined; hops++) cur = aliases[cur];
  return cur;
}
