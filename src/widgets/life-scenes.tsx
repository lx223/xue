// What the lives that go round look like in the living lab: a ring that fills up as each stage comes along, a flower with its bee, and a pine cone.
import type { ReactNode } from "react";
import type { IconName } from "../core/content/icon-names";
import type { CYCLES } from "../core/making/life-cycles";
import type { SceneView } from "./living-scenes";
import { Icon } from "./rig-parts";

const INK = "#1f2937";
type Draw = (so: Set<string>) => ReactNode;
/** A picture 100 wide and 100 high. */
const icon = (name: IconName, size = 100): Draw => {
  const at = (100 - size) / 2;
  return () => <Icon name={name} x={at} y={at} size={size} />;
};

const Spawn = () => (
  <g fill="#dbeafe" stroke="#7dd3fc" strokeWidth="2">
    {[[30, 36], [54, 28], [74, 44], [24, 60], [48, 52], [70, 70], [44, 76]].map(([x, y]) => (
      <g key={x}>
        <circle cx={x} cy={y} r="16" />
        <circle cx={x} cy={y} r="5" fill={INK} stroke="none" />
      </g>
    ))}
  </g>
);
/** Between frogspawn and frog: legs grow, and the tail shrinks. */
export const Tadpole = ({ legs, tail = true }: { legs?: boolean; tail?: boolean }) => {
  const tone = legs ? "#5b8c3a" : "#475569";
  return (
    <g fill={tone} stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round">
      {tail && <path d="M50 46 Q70 32 80 46 T98 40 Q94 62 78 58 T48 62Z" />}
      {legs && <path d="M52 60 Q72 58 66 74 L80 80 M22 66 L12 82 M38 68 L36 84" fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />}
      {legs && <path d="M52 60 Q72 58 66 74 L80 80 M22 66 L12 82 M38 68 L36 84" fill="none" stroke={tone} strokeWidth="4.5" strokeLinecap="round" />}
      <ellipse cx="34" cy="54" rx="27" ry="20" />
      <circle cx="22" cy="46" r="6" fill="#fff" stroke="none" />
      <circle cx="20" cy="46" r="3" fill="#0f172a" stroke="none" />
    </g>
  );
};
const Chrysalis = () => (
  <>
    <path d="M10 12 H90" stroke="#7c4a14" strokeWidth="7" strokeLinecap="round" />
    <path d="M50 14 V22" stroke="#64748b" strokeWidth="3" />
    <path d="M50 20 Q70 30 68 54 Q64 82 50 92 Q36 82 32 54 Q30 30 50 20Z" fill="#84a83f" stroke="#3f5a14" strokeWidth="3" />
    <path d="M36 44 Q50 52 64 44 M34 58 Q50 66 66 58 M40 72 Q50 78 60 72" fill="none" stroke="#3f5a14" strokeWidth="2.5" />
  </>
);
const EggOnLeaf = () => (
  <>
    <path d="M6 70 Q30 26 94 30 Q84 82 26 80Z" fill="#65a30d" stroke="#365314" strokeWidth="3" />
    <path d="M10 72 Q46 60 88 34" fill="none" stroke="#365314" strokeWidth="2.5" />
    <ellipse cx="50" cy="44" rx="9" ry="12" fill="#fffbeb" stroke="#a16207" strokeWidth="2.5" />
  </>
);
const EggsInSoil = () => (
  <>
    <path d="M4 40 H96 V88 H4Z" fill="#a16207" />
    <path d="M4 40 q8 -16 12 0 q8 -20 14 0 q8 -14 12 0 q8 -18 14 0 q8 -14 14 0 q8 -18 12 0 q6 -10 14 0Z" fill="#4d7c0f" />
    {[38, 50, 62].map((x, i) => (
      <ellipse key={x} cx={x} cy={64 + (i % 2) * 8} rx="5" ry="11" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
    ))}
  </>
);
const Hopper = ({ wings, size }: { wings?: boolean; size: number }) => (
  <>
    <Icon name="cricket" x={50 - size / 2} y={56 - size / 2} size={size} />
    {wings && <path d="M44 40 Q70 14 96 30 Q80 50 46 48Z M44 44 Q74 34 98 50 Q76 62 46 52Z" fill="#fef9c3" fillOpacity="0.9" stroke="#4d7c0f" strokeWidth="2.5" />}
  </>
);
const EggCell = ({ joined }: { joined: boolean }) => (
  <>
    <circle cx="50" cy="50" r="34" fill="#fde68a" stroke="#d97706" strokeWidth="4" />
    <circle cx="50" cy="50" r="10" fill={joined ? "#7c3aed" : "#f59e0b"} />
    {!joined && <path d="M6 14 l10 7 M88 90 q-6 -10 -12 -2" stroke="#1d4ed8" strokeWidth="3" fill="none" strokeLinecap="round" />}
    {!joined && <ellipse cx="19" cy="23" rx="6" ry="4" transform="rotate(35 19 23)" fill="#1d4ed8" />}
  </>
);
const HenEgg = ({ so }: { so: Set<string> }) => (
  <>
    <Icon name="egg" x={12} y={8} size={76} />
    {so.has("ready") && <path d="M36 46 l8 8 l7 -9 l8 9 l8 -8" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />}
    {so.has("empty") && <text x="50" y="62" textAnchor="middle" fontSize="30" fontWeight="800" fill={INK}>?</text>}
    <path d="M10 76 Q50 104 90 76 L84 94 Q50 106 16 94Z" fill="#b98556" stroke="#7c4a14" strokeWidth="2.5" />
  </>
);

