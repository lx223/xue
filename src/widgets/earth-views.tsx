// What the scenes about rocks, fossils, land and soil look like in the living lab.
import type { EARTH } from "../core/making/earth-scenes";
import { ring } from "./life-scenes";
import type { SceneView } from "./living-scenes";
import { Icon } from "./rig-parts";

type See = { so: Set<string> };
const EDGE = "#44403c";
const LUMP = "M8 62 Q12 22 50 16 Q92 22 92 60 Q70 86 8 62Z";

const Melted = () => (
  <>
    <path d="M4 70 Q14 40 34 50 Q46 18 60 44 Q84 34 96 70 Q80 92 50 88 Q14 92 4 70Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" />
    <path d="M18 70 Q34 58 48 70 T82 68" fill="none" stroke="#fde047" strokeWidth="7" strokeLinecap="round" />
    <circle cx="58" cy="54" r="5" fill="#fde047" />
  </>
);
const Granite = () => (
  <>
    <path d={LUMP} fill="#d6c7c0" stroke={EDGE} strokeWidth="3" />
    {Array.from({ length: 16 }, (_, i) => (
      <path key={i} d={`M${22 + (i % 5) * 13 + (i % 2) * 4} ${28 + Math.floor(i / 5) * 12 + ((i * 5) % 7)} l7 -3 l4 6 l-6 5z`} fill={["#fff", "#1f2937", "#f0a8a0"][(i * 7 + (i >> 1)) % 3]} />
    ))}
  </>
);
const Bits = () => (
  <>
    {Array.from({ length: 30 }, (_, i) => (
      <circle key={i} cx={10 + ((i * 29) % 82)} cy={84 - ((i * 17) % 38) * (1 - Math.abs(((i * 29) % 82) - 41) / 60)} r={3 + (i % 3) * 2} fill={["#fcd34d", "#d6a77a", "#a8a29e"][i % 3]} stroke={EDGE} strokeWidth="1.2" />
    ))}
  </>
);
const Layered = () => (
  <>
    <clipPath id="lump-s">
      <path d={LUMP} />
    </clipPath>
    <g clipPath="url(#lump-s)">
      {["#fde68a", "#d6a77a", "#f5d0a0", "#b98556", "#fcd34d"].map((fill, i) => (
        <rect key={fill} y={14 + i * 14} width="100" height="14" fill={fill} />
      ))}
    </g>
    <path d={LUMP} fill="none" stroke={EDGE} strokeWidth="3" />
  </>
);
const Wavy = () => (
  <>
    <clipPath id="lump-m">
      <path d={LUMP} />
    </clipPath>
    <g clipPath="url(#lump-m)">
      <rect width="100" height="100" fill="#cbd5e1" />
      {[24, 38, 52, 66, 80].map((y) => (
        <path key={y} d={`M0 ${y} q12 -16 25 0 t25 0 t25 0 t25 0`} fill="none" stroke="#475569" strokeWidth="5" />
      ))}
    </g>
    <path d={LUMP} fill="none" stroke={EDGE} strokeWidth="3" />
  </>
);

