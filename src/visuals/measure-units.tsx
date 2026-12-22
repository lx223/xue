// Measuring with non-standard units (round 9, KS1): an object (pencil, ribbon, snake, stick, plant) measured by a
// row — or for height a tower — of units (cubes, paperclips, hands, straws). Used by the `unit_measure` visual
// (measure-read: "how many cubes long?") and by place-objects zones that line up with a drawn object.
import { unitWords, type LengthObject, type MeasureUnit, type UnitMeasureProps } from "../core/content/measure-units";
import { C } from "./palette";

/** One unit drawn in a w × h box at (x, y), lying along the measure (or standing, for a tower). */
export function UnitShape({ unit, x, y, w, h, vertical = false }: { unit: MeasureUnit; x: number; y: number; w: number; h: number; vertical?: boolean }) {
  const t = vertical ? `translate(${x} ${y + h}) rotate(-90)` : `translate(${x} ${y})`;
  const L = vertical ? h : w; // along the measure
  const T = vertical ? w : h; // across
  let body: React.ReactNode;
  if (unit === "cube")
    body = (
      <g>
        <rect x={1.5} y={1.5} width={L - 3} height={T - 3} rx={3} fill={C.ten} stroke={C.tenDark} strokeWidth={3} />
        <rect x={L * 0.3} y={T * 0.3} width={L * 0.4} height={T * 0.4} rx={2} fill="none" stroke={C.tenDark} strokeWidth={2} opacity={0.6} />
      </g>
    );
  else if (unit === "paperclip")
    body = (
      <path
        d={`M ${L * 0.92} ${T * 0.62} L ${L * 0.92} ${T * 0.3} A ${T * 0.18} ${T * 0.18} 0 0 0 ${L * 0.56} ${T * 0.3} L ${L * 0.08} ${T * 0.3} A ${T * 0.22} ${T * 0.22} 0 0 0 ${L * 0.08} ${T * 0.74} L ${L * 0.8} ${T * 0.74} A ${T * 0.12} ${T * 0.12} 0 0 0 ${L * 0.8} ${T * 0.5} L ${L * 0.2} ${T * 0.5}`}
        fill="none"
        stroke="#64748b"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
    );
  else if (unit === "hand")
    body = (
      <g fill="#f8c9a0" stroke="#b7794b" strokeWidth={2.5} strokeLinejoin="round">
        <rect x={L * 0.02} y={T * 0.2} width={L * 0.55} height={T * 0.6} rx={T * 0.15} />
        {[0.2, 0.36, 0.52, 0.68].map((f, i) => (
          <rect key={i} x={L * 0.5} y={T * (f - 0.06)} width={L * (i === 0 || i === 3 ? 0.4 : 0.47)} height={T * 0.12} rx={T * 0.06} />
        ))}
        <rect x={L * 0.2} y={T * 0.02} width={L * 0.32} height={T * 0.14} rx={T * 0.07} transform={`rotate(-20 ${L * 0.3} ${T * 0.1})`} />
      </g>
    );
  else
    body = (
      <g>
        <rect x={1} y={T * 0.35} width={L - 2} height={T * 0.3} rx={T * 0.15} fill="#fde68a" stroke="#d97706" strokeWidth={2.5} />
        <line x1={L * 0.15} x2={L * 0.15} y1={T * 0.35} y2={T * 0.65} stroke="#d97706" strokeWidth={2} />
      </g>
    );
  return <g transform={t}>{body}</g>;
}