export type Stage = [flag: string, name: string, draw: Draw];
/** The stages in a ring. A stage that hasn't come along yet is a question mark. */
export const ring = (stages: Stage[], sky: string): SceneView => ({
  high: 264,
  places: {},
  chips: [["gills", "gills"], ["lungs", "lungs"], ["round", "✓ all the way round", "good"]],
  Back: ({ so, was }) => {
    const n = stages.length;
    const angle = (i: number) => (i / n) * 2 * Math.PI - Math.PI / 2;
    const at = (a: number, out = 1): [number, number] => [180 + 132 * out * Math.cos(a), 118 + 84 * Math.sin(a)];
    const big = stages.find(([flag]) => so.has(flag))!;
    return (
      <>
        <rect width="360" height="264" fill={sky} />
        {stages.map((_, i) => {
          // Clear of the names, which are under the circles.
          const [x, y] = n === 5 && i % 2 ? at(angle(i === 1 ? 1.64 : 3.36), 1.1) : at(angle(i + 0.5), n > 5 && i % 3 === 1 ? 1.29 : 1);
          const turn = (Math.atan2(84 * Math.cos(angle(i + 0.5)), -132 * Math.sin(angle(i + 0.5))) * 180) / Math.PI;
          return i < n - 1 || was.has("round") || n < 6 ? <path key={i} d="M-12 0 H11 M3 -8 L12 0 L3 8" transform={`translate(${x} ${y}) rotate(${turn})`} fill="none" stroke={i === n - 1 && !was.has("round") ? "#cbd5e1" : "#475569"} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /> : null;
        })}
        {stages.map(([flag, name, draw], i) => {
          const [x, y] = at(angle(i));
          const seen = was.has(flag);
          return (
            <g key={flag} data-stage={flag} data-seen={seen || undefined}>
              <circle cx={x} cy={y} r="28" fill={so.has(flag) ? "#fef08a" : "#fff"} stroke={so.has(flag) ? "#a16207" : "#94a3b8"} strokeWidth="3" strokeDasharray={seen ? undefined : "6 5"} />
              {seen ? (
                <svg x={x - 20} y={y - 20} width="40" height="40" viewBox="0 0 100 100">
                  {draw(new Set([flag, flag === "froglet" ? "tail" : "joined"]))}
                </svg>
              ) : (
                <text x={x} y={y + 9} textAnchor="middle" fontSize="26" fontWeight="800" fill="#94a3b8">?</text>
              )}
              {seen && <text x={x} y={y + 44} textAnchor="middle" fontSize="16" fontWeight="800" fill={INK} stroke={sky} strokeWidth="4" paintOrder="stroke">{name}</text>}
            </g>
          );
        })}
        <svg x="137" y="84" width="86" height="86" viewBox="0 0 100 100">
          {big[2](so)}
        </svg>
      </>
    );
  },
});

