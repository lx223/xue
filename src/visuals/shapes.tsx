// Shared SVG primitives. Used by Remotion scenes AND interactive widgets, so the child manipulates what they watched.
import type { ThemeShape } from "../core/content/types";
import { C } from "./palette";

interface P {
  x: number;
  y: number;
  s: number;
  opacity?: number;
  scale?: number;
  rotate?: number;
}

const tf = ({ x, y, s, scale = 1, rotate = 0 }: P) =>
  `translate(${x} ${y}) rotate(${rotate} ${s / 2} ${s / 2}) translate(${(s * (1 - scale)) / 2} ${(s * (1 - scale)) / 2}) scale(${scale})`;

export function Cube(p: P & { color?: string; dark?: string }) {
  const { s, color = C.one, dark = C.oneDark } = p;
  return (
    <g transform={tf(p)} opacity={p.opacity ?? 1}>
      <rect width={s} height={s} rx={s * 0.18} fill={color} stroke={dark} strokeWidth={s * 0.06} />
      <rect x={s * 0.18} y={s * 0.16} width={s * 0.36} height={s * 0.14} rx={s * 0.07} fill="#fff" opacity={0.45} />
    </g>
  );
}

/** A ten: ten cubes joined in a vertical stick. */
export function TenStick(p: P) {
  const { s } = p;
  return (
    <g transform={tf({ ...p, s })} opacity={p.opacity ?? 1}>
      <rect width={s} height={s * 10} rx={s * 0.2} fill={C.ten} stroke={C.tenDark} strokeWidth={s * 0.07} />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={s * 0.08} x2={s * 0.92} y1={s * (i + 1)} y2={s * (i + 1)} stroke={C.tenDark} strokeWidth={s * 0.05} opacity={0.6} />
      ))}
      <rect x={s * 0.18} y={s * 0.2} width={s * 0.18} height={s * 9.4} rx={s * 0.09} fill="#fff" opacity={0.35} />
    </g>
  );
}

/** A hundred: a 10×10 flat. `s` is the size of one small cube, so the flat is 10s wide. */
export function HundredFlat(p: P) {
  const { s } = p;
  const w = s * 10;
  return (
    <g transform={tf({ ...p, s })} opacity={p.opacity ?? 1}>
      <rect width={w} height={w} rx={s * 0.3} fill={C.hundred} stroke={C.hundredDark} strokeWidth={s * 0.08} />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} stroke={C.hundredDark} strokeWidth={s * 0.05} opacity={0.55}>
          <line x1={s * (i + 1)} x2={s * (i + 1)} y1={s * 0.1} y2={w - s * 0.1} />
          <line y1={s * (i + 1)} y2={s * (i + 1)} x1={s * 0.1} x2={w - s * 0.1} />
        </g>
      ))}
    </g>
  );
}

/** A themed object (dino bone, football, star…) used in the concrete opening of an episode. */
export function ThemeItem(p: P & { shape: ThemeShape }) {
  const { s, shape } = p;
  const h = s / 2;
  let body: React.ReactNode;
  switch (shape) {
    case "bone":
      body = (
        <g fill="#fdf6e3" stroke="#a8976b" strokeWidth={s * 0.06}>
          <rect x={s * 0.2} y={s * 0.38} width={s * 0.6} height={s * 0.24} rx={s * 0.1} />
          <circle cx={s * 0.18} cy={s * 0.34} r={s * 0.14} />
          <circle cx={s * 0.18} cy={s * 0.66} r={s * 0.14} />
          <circle cx={s * 0.82} cy={s * 0.34} r={s * 0.14} />
          <circle cx={s * 0.82} cy={s * 0.66} r={s * 0.14} />
        </g>
      );
      break;
    case "ball":
      body = (
        <g>
          <circle cx={h} cy={h} r={h * 0.92} fill="#fff" stroke="#111" strokeWidth={s * 0.06} />
          <polygon
            points={[0, 72, 144, 216, 288].map((a) => `${h + Math.sin((a * Math.PI) / 180) * s * 0.18},${h - Math.cos((a * Math.PI) / 180) * s * 0.18}`).join(" ")}
            fill="#111"
          />
        </g>
      );
      break;
    case "star":
      body = (
        <polygon
          points={Array.from({ length: 10 }, (_, i) => {
            const r = i % 2 === 0 ? h * 0.95 : h * 0.42;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            return `${h + Math.cos(a) * r},${h + Math.sin(a) * r}`;
          }).join(" ")}
          fill="#fde047"
          stroke="#ca8a04"
          strokeWidth={s * 0.06}
          strokeLinejoin="round"
        />
      );
      break;
    case "gem":
      body = (
        <g stroke="#9d174d" strokeWidth={s * 0.06} strokeLinejoin="round">
          <polygon points={`${s * 0.2},${s * 0.35} ${s * 0.35},${s * 0.12} ${s * 0.65},${s * 0.12} ${s * 0.8},${s * 0.35} ${h},${s * 0.9}`} fill="#f472b6" />
          <polyline points={`${s * 0.2},${s * 0.35} ${s * 0.8},${s * 0.35}`} fill="none" />
        </g>
      );
      break;
    default:
      body = (
        <g>
          <circle cx={h} cy={h} r={h * 0.9} fill="#a78bfa" stroke="#6d28d9" strokeWidth={s * 0.06} />
          <circle cx={h * 0.7} cy={h * 0.65} r={h * 0.22} fill="#fff" opacity={0.6} />
        </g>
      );
  }
  return (
    <g transform={tf(p)} opacity={p.opacity ?? 1}>
      {body}
    </g>
  );
}
