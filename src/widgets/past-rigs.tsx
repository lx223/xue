// More things on the test bench: soil, layers of rock, clues from the past, and what parents pass on. See rigs.tsx.
import type { ReactNode } from "react";
import type { IconName } from "../core/content/icon-names";
import type { PAST_TESTS } from "../core/making/past-tests";
import { Icon, Mark, type RigView, Then, value } from "./rig-parts";

const EDGE = "#44403c";
const GROUND: Record<string, { fill: string; size: number; step: number }> = { sandy: { fill: "#fcd34d", size: 7, step: 17 }, clay: { fill: "#c2703d", size: 3, step: 7 }, loam: { fill: "#6b4423", size: 5, step: 12 } };
function Drain({ set, on, ms }: RigView) {
  const { soil, test } = set;
  const { fill, size, step } = GROUND[soil];
  const n = value("drain", set);
  const grains = Array.from({ length: Math.floor(80 / step) * Math.floor(66 / step) }, (_, i) => [84 + step / 2 + (i % Math.floor(80 / step)) * step, 34 + step / 2 + Math.floor(i / Math.floor(80 / step)) * step]);
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <path d="M78 10 V102 H112 V110 H138 V102 H172 V10" fill="#fff" fillOpacity="0.6" stroke={EDGE} strokeWidth="3" />
      <rect x="82" y="32" width="86" height="68" fill={soil === "sandy" ? "#fef3c7" : fill} opacity={soil === "sandy" ? 1 : 0.45} />
      {grains.map(([x, y], i) => (
        <circle key={i} cx={x + (soil === "loam" ? ((i * 7) % 5) - 2 : 0)} cy={y} r={soil === "loam" ? 3 + (i % 3) * 1.6 : size} fill={soil === "loam" && i % 3 === 0 ? "#1c1917" : fill} stroke={EDGE} strokeWidth="0.8" />
      ))}
      {test === "grow" ? (
        <Then on={on} ms={ms}>
          <g transform={`translate(126 34) rotate(${n > 5 ? 0 : 34})`}>
            <path d="M0 0 V-20" stroke="#4d7c0f" strokeWidth="4" />
            <path d="M0 -14 Q-20 -14 -20 -32 Q-2 -32 0 -14 Q2 -32 20 -32 Q20 -14 0 -14Z" fill={n > 5 ? "#65a30d" : "#bfae4a"} stroke="#365314" strokeWidth="1.5" />
          </g>
          <Mark good={n > 5} x={262} y={64} />
        </Then>
      ) : test === "damp" ? (
        <Then on={on} ms={ms}>
          {Array.from({ length: n }, (_, i) => (
            <path key={i} d={`M${206 + (i % 3) * 28} ${22 + Math.floor(i / 3) * 34} q12 16 0 22 q-12 -6 0 -22Z`} fill="#3b82f6" stroke="#1e3a8a" strokeWidth="1.5" />
          ))}
        </Then>
      ) : (
        <>
          <rect x="84" y={on ? 32 - (10 - n) * 1.8 : 14} width="82" height={on ? (10 - n) * 1.8 : 18} fill="#3b82f6" opacity="0.8" />
          <path d="M190 72 V122 H250 V72" fill="#fff" fillOpacity="0.6" stroke={EDGE} strokeWidth="3" />
          <Then on={on} ms={ms}>
            <rect x="192" y={121 - n * 4.6} width="56" height={n * 4.6} fill="#3b82f6" opacity="0.8" />
          </Then>
          {on && <path d="M125 110 V122 H186" fill="none" stroke="#3b82f6" strokeWidth={1 + n / 2} />}
        </>
      )}
    </>
  );
}

const LAYERS: [id: string, fill: string][] = [["A", "#fde68a"], ["B", "#d6a77a"], ["C", "#a8a29e"], ["D", "#8f7a66"]];
const FOUND: Record<string, ReactNode> = {
  A: <Icon name="bone" x={0} y={0} size={26} />,
  B: <Icon name="fallen-leaf" x={0} y={0} size={26} />,
  C: <path d="M13 2 Q28 4 25 24 H1 Q-2 4 13 2Z M13 3 V24 M7 5 L6 24 M19 5 L20 24" fill="#fafaf9" stroke={EDGE} strokeWidth="1.8" />,
  D: <path d="M13 0 Q24 2 22 14 Q20 26 13 28 Q6 26 4 14 Q2 2 13 0Z M4 9 H22 M5 14 H21 M6 19 H20 M10 1 V27 M16 1 V27" fill="#d6d3d1" stroke={EDGE} strokeWidth="1.8" />,
};
function Strata({ set, on, ms }: RigView) {
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      {LAYERS.map(([id, fill], i) => (
        <g key={id}>
          <rect y={14 + i * 29} width="300" height="29" fill={fill} stroke={EDGE} strokeWidth="1.5" />
          <text x="14" y={35 + i * 29} fontSize="19" fontWeight="800" fill="#1f2937">{id}</text>
          {set.dig === id && <rect x="150" y={16 + i * 29} width="60" height="25" rx="8" fill="#fffbeb" stroke="#a16207" strokeWidth="2.5" strokeDasharray={on ? undefined : "5 4"} />}
          {set.dig === id && (
            <Then on={on} ms={ms}>
              <g transform={`translate(167 ${17 + i * 29}) scale(0.86)`}>{FOUND[id]}</g>
            </Then>
          )}
        </g>
      ))}
      <rect y="8" width="300" height="8" fill="#22c55e" />
    </>
  );
}

