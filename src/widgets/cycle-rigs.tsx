// More things on the test bench: growing up, and making new plants and animals. See rigs.tsx.
import type { ReactNode } from "react";
import type { IconName } from "../core/content/icon-names";
import type { CYCLE_TESTS } from "../core/making/cycle-tests";
import { Tadpole } from "./life-scenes";
import { Glide, Icon, Mark, type RigView, Then, value } from "./rig-parts";

const YOUNG: Record<string, [icon: IconName | "tadpole", size: number]> = { lamb: ["sheep", 44], foal: ["horse", 48], puppy: ["dog", 40], tadpole: ["tadpole", 48], caterpillar: ["bug", 56] };
const ADULT: Record<string, IconName> = { lamb: "sheep", foal: "horse", puppy: "dog", tadpole: "frog", caterpillar: "butterfly" };
function Young({ set, on, ms }: RigView) {
  const [icon, size] = YOUNG[set.baby];
  const water = set.baby === "tadpole";
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <rect y="100" width="300" height="30" fill={water ? "#38bdf8" : "#86c06c"} />
      {icon === "tadpole" ? (
        <svg x={34} y={74} width={size} height={size} viewBox="0 0 100 100">
          <Tadpole />
        </svg>
      ) : (
        <Icon name={icon} x={34} y={110 - size} size={size} />
      )}
      <path d="M112 66 H150 M140 54 L154 66 L140 78" fill="none" stroke="#475569" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {!on && <text x="206" y="88" textAnchor="middle" fontSize="60" fontWeight="800" fill="#475569">?</text>}
      <Then on={on} ms={ms}>
        <Icon name={ADULT[set.baby]} x={162} y={16} size={96} />
        <Mark good={value("young", set) === 1} x={278} y={24} />
      </Then>
    </>
  );
}

const MOTHER: Record<string, IconName> = { elephant: "elephant", blackbird: "blackbird", butterfly: "butterfly", frog: "frog" };
function Brood({ set, on, ms }: RigView) {
  const { animal, count } = set;
  const n = value("brood", set);
  const many = Math.min(n, 130);
  const grown = count === "grown";
  const across = many > 10 ? 13 : 5;
  const size = many > 10 ? 9 : 30;
  return (
    <>
      <rect width="300" height="130" fill="#ecfccb" />
      <Icon name={MOTHER[animal]} x={6} y={22} size={84} />
      <Then on={on} ms={ms}>
        {Array.from({ length: many }, (_, i) => {
          const [x, y] = [110 + (i % across) * (many > 10 ? 13.5 : 36), (many > 10 ? 8 : 46) + Math.floor(i / across) * 11.5];
          return grown || animal === "elephant" ? <Icon key={i} name={MOTHER[animal]} x={x} y={y} size={animal === "elephant" ? (grown ? 80 : 50) : 34} /> : animal === "blackbird" ? <Icon key={i} name="egg" x={x} y={y} size={size} /> : <circle key={i} cx={x + 6} cy={y + 5} r="4" fill={animal === "frog" ? "#1f2937" : "#fffbeb"} stroke={animal === "frog" ? "#7dd3fc" : "#a16207"} strokeWidth="2" />;
        })}
        {n > 130 && <text x="196" y="126" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1f2937" stroke="#ecfccb" strokeWidth="4" paintOrder="stroke">… and many more</text>}
      </Then>
    </>
  );
}

const Bloom = ({ x, y, gone = "none", dusty = true }: { x: number; y: number; gone?: string; dusty?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 30 V80" stroke="#4d7c0f" strokeWidth="6" />
    {gone !== "petals" && <path d="M-6 26 Q-48 14 -42 -28 Q-14 -18 -4 20Z M6 26 Q48 14 42 -28 Q14 -18 4 20Z" fill={gone === "sepals" ? "#c9a27e" : "#f9a8d4"} stroke={gone === "sepals" ? "#7c4a14" : "#be185d"} strokeWidth="2.5" strokeLinejoin="round" />}
    {gone !== "sepals" && <path d="M-6 32 Q-24 36 -26 24 Q-12 20 -4 28Z M6 32 Q24 36 26 24 Q12 20 4 28Z" fill="#65a30d" stroke="#365314" strokeWidth="2" />}
    {gone !== "stamens" &&
      [-17, 17].map((d) => (
        <g key={d}>
          <path d={`M${d * 0.3} 24 L${d} -8`} stroke="#94a3b8" strokeWidth="2.5" />
          <ellipse cx={d} cy="-13" rx="5" ry="8" fill={dusty ? "#facc15" : "#d6d3d1"} stroke="#a16207" strokeWidth="1.5" />
        </g>
      ))}
    {gone !== "carpel" && <path d="M0 36 Q-14 34 -12 20 Q-10 10 -3 8 L-3 -18 H-8 V-23 H8 V-18 H3 L3 8 Q10 10 12 20 Q14 34 0 36Z" fill="#d9f99d" stroke="#4d7c0f" strokeWidth="2.5" />}
  </g>
);
const Grass = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} stroke="#4d7c0f" fill="none" strokeLinecap="round">
    <path d="M0 80 V-22 M0 80 Q-16 50 -30 40 M0 80 Q16 56 28 50" strokeWidth="4" />
    {[-22, -10, 2, 14].map((d) => (
      <path key={d} d={`M0 ${d + 6} l-10 -9 M0 ${d + 6} l10 -9`} strokeWidth="6" />
    ))}
  </g>
);
const Dust = ({ at, n = 9 }: { at: [number, number]; n?: number }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <circle key={i} cx={at[0] + ((i * 17) % 40)} cy={at[1] + ((i * 23) % 34)} r="3.2" fill="#facc15" stroke="#a16207" strokeWidth="1" />
    ))}
  </>
);
function Pollen({ set, on, ms }: RigView) {
  const { flower, by } = set;
  const works = value("pollen", set) > 5;
  const Plant = flower === "bright" ? Bloom : Grass;
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <Plant x={76} y={44} />
      <Plant x={226} y={44} />
      {by === "bee" ? (
        <Glide on={on} ms={ms} x={flower === "bright" ? 150 : 250} y={flower === "bright" ? 0 : -10} ease="ease-in-out">
          <Icon name="honeybee" x={flower === "bright" ? 52 : 6} y={2} size={36} flip />
          {on && works && <Dust at={[54, 10]} n={5} />}
        </Glide>
      ) : (
        <>
          <Icon name="wind-face" x={0} y={34} size={44} flip />
          <Glide on={on} ms={ms} x={on && works ? 120 : 10}>
            {on && <Dust at={[84, 16]} n={works ? 14 : 3} />}
          </Glide>
        </>
      )}
      <Then on={on} ms={ms}>
        <Mark good={works} x={278} y={24} />
      </Then>
    </>
  );
}

