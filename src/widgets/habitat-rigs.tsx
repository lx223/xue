// More things on the test bench: how living things suit the place where they live. See rigs.tsx.
import type { ReactNode } from "react";
import type { IconName } from "../core/content/icon-names";
import type { HABITAT_TESTS } from "../core/making/habitat-tests";
import { THINGS } from "../core/making/things";
import { Glide, Icon, move, type RigView, value } from "./rig-parts";
import { ThingPic } from "./things-pics";

const Waves = ({ from, fill = "#38bdf8" }: { from: number; fill?: string }) => (
  <>
    <rect y={from} width="300" height={130 - from} fill={fill} />
    <path d={[from + 4, from + 26].map((y) => `M0 ${y} q12 -6 25 0 ${"t25 0 ".repeat(11)}`).join(" ")} fill="none" stroke="#e0f2fe" strokeWidth="3" />
  </>
);
const Pic = ({ id, x, y, size }: { id: string; x: number; y: number; size: number }) => {
  const { icon } = THINGS[id];
  if (icon) return <Icon name={icon} x={x} y={y} size={size} />;
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 100 100">
      <ThingPic id={id} />
    </svg>
  );
};
const Mark = ({ good, x, y }: { good: boolean; x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <circle r="17" fill="#fff" stroke="none" />
    <path d={good ? "M-8 0 L-2 8 L9 -8" : "M-7 -7 L7 7 M7 -7 L-7 7"} stroke={good ? "#15803d" : "#b91c1c"} />
  </g>
);
/** Something that fades in once the test is done. */
const Then = ({ on, ms, children }: { on: boolean; ms: number; children: ReactNode }) => (on ? <g style={{ animation: `rig-show 0.3s ${ms}ms both` }}>{children}</g> : null);

function Travel({ set, on, ms }: RigView) {
  const { who, how } = set;
  const far = value("travel", set);
  const start = who === "owl" && how !== "fly" ? 20 : how === "swim" ? 62 : how === "fly" ? 60 : 58;
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      {how === "swim" ? <Waves from={78} /> : <rect y="100" width="300" height="30" fill="#86efac" />}
      {who === "fish" && how !== "swim" && <ellipse cx="34" cy="104" rx="33" ry="13" fill="#38bdf8" />}
      {who === "owl" && how !== "fly" && <path d="M0 66 H72" stroke="#92400e" strokeWidth="8" strokeLinecap="round" />}
      <path d="M284 0 V130" stroke="#dc2626" strokeWidth="4" strokeDasharray="8 7" />
      <Glide on={on && far > 0} ms={ms} x={far * 11.2} y={how === "fly" && far > 0 ? -40 : 0} ease="linear">
        <Icon name={who as IconName} x={8} y={who === "fish" ? (how === "swim" ? 84 : 78) : start} size={who === "fish" ? 38 : 46} flip={who !== "penguin"} />
      </Glide>
    </>
  );
}

