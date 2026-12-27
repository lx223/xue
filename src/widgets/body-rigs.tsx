// More things on the test bench: how a body works, and what keeps it well. See rigs.tsx.
import type { ReactNode } from "react";
import type { BODY_TESTS } from "../core/making/body-tests";
import type { IconName } from "../core/content/icon-names";
import { Glide, Icon, Mark, move, type RigView, Then, value } from "./rig-parts";

const SKIN = "#f3cfa8";
const EDGE = "#b98556";
const INK = "#1f2937";

const FACE: Record<string, [x: number, y: number, icon: IconName]> = { eyes: [118, 34, "eye"], ears: [172, 44, "ear"], nose: [142, 52, "nose"], tongue: [140, 78, "tongue"], skin: [196, 92, "raised-hand"] };
const THINGS: Record<string, IconName> = { music: "musical-notes", rainbow: "rainbow", flower: "tulip", lemon: "lemon", ice: "ice" };
function Sense({ set, on, ms }: RigView) {
  const [x, y, icon] = FACE[set.part];
  const right = value("sense", set) === 1;
  return (
    <>
      <rect width="300" height="130" fill="#eef6ff" />
      <path d="M96 130 Q104 112 134 108 V96 H168 V108 Q198 112 206 130Z" fill={SKIN} stroke={EDGE} strokeWidth="2" />
      <ellipse cx="151" cy="58" rx="44" ry="48" fill={SKIN} stroke={EDGE} strokeWidth="2" />
      <path d="M108 44 Q112 6 151 8 Q190 6 194 44 Q176 22 151 24 Q126 22 108 44Z" fill="#6b3f1d" />
      <ellipse cx="108" cy="62" rx="7" ry="11" fill={SKIN} stroke={EDGE} strokeWidth="2" />
      <ellipse cx="194" cy="62" rx="7" ry="11" fill={SKIN} stroke={EDGE} strokeWidth="2" />
      <circle cx="135" cy="50" r="4" fill={INK} />
      <circle cx="167" cy="50" r="4" fill={INK} />
      <path d="M150 56 q-7 13 2 13" fill="none" stroke={EDGE} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M134 82 Q151 94 168 82" fill="none" stroke="#be123c" strokeWidth="3" strokeLinecap="round" />
      <Glide on={on} ms={ms} x={42}>
        <Icon name={THINGS[set.thing]} x={6} y={38} size={52} />
      </Glide>
      <circle cx={x + 15} cy={y + 15} r="22" fill="#fff" stroke="#1d4ed8" strokeWidth="3" />
      <Icon name={icon} x={x} y={y} size={30} />
      <Then on={on} ms={ms}>
        <Mark good={right} x={262} y={64} />
      </Then>
    </>
  );
}

const MOVES: Record<string, IconName> = { rest: "person-standing", walk: "person-walking", ball: "person-bouncing-ball", run: "person-running" };
function Pulse({ set, on, ms }: RigView) {
  const beats = value("pulse", set);
  const gap = 5400 / beats;
  const heart = Array.from({ length: Math.ceil(170 / gap) }, () => `l${gap * 0.45} 0 l${gap * 0.1} -26 l${gap * 0.15} 44 l${gap * 0.1} -18 l${gap * 0.2} 0`).join(" ");
  return (
    <>
      <rect width="300" height="130" fill="#fff7ed" />
      <Icon name={MOVES[set.move]} x={10} y={30} size={74} />
      <Icon name="anatomical-heart" x={92} y={44} size={set.heart === "fit" ? 50 : 38} />
      <rect x="146" y="22" width="146" height="86" rx="10" fill="#0f172a" />
      <svg x="150" y="22" width="138" height="86" viewBox="0 0 138 86">
        <path d="M0 48 H138" stroke="#334155" strokeWidth="2" />
        {on && (
          <Glide on={on} ms={ms} ease="linear">
            <path d={`M0 48 ${heart}`} fill="none" stroke="#4ade80" strokeWidth="3" strokeLinejoin="round" />
          </Glide>
        )}
      </svg>
    </>
  );
}

