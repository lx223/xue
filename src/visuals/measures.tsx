// Measuring instruments: ruler, weighing scale (dial), measuring jug, thermometer, protractor.
// All share one scale description (min, max, major, minor, value, unit) so measure-read can ask for any reading.
import type { Gauge, Instrument } from "../core/content/types";
import { C } from "./palette";

const round = (x: number) => Math.round(x * 1e6) / 1e6;

/** Tick values from min to max every `minor`; `isMajor` marks the labelled ones. */
export function gaugeTicks(g: Gauge): { v: number; major: boolean }[] {
  const min = g.min ?? 0;
  const span = g.max - min;
  const major = g.major ?? niceStep(span / 10);
  const minor = g.minor ?? major;
  const out: { v: number; major: boolean }[] = [];
  for (let k = 0; k <= 400; k++) {
    const v = round(min + k * minor);
    if (v > g.max + 1e-9) break;
    const q = (v - min) / major;
    out.push({ v, major: Math.abs(q - Math.round(q)) < 1e-6 });
  }
  return out;
}

export function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; // 1, 2, 5 steps: what children count in
}

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(round(v)));

export function RulerSVG(g: Gauge) {
  const ticks = gaugeTicks(g);
  const min = g.min ?? 0;
  const W = 900;
  const x0 = 40;
  const x1 = W - 40;
  const X = (v: number) => x0 + ((v - min) / (g.max - min || 1)) * (x1 - x0);
  const halfway = (g.major ?? 1) / 2;
  return (
    <svg viewBox={`0 0 ${W} 220`} width="100%" height="100%" role="img" aria-label={`ruler from ${min} to ${g.max} ${g.unit ?? ""}`}>
      {g.value !== undefined && (
        <g>
          <rect x={X(g.start ?? min)} y={20} width={Math.max(0, X(g.value) - X(g.start ?? min))} height={44} rx={10} fill={C.one} stroke={C.oneDark} strokeWidth={4} />
          <line x1={X(g.value)} x2={X(g.value)} y1={20} y2={96} stroke={C.oneDark} strokeWidth={2} strokeDasharray="4 4" />
        </g>
      )}
      <rect x={10} y={90} width={W - 20} height={116} rx={10} fill="#fef3c7" stroke="#b45309" strokeWidth={4} />
      {ticks.map(({ v, major }) => {
        const mid = !major && Math.abs(((v - min) / halfway) % 1) < 1e-6;
        const len = major ? 42 : mid ? 30 : 18;
        return (
          <g key={v}>
            <line x1={X(v)} x2={X(v)} y1={92} y2={92 + len} stroke={C.ink} strokeWidth={major ? 3 : 1.5} />
            {major && g.numbers !== false && (
              <text x={X(v)} y={162} textAnchor="middle" fontSize={26} fontWeight={800} fill={C.ink}>
                {fmt(v)}
              </text>
            )}
          </g>
        );
      })}
      {g.unit && (
        <text x={W - 30} y={196} textAnchor="end" fontSize={20} fontWeight={800} fill="#92400e">
          {g.unit}
        </text>
      )}
    </svg>
  );
}

/** Kitchen-scale dial: the range sweeps 300° from bottom-left, clockwise. */
export function ScaleSVG(g: Gauge) {
  const ticks = gaugeTicks(g);
  const min = g.min ?? 0;
  const cx = 200;
  const cy = 210;
  const R = 150;
  const A = (v: number) => -150 + ((v - min) / (g.max - min || 1)) * 300;
  const P = (deg: number, r: number) => ({ x: cx + r * Math.sin((deg * Math.PI) / 180), y: cy - r * Math.cos((deg * Math.PI) / 180) });
  const needle = P(A(g.value ?? min), R - 28);
  return (
    <svg viewBox="0 0 400 400" width="100%" height="100%" role="img" aria-label={`weighing scale from ${min} to ${g.max} ${g.unit ?? ""}`}>
      <rect x={60} y={360} width={280} height={30} rx={10} fill="#cbd5e1" />
      <circle cx={cx} cy={cy} r={R + 20} fill="#fff" stroke={C.ink} strokeWidth={6} />
      {ticks.map(({ v, major }) => {
        const a = P(A(v), R);
        const b = P(A(v), R - (major ? 22 : 11));
        const t = P(A(v), R - 46);
        return (
          <g key={v}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.ink} strokeWidth={major ? 4 : 2} />
            {major && g.numbers !== false && (
              <text x={t.x} y={t.y + 8} textAnchor="middle" fontSize={ticks.filter((x) => x.major).length > 10 ? 16 : 22} fontWeight={800} fill={C.ink}>
                {fmt(v)}
              </text>
            )}
          </g>
        );
      })}
      <line x1={cx} y1={cy} x2={needle.x} y2={needle.y} stroke="#dc2626" strokeWidth={6} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={12} fill="#dc2626" />
      {g.unit && (
        <text x={cx} y={cy + 70} textAnchor="middle" fontSize={26} fontWeight={900} fill={C.soft}>
          {g.unit}
        </text>
      )}
    </svg>
  );
}