const PLACES: Record<string, [sky: string, ground: string]> = { arctic: ["#dbeafe", "#f8fafc"], desert: ["#fef3c7", "#e9c46a"], wood: ["#bbd7a8", "#8b6a47"], mountain: ["#dbeafe", "#f8fafc"] };
const COATS: Record<string, string> = { white: "#ffffff", sandy: "#e3b857", brown: "#8a6844" };
function Beast({ set, on, ms }: RigView) {
  const { place, coat, feet, colour } = set;
  const [sky, ground] = PLACES[place];
  const fur = COATS[colour];
  const line = colour === "brown" ? "#3f2a14" : "#64748b";
  const sinks = feet === "small" && place !== "wood";
  const tuft = (from: number, to: number, y: number, up: number) => `M${from} ${y} ${Array.from({ length: Math.round((to - from) / 8) }, () => `l4 ${-up} l4 ${up}`).join(" ")}`;
  return (
    <>
      <rect width="300" height="130" fill={sky} />
      {place === "arctic" && [40, 95, 210, 262].map((x, i) => <Icon key={x} name="snowflake" x={x} y={8 + (i % 2) * 18} size={18} />)}
      {place === "desert" && <Icon name="sun" x={244} y={4} size={46} />}
      {place === "wood" && [6, 232].map((x) => <Icon key={x} name="deciduous-tree" x={x} y={14} size={76} />)}
      <Glide on={on && sinks} ms={ms} y={13}>
        <g stroke={line} strokeWidth="2.5" fill={fur} strokeLinejoin="round">
          {[112, 136, 168, 192].map((x) => (
            <g key={x}>
              <rect x={x - 6} y="80" width="12" height="26" />
              <ellipse cx={x + (feet === "wide" ? 3 : 1)} cy="107" rx={feet === "wide" ? 13 : 6} ry="5" />
            </g>
          ))}
          <ellipse cx="152" cy="66" rx="54" ry="27" />
          <circle cx="212" cy="50" r="19" />
          <circle cx="200" cy="33" r="6" />
          <circle cx="219" cy="32" r="6" />
          {coat === "thick" && <path d={`${tuft(104, 200, 44, 9)} ${tuft(106, 200, 90, -9)}`} />}
        </g>
        <circle cx="217" cy="46" r="2.6" fill="#111827" />
        <ellipse cx="230" cy="52" rx="4" ry="3" fill="#111827" />
      </Glide>
      <path d={`M0 108 H300 V130 H0Z`} fill={ground} />
      <Then on={on} ms={ms}>
        {place === "arctic" && coat === "thin" && <path d="M92 50 l-6 6 l6 6 l-6 6 M240 34 l6 6 l-6 6 l6 6" fill="none" stroke="#1d4ed8" strokeWidth="3" strokeLinecap="round" />}
        {place === "desert" && coat === "thick" && [236, 246, 180].map((x, i) => <Icon key={x} name="droplet" x={x} y={26 + i * 8} size={14} />)}
      </Then>
    </>
  );
}

function Grower({ set, on, ms }: RigView) {
  const { plant, place } = set;
  const well = value("grower", set) > 5;
  const wet = place === "pond" || place === "sea";
  const base = plant === "seaweed" || (plant === "lily" && !wet) ? 112 : plant === "lily" ? 84 : wet ? 118 : 110;
  const pic = plant === "seaweed" ? <Pic id="seaweed" x={120} y={base - 62} size={60} /> : <Icon name={plant === "cactus" ? "cactus" : plant === "lily" ? "lotus" : "evergreen-tree"} x={plant === "lily" ? 128 : 118} y={base - (plant === "lily" ? 40 : 64)} size={plant === "lily" ? 44 : 64} />;
  return (
    <>
      <rect width="300" height="130" fill={wet ? "#e0f2fe" : PLACES[place][0]} />
      {place === "desert" && <Icon name="sun" x={244} y={4} size={46} />}
      {place === "mountain" && <path d="M0 108 L60 26 L116 96 L190 18 L300 108Z" fill="#94a3b8" />}
      {place === "mountain" && <path d="M42 50 L60 26 L79 50 L66 46 L58 54Z M164 45 L190 18 L222 45 L200 40 L186 50Z" fill="#fff" />}
      {wet ? <Waves from={plant === "seaweed" ? 34 : 72} fill={place === "sea" ? "#0ea5e9" : "#67c5a5"} /> : <rect y="104" width="300" height="26" fill={PLACES[place][1]} />}
      {plant === "lily" && <ellipse cx="150" cy={base} rx="34" ry="7" fill="#15803d" />}
      <g className="rig-move" style={on ? { ...move(on, ms, well ? "scale(1.12)" : "rotate(58deg) scale(0.75)", { at: [150, base] }), filter: well ? undefined : "grayscale(0.9)" } : undefined}>
        {pic}
      </g>
      {place === "mountain" && [30, 90, 214, 270].map((x, i) => <Icon key={x} name="snowflake" x={x} y={60 + (i % 2) * 18} size={14} />)}
      <Then on={on} ms={ms}>
        <Mark good={well} x={222} y={74} />
      </Then>
    </>
  );
}

