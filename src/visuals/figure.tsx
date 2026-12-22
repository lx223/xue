// Geometry figures from data: named points in maths coordinates (y up), with segments, polygons, circles, arcs
// and sectors, angle arcs and right-angle marks, side and angle labels, equal-length ticks, parallel arrows and
// north lines for bearings. The renderer does the layout (scaling, label offsets, arc radii), so templates only
// compute coordinates — e.g. points: {A: "{pt(0, 0)}", B: "{polar(c, 0)}", C: "{polar(b, angA)}"}.
import type { FigurePoint, FigureSpec } from "../core/content/types";
import { C } from "./palette";

type P = { x: number; y: number };
const TONE = { a: ["#1d4ed8", "#3b82f622"], b: ["#c2410c", "#fb923c26"], c: ["#15803d", "#22c55e22"], none: [C.ink, "none"] } as const;
const INK = C.ink;

export const toP = (v: FigurePoint): P => (Array.isArray(v) ? { x: v[0], y: v[1] } : { x: v.x, y: v.y });
const sub = (a: P, b: P): P => ({ x: a.x - b.x, y: a.y - b.y });
const len = (a: P) => Math.hypot(a.x, a.y);
const unit = (a: P): P => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l };
};
/** Direction angle in degrees (anticlockwise from +x), 0 ≤ θ < 360. */
const dirDeg = (a: P) => ((Math.atan2(a.y, a.x) * 180) / Math.PI + 360) % 360;

/** Resolve a point reference: a name in `points`, or literal coordinates. */
export function figurePoint(f: FigureSpec, ref: string | FigurePoint): P | undefined {
  if (typeof ref === "string") return f.points[ref] ? toP(f.points[ref]) : undefined;
  return toP(ref);
}

/** Angle ABC at B from ray BA to ray BC: the non-reflex one unless reflex. Returns start direction and sweep (anticlockwise, degrees). */
export function angleSweep(a: P, b: P, c: P, reflex = false): { start: number; sweep: number } {
  const da = dirDeg(sub(a, b));
  const dc = dirDeg(sub(c, b));
  let sweep = (dc - da + 360) % 360; // anticlockwise from BA to BC
  let start = da;
  if ((sweep > 180) !== reflex) {
    start = dc;
    sweep = 360 - sweep;
  }
  return { start, sweep };
}

