// The pictures behind the storylines, one for each year's story. They are 500 by 300, and leave room for what the child wins.
// `lit` is how the place looks once the story has ended.
import type { ReactNode } from "react";
import type { IconName } from "../../core/content/icon-names";
import type { SceneName } from "../../core/journeys/types";
import { iconUrl } from "../../visuals/more";

type Scene = (props: { lit: boolean }) => ReactNode;

const Pic = ({ icon, x, y, size, className }: { icon: IconName; x: number; y: number; size: number; className?: string }) => (
  <image className={className} href={iconUrl(icon)} x={x - size / 2} y={y - size / 2} width={size} height={size} />
);

/** A sky or a wall: from one colour at the top to another at the bottom. */
const Back = ({ id, from, to }: { id: string; from: string; to: string }) => (
  <>
    <defs>
      <linearGradient id={`st-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={from} />
        <stop offset="1" stopColor={to} />
      </linearGradient>
    </defs>
    <rect width="500" height="300" fill={`url(#st-${id})`} />
  </>
);

/** A soft light around a point. */
const Glow = ({ id, x, y, r, colour }: { id: string; x: number; y: number; r: number; colour: string }) => (
  <>
    <defs>
      <radialGradient id={`st-${id}`}>
        <stop offset="0" stopColor={colour} stopOpacity="0.9" />
        <stop offset="1" stopColor={colour} stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle className="st-glow" cx={x} cy={y} r={r} fill={`url(#st-${id})`} />
  </>
);

const STARS = [[24, 22], [66, 58], [104, 26], [150, 50], [196, 18], [238, 44], [286, 24], [322, 60], [366, 20], [402, 52], [446, 28], [478, 66]];
const Stars = () => STARS.map(([x, y], i) => <circle key={x} className="st-star" style={{ animationDelay: `${(i % 5) * 0.6}s` }} cx={x} cy={y} r={i % 3 ? 1.6 : 2.6} fill="#fffbeb" />);

const Camp: Scene = ({ lit }) => (
  <>
    {lit ? <Back id="camp-night" from="#1e1b4b" to="#7c3aed" /> : <Back id="camp-day" from="#7dd3fc" to="#fef3c7" />}
    {lit ? (
      <Stars />
    ) : (
      <>
        <circle cx="430" cy="58" r="27" fill="#fde047" />
        <g className="st-drift" fill="#fff">
          <ellipse cx="236" cy="46" rx="34" ry="12" />
          <ellipse cx="256" cy="36" rx="22" ry="14" />
        </g>
      </>
    )}
    <path d="M0 176 Q90 96 190 158 T380 134 T500 160 V300 H0 Z" fill={lit ? "#14532d" : "#86efac"} />
    <path d="M0 214 Q130 158 270 204 T500 190 V300 H0 Z" fill={lit ? "#166534" : "#4ade80"} />
    <path d="M96 300 Q150 250 226 232 Q306 214 330 200 L352 204 Q330 226 254 246 Q198 262 176 300 Z" fill={lit ? "#a16207" : "#fde68a"} />
    <rect x="74" y="136" width="18" height="70" rx="5" fill="#92400e" />
    <g fill={lit ? "#15803d" : "#22c55e"}>
      <circle cx="54" cy="114" r="34" />
      <circle cx="112" cy="112" r="34" />
      <circle cx="84" cy="80" r="38" />
    </g>
    {[[210, 262], [390, 262], [470, 214], [22, 222]].map(([x, y]) => (
      <g key={x} fill="#fff">
        <circle cx={x - 4} cy={y} r="4" />
        <circle cx={x + 4} cy={y} r="4" />
        <circle cx={x} cy={y - 5} r="4" />
        <circle cx={x} cy={y} r="3" fill="#facc15" />
      </g>
    ))}
    {lit && (
      <>
        <Glow id="camp-fire" x={278} y={246} r={86} colour="#fbbf24" />
        <Pic icon="fire" x={278} y={240} size={46} className="st-flicker" />
        <path d="M252 264 L304 272 M304 264 L252 272" stroke="#78350f" strokeWidth="8" strokeLinecap="round" />
      </>
    )}
  </>
);

const Island: Scene = ({ lit }) => (
  <>
    <Back id="island-sky" from="#38bdf8" to="#e0f2fe" />
    {lit &&
      ["#f87171", "#fb923c", "#fde047", "#4ade80", "#60a5fa", "#a78bfa"].map((c, i) => (
        <path key={c} d={`M${30 + i * 9} 190 A${220 - i * 9} ${170 - i * 9} 0 0 1 ${470 - i * 9} 190`} fill="none" stroke={c} strokeWidth="9" opacity="0.75" />
      ))}
    <circle cx="56" cy="50" r="26" fill="#fde047" />
    <rect y="150" width="500" height="150" fill="#0ea5e9" />
    {[164, 182, 204].map((y, i) => (
      <path key={y} className="st-wave" style={{ animationDelay: `${i * -1.3}s` }} d={`M-40 ${y} ${"q10 -8 20 0 t20 0 ".repeat(15)}`} fill="none" stroke="#bae6fd" strokeWidth="3" opacity="0.8" />
    ))}
    <path d="M350 214 Q366 96 414 98 Q470 100 500 190 V230 H350 Z" fill="#a8a29e" />
    <path d="M350 214 Q366 96 414 98 Q398 130 396 214 Z" fill="#d6d3d1" />
    <path d="M374 206 V174 A26 28 0 0 1 426 174 V206 Z" fill="#292524" />
    <path d="M72 300 Q120 214 262 206 T500 196 V300 Z" fill="#fde68a" />
    <path d="M72 300 Q120 226 262 218 T500 208 V300 Z" fill="#fcd34d" opacity="0.55" />
    <path d="M250 232 Q262 176 244 128" fill="none" stroke="#a16207" strokeWidth="13" strokeLinecap="round" />
    <g fill="#16a34a">
      {[-160, -120, -60, -20, 30].map((turn) => (
        <path key={turn} transform={`translate(244 126) rotate(${turn})`} d="M0 0 Q34 -26 74 -2 Q38 -8 0 0 Z" />
      ))}
    </g>
    <circle cx="240" cy="134" r="7" fill="#78350f" />
    <circle cx="254" cy="136" r="7" fill="#92400e" />
    {lit && (
      <>
        <Glow id="island-gold" x={310} y={236} r={78} colour="#fef08a" />
        <path d="M276 224 Q276 196 310 196 Q344 196 344 224 Z" fill="#92400e" stroke="#451a03" strokeWidth="4" />
        <ellipse cx="310" cy="232" rx="32" ry="11" fill="#facc15" />
        <rect x="274" y="236" width="72" height="34" rx="5" fill="#b45309" stroke="#451a03" strokeWidth="4" />
        <rect x="302" y="232" width="16" height="16" rx="3" fill="#fde047" stroke="#451a03" strokeWidth="3" />
      </>
    )}
  </>
);

const Snow: Scene = ({ lit }) => (
  <>
    {lit ? <Back id="snow-night" from="#0f172a" to="#0e7490" /> : <Back id="snow-day" from="#93c5fd" to="#f0f9ff" />}
    {lit && (
      <>
        <Stars />
        <path className="st-aurora" d="M0 92 Q120 20 250 78 T500 50 V112 Q380 92 250 128 T0 142 Z" fill="#34d399" opacity="0.5" />
        <path className="st-aurora" style={{ animationDelay: "-2s" }} d="M0 62 Q140 104 270 48 T500 84 V122 Q360 82 250 100 T0 106 Z" fill="#a78bfa" opacity="0.42" />
      </>
    )}
    <path d="M0 160 L62 92 L108 140 L160 80 L236 160 Z" fill={lit ? "#94a3b8" : "#e2e8f0"} />
    <path d="M62 92 L82 113 L62 118 L42 114 Z M160 80 L188 109 L162 116 L137 107 Z" fill="#fff" />
    <rect y="156" width="500" height="80" fill={lit ? "#155e75" : "#38bdf8"} />
    {[172, 194].map((y, i) => (
      <path key={y} className="st-wave" style={{ animationDelay: `${i * -1.3}s` }} d={`M-40 ${y} ${"q10 -7 20 0 t20 0 ".repeat(15)}`} fill="none" stroke="#e0f2fe" strokeWidth="3" opacity="0.7" />
    ))}
    <path d="M304 168 L318 132 L404 132 L500 126 V240 H296 Z" fill={lit ? "#cbd5e1" : "#dbeafe"} />
    <path d="M314 142 V84 L352 60 L390 84 V142 Z" fill="#b45309" />
    <path d="M304 90 L352 56 L400 90 L392 98 L352 70 L312 98 Z" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
    <rect x="368" y="104" width="16" height="38" rx="3" fill="#78350f" />
    <path d="M0 236 Q120 196 260 222 T500 196 V300 H0 Z" fill={lit ? "#e2e8f0" : "#fff"} />
    <path d="M0 262 Q160 232 300 250 T500 236 V300 H0 Z" fill={lit ? "#cbd5e1" : "#e0f2fe"} />
    {!lit && STARS.map(([x, y], i) => <circle key={x} className="st-snowflake" style={{ animationDelay: `${i * -0.9}s` }} cx={x} cy={y} r={i % 2 ? 3 : 4} fill="#fff" />)}
    {lit && (
      <>
        <Pic icon="penguin" x={432} y={156} size={40} />
        <Pic icon="penguin" x={470} y={166} size={48} />
        <Pic icon="penguin" x={250} y={236} size={36} />
        <Pic icon="red-heart" x={106} y={208} size={24} className="st-flicker" />
      </>
    )}
  </>
);

const Museum: Scene = ({ lit }) => (
  <>
    {lit ? <Back id="museum-on" from="#0f766e" to="#5eead4" /> : <Back id="museum-off" from="#0f172a" to="#334155" />}
    {[70, 404].map((x) => (
      <g key={x}>
        <path d={`M${x - 34} 134 V62 A34 34 0 0 1 ${x + 34} 62 V134 Z`} fill={lit ? "#7dd3fc" : "#1e3a8a"} stroke={lit ? "#b45309" : "#475569"} strokeWidth="6" />
        <path d={`M${x} 30 V134 M${x - 34} 84 H${x + 34}`} stroke={lit ? "#b45309" : "#475569"} strokeWidth="5" />
      </g>
    ))}
    {!lit && <circle cx="58" cy="60" r="13" fill="#fef9c3" />}
    {!lit && <path d="M148 206 V96 Q146 62 164 40 Q172 58 186 62 Q204 58 214 38 Q230 64 226 98 V206 Z" fill="#020617" opacity="0.55" />}
    <path d="M0 206 H500 V300 H0 Z" fill={lit ? "#d97706" : "#1f2937"} />
    <path d="M0 206 H500" stroke={lit ? "#92400e" : "#0f172a"} strokeWidth="5" />
    {[60, 180, 320, 440].map((x) => (
      <path key={x} d={`M${x} 206 L${x + (x - 250) * 0.5} 300`} stroke={lit ? "#b45309" : "#111827"} strokeWidth="2.5" />
    ))}
    <image className="st-fossil" href={iconUrl("t-rex")} x="172" y="50" width="160" height="160" />
    <path d="M160 200 H344 L334 228 H170 Z" fill={lit ? "#78350f" : "#475569"} />
    <rect x="210" y="206" width="84" height="16" rx="3" fill={lit ? "#fde68a" : "#94a3b8"} />
    {lit ? (
      <>
        <Pic icon="bone" x={300} y={186} size={34} />
        <Pic icon="dog" x={128} y={196} size={66} className="st-flicker" />
      </>
    ) : (
      <g>
        <circle cx="300" cy="186" r="15" fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="6 5" />
        <text x="300" y="194" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fde047">
          ?
        </text>
      </g>
    )}
  </>
);

const Studio: Scene = ({ lit }) => (
  <>
    <Back id="studio-wall" from="#312e81" to="#4338ca" />
    {[0, 1, 2, 3, 4, 5, 6].flatMap((i) =>
      [0, 1].map((j) => <path key={`${i}-${j}`} d={`M${i * 74 - 10} ${14 + j * 74} h62 v62 h-62 Z M${i * 74 - 10} ${14 + j * 74} l31 31 l31 -31 M${i * 74 - 10} ${76 + j * 74} l31 -31 l31 31`} fill="#3730a3" stroke="#4f46e5" strokeWidth="2.5" />),
    )}
    <rect x="138" y="62" width="224" height="98" rx="10" fill="#0f172a" stroke="#a5b4fc" strokeWidth="6" />
    <g fill={lit ? "#facc15" : "#334155"}>
      {[156, 190, 226, 260, 296, 328].map((x, i) => (
        <path key={x} d={`M${x} 157 V${100 + ((i * 29) % 42)} h22 V157 Z`} />
      ))}
    </g>
    {lit && <Glow id="studio-sign" x={250} y={33} r={150} colour="#ef4444" />}
    <rect x="184" y="14" width="132" height="38" rx="9" fill={lit ? "#dc2626" : "#1f2937"} stroke="#111827" strokeWidth="4" />
    <text x="250" y="41" textAnchor="middle" fontSize="23" fontWeight="900" letterSpacing="2" fill={lit ? "#fff" : "#6b7280"}>
      ON AIR
    </text>
    <rect x="408" y="158" width="74" height="10" rx="4" fill="#a16207" />
    {lit &&
      [34, 54, 74].map((r, i) => <circle key={r} className="st-ring" style={{ animationDelay: `${i * 0.4}s` }} cx="250" cy="180" r={r} fill="none" stroke="#fde047" strokeWidth="4" />)}
    <path d="M0 214 H500 V300 H0 Z" fill="#b45309" />
    <path d="M0 214 H500 V226 H0 Z" fill="#f59e0b" />
    <path d="M250 214 V196" stroke="#111827" strokeWidth="8" />
  </>
);

const Mars: Scene = ({ lit }) => (
  <>
    <Back id="mars-sky" from="#1e1033" to="#f9a88b" />
    <Stars />
    <circle cx="452" cy="54" r="13" fill="#fff7ed" />
    <circle cx="452" cy="54" r="22" fill="#fff7ed" opacity="0.3" />
    <path d="M0 206 L70 136 L118 172 L196 118 L280 190 L360 142 L430 186 L500 150 V300 H0 Z" fill="#c2410c" />
    <path d="M0 226 Q120 186 250 212 T500 202 V300 H0 Z" fill="#ea580c" />
    <path d="M0 262 Q150 236 300 256 T500 246 V300 H0 Z" fill="#dc5a1a" />
    {[[120, 276, 26], [238, 246, 16], [420, 280, 30]].map(([x, y, r]) => (
      <g key={x}>
        <ellipse cx={x} cy={y} rx={r} ry={r * 0.32} fill="#9a3412" />
        <ellipse cx={x} cy={y + 3} rx={r * 0.82} ry={r * 0.22} fill="#7c2d12" />
      </g>
    ))}
    <path d="M394 218 A46 46 0 0 1 486 218 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="4" />
    <path d="M440 172 V218 M400 196 H480" stroke="#94a3b8" strokeWidth="3" />
    <path d="M428 218 V202 A12 12 0 0 1 452 202 V218 Z" fill={lit ? "#fde047" : "#475569"} />
    {lit && (
      <>
        <Glow id="mars-base" x={440} y={200} r={78} colour="#fef08a" />
        <path d="M262 236 V172" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" />
        <path className="st-flag" d="M264 172 q18 -9 34 0 t34 0 v28 q-17 9 -34 0 t-34 0 Z" fill="#14b8a6" />
        <Pic icon="astronaut" x={234} y={222} size={54} />
        <Pic icon="glowing-star" x={301} y={186} size={18} />
      </>
    )}
  </>
);

const Harbour: Scene = ({ lit }) => (
  <>
    <Back id="harbour-sky" from="#020617" to="#1e40af" />
    <Stars />
    <g className="st-drift" fill="#334155">
      <ellipse cx="120" cy="34" rx="62" ry="16" />
      <ellipse cx="150" cy="22" rx="38" ry="18" />
      <ellipse cx="300" cy="26" rx="46" ry="12" />
    </g>
    <rect y="172" width="500" height="128" fill="#1e3a8a" />
    {[186, 208, 226].map((y, i) => (
      <path key={y} className="st-wave" style={{ animationDelay: `${i * -1.3}s` }} d={`M-40 ${y} ${"q12 -11 24 0 t24 0 ".repeat(13)}`} fill="none" stroke="#60a5fa" strokeWidth="3" opacity="0.7" />
    ))}
    {lit && (
      <g className="st-beam">
        <path d="M352 66 L-60 120 V290 Z" fill="#fef9c3" opacity="0.55" />
        <path d="M352 66 L-60 160 V250 Z" fill="#fffbeb" opacity="0.6" />
      </g>
    )}
    <path d="M272 240 L296 196 L322 186 L402 182 L440 192 L500 186 V300 H272 Z" fill="#475569" />
    <path d="M296 196 L322 186 L402 182 L440 192 L500 186 V200 L430 206 L340 200 Z" fill="#64748b" />
    {lit && <Glow id="harbour-lamp" x={358} y={66} r={90} colour="#fde047" />}
    <path d="M334 190 L342 86 H374 L382 190 Z" fill="#f8fafc" />
    <path d="M340.5 106 H375.5 L377 126 H339 Z M337.4 146 H378.6 L380.2 168 H335.7 Z" fill="#dc2626" />
    <rect x="338" y="80" width="40" height="8" rx="3" fill="#1f2937" />
    <rect x="344" y="54" width="28" height="26" fill={lit ? "#fef08a" : "#334155"} stroke="#1f2937" strokeWidth="3" />
    <path d="M338 55 L358 36 L378 55 Z" fill="#dc2626" />
    <path d="M352 190 V172 A7 7 0 0 1 366 172 V190 Z" fill="#7c2d12" />
    <path d="M414 192 V162 L434 146 L454 162 V192 Z" fill="#94a3b8" />
    <path d="M408 164 L434 142 L460 164 Z" fill="#7f1d1d" />
    <rect x="426" y="168" width="16" height="14" rx="2" fill={lit ? "#fde047" : "#1e293b"} />
    <path d="M0 240 H500 V300 H0 Z" fill="#78350f" />
    <path d="M0 240 H500 V250 H0 Z" fill="#a16207" />
    {[70, 150, 230, 310, 390, 470].map((x) => (
      <path key={x} d={`M${x} 250 V300`} stroke="#451a03" strokeWidth="3" />
    ))}
  </>
);

/** `dark`: what is still to be won shows as a light shape, rather than a dark one. */
export const SCENERY: Record<SceneName, { Scene: Scene; dark?: true }> = {
  camp: { Scene: Camp },
  island: { Scene: Island },
  snow: { Scene: Snow },
  museum: { Scene: Museum, dark: true },
  studio: { Scene: Studio, dark: true },
  mars: { Scene: Mars, dark: true },
  harbour: { Scene: Harbour, dark: true },
};