const TALL: Record<string, number> = { 55: 34, 30: 50, 0: 104 };
function Horse({ set, on, ms }: RigView) {
  const { when, count } = set;
  const size = TALL[when];
  const toes = value("horse", { when, count: "toes" });
  return (
    <>
      <rect width="300" height="130" fill="#ecfccb" />
      <rect y="118" width="300" height="12" fill="#65a30d" />
      <Then on={on} ms={ms}>
        <Icon name="horse" x={84 - size / 2} y={120 - size} size={size} />
        {count === "height" ? (
          <path d={`M150 118 V${120 - size} M142 118 H158 M142 ${120 - size} H158`} stroke="#1f2937" strokeWidth="3" />
        ) : (
          <g transform="translate(212 20)">
            <path d="M-12 0 H12 V52 H-12Z" fill="#b98556" stroke={EDGE} strokeWidth="2" />
            {Array.from({ length: toes }, (_, i) => (
              <ellipse key={i} cx={(i - (toes - 1) / 2) * 17} cy="68" rx={toes === 1 ? 20 : toes === 3 && i === 1 ? 11 : 7.5} ry={toes === 3 && i !== 1 ? 14 : 20} fill="#44403c" stroke="#1c1917" strokeWidth="2" />
            ))}
          </g>
        )}
      </Then>
      {!on && <text x="150" y="82" textAnchor="middle" fontSize="54" fontWeight="800" fill="#4d7c0f">?</text>}
    </>
  );
}

const SPOT: Record<string, [number, number]> = { trunk: [0.12, 0.62], tusks: [0.26, 0.62], hair: [0.72, 0.62], home: [0.5, 0.9] };
function Kin({ set, on, ms }: RigView) {
  const [dx, dy] = SPOT[set.look];
  return (
    <>
      <rect width="150" height="130" fill="#dbeafe" />
      <rect x="150" width="150" height="130" fill="#fef3c7" />
      <path d="M0 104 q40 -10 76 0 t74 0 V130 H0Z" fill="#fff" />
      <path d="M150 106 H300 V130 H150Z" fill="#d9b44a" />
      {[14, 40, 122, 138, 20, 130].map((x, i) => <circle key={x} cx={x} cy={14 + i * 14} r="3" fill="#fff" />)}
      <circle cx="286" cy="16" r="11" fill="#f59e0b" />
      <Icon name="mammoth" x={24} y={14} size={104} />
      <path d={Array.from({ length: 13 }, (_, i) => `M${56 + i * 5} ${i % 2 ? 84 : 78} q-3 12 1 20`).join(" ")} fill="none" stroke="#6b3a22" strokeWidth="3" strokeLinecap="round" />
      <Icon name="elephant" x={172} y={14} size={104} />
      {[24, 172].map((x) => (
        <circle key={x} cx={x + dx * 104} cy={14 + dy * 104} r="21" fill="none" stroke="#1d4ed8" strokeWidth="4" />
      ))}
      <Then on={on} ms={ms}>
        <Mark good={value("kin", set) === 1} x={150} y={65} />
      </Then>
    </>
  );
}