export function FigureSVG({ figure: f }: { figure: FigureSpec }) {
  const pts = Object.fromEntries(Object.entries(f.points).map(([k, v]) => [k, toP(v)]));
  const P = (ref: string | FigurePoint) => figurePoint(f, ref) ?? { x: 0, y: 0 };
  const radiusOf = (c: { centre: string | FigurePoint; r?: number; through?: string | FigurePoint }) =>
    c.r ?? (c.through !== undefined ? len(sub(P(c.through), P(c.centre))) : 1);

  // ---- the view box: given, or everything drawn plus a margin ------------------------------------------
  const all: P[] = [...Object.values(pts)];
  for (const c of [...(f.circles ?? []), ...(f.arcs ?? [])]) {
    const o = P(c.centre);
    const r = radiusOf(c);
    all.push({ x: o.x - r, y: o.y - r }, { x: o.x + r, y: o.y + r });
  }
  for (const l of f.labels ?? []) all.push(P(l.at));
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  let [x0, y0, x1, y1] = f.view ?? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  if (!f.view) {
    const m = Math.max(x1 - x0, y1 - y0, 1) * 0.12;
    [x0, y0, x1, y1] = [x0 - m, y0 - m, x1 + m, y1 + m];
  }
  const spanX = Math.max(x1 - x0, 1e-6);
  const spanY = Math.max(y1 - y0, 1e-6);
  const k = Math.min(520 / spanX, 400 / spanY);
  const pad = 34;
  const W = spanX * k + 2 * pad;
  const H = spanY * k + 2 * pad + (f.label ? 30 : 0);
  const X = (x: number) => pad + (x - x0) * k;
  const Y = (y: number) => pad + (y1 - y) * k;
  const S = (p: P) => ({ x: X(p.x), y: Y(p.y) });
  const centroid = (ps: P[]) => ps.reduce((a, p) => ({ x: a.x + p.x / ps.length, y: a.y + p.y / ps.length }), { x: 0, y: 0 });
  const middle = centroid(Object.values(pts).length ? Object.values(pts) : [{ x: (x0 + x1) / 2, y: (y0 + y1) / 2 }]);

  // screen-space helpers (y down)
  const arcPath = (o: P, r: number, startDeg: number, sweepDeg: number) => {
    const so = S(o);
    const a0 = (startDeg * Math.PI) / 180;
    const a1 = ((startDeg + sweepDeg) * Math.PI) / 180;
    const p0 = { x: so.x + r * Math.cos(a0), y: so.y - r * Math.sin(a0) };
    const p1 = { x: so.x + r * Math.cos(a1), y: so.y - r * Math.sin(a1) };
    return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${sweepDeg > 180 ? 1 : 0} 0 ${p1.x} ${p1.y}`;
  };

  // segments: which polygon (if any) each belongs to, to put its label outside
  const polyOf = (a: string | FigurePoint, b: string | FigurePoint) =>
    (f.polygons ?? []).find((p) => p.points.some((q) => q === a) && p.points.some((q) => q === b));
  const sideLabelAt = (a: P, b: P, inside: P, text: string, key: string, colour: string = INK) => {
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const sa = S(a);
    const sb = S(b);
    const n = unit({ x: -(sb.y - sa.y), y: sb.x - sa.x });
    const si = S(inside);
    const sm = S(m);
    const toward = (si.x - sm.x) * n.x + (si.y - sm.y) * n.y;
    const s = toward > 0 ? -1 : 1;
    const off = 20 + text.length * 2.2;
    return (
      <text key={key} x={sm.x + s * n.x * off} y={sm.y + s * n.y * off + 6} textAnchor="middle" fontSize={19} fontWeight={700} fill={colour} className="fig-label">
        {text}
      </text>
    );
  };
  const marks = (a: P, b: P, ticks = 0, arrows = 0, key = "") => {
    const sa = S(a);
    const sb = S(b);
    const d = unit({ x: sb.x - sa.x, y: sb.y - sa.y });
    const n = { x: -d.y, y: d.x };
    const m = { x: (sa.x + sb.x) / 2, y: (sa.y + sb.y) / 2 };
    const out: React.ReactNode[] = [];
    for (let i = 0; i < ticks; i++) {
      const o = (i - (ticks - 1) / 2) * 7;
      const c = { x: m.x + d.x * o, y: m.y + d.y * o };
      out.push(<line key={`${key}t${i}`} x1={c.x - n.x * 9} y1={c.y - n.y * 9} x2={c.x + n.x * 9} y2={c.y + n.y * 9} stroke={INK} strokeWidth={2.5} />);
    }
    for (let i = 0; i < arrows; i++) {
      const o = (i - (arrows - 1) / 2) * 9 + (ticks ? 18 : 0);
      const c = { x: m.x + d.x * o, y: m.y + d.y * o };
      const t = { x: c.x - d.x * 9, y: c.y - d.y * 9 };
      out.push(
        <polyline
          key={`${key}a${i}`}
          points={`${t.x + n.x * 7},${t.y + n.y * 7} ${c.x},${c.y} ${t.x - n.x * 7},${t.y - n.y * 7}`}
          fill="none"
          stroke={INK}
          strokeWidth={2.5}
        />,
      );
    }
    return out;
  };
  const arrowHead = (a: P, b: P, colour: string, key: string) => {
    const sa = S(a);
    const sb = S(b);
    const d = unit({ x: sb.x - sa.x, y: sb.y - sa.y });
    const n = { x: -d.y, y: d.x };
    const t = { x: sb.x - d.x * 14, y: sb.y - d.y * 14 };
    return <polygon key={key} points={`${sb.x},${sb.y} ${t.x + n.x * 7},${t.y + n.y * 7} ${t.x - n.x * 7},${t.y - n.y * 7}`} fill={colour} />;
  };
  /** Where a line through a and b leaves the view, both ways. */
  const extended = (a: P, b: P): [P, P] => {
    const d = sub(b, a);
    const ts: number[] = [];
    if (d.x) ts.push((x0 - a.x) / d.x, (x1 - a.x) / d.x);
    if (d.y) ts.push((y0 - a.y) / d.y, (y1 - a.y) / d.y);
    const inside = ts
      .map((t) => ({ x: a.x + d.x * t, y: a.y + d.y * t, t }))
      .filter((p) => p.x >= x0 - 1e-9 && p.x <= x1 + 1e-9 && p.y >= y0 - 1e-9 && p.y <= y1 + 1e-9)
      .sort((p, q) => p.t - q.t);
    return inside.length >= 2 ? [inside[0], inside[inside.length - 1]] : [a, b];
  };

  // ---- point names: placed away from the lines that meet there ------------------------------------------
  const neighbours: Record<string, P[]> = {};
  const link = (a: string | FigurePoint, b: string | FigurePoint) => {
    if (typeof a === "string") (neighbours[a] ??= []).push(P(b));
    if (typeof b === "string") (neighbours[b] ??= []).push(P(a));
  };
  for (const s of f.segments ?? []) link(s.a, s.b);
  for (const p of f.polygons ?? []) p.points.forEach((q, i) => link(q, p.points[(i + 1) % p.points.length]));
  // north lines and marked angles also take space at a point: keep the name off them
  for (const n of f.north ?? []) if (typeof n === "string") (neighbours[n] ??= []).push({ x: P(n).x, y: P(n).y + 1 });
  for (const an of f.angles ?? []) {
    if (typeof an.at !== "string") continue;
    const b = P(an.at);
    const { start, sweep } = angleSweep(P(an.from), b, P(an.to), an.reflex);
    const mid = ((start + sweep / 2) * Math.PI) / 180;
    (neighbours[an.at] ??= []).push({ x: b.x + Math.cos(mid), y: b.y + Math.sin(mid) }, { x: b.x + Math.cos(mid), y: b.y + Math.sin(mid) });
  }
  const shown = f.names === false ? [] : Array.isArray(f.names) ? f.names : Object.keys(pts);
  const dotted = new Set(f.dots === false ? [] : Array.isArray(f.dots) ? f.dots : shown);
  const nameAt = (name: string) => {
    const p = pts[name];
    const nb = neighbours[name] ?? [];
    let away = nb.length ? nb.reduce((acc, q) => ({ x: acc.x - unit(sub(q, p)).x, y: acc.y - unit(sub(q, p)).y }), { x: 0, y: 0 }) : sub(p, middle);
    if (len(away) < 1e-6) away = nb.length ? { x: -unit(sub(nb[0], p)).y, y: unit(sub(nb[0], p)).x } : { x: 1, y: 1 };
    const u = unit(away);
    const sp = S(p);
    const r = (f.angles ?? []).some((an) => an.at === name) ? 40 : 20; // clear of an angle arc
    return { x: sp.x + u.x * r, y: sp.y - u.y * r + 7 };
  };

  const describe = f.alt ?? `figure with points ${Object.keys(pts).join(", ")}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={describe} className="v-figure-svg">
      <rect x={0} y={0} width={W} height={H} fill="#fff" />
      {(f.polygons ?? []).map((p, i) => {
        const [stroke, fill] = TONE[p.tone ?? "none"];
        return (
          <polygon
            key={`pg${i}`}
            points={p.points.map((q) => `${X(P(q).x)},${Y(P(q).y)}`).join(" ")}
            fill={p.tone ? fill : "none"}
            stroke={stroke}
            strokeWidth={3}
            strokeLinejoin="round"
          />
        );
      })}
      {(f.arcs ?? []).map((a, i) => {
        const o = P(a.centre);
        const r = radiusOf(a);
        const ang = (v: string | number | FigurePoint) => (typeof v === "number" ? v : dirDeg(sub(P(v), o)));
        const start = ang(a.from);
        const sweep = (((ang(a.to) - start) % 360) + 360) % 360 || 360;
        const [stroke, fill] = TONE[a.tone ?? "none"];
        const so = S(o);
        const d = arcPath(o, r * k, start, Math.min(sweep, 359.99));
        return <path key={`ar${i}`} d={a.sector ? `M ${so.x} ${so.y} L ${d.slice(2)} Z` : d} fill={a.sector && a.tone ? fill : "none"} stroke={stroke} strokeWidth={3} />;
      })}
      {(f.circles ?? []).map((c, i) => {
        const o = S(P(c.centre));
        const [stroke, fill] = TONE[c.tone ?? "none"];
        return <circle key={`c${i}`} cx={o.x} cy={o.y} r={radiusOf(c) * k} fill={c.tone ? fill : "none"} stroke={stroke} strokeWidth={3} strokeDasharray={c.dashed ? "9 7" : undefined} />;
      })}
      {(f.segments ?? []).map((s, i) => {
        let [a, b] = [P(s.a), P(s.b)];
        if (s.extend) [a, b] = extended(a, b);
        const colour = TONE[s.tone ?? "none"][0];
        return (
          <g key={`s${i}`}>
            <line x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)} stroke={colour} strokeWidth={3} strokeDasharray={s.dashed ? "9 7" : undefined} strokeLinecap="round" />
            {s.arrow && arrowHead(a, b, colour, `s${i}h`)}
            {marks(P(s.a), P(s.b), s.ticks, s.arrows, `s${i}`)}
          </g>
        );
      })}
      {(f.polygons ?? []).flatMap((p, i) =>
        (p.ticks ?? []).map((t, j) => (t ? marks(P(p.points[j]), P(p.points[(j + 1) % p.points.length]), t, 0, `pg${i}e${j}`) : null)),
      )}
      {(f.angles ?? []).map((an, i) => {
        const b = P(an.at);
        const { start, sweep } = angleSweep(P(an.from), b, P(an.to), an.reflex);
        const sb = S(b);
        const r = an.right ? 16 : 26;
        const mid = ((start + sweep / 2) * Math.PI) / 180;
        const lr = (an.right ? 30 : r + 18) + (an.label ? an.label.length * 2.5 : 0);
        const colour = TONE[an.tone ?? "b"][0];
        let mark: React.ReactNode;
        if (an.right) {
          const u1 = { x: Math.cos((start * Math.PI) / 180), y: -Math.sin((start * Math.PI) / 180) };
          const u2 = { x: Math.cos(((start + sweep) * Math.PI) / 180), y: -Math.sin(((start + sweep) * Math.PI) / 180) };
          mark = (
            <polyline
              points={`${sb.x + u1.x * r},${sb.y + u1.y * r} ${sb.x + (u1.x + u2.x) * r},${sb.y + (u1.y + u2.y) * r} ${sb.x + u2.x * r},${sb.y + u2.y * r}`}
              fill="none"
              stroke={colour}
              strokeWidth={2.5}
            />
          );
        } else {
          mark = Array.from({ length: an.arcs ?? 1 }, (_, j) => (
            <path key={j} d={arcPath(b, r + j * 6, start, sweep)} fill="none" stroke={colour} strokeWidth={2.5} />
          ));
        }
        return (
          <g key={`an${i}`}>
            {mark}
            {an.label && (
              <text x={sb.x + Math.cos(mid) * lr} y={sb.y - Math.sin(mid) * lr + 6} textAnchor="middle" fontSize={18} fontWeight={700} fill={colour} className="fig-label">
                {an.label}
              </text>
            )}
          </g>
        );
      })}
      {(f.segments ?? []).map((s, i) => {
        if (!s.label) return null;
        const poly = polyOf(s.a, s.b);
        const inside = poly ? centroid(poly.points.map(P)) : middle;
        return sideLabelAt(P(s.a), P(s.b), inside, s.label, `sl${i}`, TONE[s.tone ?? "none"][0]);
      })}
      {(f.polygons ?? []).flatMap((p, i) => {
        const c = centroid(p.points.map(P));
        return (p.sides ?? []).map((t, j) => (t ? sideLabelAt(P(p.points[j]), P(p.points[(j + 1) % p.points.length]), c, t, `ps${i}-${j}`) : null));
      })}
      {(f.circles ?? []).map((c, i) => {
        if (!c.label) return null;
        const o = S(P(c.centre));
        const r = radiusOf(c) * k;
        return (
          <text key={`cl${i}`} x={o.x + r * 0.72 + 8} y={o.y - r * 0.72 - 6} fontSize={18} fontWeight={700} fill={INK} className="fig-label">
            {c.label}
          </text>
        );
      })}
      {(f.north ?? []).map((n, i) => {
        const p = S(P(n));
        return (
          <g key={`n${i}`}>
            <line x1={p.x} y1={p.y} x2={p.x} y2={p.y - 58} stroke={INK} strokeWidth={2.5} />
            <polygon points={`${p.x},${p.y - 66} ${p.x - 6},${p.y - 52} ${p.x + 6},${p.y - 52}`} fill={INK} />
            <text x={p.x} y={p.y - 72} textAnchor="middle" fontSize={16} fontWeight={800} fill={INK}>
              N
            </text>
          </g>
        );
      })}
      {Object.keys(pts)
        .filter((n) => dotted.has(n))
        .map((n) => (
          <circle key={`d${n}`} cx={X(pts[n].x)} cy={Y(pts[n].y)} r={4.5} fill={INK} />
        ))}
      {shown
        .filter((n) => pts[n])
        .map((n) => {
          const at = nameAt(n);
          return (
            <text key={`nm${n}`} x={at.x} y={at.y} textAnchor="middle" fontSize={21} fontWeight={800} fontStyle="italic" fill={INK} className="fig-name">
              {n}
            </text>
          );
        })}
      {(f.labels ?? []).map((l, i) => {
        const p = S(P(l.at));
        const off = { n: [0, -16], s: [0, 26], e: [14, 6], w: [-14, 6], ne: [12, -10], nw: [-12, -10], se: [12, 22], sw: [-12, 22], c: [0, 6] }[l.dir ?? "c"];
        const anchor = (l.dir ?? "c").includes("e") ? "start" : (l.dir ?? "c").includes("w") ? "end" : "middle";
        return (
          <text key={`lb${i}`} x={p.x + off[0]} y={p.y + off[1]} textAnchor={anchor} fontSize={18} fontWeight={700} fill={INK} className="fig-label">
            {l.text}
          </text>
        );
      })}
      {f.label && (
        <text x={W / 2} y={H - 12} textAnchor="middle" fontSize={16} fontStyle="italic" fill={C.soft}>
          {f.label}
        </text>
      )}
    </svg>
  );
}