function VerticalScale({ g, x, top, bottom, left = false }: { g: Gauge; x: number; top: number; bottom: number; left?: boolean }) {
  const min = g.min ?? 0;
  const Y = (v: number) => bottom - ((v - min) / (g.max - min || 1)) * (bottom - top);
  return (
    <g>
      {gaugeTicks(g).map(({ v, major }) => (
        <g key={v}>
          <line x1={x} x2={x + (left ? -1 : 1) * (major ? 26 : 13)} y1={Y(v)} y2={Y(v)} stroke={C.ink} strokeWidth={major ? 3 : 1.5} />
          {major && g.numbers !== false && (
            <text x={x + (left ? -34 : 34)} y={Y(v) + 8} textAnchor={left ? "end" : "start"} fontSize={22} fontWeight={800} fill={C.ink}>
              {fmt(v)}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

export function JugSVG(g: Gauge) {
  const min = g.min ?? 0;
  const top = 60;
  const bottom = 400;
  const Y = (v: number) => bottom - ((v - min) / (g.max - min || 1)) * (bottom - top);
  const level = Y(g.value ?? min);
  return (
    <svg viewBox="0 0 360 440" width="100%" height="100%" role="img" aria-label={`measuring jug up to ${g.max} ${g.unit ?? ""}`}>
      <path d={`M 70 30 L 250 30 L 250 ${bottom + 20} Q 250 430 230 430 L 90 430 Q 70 430 70 ${bottom + 20} Z`} fill="#f0f9ff" stroke={C.ink} strokeWidth={5} />
      <path d="M 250 90 Q 320 100 310 200 Q 300 280 250 300" fill="none" stroke={C.ink} strokeWidth={10} strokeLinecap="round" />
      {g.value !== undefined && <rect x={73} y={level} width={174} height={430 - level - 3} fill="#60a5fa" opacity={0.6} />}
      {g.value !== undefined && <line x1={73} x2={247} y1={level} y2={level} stroke="#1d4ed8" strokeWidth={3} />}
      <VerticalScale g={g} x={72} top={top} bottom={bottom} />
      {g.unit && (
        <text x={240} y={60} textAnchor="end" fontSize={22} fontWeight={900} fill={C.soft}>
          {g.unit}
        </text>
      )}
    </svg>
  );
}

export function ThermometerSVG(g: Gauge) {
  const min = g.min ?? 0;
  const top = 30;
  const bottom = 380;
  const Y = (v: number) => bottom - ((v - min) / (g.max - min || 1)) * (bottom - top);
  const level = Y(Math.max(min, Math.min(g.max, g.value ?? min)));
  return (
    <svg viewBox="0 0 240 470" width="100%" height="100%" role="img" aria-label={`thermometer from ${min} to ${g.max} ${g.unit ?? "°C"}`}>
      <rect x={90} y={10} width={40} height={bottom + 20} rx={20} fill="#fff" stroke={C.ink} strokeWidth={5} />
      <circle cx={110} cy={bottom + 45} r={36} fill="#dc2626" stroke={C.ink} strokeWidth={5} />
      <rect x={100} y={level} width={20} height={bottom + 30 - level} fill="#dc2626" />
      <VerticalScale g={g} x={130} top={top} bottom={bottom} />
      <text x={70} y={40} textAnchor="end" fontSize={22} fontWeight={900} fill={C.soft}>
        {g.unit ?? "°C"}
      </text>
    </svg>
  );
}

/** Protractor with inner and outer scales and two arms: one along `from` (default 0°), one at `angle`. */
export function ProtractorSVG({ angle, from = 0 }: { angle: number; from?: number }) {
  const cx = 300;
  const cy = 300;
  const R = 260;
  const P = (deg: number, r: number) => ({ x: cx - r * Math.cos((deg * Math.PI) / 180), y: cy - r * Math.sin((deg * Math.PI) / 180) });
  const arm = (deg: number) => {
    const p = P(deg, R + 20);
    return <line x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={C.oneDark} strokeWidth={5} strokeLinecap="round" />;
  };
  return (
    <svg viewBox="0 0 600 330" width="100%" height="100%" role="img" aria-label="protractor">
      <path d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy} Z`} fill="#eff6ffcc" stroke={C.tenDark} strokeWidth={4} />
      {Array.from({ length: 181 }, (_, d) => {
        const len = d % 10 === 0 ? 22 : d % 5 === 0 ? 14 : 7;
        const a = P(d, R);
        const b = P(d, R - len);
        return <line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.tenDark} strokeWidth={d % 10 === 0 ? 2.5 : 1} />;
      })}
      {Array.from({ length: 19 }, (_, i) => {
        const d = i * 10;
        const o = P(d, R - 40);
        const n = P(d, R - 72);
        return (
          <g key={d} fontWeight={800} textAnchor="middle">
            <text x={o.x} y={o.y + 6} fontSize={17} fill={C.tenDark}>
              {d}
            </text>
            <text x={n.x} y={n.y + 6} fontSize={14} fill={C.soft}>
              {180 - d}
            </text>
          </g>
        );
      })}
      {arm(from)}
      {arm(from + angle)}
      <circle cx={cx} cy={cy} r={7} fill={C.ink} />
    </svg>
  );
}

export function GaugeView({ kind, ...g }: { kind: Instrument } & Gauge) {
  const cls = kind === "ruler" ? "v-ruler" : kind === "thermometer" ? "v-thermo" : "v-gauge";
  return (
    <div className={`visual ${cls}`}>
      {kind === "ruler" ? <RulerSVG {...g} /> : kind === "scale" ? <ScaleSVG {...g} /> : kind === "jug" ? <JugSVG {...g} /> : <ThermometerSVG {...g} />}
    </div>
  );
}
