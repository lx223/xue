// Angles of drawn polygons (round 9): interior angles from coordinates as they are drawn, so a shape that looks
// square but isn't (87° / 93°) is caught. Used by the shape-library test and the `near-right-angle` review lint.

export type Pt = [number, number];

/** Interior angles in degrees, one per corner, of a simple closed polygon (either winding). */
export function interiorAngles(pts: Pt[]): number[] {
  const n = pts.length;
  if (n < 3) return [];
  let area = 0;
  for (let i = 0; i < n; i++) area += pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1];
  const sign = Math.sign(area) || 1;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    const u = [a[0] - p[0], a[1] - p[1]];
    const v = [b[0] - p[0], b[1] - p[1]];
    const ang = (Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * 180) / Math.PI; // signed, u → v
    // with the polygon's winding, the interior is on one side: map to 0–360
    const inner = sign > 0 ? -ang : ang;
    return ((inner % 360) + 360) % 360;
  });
}

/** Angles at the inner corners of an open polyline (0–180). */
export function polylineAngles(pts: Pt[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]];
    const u = [a[0] - p[0], a[1] - p[1]];
    const v = [b[0] - p[0], b[1] - p[1]];
    out.push((Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1)))) * 180) / Math.PI);
  }
  return out;
}

export const rotatePts = (pts: Pt[], deg: number): Pt[] => {
  const r = (deg * Math.PI) / 180;
  return pts.map(([x, y]) => [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]);
};

/** An angle that looks like a right angle but isn't one: 80°–100° (or 260°–280°) and more than 0.5° from 90°/270°. */
export const nearRightAngle = (a: number) => (Math.abs(a - 90) <= 10 && Math.abs(a - 90) > 0.5) || (Math.abs(a - 270) <= 10 && Math.abs(a - 270) > 0.5);

/** Grid units → drawn units, as src/visuals/grid.tsx draws them (equal units, unless `fit`). */
function gridScale(g: { x: number[]; y: number[]; fit?: boolean; axes?: boolean }): (p: { x: number; y: number }) => Pt {
  if (!g.fit) return (p) => [p.x, p.y];
  const size = 560;
  const pad = g.axes === false ? 24 : 48;
  const ux = (size - 2 * pad) / Math.max(Math.max(...g.x) - Math.min(...g.x), 1e-9);
  const uy = (size * 0.72 - 2 * pad) / Math.max(Math.max(...g.y) - Math.min(...g.y), 1e-9);
  return (p) => [p.x * ux, p.y * uy];
}

/** Every polygon drawn by a visual (or anything containing visuals): grid polygons, diagram polygons, figures. */
export function drawnPolygons(v: unknown, out: { pts: Pt[]; closed: boolean; where: string }[] = [], where = ""): { pts: Pt[]; closed: boolean; where: string }[] {
  if (Array.isArray(v)) v.forEach((x, i) => drawnPolygons(x, out, `${where}[${i}]`));
  else if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (Array.isArray(o.x) && Array.isArray(o.y) && Array.isArray(o.polygons)) {
      const sc = gridScale(o as never);
      (o.polygons as { points: { x: number; y: number }[]; closed?: boolean }[]).forEach((p, i) =>
        out.push({ pts: p.points.map(sc), closed: p.closed !== false, where: `${where}.polygons[${i}]` }),
      );
    } else if (o.el === "polygon" && Array.isArray(o.points)) out.push({ pts: o.points as Pt[], closed: true, where });
    else if (o.kind === "figure" && o.points && Array.isArray(o.polygons)) {
      const named = o.points as Record<string, Pt | { x: number; y: number }>;
      const at = (r: unknown): Pt | undefined => {
        const p = typeof r === "string" ? named[r] : (r as Pt | { x: number; y: number });
        return Array.isArray(p) ? p : p && typeof p === "object" ? [p.x, p.y] : undefined;
      };
      (o.polygons as { points: unknown[] }[]).forEach((p, i) => {
        const pts = p.points.map(at);
        if (pts.every(Boolean)) out.push({ pts: pts as Pt[], closed: true, where: `${where}.polygons[${i}]` });
      });
    }
    for (const [k, x] of Object.entries(o)) if (x && typeof x === "object" && k !== "polygons" && k !== "points") drawnPolygons(x, out, `${where}.${k}`);
  }
  return out;
}

/** Drawn angles near 90° that aren't right angles, e.g. "87.3° at corner 2 of .show.polygons[0]". */
export function nearRightAngles(v: unknown): string[] {
  const out: string[] = [];
  for (const p of drawnPolygons(v)) {
    const angles = p.closed ? interiorAngles(p.pts) : polylineAngles(p.pts);
    angles.forEach((a, i) => {
      if (nearRightAngle(a)) out.push(`${a.toFixed(1)}° at corner ${p.closed ? i + 1 : i + 2} of ${p.where.replace(/^\./, "") || "the drawing"}`);
    });
  }
  return out;
}
