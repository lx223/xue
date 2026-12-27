// More things on the test bench: plants, and the tests that children do in class. See rigs.tsx.
import type { CSSProperties, ReactNode } from "react";
import type { IconName } from "../core/content/icon-names";
import type { FAIR_TESTS } from "../core/making/fair-tests";
import { Glide, Icon, move, type RigView, value } from "./rig-parts";

const Say = ({ x, y, children, fill = "#1f2937" }: { x: number; y: number; children: ReactNode; fill?: string }) => (
  <text x={x} y={y} textAnchor="middle" fontSize="13" fontWeight="800" fill={fill}>
    {children}
  </text>
);
/** Something that grows from nothing, or shrinks, about a point. */
const Grow = ({ on, ms, at, from = 0, to = 1, axis = "", children }: { on: boolean; ms: number; at: [number, number]; from?: number; to?: number; axis?: "X" | "Y" | ""; children: ReactNode }) => (
  <g className="rig-move" style={move(on, ms, `scale${axis}(${to})`, { from: `scale${axis}(${from})`, at })}>
    {children}
  </g>
);

const SKY: Record<string, string> = { sun: "#bae6fd", light: "#bae6fd", shade: "#cbd5e1", dark: "#1e1b4b" };
function Sky({ light }: { light: string }) {
  return (
    <>
      <rect width="300" height="130" fill={SKY[light]} />
      {light !== "dark" && <Icon name={light === "shade" ? "sun-behind-cloud" : "sun"} x={248} y={4} size={42} />}
    </>
  );
}