function Arm({ set, on, ms }: RigView) {
  const bend = value("arm", set);
  const turn = -bend * 1.05;
  const fat = (pulls: boolean) => (on && pulls ? 15 : 7);
  const tone = (pulls: boolean) => (on && pulls ? "#dc2626" : "#fca5a5");
  return (
    <>
      <rect width="300" height="130" fill="#eef6ff" />
      <path d="M36 88 H150" stroke={SKIN} strokeWidth="46" strokeLinecap="round" />
      <Glide on={on} ms={ms} turn={turn} at={[152, 90]} ease="ease-in-out">
        <path d="M152 90 H252" stroke={SKIN} strokeWidth="32" strokeLinecap="round" />
        <circle cx="262" cy="90" r="17" fill={SKIN} stroke={EDGE} strokeWidth="1.5" />
        <path d="M156 90 H246" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
        <path d="M156 90 H246" stroke="#cbd5e1" strokeWidth="1.5" />
      </Glide>
      <path d="M36 88 H148" stroke="#fff" strokeWidth="12" strokeLinecap="round" />
      <ellipse cx="96" cy="72" rx={on && set.biceps === "pull" ? 36 : 46} ry={fat(set.biceps === "pull")} fill={tone(set.biceps === "pull")} stroke="#991b1b" strokeWidth="1.5" />
      <ellipse cx="96" cy="104" rx={on && set.triceps === "pull" ? 36 : 46} ry={fat(set.triceps === "pull") * 0.8} fill={tone(set.triceps === "pull")} stroke="#991b1b" strokeWidth="1.5" />
      <circle cx="152" cy="90" r="8" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
    </>
  );
}

const Bone = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />;
function Bones({ set, on, ms }: RigView) {
  const { gone, test } = set;
  const floppy = gone === "all";
  const good = value("bones", set) === 1;
  return (
    <>
      <rect width="300" height="130" fill="#dbeafe" />
      <rect y="120" width="300" height="10" fill="#86efac" />
      {test === "head" && (
        <Glide on={on} ms={ms} x={74} y={floppy ? 62 : 8} ease="ease-in">
          <Icon name="soccer-ball" x={26} y={2} size={28} />
        </Glide>
      )}
      <g className="rig-move" style={move(on && floppy, ms, "scale(1.7, 0.3)", { at: [150, 122] })}>
        <g fill="#64748b" stroke="#64748b" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="150" cy="25" r="20" />
          <path d="M150 48 V84" strokeWidth="38" />
          <path d="M134 52 L108 84 M166 52 L192 84 M142 90 L138 114 M158 90 L162 114" strokeWidth="13" fill="none" />
        </g>
        <Icon name="brain" x={138} y={11} size={24} />
        <Icon name="anatomical-heart" x={142} y={52} size={20} />
        {!floppy && (
          <>
            {gone !== "skull" && <path d="M133 26 Q133 8 150 8 Q167 8 167 26 Q166 34 158 36 L158 42 H142 L142 36 Q134 34 133 26Z" fill="#fff" fillOpacity="0.72" stroke="#fff" strokeWidth="3" />}
            <Bone d="M150 46 V86 M134 54 L110 82 M166 54 L190 82 M142 90 L139 112 M158 90 L161 112 M138 88 H162" />
            {gone !== "ribs" && <path d="M136 54 Q150 48 164 54 M134 62 Q150 56 166 62 M134 70 Q150 64 166 70 M137 78 Q150 72 163 78" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />}
          </>
        )}
      </g>
      {test === "hug" && (
        <>
          <Glide on={on} ms={ms} x={36}>
            <Icon name="teddy-bear" x={38} y={48} size={52} />
          </Glide>
          <Glide on={on} ms={ms} x={-36}>
            <Icon name="teddy-bear" x={210} y={48} size={52} />
          </Glide>
        </>
      )}
      <Then on={on} ms={ms}>
        <Mark good={good} x={272} y={26} />
      </Then>
    </>
  );
}

