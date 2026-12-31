// A right hand seen from above, with the numbers piano players give their fingers.

/** From the thumb: where each finger leaves the hand, how it leans, and its length. */
const FINGERS = [
  { x: 48, y: 128, lean: -48, long: 58 },
  { x: 72, y: 92, lean: -12, long: 70 },
  { x: 97, y: 86, lean: 0, long: 78 },
  { x: 122, y: 90, lean: 9, long: 70 },
  { x: 144, y: 102, lean: 22, long: 54 },
];
const WIDE = 23;

export function Hand({ fingers }: { fingers: number[] }) {
  return (
    <svg className="pn-hand" viewBox="0 0 200 200" role="img" aria-label={`a right hand, showing ${fingers.map((f) => `finger ${f}`).join(" and ")}`}>
      <path className="pn-palm" d="M58 92 Q100 74 150 100 Q160 140 140 178 Q104 196 74 178 Q50 150 42 128 Z" />
      {FINGERS.map(({ x, y, lean, long }, i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${lean})`} data-on={fingers.includes(i + 1) || undefined}>
          <rect x={-WIDE / 2} y={-long} width={WIDE} height={long + 24} rx={WIDE / 2} />
          <text y={18 - long} transform={`rotate(${-lean} 0 ${12 - long})`}>
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