const Petals = ({ x, y, r, brown }: { x: number; y: number; r: number; brown?: boolean }) => (
  <g fill={brown ? "#a8794f" : "#fbcfe8"} stroke={brown ? "#6b4423" : "#db2777"} strokeWidth="2">
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse key={a} cx={x} cy={y - r} rx={r * 0.62} ry={r * 0.85} transform={`rotate(${a} ${x} ${y})`} />
    ))}
  </g>
);
const Flower = ({ so }: { so: Set<string> }) => {
  const near = so.has("flower");
  const [frozen, pollen, joined, fruit] = ["frozen", "pollen", "joined", "fruit"].map((x) => so.has(x));
  return (
    <>
      <rect width="360" height="250" fill={frozen ? "#dbeafe" : "#e0f2fe"} />
      {near ? (
        <>
          <path d="M0 236 Q60 214 84 150" fill="none" stroke="#7c4a14" strokeWidth="9" strokeLinecap="round" />
          <Petals x={84} y={116} r={30} />
          <circle cx="84" cy="116" r="13" fill="#facc15" stroke="#a16207" strokeWidth="2" />
          <path d="M246 250 V206" stroke="#4d7c0f" strokeWidth="12" />
          {!frozen && <path d="M228 190 Q142 160 158 66 Q214 84 234 176Z M264 190 Q350 160 334 66 Q278 84 258 176Z" fill="#fbcfe8" stroke="#db2777" strokeWidth="3" strokeLinejoin="round" />}
          {frozen && <path d="M160 246 q14 -16 28 0Z M292 246 q14 -18 30 0Z" fill="#a8794f" stroke="#6b4423" strokeWidth="2" />}
          <path d="M226 200 Q196 206 190 186 Q214 178 230 192Z M266 200 Q296 206 302 186 Q278 178 262 192Z" fill="#65a30d" stroke="#365314" strokeWidth="2.5" />
          {[-38, 38].map((d) => (
            <g key={d}>
              <path d={`M${246 + d * 0.3} 180 Q${246 + d * 0.9} 150 ${246 + d} 112`} fill="none" stroke="#a3a3a3" strokeWidth="3.5" />
              <ellipse cx={246 + d} cy="104" rx="8" ry="12" fill={frozen ? "#a16207" : "#facc15"} stroke="#a16207" strokeWidth="2" />
            </g>
          ))}
          <path d="M238 168 Q242 120 241 92 H251 Q250 120 254 168Z" fill="#bef264" stroke="#4d7c0f" strokeWidth="2.5" />
          <ellipse cx="246" cy="90" rx="14" ry="6" fill="#a3e635" stroke="#4d7c0f" strokeWidth="2.5" />
          <ellipse cx="246" cy="188" rx="25" ry="23" fill="#d9f99d" stroke="#4d7c0f" strokeWidth="3" />
          <circle cx="246" cy="190" r="9" fill={joined ? "#7c3aed" : "#fff"} stroke="#4d7c0f" strokeWidth="2" />
          {pollen && [-8, 0, 8].map((d) => <circle key={d} cx={246 + d} cy="82" r="4" fill="#facc15" stroke="#a16207" strokeWidth="1.2" />)}
          {joined && <path d="M246 86 V182" stroke="#ca8a04" strokeWidth="3" strokeDasharray="5 3" />}
        </>
      ) : (
        <>
          <rect y="176" width="360" height="74" fill="#a16207" />
          <rect y="168" width="360" height="12" fill="#65a30d" />
          {(so.has("tree") || fruit) && (
            <>
              <path d="M168 176 L172 110 H188 L192 176Z" fill="#7c4a14" />
              <path d="M168 178 Q150 206 126 214 M180 178 V224 M192 178 Q210 206 234 214" fill="none" stroke="#7c4a14" strokeWidth="6" strokeLinecap="round" />
              <path d="M100 92 Q92 50 136 44 Q160 10 200 26 Q250 24 254 66 Q282 98 246 118 Q214 134 180 122 Q140 134 116 120 Q94 112 100 92Z" fill="#4d9a2a" stroke="#365314" strokeWidth="3" />
              {fruit && <Icon name="red-apple" x={142} y={54} size={76} />}
            </>
          )}
          {so.has("seed") && <path d="M180 192 Q196 208 180 222 Q164 208 180 192Z" fill="#451a03" stroke="#fcd34d" strokeWidth="2" />}
          {so.has("sprout") && (
            <>
              <path d="M180 206 V132 M180 206 Q170 220 176 238 M180 212 L198 226 M178 214 L160 228" fill="none" stroke="#65a30d" strokeWidth="5" strokeLinecap="round" />
              <path d="M180 136 Q152 132 146 106 Q176 104 180 136 Q184 104 214 106 Q208 132 180 136Z" fill="#84cc16" stroke="#365314" strokeWidth="2.5" />
            </>
          )}
        </>
      )}
      <g className="lv-fly" style={{ transform: `translate(${!near ? 20 : so.has("dusty") ? 62 : pollen ? 262 : 4}px, ${!near ? 16 : so.has("dusty") ? 76 : pollen ? 46 : 16}px)` }}>
        <Icon name="honeybee" x={0} y={0} size={46} flip />
        {so.has("dusty") && [[8, 34], [18, 40], [30, 36], [24, 28]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="#facc15" stroke="#a16207" strokeWidth="1.2" />)}
      </g>
    </>
  );
};

