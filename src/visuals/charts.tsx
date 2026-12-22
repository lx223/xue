// Statistics charts: bar chart (vertical/horizontal, grouped series), pictogram, tally chart, block diagram,
// dot plot, pie chart, line graph, stem-and-leaf. Pure SVG/HTML from data; chart-build reuses the pieces.
import type { ChartData } from "../core/content/types";
import { niceStep } from "./measures";
import type { PictureName } from "../core/content/picture-names";
import { Pic } from "./pictures";
import { C } from "./palette";

export const SERIES = [C.ten, C.one, C.hundred, "#a855f7", "#ec4899", "#0ea5e9"];

export function seriesOf(d: ChartData): { name?: string; values: number[] }[] {
  return d.series ?? [{ values: d.values ?? d.categories.map(() => 0) }];
}

/** Axis top and interval: given, else a nice step with about 5–10 intervals above the data. */
export function axisFor(maxData: number, max?: number, step?: number): { max: number; step: number } {
  const st = step ?? niceStep(Math.max(maxData, max ?? 0, 1) / 8);
  const top = max ?? Math.max(st, Math.ceil(maxData / st) * st);
  return { max: top, step: st };
}

const fmt = (v: number) => String(Math.round(v * 1e6) / 1e6);

/** Axes + grid for category charts. Calls `bar(i, x, w, Y)` per category to draw marks. */
export function CategoryAxes({
  d,
  max,
  step,
  W = 760,
  H = 440,
  children,
  yTicks = true,
}: {
  d: ChartData;
  max: number;
  step: number;
  W?: number;
  H?: number;
  yTicks?: boolean;
  children: (geo: { x: (i: number) => number; band: number; Y: (v: number) => number; base: number }) => React.ReactNode;
}) {
  const left = 70;
  const right = 20;
  const top = d.title ? 50 : 20;
  const bottom = H - (d.xLabel ? 90 : 64);
  const band = (W - left - right) / d.categories.length;
  const Y = (v: number) => bottom - (v / (max || 1)) * (bottom - top);
  const ticks: number[] = [];
  for (let v = 0; v <= max + 1e-9 && ticks.length < 60; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={d.title ?? "chart"}>
      {d.title && (
        <text x={W / 2} y={32} textAnchor="middle" fontSize={24} fontWeight={800} fill={C.ink}>
          {d.title}
        </text>
      )}
      {yTicks &&
        ticks.map((v) => (
          <g key={v}>
            <line x1={left} x2={W - right} y1={Y(v)} y2={Y(v)} stroke={C.line} strokeWidth={v === 0 ? 0 : 2} />
            <text x={left - 10} y={Y(v) + 7} textAnchor="end" fontSize={ticks.length > 14 ? 14 : 19} fontWeight={700} fill={C.ink}>
              {fmt(v)}
            </text>
          </g>
        ))}
      {children({ x: (i) => left + i * band, band, Y, base: bottom })}
      <line x1={left} x2={W - right} y1={bottom} y2={bottom} stroke={C.ink} strokeWidth={3} />
      {yTicks && <line x1={left} x2={left} y1={top - 6} y2={bottom} stroke={C.ink} strokeWidth={3} />}
      {d.categories.map((c, i) => (
        <text key={c + i} x={left + i * band + band / 2} y={bottom + 30} textAnchor="middle" fontSize={d.categories.length > 8 ? 15 : 20} fontWeight={800} fill={C.ink}>
          {c}
        </text>
      ))}
      {d.xLabel && (
        <text x={(left + W - right) / 2} y={H - 18} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.soft}>
          {d.xLabel}
        </text>
      )}
      {d.yLabel && (
        <text x={18} y={(top + bottom) / 2} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.soft} transform={`rotate(-90 18 ${(top + bottom) / 2})`}>
          {d.yLabel}
        </text>
      )}
    </svg>
  );
}

function Legend({ names }: { names: string[] }) {
  return (
    <div className="v-legend">
      {names.map((n, i) => (
        <span key={n}>
          <i style={{ background: SERIES[i % SERIES.length] }} /> {n}
        </span>
      ))}
    </div>
  );
}

