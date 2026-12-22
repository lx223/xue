// Coordinates, lines and polygons for plot-point, graph-draw and shape-draw.
export interface P {
  x: number;
  y: number;
}

export const isP = (a: unknown): a is P =>
  typeof a === "object" && a !== null && !Array.isArray(a) && typeof (a as P).x === "number" && typeof (a as P).y === "number";
export const isPointList = (a: unknown): a is P[] => Array.isArray(a) && a.length > 0 && a.every(isP);

const near = (a: P, b: P, tol: number) => Math.abs(a.x - b.x) <= tol + 1e-9 && Math.abs(a.y - b.y) <= tol + 1e-9;

/** Same points (as a set, or in order), each within `tol`. */
export function samePoints(expected: P[], response: P[], tol = 0, ordered = false): boolean {
  if (expected.length !== response.length) return false;
  if (ordered) return expected.every((e, i) => near(e, response[i], tol));
  const left = [...response];
  for (const e of expected) {
    const j = left.findIndex((r) => near(e, r, tol));
    if (j < 0) return false;
    left.splice(j, 1);
  }
  return true;
}

/** Every response point lies on the line through expected[0] and expected[1]; at least two distinct points. */
export function onLine(expected: P[], response: P[], tol = 0): boolean {
  if (expected.length < 2 || response.length < 2) return false;
  const [a, b] = expected;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len === 0) return false;
  const distinct = response.some((r) => !near(r, response[0], 1e-9));
  const dist = (p: P) => Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / len;
  return distinct && response.every((p) => dist(p) <= tol + 1e-9);
}

/** Drop repeated vertices and vertices in the middle of a straight side (tapping a point on an edge is harmless). */
export function simplifyPolygon(pts: P[], closed = true): P[] {
  let out = pts.filter((p, i) => i === 0 || !near(p, pts[i - 1], 1e-9));
  if (closed && out.length > 1 && near(out[0], out[out.length - 1], 1e-9)) out = out.slice(0, -1);
  let changed = true;
  while (changed && out.length > 2) {
    changed = false;
    for (let i = 0; i < out.length; i++) {
      if (!closed && (i === 0 || i === out.length - 1)) continue;
      const a = out[(i - 1 + out.length) % out.length];
      const b = out[i];
      const c = out[(i + 1) % out.length];
      if (Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) < 1e-9) {
        out.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return out;
}

export function area(pts: P[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}

export function perimeter(pts: P[], closed = true): number {
  let s = 0;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return s;
}

/** All cyclic rotations, in both directions (for closed shapes); forwards and backwards (for open paths). */
function orderings(pts: P[], closed: boolean): P[][] {
  const rev = [...pts].reverse();
  if (!closed) return [pts, rev];
  const out: P[][] = [];
  for (const seq of [pts, rev]) for (let k = 0; k < seq.length; k++) out.push([...seq.slice(k), ...seq.slice(0, k)]);
  return out;
}

/** Side lengths² and signed turn (cross, dot) at each vertex: equal signatures ⇔ congruent (mirror: negate the crosses). */
function signature(pts: P[]): number[][] {
  return pts.map((b, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length];
    const c = pts[(i + 1) % pts.length];
    const u = { x: b.x - a.x, y: b.y - a.y };
    const v = { x: c.x - b.x, y: c.y - b.y };
    return [u.x * u.x + u.y * u.y, u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y];
  });
}

export interface PolygonCheck {
  match?: "exact" | "translate" | "congruent";
  closed?: boolean;
  sides?: number;
  area?: number;
  perimeter?: number;
}

/**
 * Compare a drawn shape with the expected one. With only property constraints (sides/area/perimeter) and no `match`,
 * any shape with those properties is right; otherwise the shape must also match (exactly, up to translation, or
 * congruent — any position, rotation or reflection).
 */
export function polygonsMatch(expected: P[], response: P[], c: PolygonCheck = {}): boolean {
  const closed = c.closed !== false;
  const r = simplifyPolygon(response, closed);
  const e = simplifyPolygon(expected, closed);
  if (r.length < (closed ? 3 : 2)) return false;
  if (c.sides !== undefined && r.length !== c.sides) return false;
  if (c.area !== undefined && Math.abs(area(r) - c.area) > 1e-6) return false;
  if (c.perimeter !== undefined && Math.abs(perimeter(r, closed) - c.perimeter) > 1e-6) return false;
  const propsOnly = c.match === undefined && (c.sides !== undefined || c.area !== undefined || c.perimeter !== undefined);
  if (propsOnly) return true;
  if (e.length !== r.length) return false;
  const match = c.match ?? "exact";
  if (match === "congruent") {
    if (!closed) return orderings(r, false).some((o) => o.every((p, i) => i === 0 || Math.abs(Math.hypot(p.x - o[i - 1].x, p.y - o[i - 1].y) - Math.hypot(e[i].x - e[i - 1].x, e[i].y - e[i - 1].y)) < 1e-6));
    const se = signature(e);
    const mirrored = se.map(([l, cr, d]) => [l, -cr, d]);
    return orderings(r, true).some((o) => {
      const so = signature(o);
      return [se, mirrored].some((t) => so.every((row, i) => row.every((x, j) => Math.abs(x - t[i][j]) < 1e-6)));
    });
  }
  return orderings(r, closed).some((o) => {
    const dx = match === "translate" ? o[0].x - e[0].x : 0;
    const dy = match === "translate" ? o[0].y - e[0].y : 0;
    return o.every((p, i) => near({ x: p.x - dx, y: p.y - dy }, e[i], 1e-9));
  });
}