function Snip({ set, on, ms }: RigView) {
  const { gone, count } = set;
  const n = Math.round(value("snip", set) / 3);
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <Bloom x={90} y={44} gone={gone} />
      <rect x="172" y="14" width="118" height="102" rx="12" fill="#fff" stroke="#94a3b8" strokeWidth="2.5" />
      <Then on={on} ms={ms}>
        {n === 0 ? (
          <Mark good={false} x={231} y={65} />
        ) : count === "bees" ? (
          Array.from({ length: n }, (_, i) => <Icon key={i} name="honeybee" x={182 + (i % 2) * 50} y={20 + i * 30} size={36} />)
        ) : count === "dust" ? (
          <Dust at={[208, 44]} n={n * 6} />
        ) : (
          Array.from({ length: n * 3 - (n === 1 ? 2 : 0) }, (_, i) => <path key={i} d={`M${200 + (i % 3) * 30} ${28 + Math.floor(i / 3) * 28} q9 10 0 20 q-9 -10 0 -20Z`} fill="#78350f" />)
        )}
      </Then>
    </>
  );
}

const Sprig = ({ x, s = 1, icon }: { x: number; s?: number; icon?: IconName }) => (
  <g transform={`translate(${x} 88) scale(${s})`}>
    <path d="M0 0 V-26 M0 -8 L-14 -24 M0 -8 L14 -24" stroke="#4d7c0f" strokeWidth="4" strokeLinecap="round" />
    <path d="M0 -20 Q-14 -34 0 -48 Q14 -34 0 -20Z M-12 -20 Q-32 -20 -30 -38 Q-14 -38 -12 -20Z M12 -20 Q32 -20 30 -38 Q14 -38 12 -20Z" fill="#65a30d" stroke="#365314" strokeWidth="2" />
    {icon && <Icon name={icon} x={-14} y={-64} size={28} />}
  </g>
);
const FROM: Record<string, IconName | undefined> = { runner: "strawberry", tuber: undefined, bulb: "tulip", cutting: undefined };
function Copies({ set, on, ms }: RigView) {
  const { from, near } = set;
  const n = value("copies", set);
  const xs = Array.from({ length: n }, (_, i) => (from === "runner" ? 112 + i * 48 : from === "cutting" ? 60 : 96 + i * 36));
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <rect y="86" width="300" height="44" fill="#a16207" />
      <rect y="82" width="300" height="8" fill="#65a30d" />
      {from === "tuber" ? <Icon name="potato" x={30} y={86} size={42} /> : from === "bulb" ? <path d="M54 88 Q80 104 54 126 Q28 104 54 88Z" fill="#d6a25e" stroke="#78350f" strokeWidth="2.5" /> : from === "cutting" ? <path d="M60 116 V54 M60 70 L44 54 M60 62 L76 46" stroke="#4d7c0f" strokeWidth="6" strokeLinecap="round" /> : null}
      {(from === "runner" || from === "bulb") && <Sprig x={from === "runner" ? 48 : 54} icon={FROM[from]} />}
      {near === "other" && <Sprig x={272} s={0.9} icon={from === "bulb" ? "rose" : from === "runner" ? "strawberry" : undefined} />}
      <Then on={on} ms={ms}>
        {from === "runner" && n > 0 && <path d={`M56 78 ${xs.map((x) => `Q${x - 24} 56 ${x} 84`).join(" ")}`} fill="none" stroke="#be123c" strokeWidth="3" />}
        {from === "cutting" && n > 0 && <path d="M60 112 L46 126 M60 112 V128 M60 112 L74 126" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" />}
        {xs.map((x) => (
          <g key={x}>
            <Sprig x={x} s={from === "cutting" ? 1 : 0.7} icon={from === "bulb" || from === "runner" ? FROM[from] : undefined} />
            {from === "bulb" && <path d={`M${x} 92 q14 10 0 22 q-14 -12 0 -22Z`} fill="#d6a25e" stroke="#78350f" strokeWidth="2" />}
          </g>
        ))}
      </Then>
    </>
  );
}

export const CYCLE_RIG_VIEWS: Record<keyof typeof CYCLE_TESTS, (p: RigView) => ReactNode> = { young: Young, brood: Brood, pollen: Pollen, snip: Snip, copies: Copies };