const Cone = ({ so }: { so: Set<string> }) => {
  const [open, seeds, pollen, gone, wet] = ["open", "seeds", "pollen", "gone", "wet"].map((x) => so.has(x));
  const tone = seeds || gone ? "#a86b32" : "#6b9b37";
  return (
    <>
      <rect width="360" height="240" fill={wet ? "#dbeafe" : "#e0f2fe"} />
      <path d="M0 26 Q180 6 360 30" fill="none" stroke="#7c4a14" strokeWidth="12" strokeLinecap="round" />
      <path d={Array.from({ length: 24 }, (_, i) => `M${8 + i * 15} 22 l${i % 2 ? 9 : -5} ${i % 2 ? 24 : -20}`).join(" ")} stroke="#3f7d20" strokeWidth="4" strokeLinecap="round" />
      {[52, 82, 112].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="64" rx="11" ry="25" fill="#eab308" stroke="#a16207" strokeWidth="2.5" />
          <path d={`M${x - 10} 56 h20 M${x - 10} 66 h20 M${x - 9} 76 h18`} stroke="#a16207" strokeWidth="1.8" />
        </g>
      ))}
      <path d="M246 26 V56" stroke="#7c4a14" strokeWidth="8" />
      {[0, 1, 2, 3, 4].map((row) => {
        const y = 66 + row * 28;
        const half = [30, 44, 48, 40, 24][row] * (open || gone ? 1.35 : 1);
        return (
          <g key={row}>
            {[-1, 1].map((side) => (
              <g key={side}>
                {seeds && open && <path d={`M${246 + side * half * 0.5} ${y + 13} q${side * 12} 14 ${side * 22} 6 q${side * -6} -12 ${side * -22} -6Z`} fill="#fde68a" stroke="#78350f" strokeWidth="1.5" />}
                <path d={open || gone ? `M246 ${y} Q${246 + side * half * 0.6} ${y - 14} ${246 + side * half} ${y + 2} Q${246 + side * half * 0.6} ${y + 10} 246 ${y + 16}Z` : `M246 ${y - 8} Q${246 + side * half} ${y - 10} ${246 + side * half} ${y + 14} Q${246 + side * half * 0.4} ${y + 30} 246 ${y + 26}Z`} fill={tone} stroke="#3f2a10" strokeWidth="2.5" strokeLinejoin="round" />
              </g>
            ))}
          </g>
        );
      })}
      {pollen && !seeds && !gone && Array.from({ length: 22 }, (_, i) => <circle key={i} cx={130 + ((i * 47) % 150)} cy={56 + ((i * 29) % 90)} r="3.5" fill="#facc15" stroke="#a16207" strokeWidth="1" />)}
      {gone && [[60, 150], [112, 144], [36, 196], [130, 190]].map(([x, y]) => <path key={x} d={`M${x} ${y} q18 -16 34 -4 q-12 14 -34 4Z M${x} ${y} l-7 4`} fill="#fde68a" stroke="#78350f" strokeWidth="2.5" />)}
      <text x="82" y="116" textAnchor="middle" fontSize="16" fontWeight="800" fill={INK}>pollen cones</text>
      <text x="246" y="232" textAnchor="middle" fontSize="16" fontWeight="800" fill={INK}>seed cone</text>
    </>
  );
};

export const CYCLE_VIEWS: Record<keyof typeof CYCLES, SceneView> = {
  butterfly: ring([["egg", "egg", EggOnLeaf], ["caterpillar", "caterpillar", (so) => <Icon name="bug" x={so.has("big") ? 0 : 20} y={so.has("big") ? 0 : 20} size={so.has("big") ? 100 : 60} />], ["chrysalis", "chrysalis", Chrysalis], ["butterfly", "butterfly", icon("butterfly")]], "#ecfccb"),
  frog: ring([["spawn", "frogspawn", Spawn], ["tadpole", "tadpole", () => <Tadpole />], ["froglet", "froglet", (so) => <Tadpole legs tail={so.has("tail")} />], ["frog", "frog", icon("frog")]], "#cffafe"),
  grasshopper: ring([["egg", "eggs", EggsInSoil], ["nymph", "nymph", (so) => <Hopper size={so.has("big") ? 74 : 50} />], ["adult", "grasshopper", () => <Hopper wings size={96} />]], "#ecfccb"),
  hen: ring([["cell", "egg cell", (so) => <EggCell joined={so.has("joined")} />], ["egg", "egg", (so) => <HenEgg so={so} />], ["chick", "chick", icon("front-facing-baby-chick")], ["hen", "hen", icon("chicken")]], "#fef3c7"),
  person: ring([["baby", "baby", icon("baby", 80)], ["toddler", "toddler", icon("child", 84)], ["child", "child", icon("girl", 90)], ["teen", "teenager", icon("person", 96)], ["adult", "adult", icon("woman")], ["old", "older adult", icon("old-woman")]], "#ede9fe"),
  flower: { high: 250, places: {}, chips: [["joined", "✓ two cells joined", "good"], ["round", "✓ all the way round", "good"]], Back: Flower },
  cone: { high: 240, places: {}, chips: [["seeds", "✓ seeds", "good"], ["gone", "✓ seeds on their way", "good"]], Back: Cone },
};