function Log({ set, on, ms }: RigView) {
  const log = set.place === "log";
  const damp = Math.round(value("log", set) / 2);
  return (
    <>
      <rect width="300" height="130" fill={log ? "#5b4632" : "#fef3c7"} />
      {log ? (
        <>
          <rect x="20" y="4" width="260" height="46" rx="22" fill="#92400e" />
          <circle cx="258" cy="27" r="17" fill="#d6a77a" />
          <circle cx="258" cy="27" r="9" fill="none" stroke="#92400e" strokeWidth="2" />
          <rect y="112" width="300" height="18" fill="#3b2a1a" />
          {[30, 74, 206, 246].map((x) => <Icon key={x} name="fallen-leaf" x={x} y={92} size={26} />)}
        </>
      ) : (
        <>
          <Icon name="sun" x={236} y={2} size={56} />
          <path d="M60 118 q10 -34 90 -34 q80 0 92 34Z" fill="#a8a29e" stroke="#78716c" strokeWidth="2" />
        </>
      )}
      <Pic id={set.who} x={122} y={log ? 62 : 38} size={52} />
      <Then on={on} ms={ms}>
        {Array.from({ length: damp }, (_, i) => <Icon key={i} name="droplet" x={96 + i * 22} y={log ? 54 : 22} size={16} />)}
      </Then>
    </>
  );
}

function Huddle({ set, on, ms }: RigView) {
  const { who, many, turns } = set;
  const rows = many === "1" ? [1] : many === "4" ? [2, 2] : [5, 6, 7, 6, 5];
  const size = many === "50" ? 25 : 38;
  const bees = who === "bees";
  const middle = (r: number, i: number) => many === "50" && r > 0 && r < 4 && i > 0 && i < rows[r] - 1;
  const warm = (r: number, i: number) => (many === "50" ? (turns === "yes" ? "#fb923c" : middle(r, i) ? "#ea580c" : "#60a5fa") : many === "4" ? "#fcd34d" : "#60a5fa");
  return (
    <>
      <rect width="300" height="130" fill={bees ? "#fde68a" : "#dbeafe"} />
      {bees ? <rect x="10" y="4" width="280" height="122" rx="14" fill="none" stroke="#b45309" strokeWidth="6" /> : <rect y="112" width="300" height="18" fill="#f8fafc" />}
      {!bees && [12, 48, 250, 276].map((x, i) => <Icon key={x} name="snowflake" x={x} y={10 + (i % 2) * 40} size={18} />)}
      {rows.flatMap((n, r) =>
        Array.from({ length: n }, (_, i) => {
          const [x, y] = [150 + (i - (n - 1) / 2) * size * 0.92, 65 + (r - (rows.length - 1) / 2) * size * 0.9];
          return (
            <g key={`${r} ${i}`}>
              <Then on={on} ms={ms / 2}>
                <circle cx={x} cy={y} r={size * 0.52} fill={warm(r, i)} />
              </Then>
              <Icon name={bees ? "honeybee" : "penguin"} x={x - size * 0.42} y={y - size * 0.42} size={size * 0.84} />
            </g>
          );
        }),
      )}
    </>
  );
}

function Watch({ set, on, ms }: RigView) {
  const many = +set.many;
  const left = many === 20 ? 206 : many === 5 ? 214 : 226;
  const gap = value("watch", set) * 1.1;
  return (
    <>
      <rect width="300" height="130" fill="#fef9c3" />
      <rect y="66" width="300" height="64" fill="#d9c25a" />
      <Icon name="sun" x={8} y={4} size={34} />
      {Array.from({ length: Math.min(many, 14) }, (_, i) => <Icon key={i} name="zebra" x={left + (many === 1 ? 18 : (i % 3) * 25)} y={many === 1 ? 62 : 32 + Math.floor(i / 3) * 18} size={many === 1 ? 42 : 30} />)}
      <Glide on={on} ms={ms} x={left - gap - 46}>
        <Icon name="lion" x={4} y={66} size={36} />
        <path d="M2 104 l5 -14 l4 14 l5 -16 l5 16 l4 -12 l5 12 l5 -15 l5 15" fill="none" stroke="#a16207" strokeWidth="2.5" />
      </Glide>
      <Then on={on} ms={ms}>
        <text x={left + 24} y={26} fontSize="26" fontWeight="900" fill="#b91c1c" textAnchor="middle">!</text>
        <path d={`M${left - gap - 2} 118 H${left}`} stroke="#1f2937" strokeWidth="2.5" />
        <path d={`M${left - gap - 2} 112 v12 M${left} 112 v12`} stroke="#1f2937" strokeWidth="2.5" />
      </Then>
    </>
  );
}