export function BarChartSVG({ horizontal, ...d }: ChartData & { horizontal?: boolean }) {
  const ss = seriesOf(d);
  const { max, step } = axisFor(Math.max(...ss.flatMap((s) => s.values)), d.max, d.step);
  if (horizontal) {
    const W = 760;
    const rowH = 54;
    const left = 150;
    const H = d.categories.length * rowH + 80;
    const X = (v: number) => left + (v / max) * (W - left - 30);
    const ticks: number[] = [];
    for (let v = 0; v <= max + 1e-9 && ticks.length < 40; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={d.title ?? "bar chart"}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={X(v)} x2={X(v)} y1={20} y2={H - 50} stroke={C.line} strokeWidth={2} />
            <text x={X(v)} y={H - 22} textAnchor="middle" fontSize={18} fontWeight={700} fill={C.ink}>
              {fmt(v)}
            </text>
          </g>
        ))}
        {d.categories.map((c, i) => (
          <g key={c + i}>
            <text x={left - 12} y={30 + i * rowH + rowH / 2} textAnchor="end" fontSize={20} fontWeight={800} fill={C.ink}>
              {c}
            </text>
            {ss.map((s, k) => {
              const h = (rowH - 14) / ss.length;
              return <rect key={k} x={left} y={26 + i * rowH + k * h} width={X(s.values[i] ?? 0) - left} height={h} fill={SERIES[k % SERIES.length]} />;
            })}
          </g>
        ))}
        <line x1={left} x2={left} y1={16} y2={H - 50} stroke={C.ink} strokeWidth={3} />
      </svg>
    );
  }
  return (
    <CategoryAxes d={d} max={max} step={step}>
      {({ x, band, Y, base }) =>
        d.categories.map((_, i) =>
          ss.map((s, k) => {
            const bw = (band * 0.66) / ss.length;
            const v = s.values[i] ?? 0;
            return <rect key={`${i}-${k}`} x={x(i) + band * 0.17 + k * bw} y={Y(v)} width={bw} height={base - Y(v)} fill={SERIES[k % SERIES.length]} stroke="#00000030" strokeWidth={2} />;
          }),
        )
      }
    </CategoryAxes>
  );
}

export function BlockDiagramSVG(d: ChartData) {
  const values = seriesOf(d)[0].values;
  const top = Math.max(...values, 1);
  const { max, step } = axisFor(top, d.max, d.step ?? 1);
  return (
    <CategoryAxes d={d} max={max} step={step}>
      {({ x, band, Y }) =>
        values.map((v, i) =>
          Array.from({ length: Math.round(v) }, (_, k) => (
            <rect key={`${i}-${k}`} x={x(i) + band * 0.2} y={Y(k + 1)} width={band * 0.6} height={Y(k) - Y(k + 1)} fill={SERIES[i % SERIES.length]} stroke="#fff" strokeWidth={3} />
          )),
        )
      }
    </CategoryAxes>
  );
}

export function DotPlotSVG(d: ChartData) {
  const values = seriesOf(d)[0].values;
  const top = Math.max(...values, 1);
  return (
    <CategoryAxes d={d} max={Math.max(top, d.max ?? 0)} step={1} yTicks={false}>
      {({ x, band, Y }) =>
        values.map((v, i) =>
          Array.from({ length: Math.round(v) }, (_, k) => (
            <circle key={`${i}-${k}`} cx={x(i) + band / 2} cy={(Y(k) + Y(k + 1)) / 2} r={Math.min(16, (Y(k) - Y(k + 1)) * 0.42)} fill={C.ten} stroke={C.tenDark} strokeWidth={2} />
          )),
        )
      }
    </CategoryAxes>
  );
}