const TOOTH: Record<string, string> = { incisor: "M-15 -34 Q0 -40 15 -34 L16 8 Q0 14 -16 8Z", canine: "M-15 -34 Q0 -40 15 -34 Q14 -2 0 24 Q-14 -2 -15 -34Z", molar: "M-24 -34 Q0 -40 24 -34 L26 2 Q18 14 11 4 Q0 16 -11 4 Q-18 14 -26 2Z" };
const JOBS: Record<string, IconName> = { slice: "red-apple", tear: "cut-of-meat", grind: "sheaf-of-rice" };
function Teeth({ set, on, ms }: RigView) {
  const { tooth, food } = set;
  const good = value("teeth", set) > 5;
  return (
    <>
      <rect width="300" height="130" fill="#fdf2f8" />
      <path d="M70 0 H230 V20 Q150 34 70 20Z" fill="#f9a8d4" />
      {food === "grind" ? (
        [0, 1, 2, 3, 4, 5, 6].map((i) => <ellipse key={i} cx={114 + i * 12} cy={112 - (i % 2) * 4} rx={on && good ? 3 : 8} ry={on && good ? 2 : 5.5} fill="#c98a3d" stroke="#7c4a14" />)
      ) : (
        <Icon name={JOBS[food]} x={118} y={62} size={64} />
      )}
      <Glide on={on} ms={ms} y={food === "grind" ? 34 : 24}>
        <path d={TOOTH[tooth]} transform="translate(150 54)" fill="#fff" stroke="#94a3b8" strokeWidth="2.5" strokeLinejoin="round" />
      </Glide>
      <Then on={on} ms={ms}>
        <Mark good={good} x={262} y={78} />
      </Then>
    </>
  );
}

function Germs({ set, on, ms }: RigView) {
  const left = value("germs", set);
  const spots = Array.from({ length: 25 }, (_, i) => ({ x: 104 + ((i * 0.7549 * 92) % 92), y: 20 + ((i * 0.5698 * 92) % 92) }));
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <Icon name="raised-hand" x={88} y={4} size={122} />
      {set.wash !== "nothing" && <path d="M8 18 H62 V34 M30 18 V8 M20 8 H40" fill="none" stroke="#64748b" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}
      {set.wash !== "nothing" && <path d="M62 44 V122" stroke="#38bdf8" strokeWidth="10" strokeDasharray="12 7" strokeLinecap="round" />}
      {(set.wash === "quick" || set.wash === "long") && <Icon name="soap" x={226} y={34} size={58} />}
      <Then on={on} ms={ms}>
        {spots.slice(0, Math.max(1, Math.round(left / 4))).map(({ x, y }, i) => (
          <g key={i} fill="#65a30d" stroke="#365314" strokeWidth="1">
            <circle cx={x} cy={y} r="5" />
            <path d={`M${x - 8} ${y} h16 M${x} ${y - 8} v16`} strokeWidth="1.6" />
          </g>
        ))}
      </Then>
    </>
  );
}

const FOODS: [dial: string, x: number, y: number, icons: IconName[]][] = [["starch", 104, 18, ["bread", "spaghetti", "potato"]], ["protein", 156, 18, ["beans", "fish", "egg"]], ["veg", 104, 66, ["broccoli", "carrot", "red-apple"]]];
function Plate({ set, on, ms }: RigView) {
  const done = value("plate", set);
  return (
    <>
      <rect width="300" height="130" fill="#fef3c7" />
      <circle cx="152" cy="65" r="62" fill="#fff" stroke="#cbd5e1" strokeWidth="4" />
      <circle cx="152" cy="65" r="48" fill="none" stroke="#e2e8f0" strokeWidth="2" />
      {FOODS.map(([dial, x, y, icons]) => icons.slice(0, set[dial] === "none" ? 0 : set[dial] === "some" ? 1 : 3).map((icon, i) => <Icon key={icon} name={icon} x={x + (dial === "veg" ? i * 33 : (i % 2) * 22)} y={y + (dial === "veg" ? 0 : Math.floor(i / 2) * 20)} size={dial === "veg" ? 34 : 28} />))}
      {set.milk === "some" && <Icon name="glass-of-milk" x={232} y={44} size={50} />}
      <Then on={on} ms={ms}>
        <Mark good={done === 4} x={48} y={64} />
      </Then>
    </>
  );
}