function Shoal({ set, on, ms }: RigView) {
  const many = +set.many;
  const shown = Math.min(many, 48);
  return (
    <>
      <Waves from={0} />
      {Array.from({ length: shown }, (_, i) => {
        const size = many === 1 ? 34 : many === 10 ? 26 : 19;
        const across = many === 1 ? 1 : many === 10 ? 4 : 10;
        const row = Math.floor(i / across);
        return <Icon key={i} name="fish" x={many === 1 ? 190 : many === 10 ? 160 + (i % 4) * 32 + (row % 2) * 10 : 96 + (i % 10) * 19 + (row % 2) * 8} y={many === 1 ? 48 : many === 10 ? 24 + row * 30 : 8 + row * 24} size={size} flip />;
      })}
      <Glide on={on} ms={ms} x={many === 1 ? 130 : many === 10 ? 86 : 36} y={many === 1 ? 0 : 6}>
        <Icon name="seal" x={6} y={38} size={52} flip />
      </Glide>
    </>
  );
}

const BEAKS: Record<string, string> = {
  spear: "M92 42 L186 58 L92 62Z",
  thick: "M90 34 Q130 40 128 58 Q112 66 90 68Z",
  sieve: "M90 44 Q130 46 166 50 Q176 58 164 64 Q126 66 90 62Z",
  straw: "M92 46 Q150 42 186 70 Q148 54 92 56Z",
};
function Beak({ set, on, ms }: RigView) {
  const { beak, food } = set;
  const eaten = value("beak", set);
  const tip = beak === "thick" ? 128 : beak === "sieve" ? 166 : 184;
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      {(food === "fish" || food === "pond") && <Waves from={74} fill={food === "pond" ? "#67c5a5" : "#38bdf8"} />}
      {food === "seeds" && <rect y="100" width="300" height="30" fill="#d6a77a" />}
      <path d="M0 130 Q10 70 40 60 L70 80 Q50 100 48 130Z" fill="#6d5bd0" />
      <circle cx="68" cy="52" r="30" fill="#7c6ae0" stroke="#4338ca" strokeWidth="2" />
      <path d={BEAKS[beak]} fill="#f59e0b" stroke="#92400e" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="78" cy="44" r="6" fill="#fff" />
      <circle cx="80" cy="44" r="3" fill="#111827" />
      {food === "nectar" ? (
        <Glide on={on && eaten > 5} ms={ms} x={-46} y={-4}>
          <path d="M250 140 Q250 104 240 84" stroke="#15803d" strokeWidth="6" fill="none" />
          <Icon name="hibiscus" x={206} y={40} size={62} />
        </Glide>
      ) : (
        <Glide on={on && eaten > 5} ms={ms} x={tip - 214} y={food === "seeds" ? -52 : -38}>
          {food === "fish" ? (
            <Icon name="fish" x={196} y={82} size={36} />
          ) : (
            [0, 1, 2, 3, 4, 5].map((i) => (food === "seeds" ? <ellipse key={i} cx={206 + i * 11} cy={104 - (i % 2) * 5} rx="7" ry="5" fill="#78350f" stroke="#451a03" /> : <circle key={i} cx={200 + i * 12} cy={96 + (i % 3) * 8} r="3" fill="#b91c1c" />))
          )}
        </Glide>
      )}
      <Then on={on} ms={ms}><Mark good={eaten > 5} x={272} y={24} /></Then>
    </>
  );
}

