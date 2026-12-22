// Secondary statistics and probability visuals: probability trees, box plots and histograms (unequal widths,
// frequency density). Drawn from data, so templates can generate them.
import type { TreeBranch } from "../core/content/types";
import { C } from "./palette";

const INK = C.ink;
const FONT = { fontFamily: '"STIX Two Math", "Cambria Math", ui-serif, Georgia, serif' };

/** Nice axis ticks from lo to hi (about n of them). */
export function niceTicks(lo: number, hi: number, n = 8, step?: number): number[] {
  const raw = (hi - lo) / n;
  const st = step ?? [1, 2, 2.5, 5, 10].map((m) => m * 10 ** Math.floor(Math.log10(raw || 1))).find((m) => m >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9 && out.length < 60; v += st) out.push(Math.round(v * 1e9) / 1e9);
  return out;
}

// ---- probability tree ------------------------------------------------------------------------------

const leaves = (bs: TreeBranch[]): number => bs.reduce((n, b) => n + (b.children?.length ? leaves(b.children) : 1), 0);
const depth = (bs: TreeBranch[]): number => 1 + Math.max(0, ...bs.map((b) => (b.children?.length ? depth(b.children) : 0)));

export function TreeSVG({ branches, outcomes }: { branches: TreeBranch[]; outcomes?: (string | null)[] }) {
  const L = leaves(branches);
  const Dp = depth(branches);
  const colW = 230;
  const rowH = 58;
  const W = 40 + Dp * colW + (outcomes ? 170 : 20);
  const H = Math.max(2, L) * rowH + 20;
  const nodes: React.ReactNode[] = [];
  let leaf = 0;
  /** Draws a branch set from (x, y); returns nothing. Children's y is the middle of their leaves. */
  const draw = (bs: TreeBranch[], x: number, y: number, key: string): void => {
    const spans = bs.map((b) => (b.children?.length ? leaves(b.children) : 1));
    let start = leaf;
    bs.forEach((b, i) => {
      const cy = 10 + (start + spans[i] / 2) * rowH;
      const x2 = x + 150;
      const mx = (x + x2) / 2;
      const my = (y + cy) / 2;
      const p = b.p === null ? "?" : b.p === undefined ? "" : String(b.p);
      nodes.push(
        <g key={`${key}-${i}`}>
          <line x1={x} y1={y} x2={x2} y2={cy} stroke={INK} strokeWidth={2.5} />
          <text x={x2 + 8} y={cy + 7} fontSize={20} fontWeight={700} fill={INK}>
            {b.label}
          </text>
          {p && (
            <text x={mx} y={my + (cy < y ? -8 : cy > y ? 22 : -8)} textAnchor="middle" fontSize={18} fontWeight={700} fill={b.p === null ? C.oneDark : C.tenDark} style={FONT}>
              {p}
            </text>
          )}
        </g>,
      );
      if (b.children?.length) draw(b.children, x2 + 18 + b.label.length * 11, cy, `${key}-${i}`);
      else {
        const o = outcomes?.[leaf];
        if (o !== undefined)
          nodes.push(
            <text key={`o${leaf}`} x={40 + Dp * colW + 10} y={cy + 7} fontSize={18} fontWeight={600} fill={o === null ? C.oneDark : INK} style={FONT}>
              {o === null ? "?" : o}
            </text>,
          );
        leaf++;
      }
      start += spans[i];
    });
  };
  draw(branches, 30, 10 + (L * rowH) / 2, "t");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label="probability tree diagram">
      <rect width={W} height={H} fill="#fff" />
      {nodes}
    </svg>
  );
}

// ---- box plots -------------------------------------------------------------------------------------

export interface BoxRow {
  label?: string;
  min: number;
  q1: number;
  med: number;
  q3: number;
  max: number;
  outliers?: number[];
}