/** An object `len` long (in px) at (x, y), height h; vertical objects stand on y + h. */
export function LengthObjectSVG({ object, x, y, len, h }: { object: LengthObject; x: number; y: number; len: number; h: number }) {
  if (object === "plant") {
    // stands up: stem from the ground at y + h up `len`, leaves and a flower
    const base = y + h;
    return (
      <g>
        <rect x={x + h * 0.4} y={base - len} width={h * 0.2} height={len} fill="#16a34a" />
        <ellipse cx={x + h * 0.25} cy={base - len * 0.45} rx={h * 0.25} ry={h * 0.1} fill="#22c55e" />
        <ellipse cx={x + h * 0.75} cy={base - len * 0.65} rx={h * 0.25} ry={h * 0.1} fill="#22c55e" />
        <circle cx={x + h * 0.5} cy={base - len} r={h * 0.28} fill="#f472b6" stroke="#be185d" strokeWidth={3} />
        <circle cx={x + h * 0.5} cy={base - len} r={h * 0.1} fill="#fde047" />
      </g>
    );
  }
  if (object === "pencil")
    return (
      <g strokeLinejoin="round">
        <rect x={x} y={y} width={len - h * 0.9} height={h} fill="#facc15" stroke="#a16207" strokeWidth={3} />
        <rect x={x} y={y} width={h * 0.5} height={h} fill="#f472b6" stroke="#a16207" strokeWidth={3} />
        <path d={`M ${x + len - h * 0.9} ${y} L ${x + len} ${y + h / 2} L ${x + len - h * 0.9} ${y + h} Z`} fill="#fde68a" stroke="#a16207" strokeWidth={3} />
        <path d={`M ${x + len - h * 0.3} ${y + h * 0.33} L ${x + len} ${y + h / 2} L ${x + len - h * 0.3} ${y + h * 0.67} Z`} fill="#374151" />
      </g>
    );
  if (object === "ribbon")
    return <path d={`M ${x} ${y} L ${x + len} ${y} L ${x + len - h * 0.3} ${y + h / 2} L ${x + len} ${y + h} L ${x} ${y + h} L ${x + h * 0.3} ${y + h / 2} Z`} fill="#60a5fa" stroke="#1d4ed8" strokeWidth={3} strokeLinejoin="round" />;
  if (object === "snake") {
    const n = Math.max(2, Math.round(len / (h * 2)));
    const pts = Array.from({ length: n + 1 }, (_, i) => `${x + (i * (len - h)) / n} ${y + h / 2 + (i % 2 ? -h * 0.18 : h * 0.18)}`);
    return (
      <g>
        <polyline points={pts.join(" ")} fill="none" stroke="#16a34a" strokeWidth={h * 0.55} strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={x + len - h * 0.55} cy={y + h / 2} rx={h * 0.55} ry={h * 0.4} fill="#16a34a" />
        <circle cx={x + len - h * 0.4} cy={y + h * 0.38} r={h * 0.08} fill="#111827" />
      </g>
    );
  }
  return <rect x={x} y={y + h * 0.2} width={len} height={h * 0.6} rx={h * 0.3} fill="#a16207" stroke="#713f12" strokeWidth={3} />;
}

const U = 60; // px per unit

/** The object with units along it: under it for lengths, a tower beside it for the plant (height). */
export function UnitMeasureSVG({ object, length, unit, units, gaps = false, offset = 0 }: UnitMeasureProps) {
  const n = units ?? Math.ceil(length);
  const step = gaps ? U * 1.3 : U;
  const vertical = object === "plant";
  const say = `${object} measured with ${n} ${unitWords[unit][n === 1 ? 0 : 1]}`;
  if (vertical) {
    const H = Math.max(length, n * (gaps ? 1.3 : 1) + offset) * U + 120;
    const ground = H - 20;
    return (
      <svg viewBox={`0 0 300 ${H}`} width="100%" height="100%" role="img" aria-label={say}>
        <line x1={10} x2={290} y1={ground} y2={ground} stroke={C.ink} strokeWidth={4} />
        <LengthObjectSVG object="plant" x={40} y={ground - 60} len={length * U} h={60} />
        {Array.from({ length: n }, (_, i) => (
          <UnitShape key={i} unit={unit} x={170} y={ground - offset * U - (i * step + U)} w={U * 0.9} h={U} vertical />
        ))}
      </svg>
    );
  }
  const W = Math.max(length, n * (gaps ? 1.3 : 1) + offset) * U + 60;
  return (
    <svg viewBox={`0 0 ${W} 170`} width="100%" height="100%" role="img" aria-label={say}>
      <LengthObjectSVG object={object} x={30} y={20} len={length * U} h={54} />
      <line x1={30} x2={30} y1={10} y2={160} stroke={C.line} strokeWidth={2} strokeDasharray="6 6" />
      {Array.from({ length: n }, (_, i) => (
        <UnitShape key={i} unit={unit} x={30 + offset * U + i * step} y={92} w={U} h={unit === "cube" ? U : U * 0.9} />
      ))}
    </svg>
  );
}

export const UNIT_PX = U;