function Thirst({ set, on, ms }: RigView) {
  const { leaves, stem, roots } = set;
  const wide = stem === "fat" ? 26 : 9;
  const left = value("thirst", set) / (stem === "fat" ? 9 : 4);
  return (
    <>
      <rect width="300" height="86" fill="#fef3c7" />
      <Icon name="sun" x={244} y={2} size={48} />
      <rect y="84" width="300" height="46" fill="#e9c46a" />
      <path d={roots === "wide" ? "M150 86 Q90 92 26 98 M150 86 Q210 92 274 98 M150 88 Q110 102 64 110 M150 88 Q190 102 236 110" : "M150 86 L138 104 M150 86 V108 M150 86 L162 104"} fill="none" stroke="#92400e" strokeWidth="4" strokeLinecap="round" />
      {leaves === "big" && <g fill="#4ade80" stroke="#166534" strokeWidth="2">{[[-1, 34], [1, 26], [-1, 62], [1, 56]].map(([side, y]) => <ellipse key={y} cx={150 + side * (wide + 26)} cy={y} rx="28" ry="11" />)}</g>}
      <rect x={150 - wide} y="12" width={wide * 2} height="76" rx={wide} fill="#22c55e" stroke="#166534" strokeWidth="2.5" />
      <g className="rig-move" style={move(on, ms, `scaleY(${on ? Math.max(0.04, Math.min(1, left)) : 1})`, { at: [150, 84] })}>
        <rect x={150 - wide + 5} y="24" width={wide * 2 - 10 || 4} height="60" rx={Math.min(8, wide - 5)} fill="#38bdf8" />
      </g>
      {leaves === "spines" && <path d={[22, 38, 54, 70].map((y) => `M${150 - wide} ${y} l-10 -4 M${150 - wide} ${y} l-10 4 M${150 + wide} ${y} l10 -4 M${150 + wide} ${y} l10 4`).join(" ")} stroke="#57534e" strokeWidth="2" strokeLinecap="round" />}
    </>
  );
}

function Snow({ set, on, ms }: RigView) {
  const cone = set.shape === "cone";
  return (
    <>
      <rect width="300" height="130" fill="#bfdbfe" />
      <rect y="112" width="300" height="18" fill="#f8fafc" />
      <rect x="144" y={cone ? 96 : 50} width="12" height={cone ? 20 : 66} fill="#92400e" />
      {cone ? (
        <>
          <path d="M150 8 L104 98 H196Z" fill="#15803d" />
          <Glide on={on} ms={ms} y={74}>
            <path d="M150 4 L136 32 Q143 26 150 32 Q157 26 164 32Z" fill="#fff" stroke="#94a3b8" />
          </Glide>
          {[-1, 1].map((side) => (
            <Glide key={side} on={on} ms={ms} x={side * 30} y={44}>
              <path d={`M${150 + side * 18} 40 L${150 + side * 42} 88 l${-side * 14} 0 L${150 + side * 10} 44Z`} fill="#fff" stroke="#94a3b8" />
            </Glide>
          ))}
        </>
      ) : (
        <>
          <Limb side={-1} />
          <g className="rig-move" style={move(on, ms, "rotate(38deg)", { at: [156, 52] })}>
            <Limb side={1} />
          </g>
        </>
      )}
      {[20, 62, 224, 268].map((x, i) => <Icon key={x} name="snowflake" x={x} y={12 + (i % 2) * 34} size={18} />)}
    </>
  );
}
/** One flat branch, with snow on it. */
const Limb = ({ side }: { side: number }) => (
  <>
    <path d={`M150 54 h${side * 92}`} stroke="#92400e" strokeWidth="8" strokeLinecap="round" />
    <ellipse cx={150 + side * 58} cy="46" rx="46" ry="12" fill="#15803d" />
    <ellipse cx={150 + side * 58} cy="32" rx="46" ry="12" fill="#fff" stroke="#94a3b8" />
  </>
);

export const HABITAT_VIEWS: Record<keyof typeof HABITAT_TESTS, (p: RigView) => ReactNode> = { travel: Travel, beast: Beast, grower: Grower, log: Log, huddle: Huddle, watch: Watch, shoal: Shoal, beak: Beak, thirst: Thirst, snow: Snow };