const WHO: Record<string, IconName> = { dragon: "dragon", duck: "duck", mouse: "mouse" };
function Suspect({ set, on, ms }: RigView) {
  const { who, clue } = set;
  return (
    <>
      <rect width="300" height="130" fill="#fef3c7" />
      <Icon name={WHO[who]} x={6} y={20} size={90} />
      <circle cx="196" cy="66" r="52" fill="#fff" stroke="#cbd5e1" strokeWidth="4" />
      {clue === "prints" ? (
        [[160, 88], [180, 62], [204, 74], [222, 44]].map(([x, y]) => (
          <g key={x} fill="#57534e">
            <ellipse cx={x} cy={y} rx="5" ry="4" />
            {[-6, -2, 2, 6].map((d) => <circle key={d} cx={x + d} cy={y - 7 + Math.abs(d) / 3} r="1.7" />)}
          </g>
        ))
      ) : clue === "bite" ? (
        <>
          <Icon name="cookie" x={158} y={28} size={76} />
          <path d="M232 40 q-9 3 -7 11 q-9 1 -7 10 q-8 3 -2 11 L244 84 V34Z" fill="#fff" />
        </>
      ) : (
        <path d="M170 84 q8 -18 14 -2 M190 66 q10 -16 14 2 M208 92 q6 -18 14 -4 M180 48 q8 -12 12 2" fill="none" stroke="#78716c" strokeWidth="3" strokeLinecap="round" />
      )}
      <Then on={on} ms={ms}>
        <Mark good={value("suspect", set) === 1} x={276} y={26} />
      </Then>
    </>
  );
}

function Cliff({ set, on, ms }: RigView) {
  const edge = 86 + value("cliff", set) * 3.4;
  const rocks = (40 - value("cliff", set)) / 5;
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <rect y="104" width="300" height="26" fill="#38bdf8" />
      {on ? (
        <Then on={on} ms={ms}>
          <path d={`M0 52 H${edge} L${edge + 5} 80 L${edge - 3} 104 L${edge + 8} 130 H0Z`} fill="#d6a77a" stroke={EDGE} strokeWidth="2" />
          <path d={`M0 52 H${edge}`} stroke="#22c55e" strokeWidth="8" />
          <path d={`M88 42 H${edge} M88 36 V48 M${edge} 36 V48`} stroke="#1d4ed8" strokeWidth="2.5" />
          {Array.from({ length: rocks }, (_, i) => (
            <circle key={i} cx={edge + 20 + i * 15} cy={110 + (i % 2) * 8} r="8" fill="#b98556" stroke={EDGE} strokeWidth="2" />
          ))}
        </Then>
      ) : (
        <text x="190" y="84" textAnchor="middle" fontSize="50" fontWeight="800" fill="#475569">?</text>
      )}
      {!on && <path d="M0 52 H86 V130 H0Z" fill="#d6a77a" stroke={EDGE} strokeWidth="2" />}
      <Icon name="house" x={28} y={2} size={52} />
    </>
  );
}

/** A dog's head and tail, put together from what each parent gave. */
const Dog = ({ x, y, k, coat, ears, tail }: { x: number; y: number; k: number; coat: string; ears: string; tail: string }) => {
  const fill = coat === "mum" ? "#c98a4b" : "#7c5236";
  const curls = coat === "mum" ? [[-24, 22], [-10, 30], [6, 30], [22, 22], [-26, 6], [26, 6], [-14, -14], [14, -14], [0, -18]] : [];
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} stroke={EDGE} strokeWidth="2.5" strokeLinejoin="round">
      <path d={tail === "mum" ? "M44 52 q14 -4 14 -16" : "M44 52 q34 0 30 -46"} fill="none" stroke={EDGE} strokeWidth="13" strokeLinecap="round" />
      <path d={tail === "mum" ? "M44 52 q14 -4 14 -16" : "M44 52 q34 0 30 -46"} fill="none" stroke={fill} strokeWidth="8.5" strokeLinecap="round" />
      <ellipse cx="18" cy="52" rx="32" ry="21" fill={fill} />
      {ears === "mum" ? <path d="M-28 -8 L-24 -42 L-6 -22Z M28 -8 L24 -42 L6 -22Z" fill={fill} /> : null}
      <circle r="29" cy="4" fill={fill} />
      {curls.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="7.5" fill={fill} strokeWidth="2" />)}
      {ears === "dad" ? <path d="M-20 -18 Q-46 -14 -40 22 Q-26 26 -20 -18Z M20 -18 Q46 -14 40 22 Q26 26 20 -18Z" fill={coat === "mum" ? "#a0672f" : "#5a3a24"} /> : null}
      <circle cx="-10" cy="0" r="3.6" fill="#1c1917" stroke="none" />
      <circle cx="10" cy="0" r="3.6" fill="#1c1917" stroke="none" />
      <ellipse cy="13" rx="6" ry="4.4" fill="#1c1917" stroke="none" />
    </g>
  );
};
function Pups({ set, on, ms }: RigView) {
  const { coat, ears, tail } = set;
  return (
    <>
      <rect width="300" height="130" fill="#ede9fe" />
      <Dog x={42} y={50} k={0.8} coat="mum" ears="mum" tail="mum" />
      <Dog x={224} y={50} k={0.8} coat="dad" ears="dad" tail="dad" />
      <text x="44" y="122" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1f2937">mum</text>
      <text x="228" y="122" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1f2937">dad</text>
      {on ? (
        <Then on={on} ms={ms}>
          <Dog x={138} y={76} k={0.66} coat={coat} ears={ears} tail={tail} />
        </Then>
      ) : (
        <text x="144" y="92" textAnchor="middle" fontSize="54" fontWeight="800" fill="#6d28d9">?</text>
      )}
    </>
  );
}