function Vessel({ set, on, ms }: RigView) {
  const { wall, job } = set;
  const works = value("vessel", set) > 5;
  const [half, thick] = { thick: [22, 14], thin: [26, 6], one: [10, 1.5] }[wall]!;
  const push = job === "heart" ? 34 : 16;
  return (
    <>
      <rect width="300" height="130" fill="#fff7ed" />
      {job === "share" ? <rect y="100" width="300" height="30" fill="#fda4af" /> : null}
      <rect x="0" y={65 - half - thick} width="300" height={(half + thick) * 2} fill="#e11d48" />
      <rect x="0" y={65 - half} width="300" height={half * 2} fill="#fecdd3" />
      {wall === "thin" && [96, 196].map((x) => <path key={x} d={`M${x} ${65 - half} l18 ${half - 5} M${x} ${65 + half} l18 ${5 - half}`} stroke="#9f1239" strokeWidth="4" strokeLinecap="round" />)}
      <Glide on={on} ms={ms} x={works || job === "share" ? 190 : 70}>
        {[0, 1, 2, 3].map((i) => (
          <ellipse key={i} cx={20 + i * 22} cy={65 + (wall === "one" ? 0 : ((i % 3) - 1) * 9)} rx="8" ry={wall === "one" ? 6 : 7} fill={job === "back" ? "#7c3aed" : "#dc2626"} />
        ))}
      </Glide>
      {job !== "share" && <path d={`M8 ${118} h${push * 2} m-10 -8 l10 8 l-10 8`} fill="none" stroke={INK} strokeWidth={job === "heart" ? 7 : 4} strokeLinecap="round" strokeLinejoin="round" />}
      <Then on={on} ms={ms}>
        {job === "share" && works && [120, 150, 180, 210].map((x) => <circle key={x} cx={x} cy="108" r="6" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />)}
        {job === "heart" && !works && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={130 + i * 14} cy={12 + (i % 2) * 10} r="6" fill="#dc2626" />)}
        <Mark good={works} x={274} y={24} />
      </Then>
    </>
  );
}

function Pet({ set, on, ms }: RigView) {
  const { who, food, water, air } = set;
  const fish = who === "goldfish";
  const well = value("pet", set) === 3;
  return (
    <>
      <rect width="300" height="130" fill="#fef9e7" />
      <rect y="108" width="300" height="22" fill="#d9bd84" />
      {fish ? (
        <>
          <path d="M96 34 H204 L198 112 H102Z" fill={water === "yes" ? "#bae6fd" : "#fff"} stroke="#64748b" strokeWidth="3" />
          {water === "yes" && air === "yes" && [116, 132, 178, 190].map((x, i) => <circle key={x} cx={x} cy={56 + (i % 2) * 18} r="4" fill="#fff" stroke="#38bdf8" />)}
        </>
      ) : (
        water === "yes" && <path d="M206 94 H252 L246 112 H212Z" fill="#38bdf8" stroke="#475569" strokeWidth="3" />
      )}
      {food === "yes" && (fish ? [124, 146, 168].map((x) => <circle key={x} cx={x} cy={44} r="3" fill="#b45309" />) : <Icon name="carrot" x={58} y={78} size={36} />)}
      <g className="rig-move" style={on ? { ...move(on, ms, well ? "translate(0, -6px)" : "scale(0.94, 0.86)", { at: [150, 108] }), filter: well ? undefined : "grayscale(0.7)" } : undefined}>
        {fish ? <Icon name="tropical-fish" x={122} y={56} size={52} /> : <Icon name="rabbit" x={112} y={36} size={74} />}
      </g>
      {air === "no" && <rect x={fish ? 88 : 40} y="8" width={fish ? 124 : 226} height="106" rx="8" fill="#94a3b8" fillOpacity="0.35" stroke="#475569" strokeWidth="3" />}
      <Then on={on} ms={ms}>
        <Mark good={well} x={278} y={24} />
      </Then>
    </>
  );
}

export const BODY_VIEWS: Record<keyof typeof BODY_TESTS, (p: RigView) => ReactNode> = { pet: Pet, sense: Sense, pulse: Pulse, arm: Arm, bones: Bones, teeth: Teeth, germs: Germs, plate: Plate, vessel: Vessel };
