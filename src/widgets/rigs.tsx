// What stands on the test bench: a picture of each rig, before a test (`on` is false) and after it. Things glide from one to the other.
import type { CSSProperties, ReactNode } from "react";
import type { IconName } from "../core/content/icon-names";
import { needed, rigOf, type RigName, type Settings } from "../core/making/experiment";
import { iconUrl } from "../visuals/more";

interface RigView {
  set: Settings;
  on: boolean;
  /** How long the test takes to watch. */
  ms: number;
}
const value = (rig: RigName, set: Settings, i = 0) => rigOf({ rig }).read(set)[i].value;

/** How long a test is watched for: a slow fall takes longer than a fast one. */
export function watchFor(rig: RigName, set: Settings): number {
  if (rig === "fall") return Math.max(value(rig, set), value(rig, set, 1)) * 650;
  if (rig === "chute") return value(rig, set) * 800;
  if (rig === "swim") return value(rig, set) * 250;
  return rig === "roll" || rig === "gears" ? 1500 : 1000;
}

const Icon = ({ name, x, y, size, flip }: { name: IconName; x: number; y: number; size: number; flip?: boolean }) => <image href={iconUrl(name)} x={flip ? -x - size : x} y={y} width={size} height={size} transform={flip ? "scale(-1 1)" : undefined} />;
/** How something moves while a test is watched: it ends with this transform, and starts from `from`. */
const move = (on: boolean, ms: number, to: string, { from = "none", at, ease = "ease-out" }: { from?: string; at?: [number, number]; ease?: string } = {}) =>
  ({ transform: on ? to : from, transformOrigin: at && `${at[0]}px ${at[1]}px`, animation: on ? `rig-go ${ms}ms ${ease} both` : undefined, "--from": from }) as CSSProperties;
/** Something that glides across by `x` and down by `y` when the test is on. */
const Glide = ({ on, ms, x = 0, y = 0, turn, at, ease, children }: { on: boolean; ms: number; x?: number; y?: number; turn?: number; at?: [number, number]; ease?: string; children: ReactNode }) => (
  <g className="rig-move" style={move(on, ms, turn === undefined ? `translate(${x}px, ${y}px)` : `rotate(${turn}deg)`, { at, ease, from: turn === undefined ? undefined : "rotate(0deg)" })}>
    {children}
  </g>
);
const Arrow = ({ x, y, to, colour, label }: { x: number; y: number; to: number; colour: string; label: string }) => {
  const d = Math.sign(to);
  return (
    <>
      <path d={`M${x} ${y} H${x + to - d * 8} M${x + to - d * 11} ${y - 8} L${x + to} ${y} L${x + to - d * 11} ${y + 8}`} fill="none" stroke={colour} strokeWidth="5" strokeLinejoin="round" />
      <text x={x + to / 2} y={y - 11} textAnchor="middle" fontSize="13" fontWeight="800" fill={colour}>
        {label}
      </text>
    </>
  );
};

const FLOOR: Record<string, [fill: string, line: string]> = { ice: ["#e0f2fe", "#7dd3fc"], wood: ["#d6a26a", "#a8743f"], carpet: ["#c4b5fd", "#7c3aed"], sandpaper: ["#e7c08a", "#92400e"] };
function Floor({ kind }: { kind: string }) {
  const [fill, line] = FLOOR[kind];
  const bumps = { ice: "", wood: "M75 98 V126 M150 98 V126 M225 98 V126", carpet: Array.from({ length: 30 }, (_, i) => `M${i * 10 + 4} 98 l3 -5`).join(" "), sandpaper: Array.from({ length: 38 }, (_, i) => `M${i * 8 + 2} 98 l2 -3 l2 3`).join(" ") }[kind]!;
  return (
    <>
      <rect y="98" width="300" height="32" fill={fill} />
      <path d={`M0 98 H300 ${bumps}`} fill="none" stroke={line} strokeWidth="2" />
    </>
  );
}