export function BoxPlotSVG({ rows, min, max, step, label }: { rows: BoxRow[]; min: number; max: number; step?: number; label?: string }) {
  const W = 760;
  const left = rows.some((r) => r.label) ? 130 : 40;
  const right = W - 30;
  const rowH = 90;
  const H = rows.length * rowH + 80;
  const X = (v: number) => left + ((v - min) / (max - min || 1)) * (right - left);
  const axisY = rows.length * rowH + 20;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label="box plot">
      <rect width={W} height={H} fill="#fff" />
      {niceTicks(min, max, 10, step).map((t) => (
        <g key={t}>
          <line x1={X(t)} x2={X(t)} y1={10} y2={axisY} stroke="#e5e7eb" strokeWidth={1.5} />
          <line x1={X(t)} x2={X(t)} y1={axisY} y2={axisY + 8} stroke={INK} strokeWidth={2} />
          <text x={X(t)} y={axisY + 30} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK}>
            {t}
          </text>
        </g>
      ))}
      <line x1={left} x2={right} y1={axisY} y2={axisY} stroke={INK} strokeWidth={2.5} />
      {label && (
        <text x={(left + right) / 2} y={H - 4} textAnchor="middle" fontSize={16} fill={C.soft}>
          {label}
        </text>
      )}
      {rows.map((r, i) => {
        const y = 20 + i * rowH + rowH / 2 - 10;
        return (
          <g key={i}>
            {r.label && (
              <text x={left - 14} y={y + 6} textAnchor="end" fontSize={18} fontWeight={700} fill={INK}>
                {r.label}
              </text>
            )}
            <line x1={X(r.min)} x2={X(r.q1)} y1={y} y2={y} stroke={INK} strokeWidth={2.5} />
            <line x1={X(r.q3)} x2={X(r.max)} y1={y} y2={y} stroke={INK} strokeWidth={2.5} />
            <line x1={X(r.min)} x2={X(r.min)} y1={y - 14} y2={y + 14} stroke={INK} strokeWidth={2.5} />
            <line x1={X(r.max)} x2={X(r.max)} y1={y - 14} y2={y + 14} stroke={INK} strokeWidth={2.5} />
            <rect x={X(r.q1)} y={y - 26} width={X(r.q3) - X(r.q1)} height={52} fill="#3b82f622" stroke={C.tenDark} strokeWidth={2.5} />
            <line x1={X(r.med)} x2={X(r.med)} y1={y - 26} y2={y + 26} stroke={C.tenDark} strokeWidth={4} />
            {(r.outliers ?? []).map((o, j) => (
              <text key={j} x={X(o)} y={y + 7} textAnchor="middle" fontSize={20} fontWeight={800} fill={INK}>
                ×
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

// ---- histograms ------------------------------------------------------------------------------------

export function HistogramSVG({
  bins,
  density = true,
  xLabel,
  yLabel,
  yMax,
  yStep,
}: {
  bins: { from: number; to: number; f: number }[];
  density?: boolean;
  xLabel?: string;
  yLabel?: string;
  yMax?: number;
  yStep?: number;
}) {
  const W = 760;
  const H = 470;
  const [l, r, t, b] = [80, W - 30, 20, H - 70];
  const lo = Math.min(...bins.map((x) => x.from));
  const hi = Math.max(...bins.map((x) => x.to));
  const height = (x: { from: number; to: number; f: number }) => (density ? x.f / (x.to - x.from || 1) : x.f);
  const top = yMax ?? Math.max(...bins.map(height)) * 1.15;
  const X = (v: number) => l + ((v - lo) / (hi - lo || 1)) * (r - l);
  const Y = (v: number) => b - (v / (top || 1)) * (b - t);
  const edges = [...new Set(bins.flatMap((x) => [x.from, x.to]))].sort((p, q) => p - q);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label="histogram">
      <rect width={W} height={H} fill="#fff" />
      {niceTicks(0, top, 8, yStep).map((v) => (
        <g key={v}>
          <line x1={l} x2={r} y1={Y(v)} y2={Y(v)} stroke="#e5e7eb" strokeWidth={1.5} />
          <text x={l - 10} y={Y(v) + 6} textAnchor="end" fontSize={16} fontWeight={700} fill={INK}>
            {v}
          </text>
        </g>
      ))}
      {bins.map((x, i) => (
        <rect key={i} x={X(x.from)} y={Y(height(x))} width={X(x.to) - X(x.from)} height={b - Y(height(x))} fill="#3b82f633" stroke={C.tenDark} strokeWidth={2.5} />
      ))}
      <line x1={l} x2={r} y1={b} y2={b} stroke={INK} strokeWidth={2.5} />
      <line x1={l} x2={l} y1={t} y2={b} stroke={INK} strokeWidth={2.5} />
      {edges.map((e) => (
        <text key={e} x={X(e)} y={b + 26} textAnchor="middle" fontSize={16} fontWeight={700} fill={INK}>
          {e}
        </text>
      ))}
      {xLabel && (
        <text x={(l + r) / 2} y={H - 12} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK}>
          {xLabel}
        </text>
      )}
      <text x={18} y={(t + b) / 2} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK} transform={`rotate(-90 18 ${(t + b) / 2})`}>
        {yLabel ?? (density ? "Frequency density" : "Frequency")}
      </text>
    </svg>
  );
}