export function PictoSymbol({ symbol = "circle", x, y, s, frac = 1 }: { symbol?: string; x: number; y: number; s: number; frac?: number }) {
  const id = `clip-${Math.round(x)}-${Math.round(y)}-${Math.round(frac * 100)}`;
  const shape =
    symbol === "star" ? (
      <path
        d={Array.from({ length: 10 }, (_, i) => {
          const r = i % 2 ? s * 0.22 : s * 0.5;
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          return `${i ? "L" : "M"} ${x + s / 2 + r * Math.cos(a)} ${y + s / 2 + r * Math.sin(a)}`;
        }).join(" ") + " Z"}
        fill={C.gold}
        stroke="#b45309"
        strokeWidth={2}
      />
    ) : symbol === "square" ? (
      <rect x={x + 3} y={y + 3} width={s - 6} height={s - 6} rx={6} fill={C.hundred} stroke={C.hundredDark} strokeWidth={2} />
    ) : symbol === "smile" ? (
      <g>
        <circle cx={x + s / 2} cy={y + s / 2} r={s * 0.45} fill="#fde047" stroke="#a16207" strokeWidth={2} />
        <circle cx={x + s * 0.36} cy={y + s * 0.4} r={s * 0.06} fill="#713f12" />
        <circle cx={x + s * 0.64} cy={y + s * 0.4} r={s * 0.06} fill="#713f12" />
        <path d={`M ${x + s * 0.3} ${y + s * 0.6} Q ${x + s / 2} ${y + s * 0.8} ${x + s * 0.7} ${y + s * 0.6}`} stroke="#713f12" strokeWidth={3} fill="none" />
      </g>
    ) : (
      <circle cx={x + s / 2} cy={y + s / 2} r={s * 0.44} fill={C.ten} stroke={C.tenDark} strokeWidth={2} />
    );
  if (frac >= 1) return shape;
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={s * frac} height={s} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{shape}</g>
    </g>
  );
}

export function PictogramView({ keyValue, symbol, pics, ...d }: ChartData & { keyValue: number; symbol?: string; pics?: (PictureName | null)[] }) {
  const values = seriesOf(d)[0].values;
  const s = 46;
  const left = pics?.some(Boolean) ? 210 : 150; // room for a picture beside each name (round 9)
  const most = Math.max(...values.map((v) => Math.ceil(v / keyValue)), 1);
  const W = left + most * (s + 6) + 20;
  const H = d.categories.length * (s + 12) + 20;
  return (
    <div className="visual v-picto">
      {d.title && <div className="v-chart-title">{d.title}</div>}
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={d.title ?? "pictogram"}>
        {d.categories.map((c, i) => {
          const n = values[i] / keyValue;
          return (
            <g key={c + i}>
              <line x1={0} x2={W} y1={10 + i * (s + 12) + s + 6} y2={10 + i * (s + 12) + s + 6} stroke={C.line} strokeWidth={2} />
              {pics?.[i] && <Pic pic={pics[i]!} x={4} y={10 + i * (s + 12)} s={s} />}
              <text x={left - 14} y={10 + i * (s + 12) + s * 0.68} textAnchor="end" fontSize={22} fontWeight={800} fill={C.ink}>
                {c}
              </text>
              {Array.from({ length: Math.ceil(n - 1e-9) }, (_, k) => (
                <PictoSymbol key={k} symbol={symbol} x={left + k * (s + 6)} y={10 + i * (s + 12)} s={s} frac={Math.min(1, n - k)} />
              ))}
            </g>
          );
        })}
      </svg>
      <div className="v-picto-key">
        <svg viewBox="0 0 46 46" width={30} height={30} aria-hidden>
          <PictoSymbol symbol={symbol} x={0} y={0} s={46} />
        </svg>
        = {keyValue}
      </div>
    </div>
  );
}