function Roll({ set, on, ms }: RigView) {
  const far = (value("roll", set) / 6) * 225;
  return (
    <>
      <Floor kind={set.surface} />
      {[0, 1, 2, 3, 4, 5, 6].map((m) => (
        <text key={m} x={m * 37.5 + 46} y="121" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1f2937">
          {m} m
        </text>
      ))}
      <Glide on={on} ms={ms} x={far}>
        {set.load === "full" && <Icon name="brick" x={14} y={44} size={24} />}
        <Icon name="automobile" x={2} y={60} size={44} flip />
      </Glide>
    </>
  );
}
function Shoe({ set, on, ms }: RigView) {
  const pull = value("shoe", set);
  return (
    <>
      <Floor kind={set.surface} />
      <Glide on={on} ms={ms} x={60} ease="ease-in-out">
        {set.load === "full" && <Icon name="brick" x={36} y={42} size={26} />}
        <Icon name="running-shoe" x={24} y={56} size={48} flip />
        <path d="M72 84 H104" stroke="#1f2937" strokeWidth="3" />
        <rect x="104" y="72" width="90" height="24" rx="6" fill="#fff" stroke="#1f2937" strokeWidth="2.5" />
        <rect className="rig-move" x="108" y="77" width={(pull / 18) * 82} height="14" fill="#dc2626" style={move(on, ms / 2, "scaleX(1)", { from: "scaleX(0)", at: [108, 84] })} />
        <path d="M194 84 H212" stroke="#1f2937" strokeWidth="3" />
      </Glide>
    </>
  );
}
const BowlingBall = ({ x, y }: { x: number; y: number }) => (
  <>
    <circle cx={x} cy={y} r="15" fill="#1e1b4b" stroke="#a5b4fc" strokeWidth="1.5" />
    <path d={`M${x} ${y - 8} v0.1 M${x + 6} ${y - 6} v0.1 M${x + 3} ${y - 1} v0.1`} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </>
);
const FALLING: Record<string, IconName | "sheet" | "screwed" | "ball"> = { apple: "red-apple", ball: "ball", feather: "feather", sheet: "sheet", screwed: "screwed" };
function Fall({ set, on, ms }: RigView) {
  const times = rigOf({ rig: "fall" }).read(set).map((r) => r.value);
  const longest = Math.max(...times);
  return (
    <>
      <rect width="300" height="130" fill={set.air === "none" ? "#312e81" : "#e0f2fe"} />
      <text x="150" y="20" textAnchor="middle" fontSize="13" fontWeight="800" fill={set.air === "none" ? "#fff" : "#1e3a8a"}>
        {set.air === "none" ? "no air" : "air"}
      </text>
      <rect y="118" width="300" height="12" fill="#64748b" />
      {[set.left, set.right].map((id, i) => {
        const what = FALLING[id];
        const x = i ? 205 : 65;
        return (
          <Glide key={i} on={on} ms={(ms * times[i]) / longest} y={78} ease={times[i] > 1.5 ? "linear" : "cubic-bezier(0.4, 0, 0.9, 0.7)"}>
            {what === "sheet" ? <rect x={x - 6} y="30" width="42" height="9" fill="#fff" stroke="#64748b" strokeWidth="1.5" /> : what === "screwed" ? <path d={`M${x + 4} 26 l10 -6 l12 4 l4 10 l-8 8 l-14 -1 l-6 -8Z`} fill="#fff" stroke="#64748b" strokeWidth="1.5" /> : what === "ball" ? <BowlingBall x={x + 15} y={24} /> : <Icon name={what} x={x} y={10} size={30} />}
          </Glide>
        );
      })}
    </>
  );
}
function Chute({ set, on, ms }: RigView) {
  const wide = { none: 0, small: 18, medium: 32, wide: 50 }[set.chute]!;
  const eggs = set.load === "three" ? [-14, 0, 14] : [0];
  return (
    <>
      <rect width="300" height="130" fill="#e0f2fe" />
      <rect y="118" width="300" height="12" fill="#84cc16" />
      <Glide on={on} ms={ms} y={46} ease={wide ? "linear" : "ease-in"}>
        {wide > 0 && <path d={`M${150 - wide} 28 Q150 ${28 - wide * 0.75} ${150 + wide} 28Z`} fill="#fb7185" />}
        {wide > 0 && <path d={`M${150 - wide} 28 Q150 ${28 - wide * 0.75} ${150 + wide} 28Z L150 54 L${150 + wide} 28`} fill="none" stroke="#9f1239" strokeWidth="2" strokeLinejoin="round" />}
        {eggs.map((dx) => (
          <Icon key={dx} name="egg" x={140 + dx} y={52} size={20} />
        ))}
      </Glide>
    </>
  );
}
function Swim({ set, on, ms }: RigView) {
  return (
    <>
      <rect width="300" height="130" fill="#7dd3fc" />
      <path d={[24, 60, 100].map((y) => `M0 ${y} q12 -6 25 0 ${"t25 0 ".repeat(11)}`).join(" ")} fill="none" stroke="#e0f2fe" strokeWidth="3" />
      <path d="M278 0 V130" stroke="#dc2626" strokeWidth="5" strokeDasharray="10 8" />
      <Glide on={on} ms={ms} x={222} ease="linear">
        {set.shape === "fish" ? <Icon name="fish" x={8} y={42} size={46} flip /> : <Icon name={set.shape === "box" ? "package" : "basketball"} x={8} y={42} size={46} />}
      </Glide>
    </>
  );
}
function Lever({ set, on, ms }: RigView) {
  const pivot = { load: 85, middle: 150, hand: 215 }[set.pivot]!;
  const push = +set.push;
  const lifts = push >= needed(set.pivot);
  const tilt = 12;
  // at rest the rock's end is on the ground; when it lifts, the hand's end is
  return (
    <>
      <rect y="118" width="300" height="12" fill="#a8743f" />
      <path d={`M${pivot} 88 l-14 30 h28Z`} fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
      <g className="rig-move" style={move(on, ms, `rotate(${lifts ? tilt : -tilt}deg)`, { from: `rotate(${-tilt}deg)`, at: [pivot, 88], ease: "ease-in-out" })}>
        <rect x="35" y="84" width="230" height="8" rx="3" fill="#78350f" />
        <Icon name="rock" x={36} y={46} size={40} />
        <path d={`M250 ${56 - push * 0.3} V74 M241 63 L250 76 L259 63`} fill="none" stroke="#1d4ed8" strokeWidth={push === 90 ? 9 : push === 30 ? 6 : 4} strokeLinejoin="round" />
      </g>
    </>
  );
}
function Tug({ set, on, ms }: RigView) {
  const [left, right] = [+set.left, +set.right];
  return (
    <>
      <rect y="106" width="300" height="24" fill="#cbd5e1" />
      <Glide on={on} ms={ms} x={(right - left) * 0.55} ease="ease-in">
        <Icon name="package" x={126} y={58} size={48} />
        <Arrow x={124} y={84} to={-left * 1.5} colour="#b91c1c" label={`${left} N`} />
        <Arrow x={176} y={84} to={right * 1.5} colour="#1d4ed8" label={`${right} N`} />
      </Glide>
    </>
  );
}
function Gear({ x, y, teeth, turns, colour, on, ms }: { x: number; y: number; teeth: number; turns: number; colour: string; on: boolean; ms: number }) {
  const r = teeth * 1.05;
  return (
    <Glide on={on} ms={ms} turn={360 * turns} at={[x, y]} ease="linear">
      <circle cx={x} cy={y} r={r} fill={colour} />
      {Array.from({ length: teeth }, (_, i) => (
        <rect key={i} x={x - 1.6} y={y - r - 3} width="3.2" height="6" fill={colour} transform={`rotate(${(360 / teeth) * i} ${x} ${y})`} />
      ))}
      <circle cx={x} cy={y} r="3" fill="#fff" />
      <path d={`M${x} ${y} V${y - r + 2}`} stroke="#fff" strokeWidth="3" />
    </Glide>
  );
}
function Gears({ set, on, ms }: RigView) {
  const teeth = +set.teeth;
  return (
    <>
      <Gear x={90} y={66} teeth={24} turns={1} colour="#dc2626" on={on} ms={ms} />
      <Gear x={90 + 25.2 + teeth * 1.05 + 1} y={66} teeth={teeth} turns={-24 / teeth} colour="#1d4ed8" on={on} ms={ms} />
      <text x="90" y="118" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1f2937">
        24 teeth
      </text>
    </>
  );
}
function Pulley({ set, on, ms }: RigView) {
  const ropes = +set.ropes;
  const up = 26;
  const xs = { 1: [150], 2: [132, 168], 4: [114, 138, 162, 186] }[ropes]!;
  const last = xs.at(-1)!;
  const middle = (xs[0] + last) / 2;
  // each rope that holds the load gets shorter, and the end that I pull gets longer
  const rope = (x: number, from: number, to: number) => <rect key={x} className="rig-move" x={x - 1.2} y="18" width="2.4" height={from} fill="#1f2937" style={move(on, ms, `scaleY(${to / from})`, { at: [x, 18], from: "scaleY(1)", ease: "ease-in-out" })} />;
  return (
    <>
      <rect x="84" width="150" height="7" fill="#78350f" />
      {xs.map((x) => rope(x, 62, 62 - up))}
      {rope(last + 18, 40, 40 + up * 1.8)}
      <g fill="#94a3b8" stroke="#1f2937" strokeWidth="2">
        {xs.map((x, i) => (i % 2 === (ropes === 1 ? 0 : 1) ? <circle key={x} cx={x + 9} cy="18" r="9" /> : null))}
      </g>
      <Glide on={on} ms={ms} y={-up} ease="ease-in-out">
        {ropes > 1 && xs.filter((_, i) => i % 2 === 0).map((x) => <circle key={x} cx={x + (ropes === 2 ? 18 : 12)} cy="80" r={ropes === 2 ? 18 : 12} fill="#94a3b8" stroke="#1f2937" strokeWidth="2" />)}
        <Icon name="package" x={middle - 18} y={ropes === 2 ? 92 : 86} size={36} />
      </Glide>
      <text x={last + 30} y="60" fontSize="14" fontWeight="800" fill="#1d4ed8">
        {on ? `${120 / ropes} N` : "Pull"}
      </text>
    </>
  );
}
function Ruler({ set, on }: RigView) {
  const long = { short: 45, medium: 90, long: 150 }[set.length]!;
  const wag = set.pluck === "hard" ? 16 : 6;
  return (
    <>
      <rect y="70" width="120" height="60" fill="#a8743f" />
      <rect x={120 - (190 - long)} y="60" width={190 - long} height="9" fill="#fde047" stroke="#a16207" />
      <g className="rig-wag" data-on={on || undefined} style={{ transformOrigin: "120px 65px", ["--wag" as string]: `${wag / (long / 60)}deg`, animationDuration: `${long * 1.6}ms` }}>
        <rect x="120" y="60" width={long} height="9" fill="#fde047" stroke="#a16207" />
      </g>
      <rect x="86" y="48" width="26" height="14" rx="4" fill="#64748b" />
    </>
  );
}
function GuitarString({ set, on }: RigView) {
  const from = set.length === "short" ? 150 : 30;
  const wide = set.thick === "thick" ? 6 : 2.5;
  const sag = set.pull === "loose" ? 14 : 0;
  return (
    <>
      <rect y="38" width="300" height="60" rx="8" fill="#d6a26a" />
      <circle cx="226" cy="68" r="24" fill="#78350f" />
      <path d={`M30 68 H${from}`} stroke="#94a3b8" strokeWidth={wide} />
      <g className="rig-wag rig-hum" data-on={on || undefined} style={{ transformOrigin: "150px 68px" }}>
        <path d={`M${from} 68 Q${(from + 280) / 2} ${68 + sag} 280 68`} fill="none" stroke="#f8fafc" strokeWidth={wide} />
      </g>
      <rect x="24" y="52" width="8" height="32" rx="3" fill="#1f2937" />
      <rect x="278" y="52" width="8" height="32" rx="3" fill="#1f2937" />
      {from > 30 && <Icon name="raised-hand" x={from - 22} y={62} size={40} />}
    </>
  );
}
function Force({ set, on, ms }: RigView) {
  const { thing } = set;
  const push = set.force === "push";
  const arrow = push ? <Arrow x={52} y={74} to={46} colour="#1d4ed8" label="push" /> : <Arrow x={98} y={74} to={-46} colour="#b91c1c" label="pull" />;
  const far = { trolley: push ? 120 : -30, rolling: push ? -40 : -96, sponge: 0, wall: 0 }[thing]!;
  return (
    <>
      <rect y="106" width="300" height="24" fill="#cbd5e1" />
      <Icon name="raised-hand" x={4} y={52} size={44} />
      {thing === "wall" && (
        <g fill="#c2410c" stroke="#fed7aa" strokeWidth="2">
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={108 + (i % 2) * 32} y={10 + Math.floor(i / 2) * 16} width="32" height="16" />
          ))}
        </g>
      )}
      {thing === "sponge" && (
        <g className="rig-move" style={move(on, ms, `scaleX(${push ? 0.55 : 1.4})`, { from: "scaleX(1)", at: [push ? 188 : 108, 80] })}>
          <rect x="108" y="56" width="80" height="50" rx="8" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />
          <path d="M122 70 v0.1 M140 82 v0.1 M160 68 v0.1 M174 86 v0.1 M126 94 v0.1 M152 96 v0.1 M144 66 v0.1" stroke="#ca8a04" strokeWidth="8" strokeLinecap="round" />
        </g>
      )}
      {(thing === "trolley" || thing === "rolling") && (
        <Glide on={on} ms={ms} x={far} ease={thing === "rolling" && push ? "ease-out" : "ease-in"}>
          <Icon name="shopping-cart" x={thing === "rolling" ? 200 : 106} y={48} size={62} />
        </Glide>
      )}
      {arrow}
    </>
  );
}
function Drum({ set, on, ms }: RigView) {
  const hard = set.hit === "hard";
  const hop = hard ? 40 : 10;
  const stopped = set.hand === "on";
  return (
    <>
      <path d="M90 66 V108 Q150 134 210 108 V66Z" fill="#dc2626" />
      <path d="M90 76 L120 122 L150 82 L180 122 L210 76" fill="none" stroke="#fecaca" strokeWidth="4" strokeLinejoin="round" />
      <ellipse className="rig-hop" data-on={on || undefined} cx="150" cy="66" rx="60" ry="16" fill="#fef3c7" stroke="#92400e" strokeWidth="4" style={{ "--hop": hard ? "3px" : "1px", animationIterationCount: stopped ? 2 : 5 } as CSSProperties} />
      {[108, 120, 130, 142, 154, 166, 178, 190].map((x, i) => (
        <ellipse key={x} className="rig-hop" data-on={on || undefined} cx={x} cy={62 + ((i * 5) % 9)} rx="5" ry="2.4" fill="#fff" stroke="#78350f" transform={`rotate(${(i % 3) * 20 - 20} ${x} 64)`} style={{ "--hop": `${-hop + (i % 3) * (hop / 6)}px`, animationIterationCount: stopped ? 2 : 5, animationDelay: `${(i % 4) * 30}ms` } as CSSProperties} />
      ))}
      <g className="rig-move" style={move(on, ms / 5, "rotate(0deg)", { from: hard ? "rotate(-50deg)" : "rotate(-18deg)", at: [30, 90] })}>
        <path d="M24 92 L96 66" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
        <circle cx="98" cy="65" r="7" fill="#78350f" />
      </g>
      {stopped && on && <Icon name="raised-hand" x={196} y={36} size={40} flip />}
    </>
  );
}
const Waves = ({ x, on, to, fade }: { x: number; on: boolean; to: number; fade?: boolean }) => (
  <>
    {Array.from({ length: Math.floor((to - x) / 22) }, (_, i) => (
      <path key={i} className="rig-wave" data-on={on || undefined} d={`M${x + i * 22} 46 q9 19 0 38`} fill="none" stroke="#1d4ed8" strokeWidth={fade ? Math.max(0.8, 5 - i * 0.55) : 3.5} style={{ animationDelay: `${i * 70}ms` }} />
    ))}
  </>
);
function Bell({ set, on }: RigView) {
  const fill = { air: "#e0f2fe", water: "#7dd3fc", wood: "#d6a26a", none: "#0f172a" }[set.through]!;
  return (
    <>
      <rect x="66" y="26" width="168" height="78" rx="8" fill={fill} stroke="#64748b" strokeWidth="2" />
      <Icon name="bell" x={12} y={42} size={48} />
      <Icon name="ear" x={242} y={42} size={46} />
      {set.through === "none" ? (
        <text x="150" y="70" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">
          nothing
        </text>
      ) : (
        <Waves x={78} to={232} on={on} />
      )}
    </>
  );
}
function Walk({ set, on }: RigView) {
  const x = { 1: 72, 10: 150, 100: 246 }[set.far]!;
  return (
    <>
      <rect y="104" width="300" height="26" fill="#86efac" />
      <Waves x={62} to={290} on={on} fade />
      <Icon name="bell" x={8} y={44} size={48} />
      <Icon name="ear" x={x} y={52} size={38} />
      <text x={x + 19} y="121" textAnchor="middle" fontSize="13" fontWeight="800" fill="#14532d">
        {set.far} m
      </text>
    </>
  );
}

export const RIG_VIEWS: Record<RigName, (p: RigView) => ReactNode> = { force: Force, string: GuitarString, roll: Roll, shoe: Shoe, fall: Fall, chute: Chute, swim: Swim, lever: Lever, tug: Tug, gears: Gears, pulley: Pulley, ruler: Ruler, drum: Drum, bell: Bell, walk: Walk };