const FishBones = ({ x, y, stone }: { x: number; y: number; stone?: boolean }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={stone ? "#57534e" : "#fff"} strokeWidth="4.5" strokeLinecap="round">
    <path d="M-34 0 H34 M-14 -13 V13 M0 -15 V15 M14 -11 V11 M34 0 L48 -13 M34 0 L48 13" />
    <circle cx="-42" cy="0" r="10" fill={stone ? "#a8a29e" : "#fff"} />
    <circle cx="-44" cy="-2" r="2" fill="#1f2937" stroke="none" />
  </g>
);
const Fossil = ({ so }: See) => {
  const [alive, floor, gone, buried, stone, high, found] = ["alive", "floor", "gone", "buried", "stone", "high", "found"].map((x) => so.has(x));
  const land = high || found;
  const rock = stone || found;
  const deep = buried || rock;
  return (
    <>
      <rect width="360" height="250" fill="#e0f2fe" />
      {!land && <rect y="24" width="360" height="226" fill="#38bdf8" />}
      {!land && <path d={`M0 24 q15 -9 30 0 ${"t30 0 ".repeat(11)}`} fill="#38bdf8" stroke="#e0f2fe" strokeWidth="3" />}
      <g className="lv-fly" style={{ transform: `translateY(${land ? -48 : 0}px)` }}>
        {deep && !found && ["#d6a77a", "#e7c79b", "#c08457"].map((fill, i) => <path key={fill} d={`M0 ${132 + i * 24} q90 ${high ? -34 : -8} 180 0 t180 0 V300 H0Z`} fill={rock ? ["#a8a29e", "#d6d3d1", "#8f8a85"][i] : fill} stroke={EDGE} strokeWidth="1.5" />)}
        <path d={`M0 206 q90 -8 180 0 t180 0 V310 H0Z`} fill={rock ? "#bfae98" : "#b98556"} stroke={EDGE} strokeWidth="2" />
        {found && <path d="M0 210 V150 Q50 140 74 206 M286 206 Q310 140 360 150 V210" fill="#a8a29e" stroke={EDGE} strokeWidth="2" />}
        {(floor || deep) && <FishBones x={180} y={floor ? 192 : found ? 222 : 194} stone={rock} />}
      </g>
      {alive && <Icon name="tropical-fish" x={130} y={76} size={84} />}
      {gone && <Icon name="crab" x={196} y={158} size={52} />}
      {gone && <path d="M70 196 l18 -6 M120 202 l12 6 M300 194 l16 4" stroke="#fff" strokeWidth="5" strokeLinecap="round" />}
    </>
  );
};

const TOES = "M0 32 Q-12 30 -12 14 L-36 -8 Q-40 -20 -28 -17 L-9 -3 L-7 -36 Q0 -50 7 -36 L9 -3 L28 -17 Q40 -20 36 -8 L12 14 Q12 30 0 32Z";
const Footprint = ({ so }: See) => {
  const [mud, dry, buried, stone, gone, found] = ["mud", "dry", "buried", "stone", "gone", "found"].map((x) => so.has(x));
  const ground = stone || found ? "#a8a29e" : dry ? "#d9b48a" : "#8b5e34";
  return (
    <>
      <rect width="360" height="230" fill="#e0f2fe" />
      <circle cx="318" cy="36" r="20" fill="#facc15" />
      <path d="M0 92 Q90 82 180 92 T360 90 V230 H0Z" fill={ground} stroke={EDGE} strokeWidth="2" />
      {mud && <Icon name="t-rex" x={16} y={16} size={92} flip />}
      {!mud && !gone && !buried && !stone && [[100, 178, 0.85], [236, 152, 0.95]].map(([x, y, k]) => <path key={x} d={TOES} transform={`translate(${x} ${y}) rotate(38) scale(${k})`} fill={found ? "#6b6560" : dry ? "#a87b4f" : "#5b3a1c"} stroke={EDGE} strokeWidth="2" />)}
      {dry && !buried && !stone && !found && <path d="M30 120 l24 16 l-8 20 M300 118 l-20 22 l16 24 M160 206 l22 -12 l18 14" fill="none" stroke="#7c5a36" strokeWidth="2.5" />}
      {(buried || stone) && [0, 1, 2].map((i) => <path key={i} d={`M0 ${92 + i * 40} q90 -8 180 0 t180 0 V230 H0Z`} fill={stone ? ["#d6d3d1", "#a8a29e", "#bfb8b0"][i] : ["#fde68a", "#fcd34d", "#f5d68a"][i]} stroke={EDGE} strokeWidth="1.5" />)}
      {gone && <path d="M0 110 q45 -26 90 0 t90 0 t90 0 t90 0 V230 H0Z" fill="#38bdf8" fillOpacity="0.8" />}
    </>
  );
};