/** Tally marks: gates of five (four strokes and a diagonal), as inline SVG. */
export function TallyMarks({ n, h = 40 }: { n: number; h?: number }) {
  const gates = Math.floor(n / 5);
  const rest = n % 5;
  const gw = h * 1.1;
  const W = Math.max(gates * (gw + h * 0.35) + rest * h * 0.24 + 6, 8);
  return (
    <svg viewBox={`0 0 ${W} ${h + 6}`} width={W} height={h + 6} role="img" aria-label={`${n} tally marks`} className="v-tally-marks">
      {Array.from({ length: gates }, (_, g) => {
        const x0 = 3 + g * (gw + h * 0.35);
        return (
          <g key={g} stroke={C.ink} strokeWidth={3.5} strokeLinecap="round">
            {[0, 1, 2, 3].map((k) => (
              <line key={k} x1={x0 + 4 + k * h * 0.24} x2={x0 + 4 + k * h * 0.24} y1={3} y2={h + 3} />
            ))}
            <line x1={x0 - 2} y1={h - 2} x2={x0 + h * 0.24 * 3 + 10} y2={8} />
          </g>
        );
      })}
      {Array.from({ length: rest }, (_, k) => {
        const x = 3 + gates * (gw + h * 0.35) + 4 + k * h * 0.24;
        return <line key={k} x1={x} x2={x} y1={3} y2={h + 3} stroke={C.ink} strokeWidth={3.5} strokeLinecap="round" />;
      })}
    </svg>
  );
}

