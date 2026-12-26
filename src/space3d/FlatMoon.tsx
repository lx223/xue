// The Sun, Earth and Moon seen from above, for a browser that can't draw 3D, and while the 3D downloads.
import { litPath } from "../core/space/phases";

const ORBIT = 62;

export function FlatMoon({ angle, label }: { angle: number; label: string }) {
  const a = (angle * Math.PI) / 180;
  const [x, y] = [-Math.cos(a) * ORBIT, Math.sin(a) * ORBIT];
  return (
    <svg className="moon-picture" viewBox="-160 -90 260 180" role="img" aria-label={label}>
      <circle cx="-150" r="42" fill="#ffc42e" />
      <circle r={ORBIT} fill="none" stroke="#a9b4ff" strokeWidth="1.2" />
      <circle r="20" fill="#1f86d6" />
      <path d="M0 -20A20 20 0 0 1 0 20Z" fill="#0b1f4d" />
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        <circle r="9" fill="#3d3866" />
        <path d="M0 -9A9 9 0 0 0 0 9Z" fill="#fff3cf" />
      </g>
      <g fill="#fff" fontSize="9" fontWeight="800" textAnchor="middle">
        <text y="32">Earth</text>
        <text x={x} y={y + 19}>
          Moon
        </text>
      </g>
    </svg>
  );
}

/** The Moon as it looks from the UK. */
export function MoonDisc({ angle }: { angle: number }) {
  return (
    <svg viewBox="-1.25 -1.25 2.5 2.5" aria-hidden="true">
      <circle r="1" fill="#3d3866" />
      <path d={litPath(angle)} fill="#fff3cf" />
    </svg>
  );
}