/** One plant, growing up from (0, 0). Weak ones are yellow and small; `droops`: it has fallen over; `thin`: tall and pale from the dark. */
function PlantOf({ kind, health, droops, thin }: { kind: string; health: number; droops: boolean; thin: boolean }) {
  const green = thin ? "#d9f99d" : health >= 0.7 ? "#16a34a" : health >= 0.45 ? "#65a30d" : "#ca8a04";
  if (kind === "cactus") {
    const wide = health >= 0.7 ? 11 : 7;
    return (
      <g fill="none" stroke={green} strokeLinecap="round" strokeWidth={wide * 2} transform={droops || health < 0.2 ? "rotate(24)" : undefined}>
        <path d="M0 -6 V-46" />
        <path d="M-22 -30 v4 q0 8 12 8 M22 -38 v4 q0 8 -12 8" strokeWidth={wide} />
        {health >= 0.7 && <circle cx="0" cy="-60" r="4" fill="#f472b6" stroke="#f472b6" strokeWidth="4" />}
      </g>
    );
  }
  if (kind === "fern") {
    const long = 26 + health * 26;
    return (
      <g stroke={green} strokeWidth="3" fill="none" strokeLinecap="round">
        {[-80, -50, -18, 18, 50, 80].map((turn) => (
          <g key={turn} transform={`rotate(${droops ? turn * 1.3 : turn})`}>
            <path d={`M0 0 V${-long}`} />
            {[0.3, 0.45, 0.6, 0.75, 0.9].map((up) => (
              <path key={up} d={`M0 ${-long * up} l${-9 * (1.1 - up) - 3} -6 M0 ${-long * up} l${9 * (1.1 - up) + 3} -6`} />
            ))}
          </g>
        ))}
      </g>
    );
  }
  const tall = thin ? 66 : 26 + health * 40;
  const leaf = thin ? 5 : 6 + health * 8;
  return (
    <g transform={droops ? "rotate(62)" : undefined}>
      <path d={`M0 0 V${-tall}`} stroke={green} strokeWidth={thin ? 2 : 4} strokeLinecap="round" />
      {[0.4, 0.7, 1].map((up) => (
        <g key={up} fill={green} stroke="#14532d" strokeWidth="0.8">
          <ellipse cx={-leaf} cy={-tall * up} rx={leaf} ry={leaf * 0.5} transform={`rotate(${droops ? -40 : 20} 0 ${-tall * up})`} />
          <ellipse cx={leaf} cy={-tall * up} rx={leaf} ry={leaf * 0.5} transform={`rotate(${droops ? 40 : -20} 0 ${-tall * up})`} />
        </g>
      ))}
    </g>
  );
}
function Plant({ set, on, ms }: RigView) {
  const many = set.pot === "many";
  const plants = (health: number, tested: boolean) =>
    (many ? [-36, -28, -20, -12, -4, 4, 12, 20, 28, 36] : [0]).map((x) => (
      <g key={x} transform={`translate(${150 + x} 88) scale(${many ? 0.62 : 0.98})`}>
        <PlantOf kind={set.kind} health={health} droops={tested && set.water === "none" && set.kind !== "cactus"} thin={tested && set.light === "dark" && set.kind === "bean"} />
      </g>
    ));
  const after = set.when === "day" ? 0.5 : value("plant", set) / 10;
  const style = { animationDuration: `${ms}ms` };
  return (
    <>
      <Sky light={set.light} />
      <rect y="122" width="300" height="8" fill="#a8743f" />
      <g className="rig-out" data-on={on || undefined} style={style}>
        {plants(0.5, false)}
      </g>
      {on && (
        <g className="rig-in" style={style}>
          {plants(after, set.when !== "day")}
        </g>
      )}
      <path d="M104 86 H196 L186 124 H114Z" fill="#ea580c" />
      <path d="M100 82 H200 V92 H100Z" fill="#c2410c" />
      <path d="M106 84 H194" stroke={set.soil === "sand" ? "#fde68a" : "#451a03"} strokeWidth="4" />
      {set.water === "none" ? null : (set.water === "little" ? [40] : [22, 40, 58]).map((x) => <Icon key={x} name="droplet" x={x - 9} y={90} size={18} />)}
      <Say x={40} y={84} fill={set.light === "dark" ? "#fff" : undefined}>
        {set.water === "none" ? "no water" : "water"}
      </Say>
    </>
  );
}
function Seed({ set, on, ms }: RigView) {
  const up = value("seed", set);
  return (
    <>
      <Sky light={set.light} />
      {set.warm === "cold" && <Icon name="snowflake" x={8} y={8} size={34} />}
      <rect x="40" y="66" width="220" height="58" rx="6" fill={set.water === "some" ? "#451a03" : "#92400e"} stroke="#e2e8f0" strokeWidth="4" />
      {Array.from({ length: 10 }, (_, i) => {
        const x = 59 + i * 20.2;
        return (
          <g key={i}>
            {i < up && (
              <Grow on={on} ms={ms} at={[x, 88]}>
                <path d={`M${x} 88 V48 M${x} 90 q-4 12 1 26`} stroke={set.light === "dark" ? "#fef08a" : "#4ade80"} strokeWidth="3" fill="none" />
                <path d={`M${x} 48 q-9 -8 -8 2 q4 4 8 -2 q9 -8 8 2 q-4 4 -8 -2`} fill={set.light === "dark" ? "#fef08a" : "#4ade80"} />
              </Grow>
            )}
            <ellipse cx={x} cy="88" rx="6" ry="4" fill="#fcd34d" stroke="#78350f" />
          </g>
        );
      })}
    </>
  );
}
function Celery({ set, on, ms }: RigView) {
  const high = (value("celery", set) / 25) * 84;
  const [leaves, blue] = [set.leaves === "on", high > 80];
  return (
    <>
      <rect y="124" width="300" height="6" fill="#a8743f" />
      <path d="M128 122 V34 q22 -8 44 0 V122Z" fill="#bbf7d0" stroke="#4d7c0f" strokeWidth="2" />
      {leaves && <path d="M134 34 q-34 -6 -22 -26 q14 2 24 14 q0 -20 14 -20 q14 0 14 20 q10 -12 24 -14 q12 20 -22 26Z" fill={on && blue ? "#5eead4" : "#4ade80"} stroke="#4d7c0f" strokeWidth="2" style={{ transition: on ? `fill 400ms ${ms - 300}ms` : undefined }} />}
      <Grow on={on} ms={ms} at={[150, 120]} axis="Y">
        {[138, 146, 154, 162].map((x) => (
          <rect key={x} x={x - 1.5} y={120 - high} width="3" height={high} fill="#1d4ed8" />
        ))}
      </Grow>
      <path d="M104 78 V124 H196 V78" fill="none" stroke="#94a3b8" strokeWidth="3" />
      <rect x="106" y="96" width="88" height="27" fill="#2563eb" opacity="0.6" />
      {[0, 10, 20].map((cm) => (
        <g key={cm}>
          <path d={`M214 ${120 - cm * 3.36} h10`} stroke="#1f2937" strokeWidth="2" />
          <Say x={244} y={125 - cm * 3.36}>
            {cm} cm
          </Say>
        </g>
      ))}
    </>
  );
}
const SEEDS: Record<string, ReactNode> = {
  dandelion: <path d="M0 14 V0 M0 0 L-12 -8 M0 0 L-6 -13 M0 0 V-14 M0 0 L6 -13 M0 0 L12 -8" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />,
  sycamore: <path d="M0 0 q-22 -14 -26 2 q12 8 26 2 q22 -14 26 2 q-12 8 -26 2Z" fill="#d97706" stroke="#78350f" />,
  burr: (
    <>
      <path d={Array.from({ length: 12 }, (_, i) => `M0 0 L${Math.cos((i * Math.PI) / 6) * 15} ${Math.sin((i * Math.PI) / 6) * 15}`).join(" ")} stroke="#78350f" strokeWidth="2.5" />
      <circle r="9" fill="#a16207" />
    </>
  ),
  berry: <Icon name="cherries" x={-15} y={-15} size={30} />,
  coconut: <Icon name="coconut" x={-16} y={-16} size={32} />,
};
const GOES: Record<string, string> = { dandelion: "wind", sycamore: "wind", burr: "animal", berry: "animal", coconut: "sea" };
const CARRIERS: Record<string, IconName> = { wind: "wind-face", animal: "fox", sea: "water-wave" };
function Spread({ set, on, ms }: RigView) {
  const rides = GOES[set.seed] === set.by;
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <rect y="110" width="300" height="20" fill={set.by === "sea" ? "#60a5fa" : "#86efac"} />
      {set.by === "sea" && <rect y="106" width="120" height="24" fill="#fde68a" />}
      <Icon name={set.seed === "coconut" ? "palm-tree" : "deciduous-tree"} x={30} y={24} size={86} />
      <Glide on={on} ms={ms} x={set.by === "wind" ? 14 : 190} ease="ease-in-out">
        <Icon name={CARRIERS[set.by]} x={set.by === "wind" ? 0 : 44} y={set.by === "wind" ? 40 : 74} size={40} flip={set.by === "animal"} />
      </Glide>
      <Glide on={on} ms={ms} x={rides ? 180 : 0} y={rides && set.by === "wind" ? -20 : 0} ease="ease-in-out">
        <g transform={`translate(${set.by === "wind" ? 98 : 84} ${set.by === "wind" ? 74 : 90})`}>{SEEDS[set.seed]}</g>
      </Glide>
    </>
  );
}
function Ramp({ set, on, ms }: RigView) {
  const high = +set.blocks * 13;
  const lean = (Math.atan(high / 74) * 180) / Math.PI;
  const far = 58 + value("ramp", set) * 2.25;
  return (
    <>
      <rect y="100" width="300" height="30" fill={set.floor === "carpet" ? "#c4b5fd" : "#d6a26a"} />
      {Array.from({ length: +set.blocks }, (_, i) => (
        <rect key={i} x="4" y={87 - i * 13} width="26" height="13" fill="#38bdf8" stroke="#075985" />
      ))}
      <path d={`M4 ${100 - high} L84 100`} stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
      {[0, 20, 40, 60, 80].map((cm) => (
        <Say key={cm} x={96 + cm * 2.25} y={120}>
          {cm}
        </Say>
      ))}
      <g className="rig-move" style={{ ...move(on, ms, `translate(${far}px, 0) rotate(0deg)`, { from: `translate(0, ${-high}px) rotate(${lean}deg)`, at: [4, 100] }), "--mid": "translate(80px, 0) rotate(0deg)", animationName: on ? "rig-roll" : undefined } as CSSProperties}>
        <g style={set.car === "blue" ? { filter: "hue-rotate(215deg)" } : undefined}>
          <Icon name="automobile" x={4} y={62} size={40} flip />
        </g>
      </g>
    </>
  );
}
function Soak({ set, on, ms }: RigView) {
  const side = set.size === "big" ? 96 : 62;
  const wet = Math.sqrt(value("soak", set) / 20) * 46;
  const colour = { writing: "#ffffff", tissue: "#fce7f3", kitchen: "#fef9c3" }[set.paper];
  return (
    <>
      <rect width="300" height="130" fill="#e7d3b8" />
      <rect x={150 - side / 2} y={66 - side / 2} width={side} height={side} fill={colour} stroke="#94a3b8" strokeWidth="2" />
      {set.paper === "writing" && <path d={[0.25, 0.4, 0.55, 0.7].map((d) => `M${150 - side / 2} ${66 - side / 2 + side * d} h${side}`).join(" ")} stroke="#93c5fd" strokeWidth="1.5" />}
      {set.paper === "kitchen" && <path d={[0.2, 0.4, 0.6, 0.8].map((d) => `M${150 - side / 2} ${66 - side / 2 + side * d} h${side} M${150 - side / 2 + side * d} ${66 - side / 2} v${side}`).join(" ")} stroke="#fde047" strokeWidth="2" strokeDasharray="3 4" />}
      <Grow on={on} ms={ms} at={[150, 66]}>
        <circle cx="150" cy="66" r={wet} fill="#38bdf8" opacity="0.65" />
      </Grow>
      <Icon name="droplet" x={138} y={4} size={24} />
    </>
  );
}
function Ice({ set, on, ms }: RigView) {
  const size = set.size === "big" ? 66 : 44;
  const wool = set.wrap === "wool";
  return (
    <>
      <Sky light={set.place} />
      <rect y="112" width="300" height="18" fill="#a8743f" />
      <Grow on={on} ms={ms} at={[150, 112]} axis="X">
        <ellipse cx="150" cy="112" rx={size} ry="6" fill="#7dd3fc" />
      </Grow>
      <Grow on={on} ms={ms} at={[150, 112]} from={1} to={0}>
        <Icon name="ice" x={150 - size / 2} y={112 - size} size={size} />
        {set.wrap !== "bare" && (
          <>
            <rect x={148 - size / 2} y={112 - size * 0.62} width={size + 4} height={size * 0.62} rx={wool ? 10 : 2} fill={wool ? "#f472b6" : "#cbd5e1"} stroke={wool ? "#9d174d" : "#64748b"} strokeWidth="2" />
            <path d={wool ? `M${152 - size / 2} ${112 - size * 0.4} q4 -6 8 0 ${"t8 0 ".repeat(size / 8 - 2)}M${152 - size / 2} ${112 - size * 0.18} q4 -6 8 0 ${"t8 0 ".repeat(size / 8 - 2)}` : `M${150 - size / 4} ${112 - size * 0.6} l8 ${size * 0.5} M${150 + size / 5} ${112 - size * 0.6} l-7 ${size * 0.5}`} fill="none" stroke={wool ? "#fbcfe8" : "#f8fafc"} strokeWidth="2.5" />
          </>
        )}
      </Grow>
    </>
  );
}
function Cloth({ set, on, ms }: RigView) {
  return (
    <>
      <Sky light="sun" />
      <path d="M0 30 Q150 44 300 30" fill="none" stroke="#475569" strokeWidth="3" />
      <Icon name="t-shirt" x={112} y={30} size={74} />
      <Grow on={on} ms={ms} at={[150, 100]} from={1} to={0}>
        {[124, 149, 174].map((x, i) => (
          <Icon key={x} name="droplet" x={x - 9} y={98 + (i % 2) * 8} size={18} />
        ))}
      </Grow>
      <rect x="14" y="54" width="62" height="28" rx="8" fill="#fff" stroke="#dc2626" strokeWidth="3" />
      <Say x={45} y={73}>{set.warm} °C</Say>
    </>
  );
}
function Slope({ set, on, ms }: RigView) {
  const { cover } = set;
  const spots = [40, 78, 116, 154];
  const top = (x: number) => 40 + (x - 0) * 0.36;
  return (
    <>
      <rect width="300" height="130" fill="#cbd5e1" />
      <Icon name="cloud-with-rain" x={56} y={2} size={set.rain === "heavy" ? 52 : 34} />
      <path d="M0 40 L206 114 H300 V130 H0Z" fill="#92400e" />
      <rect x="236" y="112" width="64" height="18" fill="#60a5fa" />
      <Grow on={on} ms={ms} at={[218, 118]} to={Math.sqrt(value("slope", set) / 90)}>
        <path d="M176 118 q14 -34 42 -30 q34 2 44 30Z" fill="#78350f" stroke="#451a03" strokeWidth="2" />
      </Grow>
      {(cover === "net" || cover === "both") && <path d={`M4 38 L190 105 M0 46 L186 113 ${[10, 34, 58, 82, 106, 130, 154, 178].map((x) => `M${x} ${top(x) - 3} l6 14 M${x + 10} ${top(x + 10) - 2} l-10 9`).join(" ")}`} stroke="#fef3c7" strokeWidth="2" />}
      {(cover === "plants" || cover === "both") && spots.map((x) => <Icon key={x} name="herb" x={x - 14} y={top(x) - 24} size={28} />)}
    </>
  );
}
function Bridge({ set, on, ms }: RigView) {
  const { shape } = set;
  const holds = value("bridge", set);
  const thick = 2 + +set.sheets * 1.6;
  const path = { flat: "M56 72 H244", arch: "M62 100 Q150 34 238 100", zigzag: `M56 72 ${"l6 -12 l6 12 ".repeat(15)}l8 0` }[shape]!;
  const box = 14 + Math.sqrt(holds) * 1.2;
  const top = { flat: 71, arch: 66, zigzag: 60 }[shape]!;
  return (
    <>
      <rect y="122" width="300" height="8" fill="#a8743f" />
      <rect x="20" y="74" width="50" height="48" fill="#1d4ed8" />
      <rect x="230" y="74" width="50" height="48" fill="#1d4ed8" />
      <path d={path} fill="none" stroke="#fff" strokeWidth={thick + 2.5} />
      <path d={path} fill="none" stroke="#f59e0b" strokeWidth={thick} strokeLinejoin="round" />
      <Glide on={on} ms={ms} y={22}>
        <rect x={150 - box / 2} y={top - 22 - box} width={box} height={box} rx="4" fill="#475569" />
      </Glide>
      {on && (
        <text x="206" y="30" fontSize="16" fontWeight="800" fill="#1f2937">
          {holds} g
        </text>
      )}
    </>
  );
}
function Flood({ set, on, ms }: RigView) {
  const deep = value("flood", set) * 3.4;
  return (
    <>
      <rect width="300" height="130" fill="#cbd5e1" />
      <path d="M0 30 Q50 34 96 92 V130 H0Z" fill="#65a30d" />
      {set.trees === "yes" && [4, 28, 52].map((x, i) => <Icon key={x} name="evergreen-tree" x={x} y={2 + i * 12} size={34} />)}
      <rect x="150" y="112" width="150" height="18" fill="#84cc16" />
      <Icon name="house" x={176} y={60} size={54} />
      <Icon name="house" x={236} y={60} size={54} />
      <rect x="96" y="82" width="54" height="48" fill="#2563eb" />
      <Grow on={on} ms={ms} at={[220, 112]} axis="Y">
        <rect x="150" y={112 - deep} width="150" height={deep} fill="#2563eb" opacity="0.75" />
      </Grow>
      {set.river === "bank" && <path d="M138 114 q14 -44 34 0Z" fill="#78350f" />}
      {set.river === "wall" && <rect x="148" y="50" width="13" height="64" fill="#64748b" stroke="#334155" strokeWidth="2" />}
    </>
  );
}
function Spinner({ set, on, ms, before }: RigView) {
  const wing = set.wings === "long" ? 40 : 24;
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <rect y="120" width="300" height="10" fill="#64748b" />
      {on && before % 5 === 2 && <Icon name="wind-face" x={30} y={44} size={48} />}
      <Glide on={on} ms={ms} y={66} ease="linear">
        <g className="rig-spin" data-on={on || undefined} style={{ transformOrigin: "150px 24px", animationIterationCount: Math.round(ms / 180) }}>
          <path d={`M150 24 L${150 - wing} 8 V20 L150 34 L${150 + wing} 20 V8Z`} fill="#fb923c" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
          <rect x="146" y="28" width="8" height="24" fill="#fdba74" stroke="#9a3412" strokeWidth="2" />
        </g>
      </Glide>
    </>
  );
}
function Scales({ set, on, ms }: RigView) {
  const empty = set.zero === "off" ? 5 : 0;
  return (
    <>
      <rect y="122" width="300" height="8" fill="#a8743f" />
      <path d="M92 74 H208 L224 122 H76Z" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
      <rect x="84" y="64" width="132" height="10" rx="4" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
      <rect x="112" y="84" width="76" height="28" rx="4" fill="#14532d" />
      <text x="150" y="104" textAnchor="middle" fontSize="19" fontWeight="800" fill="#bbf7d0">
        {on ? value("scales", set) : empty} g
      </text>
      {set.thing !== "nothing" && (
        <Glide on={on} ms={ms / 2} y={18}>
          <Icon name={set.thing === "egg" ? "egg" : "red-apple"} x={128} y={4} size={44} />
        </Glide>
      )}
    </>
  );
}

export const FAIR_VIEWS: Record<keyof typeof FAIR_TESTS, (p: RigView) => ReactNode> = { plant: Plant, seed: Seed, celery: Celery, spread: Spread, ramp: Ramp, soak: Soak, ice: Ice, cloth: Cloth, slope: Slope, bridge: Bridge, flood: Flood, spinner: Spinner, scales: Scales };