const Sheepdog = ({ x, y, k, what, has }: { x: number; y: number; k: number; what: string; has: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round">
    <path d={`M-22 54 V${what === "legs" ? 92 : 78} M26 54 V${what === "legs" ? 92 : 78}`} stroke="#0f172a" strokeWidth="13" strokeLinecap="round" />
    <ellipse cx="6" cy="48" rx="38" ry="20" fill="#1f2937" />
    <path d="M-30 -18 Q-46 -16 -42 14 Q-30 18 -24 -14Z M8 -18 Q24 -16 20 14 Q8 18 2 -14Z" fill="#1f2937" />
    {what === "nick" && has && <path d="M22 2 l-11 4 l11 5z" fill="#ede9fe" stroke="none" />}
    <circle cx="-11" cy="2" r="25" fill="#1f2937" />
    <path d="M-15 -23 H-7 L-3 8 Q8 24 -11 27 Q-30 24 -19 8Z" fill="#fff" stroke="none" />
    <circle cx="-21" cy="-2" r="3.4" fill="#fff" stroke="none" />
    <circle cx="0" cy="-2" r="3.4" fill="#fff" stroke="none" />
    <ellipse cx="-11" cy="14" rx="6" ry="4.4" fill="#0f172a" stroke="none" />
  </g>
);
function Passed({ set, on, ms }: RigView) {
  const { what } = set;
  const has = value("passed", set) > 0;
  return (
    <>
      <rect width="300" height="130" fill="#ede9fe" />
      <Sheepdog x={56} y={34} k={0.95} what={what} has />
      {what === "whistle" && <Icon name="musical-notes" x={84} y={0} size={32} />}
      {on ? (
        <Then on={on} ms={ms}>
          {[0, 1, 2, 3].map((i) => (
            <Sheepdog key={i} x={134 + i * 42} y={what === "whistle" ? 74 : 64} k={0.44} what={what} has={has} />
          ))}
          <Mark good={has} x={276} y={24} />
        </Then>
      ) : (
        <text x="204" y="92" textAnchor="middle" fontSize="54" fontWeight="800" fill="#6d28d9">?</text>
      )}
    </>
  );
}

const Bloom = ({ x, y, r, white }: { x: number; y: number; r: number; white: boolean }) => (
  <g>
    <path d={`M${x} ${y} v${r * 2.6}`} stroke="#4d7c0f" strokeWidth="4" />
    <g fill={white ? "#fff" : "#ef4444"} stroke={white ? "#64748b" : "#991b1b"} strokeWidth="1.8">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={x} cy={y - r * 0.75} rx={r * 0.5} ry={r * 0.7} transform={`rotate(${a} ${x} ${y})`} />
      ))}
    </g>
    <circle cx={x} cy={y} r={r * 0.36} fill="#facc15" stroke="#a16207" strokeWidth="1.5" />
  </g>
);
function Cross({ set, on, ms }: RigView) {
  const n = value("cross", set);
  return (
    <>
      <rect width="300" height="130" fill="#ecfccb" />
      <path d="M100 26 H200 M150 26 V62 M42 62 H258 M42 62 V74 M114 62 V74 M186 62 V74 M258 62 V74" fill="none" stroke="#64748b" strokeWidth="3" />
      {[set.one, set.two].map((p, i) => (
        <g key={i}>
          <Bloom x={i ? 214 : 86} y={26} r={18} white={p === "white"} />
          {p === "hidden" && <circle cx={i ? 238 : 62} cy="44" r="7" fill="#fff" stroke="#64748b" strokeWidth="2" strokeDasharray="3 2" />}
        </g>
      ))}
      <Then on={on} ms={ms}>
        {[0, 1, 2, 3].map((i) => (
          <Bloom key={i} x={42 + i * 72} y={94} r={14} white={i >= 4 - n} />
        ))}
      </Then>
    </>
  );
}

export const PAST_VIEWS: Record<keyof typeof PAST_TESTS, (p: RigView) => ReactNode> = { drain: Drain, strata: Strata, horse: Horse, kin: Kin, suspect: Suspect, cliff: Cliff, pups: Pups, passed: Passed, cross: Cross };
