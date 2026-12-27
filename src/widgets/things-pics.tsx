// Pictures of the things in the sorting games: an icon, or a drawing where no icon will do.
import { FLATS, outline, SOLIDS } from "../core/making/shapes";
import { THINGS } from "../core/making/things";
import { iconUrl } from "../visuals/more";
import { VisualView } from "../visuals/views";

const EDGE = "#334155";
const ROUND = "M8 62 Q12 22 50 16 Q92 22 92 60 Q70 84 8 62Z";
const JAGGED = "M8 66 L20 34 L38 40 L52 12 L74 30 L92 60 L70 82 L30 78Z";
const PAINT: Record<string, string> = { grey: "#94a3b8", brown: "#b08052", white: "#f8fafc" };
/** Dots, always the same ones. */
const DOTS = Array.from({ length: 34 }, (_, i) => ({ x: 16 + ((i * 37) % 70), y: 26 + ((i * 23) % 46) }));

function Rock({ paint, pattern, shape }: { paint: string; pattern: string; shape: string }) {
  const clip = `rock-${shape}`;
  const ink = paint === PAINT.white ? "#94a3b8" : "#1e293b";
  const path = shape === "jagged" ? JAGGED : ROUND;
  return (
    <>
      <clipPath id={clip}>
        <path d={path} />
      </clipPath>
      <path d={path} fill={paint} />
      <g clipPath={`url(#${clip})`}>
        {pattern === "stripy" && [18, 34, 50, 66].map((y) => <path key={y} d={`M0 ${y + 8} Q50 ${y - 8} 100 ${y + 6}`} fill="none" stroke={ink} strokeWidth="6" />)}
        {pattern === "spotty" && [30, 52, 74, 40, 64, 24, 84].map((x, i) => <circle key={x} cx={x} cy={[36, 28, 40, 56, 62, 60, 60][i]} r="5.5" fill={ink} />)}
      </g>
      <path d={path} fill="none" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
    </>
  );
}