export function TallyChartView({ totals, ...d }: ChartData & { totals?: boolean }) {
  const values = seriesOf(d)[0].values;
  return (
    <div className="visual v-table-wrap">
      <table className="v-table">
        {d.title && <caption>{d.title}</caption>}
        <thead>
          <tr>
            <th>{d.xLabel ?? ""}</th>
            <th>Tally</th>
            {totals && <th>Total</th>}
          </tr>
        </thead>
        <tbody>
          {d.categories.map((c, i) => (
            <tr key={c + i}>
              <th scope="row">{c}</th>
              <td>
                <TallyMarks n={values[i] ?? 0} h={30} />
              </td>
              {totals && <td>{values[i]}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PieChartSVG({ percent, ...d }: ChartData & { percent?: boolean }) {
  const values = seriesOf(d)[0].values;
  const sum = values.reduce((a, b) => a + b, 0) || 1;
  const cx = 200;
  const R = 170;
  let a = -Math.PI / 2;
  return (
    <div className="visual v-pie">
      <svg viewBox="0 0 400 400" width="100%" height="100%" role="img" aria-label={d.title ?? "pie chart"}>
        {values.map((v, i) => {
          const a0 = a;
          const a1 = (a += (v / sum) * Math.PI * 2);
          const mid = (a0 + a1) / 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const full = v >= sum - 1e-9;
          return (
            <g key={i}>
              {full ? (
                <circle cx={cx} cy={cx} r={R} fill={SERIES[i % SERIES.length]} stroke="#fff" strokeWidth={3} />
              ) : (
                <path
                  d={`M ${cx} ${cx} L ${cx + R * Math.cos(a0)} ${cx + R * Math.sin(a0)} A ${R} ${R} 0 ${large} 1 ${cx + R * Math.cos(a1)} ${cx + R * Math.sin(a1)} Z`}
                  fill={SERIES[i % SERIES.length]}
                  stroke="#fff"
                  strokeWidth={3}
                />
              )}
              {percent && v / sum > 0.06 && (
                <text x={cx + R * 0.62 * Math.cos(mid)} y={cx + R * 0.62 * Math.sin(mid) + 8} textAnchor="middle" fontSize={22} fontWeight={900} fill="#fff">
                  {Math.round((v / sum) * 100)}%
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <Legend names={d.categories} />
    </div>
  );
}

export function LineGraphSVG({
  x,
  series,
  title,
  xLabel,
  yLabel,
  min,
  max,
  step,
}: {
  x: (number | string)[];
  series: { name?: string; values: (number | null)[] }[];
  title?: string;
  xLabel?: string;
  yLabel?: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const lo = min ?? Math.min(0, ...all);
  const ax = axisFor(Math.max(...all) - lo, max === undefined ? undefined : max - lo, step);
  const hi = lo + ax.max;
  const W = 780;
  const H = 440;
  const left = 80;
  const right = 30;
  const top = title ? 54 : 24;
  const bottom = H - (xLabel ? 90 : 62);
  const X = (i: number) => left + (i / Math.max(1, x.length - 1)) * (W - left - right);
  const Y = (v: number) => bottom - ((v - lo) / (hi - lo || 1)) * (bottom - top);
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 1e-9 && ticks.length < 40; v += ax.step) ticks.push(Math.round(v * 1e6) / 1e6);
  const every = Math.ceil(x.length / 12);
  return (
    <div className="visual v-chart">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={title ?? "line graph"}>
        {title && (
          <text x={W / 2} y={34} textAnchor="middle" fontSize={24} fontWeight={800} fill={C.ink}>
            {title}
          </text>
        )}
        {ticks.map((v) => (
          <g key={v}>
            <line x1={left} x2={W - right} y1={Y(v)} y2={Y(v)} stroke={C.line} strokeWidth={2} />
            <text x={left - 10} y={Y(v) + 7} textAnchor="end" fontSize={18} fontWeight={700} fill={C.ink}>
              {fmt(v)}
            </text>
          </g>
        ))}
        {x.map((lab, i) =>
          i % every ? null : (
            <g key={i}>
              <line x1={X(i)} x2={X(i)} y1={top} y2={bottom} stroke={C.line} strokeWidth={1.5} />
              <text x={X(i)} y={bottom + 30} textAnchor="middle" fontSize={18} fontWeight={700} fill={C.ink}>
                {lab}
              </text>
            </g>
          ),
        )}
        <line x1={left} x2={W - right} y1={bottom} y2={bottom} stroke={C.ink} strokeWidth={3} />
        <line x1={left} x2={left} y1={top - 6} y2={bottom} stroke={C.ink} strokeWidth={3} />
        {series.map((s, k) => {
          const pts = s.values.map((v, i) => (v === null ? null : { x: X(i), y: Y(v) }));
          const d = pts.reduce((acc, p, i) => (p ? `${acc}${acc && pts[i - 1] ? " L" : " M"} ${p.x} ${p.y}` : acc), "");
          return (
            <g key={k}>
              <path d={d} fill="none" stroke={SERIES[k % SERIES.length]} strokeWidth={4} />
              {pts.map((p, i) => p && <circle key={i} cx={p.x} cy={p.y} r={6} fill={SERIES[k % SERIES.length]} stroke="#fff" strokeWidth={2} />)}
            </g>
          );
        })}
        {xLabel && (
          <text x={(left + W - right) / 2} y={H - 18} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.soft}>
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text x={20} y={(top + bottom) / 2} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.soft} transform={`rotate(-90 20 ${(top + bottom) / 2})`}>
            {yLabel}
          </text>
        )}
      </svg>
      {series.length > 1 && <Legend names={series.map((s, i) => s.name ?? `Series ${i + 1}`)} />}
    </div>
  );
}

export function StemLeafView({ values, stem = 10, keyText }: { values: number[]; stem?: number; keyText?: string }) {
  const rows = new Map<number, number[]>();
  for (const v of [...values].sort((a, b) => a - b)) {
    const s = Math.floor(v / stem);
    rows.set(s, [...(rows.get(s) ?? []), Math.round(v - s * stem)]);
  }
  const stems = [...rows.keys()];
  const all = stems.length ? Array.from({ length: Math.max(...stems) - Math.min(...stems) + 1 }, (_, i) => Math.min(...stems) + i) : [];
  return (
    <div className="visual v-table-wrap">
      <table className="v-table v-stem">
        <thead>
          <tr>
            <th>Stem</th>
            <th>Leaf</th>
          </tr>
        </thead>
        <tbody>
          {all.map((s) => (
            <tr key={s}>
              <th scope="row">{s}</th>
              <td>{(rows.get(s) ?? []).join("  ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="v-fine">Key: {keyText ?? `${all[0] ?? 1} | ${String(stem).length > 2 ? "0" : "5"} means ${(all[0] ?? 1) * stem + (String(stem).length > 2 ? 0 : 5)}`}</div>
    </div>
  );
}