const Mountain = ({ so }: See) => {
  const [solid, wet, wide, loose, carried, dropped, hill] = ["solid", "wet", "wide", "loose", "carried", "dropped", "hill"].map((x) => so.has(x));
  const stones: [number, number, number][] = loose ? [[150, 172, 13], [172, 182, 10], [132, 186, 11], [190, 168, 8]] : carried ? [[214, 200, 7], [238, 206, 6], [262, 204, 5], [188, 196, 7]] : dropped ? [[300, 198, 5], [314, 204, 4], [328, 198, 5], [342, 206, 4], [308, 210, 4], [334, 212, 4]] : [];
  return (
    <>
      <rect width="360" height="240" fill="#e0f2fe" />
      {hill && <path d="M236 184 L276 118 H298 L340 184Z" fill="#57534e" stroke={EDGE} strokeWidth="2.5" />}
      {hill && <path d="M278 118 q8 34 -2 62 M294 118 q2 26 12 50" fill="none" stroke="#ef4444" strokeWidth="6" strokeLinecap="round" />}
      <path d={solid ? "M4 190 L78 40 L110 18 L142 56 L216 190Z" : "M4 190 L78 40 L108 20 L112 92 L160 128 L216 190Z"} fill="#a8a29e" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
      {solid && <path d={wide ? "M104 24 L112 60 L104 92 L118 128 L128 126 L118 92 L128 58 L118 26Z" : "M110 20 L114 56 L108 88 L118 124 L120 122 L112 88 L119 56 L113 20Z"} fill={wet ? "#3b82f6" : wide ? "#e0f2fe" : "#44403c"} stroke={EDGE} strokeWidth="1.5" />}
      <rect y="188" width="360" height="52" fill="#86a85a" />
      <path d="M150 200 Q250 184 360 206 V228 Q250 212 150 226Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
      {dropped && <path d="M280 196 Q320 184 360 194 V218 Q316 220 280 210Z" fill="#fde68a" stroke="#a16207" strokeWidth="2" />}
      {stones.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#d6d3d1" stroke={EDGE} strokeWidth="2" />
      ))}
    </>
  );
};

const Soil = ({ so }: See) => {
  const [rock, litter, humus, plant] = ["rock", "litter", "humus", "plant"].map((x) => so.has(x));
  return (
    <>
      <rect width="360" height="230" fill="#e0f2fe" />
      <rect y="110" width="360" height="120" fill={rock ? "#a8a29e" : humus ? "#5b3a1c" : "#d6a77a"} />
      <path d="M0 200 q40 -20 90 -4 t100 0 t90 -6 t80 4 V230 H0Z" fill="#8f8a85" stroke={EDGE} strokeWidth="2" />
      {rock && <path d="M40 110 l20 40 l-14 34 M170 110 l-12 50 l24 30 M290 110 l14 44 l-20 40" fill="none" stroke="#57534e" strokeWidth="3" />}
      {!rock && Array.from({ length: 34 }, (_, i) => <circle key={i} cx={8 + ((i * 53) % 346)} cy={122 + ((i * 31) % 68)} r={2.5 + (i % 4) * 2} fill={["#fcd34d", "#a8a29e", "#e7e5e4"][i % 3]} stroke={EDGE} strokeWidth="1" />)}
      {humus && Array.from({ length: 24 }, (_, i) => <rect key={i} x={10 + ((i * 61) % 340)} y={118 + ((i * 37) % 70)} width="9" height="5" rx="2" fill="#1c1917" />)}
      {humus && <Icon name="worm" x={56} y={130} size={42} />}
      {humus && <Icon name="worm" x={262} y={142} size={36} flip />}
      {litter && [12, 58, 104, 152, 200, 246, 296].map((x, i) => <Icon key={x} name={i % 2 ? "fallen-leaf" : "maple-leaf"} x={x} y={74 + (i % 3) * 4} size={44} />)}
      {plant && <path d="M180 112 V164 M180 126 Q160 140 152 160 M180 130 Q202 142 210 164" fill="none" stroke="#fef3c7" strokeWidth="4" strokeLinecap="round" />}
      {plant && <Icon name="sunflower" x={136} y={8} size={88} />}
      {plant && <path d="M180 92 V114" stroke="#4d7c0f" strokeWidth="6" />}
    </>
  );
};

export const EARTH_VIEWS: Record<keyof typeof EARTH, SceneView> = {
  rock: ring([["melted", "melted rock", Melted], ["igneous", "granite", Granite], ["bits", "sand and mud", Bits], ["sedimentary", "sandstone", Layered], ["metamorphic", "changed rock", Wavy]], "#f5f5f4"),
  fossil: { high: 250, places: {}, chips: [["found", "✓ a fossil", "good"]], Back: Fossil },
  footprint: { high: 230, places: {}, chips: [["found", "✓ a fossil", "good"]], Back: Footprint },
  mountain: { high: 240, places: {}, chips: [["hill", "a new hill, in one day"], ["dropped", "a new beach, after a very long time"]], Back: Mountain },
  soil: { high: 230, places: {}, chips: [["humus", "✓ rich, dark soil", "good"]], Back: Soil },
};