const DRAWN: Record<string, React.ReactNode> = {
  granite: (
    <>
      <path d={JAGGED} fill="#e7d3cf" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      {DOTS.slice(0, 26).map((d, i) => (
        <path key={i} d={`M${d.x} ${d.y + 6} l5 -6 l5 4 l-3 6Z`} fill={["#475569", "#fca5a5", "#ffffff"][i % 3]} clipPath="url(#granite)" />
      ))}
      <clipPath id="granite">
        <path d={JAGGED} />
      </clipPath>
    </>
  ),
  sandstone: (
    <>
      <path d={ROUND} fill="#e3b077" stroke={EDGE} strokeWidth="3" />
      <path d="M12 52 Q50 34 90 48 M20 38 Q50 22 82 34 M22 65 Q55 50 88 62" fill="none" stroke="#b7793f" strokeWidth="3" />
      {DOTS.map((d, i) => (
        <circle key={i} cx={d.x + 4} cy={d.y + 2} r="1.3" fill="#8a5a2b" />
      ))}
    </>
  ),
  slate: (
    <>
      {[62, 50, 38, 26].map((y, i) => (
        <path key={y} d={`M${8 + i * 4} ${y + 12} L${26 + i * 3} ${y - 2} L${94 - i * 3} ${y + 2} L${78 - i * 2} ${y + 17}Z`} fill={i % 2 ? "#64748b" : "#526176"} stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
      ))}
    </>
  ),
  chalk: <path d={JAGGED} fill="#ffffff" stroke="#94a3b8" strokeWidth="3" strokeLinejoin="round" />,
  marble: (
    <>
      <path d={ROUND} fill="#f8fafc" stroke={EDGE} strokeWidth="3" />
      <path d="M16 44 Q34 40 42 54 T72 48 T88 58 M40 20 Q46 34 62 32 T84 36" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  basalt: (
    <>
      <path d={JAGGED} fill="#374151" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
      {DOTS.slice(0, 10).map((d, i) => (
        <circle key={i} cx={d.x + 4} cy={d.y + 6} r="1.6" fill="#0f172a" />
      ))}
    </>
  ),
  fern: (
    <>
      <path d="M50 94 Q46 50 62 8" fill="none" stroke="#166534" strokeWidth="4" strokeLinecap="round" />
      {[84, 72, 60, 48, 36, 24].map((y, i) => {
        const x = 49 + i * 2;
        const w = 38 - i * 5;
        return <path key={y} d={`M${x} ${y} q${-w / 2} -16 ${-w} -8 q${w / 2} 12 ${w} 8 q${w / 2} -18 ${w} -12 q${-w / 2} 14 ${-w} 12Z`} fill="#22a04b" stroke="#166534" strokeWidth="1.5" />;
      })}
    </>
  ),
  moss: (
    <>
      <path d="M4 88 Q8 60 28 64 Q40 46 58 60 Q80 50 96 88Z" fill="#65a30d" stroke="#3f6212" strokeWidth="3" />
      {[18, 30, 42, 54, 66, 78].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 70 V${38 - (i % 2) * 8}`} stroke="#3f6212" strokeWidth="2.5" />
          <ellipse cx={x} cy={34 - (i % 2) * 8} rx="3.5" ry="6" fill="#b45309" />
        </g>
      ))}
    </>
  ),
  "holly-bush": (
    <>
      <path d="M8 88 Q2 60 20 52 Q22 26 48 26 Q76 20 82 50 Q100 60 92 88Z" fill="#15803d" stroke="#14532d" strokeWidth="3" />
      {DOTS.slice(0, 9).map((d, i) => (
        <circle key={i} cx={d.x + 4} cy={d.y + 14} r="4" fill="#dc2626" />
      ))}
    </>
  ),
  "apple-tree": (
    <>
      <path d="M44 60 H56 L60 94 H40Z" fill="#92400e" />
      <circle cx="50" cy="38" r="32" fill="#4ade80" stroke="#166534" strokeWidth="3" />
      {[34, 52, 66, 44, 62].map((x, i) => (
        <circle key={x} cx={x} cy={[32, 22, 40, 50, 56][i]} r="5" fill="#dc2626" />
      ))}
    </>
  ),
  flour: (
    <>
      <path d="M26 22 Q50 34 74 22 L72 34 Q90 62 80 92 H20 Q10 62 28 34Z" fill="#f5ead2" stroke="#92764a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M50 84 V54 M50 62 q-12 -2 -12 -12 q12 0 12 12 q0 -12 12 -12 q0 10 -12 12 M50 76 q-12 -2 -12 -12 q12 0 12 12 q0 -12 12 -12 q0 10 -12 12" fill="#d9a55b" stroke="#92764a" strokeWidth="2" />
    </>
  ),
  grass: (
    <>
      {[10, 24, 38, 52, 66, 80].map((x, i) => (
        <path key={x} d={`M${x} 92 Q${x + 2} ${40 + (i % 3) * 10} ${x + (i % 2 ? 18 : -6)} ${16 + (i % 3) * 12} Q${x + 12} ${50 + (i % 3) * 8} ${x + 13} 92Z`} fill={i % 2 ? "#22c55e" : "#16a34a"} stroke="#166534" strokeWidth="2" />
      ))}
    </>
  ),
  pondweed: (
    <>
      {[30, 52, 74].map((x, i) => (
        <g key={x} fill="#15803d" stroke="#14532d" strokeWidth="1.5">
          <path d={`M${x} 94 Q${x - 8} 60 ${x} ${20 + i * 6}`} fill="none" strokeWidth="4" />
          {[84, 68, 52, 36].map((y) => (
            <path key={y} d={`M${x - 4} ${y} q-14 -2 -16 -12 q14 0 16 12 q2 -12 16 -12 q-2 12 -16 12`} />
          ))}
        </g>
      ))}
    </>
  ),
  woodlouse: (
    <>
      <path d="M22 66 l-4 12 M34 68 l-3 13 M46 69 l-1 13 M58 69 l1 13 M70 67 l3 12 M80 63 l6 10" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
      <path d="M12 66 Q14 34 50 32 Q86 32 90 62 Q50 74 12 66Z" fill="#94a3b8" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M26 42 Q22 54 26 68 M38 35 Q34 52 38 70 M50 32 Q48 52 50 71 M62 33 Q62 52 62 70 M74 38 Q76 52 74 68" fill="none" stroke={EDGE} strokeWidth="2.5" />
      <path d="M14 58 Q4 50 6 40 M16 54 Q12 44 16 36" fill="none" stroke={EDGE} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="19" cy="57" r="2.5" fill="#0f172a" />
    </>
  ),
  dragonfly: (
    <>
      {[[-1, 24], [1, 24], [-1, 48], [1, 48]].map(([side, y]) => (
        <ellipse key={`${side} ${y}`} cx={50 + side * 25} cy={y} rx="22" ry="8" fill="#bae6fd" stroke="#0369a1" strokeWidth="2.5" transform={`rotate(${side * (y > 30 ? 14 : -12)} 50 36)`} />
      ))}
      <path d="M50 30 V94" stroke="#0d9488" strokeWidth="8" strokeLinecap="round" />
      <path d="M46 56 h8 M46 68 h8 M46 80 h8" stroke="#134e4a" strokeWidth="2" />
      <ellipse cx="50" cy="34" rx="8" ry="13" fill="#0f766e" />
      <circle cx="44" cy="16" r="7" fill="#dc2626" />
      <circle cx="56" cy="16" r="7" fill="#dc2626" />
    </>
  ),
  seaweed: (
    <>
      {[22, 48, 74].map((x, i) => (
        <path key={x} d={`M${x} 94 q-14 -16 0 -30 t0 -${26 + i * 4} q4 -8 8 0 q10 16 0 ${28 + i * 4} t4 28Z`} fill="#7c8a1c" stroke="#4d5a0f" strokeWidth="2.5" strokeLinejoin="round" />
      ))}
    </>
  ),
  tadpole: (
    <>
      <path d="M46 52 Q70 40 76 56 T96 48 Q90 70 76 66 T46 62Z" fill="#475569" stroke="#1e293b" strokeWidth="2.5" />
      <ellipse cx="34" cy="56" rx="26" ry="20" fill="#475569" stroke="#1e293b" strokeWidth="2.5" />
      <circle cx="24" cy="50" r="5" fill="#fff" />
      <circle cx="23" cy="50" r="2.4" fill="#0f172a" />
    </>
  ),
  "party-hat": (
    <>
      <path d="M50 14 L84 84 Q50 98 16 84Z" fill="#f9a8d4" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 36 L63 41 M30 58 L74 64 M22 74 L82 81" stroke="#a21caf" strokeWidth="5" />
      <circle cx="50" cy="13" r="8" fill="#facc15" stroke={EDGE} strokeWidth="2.5" />
    </>
  ),
  "traffic-cone": (
    <>
      <path d="M50 8 L82 82 Q50 96 18 82Z" fill="#f97316" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M39 33 Q50 38 61 33 L66 45 Q50 52 34 45Z M29 57 Q50 66 71 57 L76 69 Q50 79 24 69Z" fill="#fff" />
    </>
  ),
  tent: (
    <>
      <path d="M30 22 L70 10 L96 64 L56 84Z" fill="#22c55e" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M30 22 L56 84 H4Z" fill="#86efac" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M30 42 L42 84 H20Z" fill="#14532d" />
    </>
  ),
  "chocolate-box": (
    <>
      <path d="M22 40 L72 18 L96 56 L44 84Z" fill="#facc15" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M22 40 L44 84 H2Z" fill="#fef08a" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M42 50 L78 33 M48 62 L84 44" stroke="#b91c1c" strokeWidth="6" />
    </>
  ),
  "stone-pyramid": (
    <>
      <path d="M50 14 L96 78 L58 90Z" fill="#d9a441" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M50 14 L58 90 L4 74Z" fill="#fcd34d" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M36 36 L52 38 M24 52 L54 57 M14 66 L56 74" stroke="#a16207" strokeWidth="2.5" />
    </>
  ),
  "shopping-bag": <path d="M18 34 H82 L88 92 H12Z M34 34 Q36 8 50 8 Q64 8 66 34" fill="#bae6fd" stroke="#0369a1" strokeWidth="4" />,
};

function FlatPic({ id }: { id: string }) {
  const flat = FLATS[id];
  return (
    <>
      <path d={outline(flat)} fill={flat.open === undefined ? flat.fill : "none"} stroke={flat.open === undefined ? "#1f2937" : "#b45309"} strokeWidth={flat.open === undefined ? 4 : 7} strokeLinejoin="round" strokeLinecap="round" />
      {flat.paint?.map(({ d, fill = "none", stroke }) => (
        <path key={d} d={d} fill={fill} stroke={stroke} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      ))}
    </>
  );
}

export function ThingPic({ id }: { id: string }) {
  const { icon, facts } = THINGS[id];
  if (icon) return <img src={iconUrl(icon)} alt="" draggable={false} />;
  if (SOLIDS[id]) return <VisualView visual={{ kind: "shape", shape: SOLIDS[id].looks }} />;
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      {DRAWN[id] ??
        (FLATS[id] ? (
          <FlatPic id={id} />
        ) : facts.pattern ? (
          <Rock paint={PAINT[facts.colour]} pattern={facts.pattern} shape={facts.shape} />
        ) : (
          <>
            <path d="M8 24 H40 L48 34 H92 V86 H8Z" fill="#fde68a" stroke="#a16207" strokeWidth="4" strokeLinejoin="round" />
            <text x="50" y="76" textAnchor="middle" fontSize="42" fontWeight="800" fill="#713f12">
              ?
            </text>
          </>
        ))}
    </svg>
  );
}
