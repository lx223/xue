// Everyday technology for the picture set (computing): drawn like the rest, in a 100 × 100 box, bottom-centred.
import type { TechPictureName } from "../core/content/picture-names";

const INK = "#1f2937";
const st = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const SCREEN = "#bae6fd";

interface TechPic {
  one: string;
  many: string;
  fill: string;
  draw: (f: string) => React.ReactNode;
}
const T = (one: string, fill: string, body: (f: string) => React.ReactNode, many = `${one}s`): TechPic => ({ one, many, fill, draw: (f) => <g {...st}>{body(f)}</g> });

export const TECH_PICTURES: Record<TechPictureName, TechPic> = {
  tablet: T("tablet", "#475569", (f) => (
    <>
      <rect x={16} y={10} width={68} height={84} rx={8} fill={f} />
      <rect x={23} y={18} width={54} height={62} fill={SCREEN} />
      <circle cx={50} cy={87} r={3} fill="#fff" stroke="none" />
    </>
  )),
  laptop: T("laptop", "#94a3b8", (f) => (
    <>
      <rect x={18} y={24} width={64} height={46} rx={5} fill={f} />
      <rect x={24} y={30} width={52} height={34} fill={SCREEN} />
      <path d="M18 70 H 82 L 95 88 H 5 Z" fill={f} />
      <path d="M22 76 H 78 M 18 82 H 82" strokeWidth={2} />
    </>
  )),
  phone: T("phone", "#334155", (f) => (
    <>
      <rect x={28} y={8} width={44} height={86} rx={9} fill={f} />
      <rect x={34} y={18} width={32} height={62} fill={SCREEN} />
      <circle cx={50} cy={87} r={3} fill="#fff" stroke="none" />
    </>
  )),
  desktop: T("computer", "#64748b", (f) => (
    <>
      <rect x={8} y={14} width={84} height={56} rx={6} fill={f} />
      <rect x={15} y={21} width={70} height={42} fill={SCREEN} />
      <path d="M44 70 H 56 L 60 88 H 40 Z" fill={f} />
      <path d="M28 90 H 72" strokeWidth={5} />
    </>
  )),
  keyboard: T("keyboard", "#e2e8f0", (f) => (
    <>
      <rect x={4} y={50} width={92} height={42} rx={7} fill={f} />
      <path d="M14 61 H 22 M 30 61 H 38 M 46 61 H 54 M 62 61 H 70 M 78 61 H 86 M 14 72 H 22 M 30 72 H 38 M 46 72 H 54 M 62 72 H 70 M 78 72 H 86 M 30 83 H 70" strokeWidth={5} />
    </>
  )),
  mouse: T("computer mouse", "#e2e8f0", (f) => (
    <>
      <path d="M50 26 Q 52 8 72 10" fill="none" />
      <rect x={28} y={26} width={44} height={66} rx={22} fill={f} />
      <path d="M28 54 H 72 M 50 26 V 54" />
      <rect x={46} y={34} width={8} height={13} rx={4} fill="#64748b" />
    </>
  ), "computer mice"),
  camera: T("camera", "#475569", (f) => (
    <>
      <path d="M34 34 L 40 22 H 60 L 66 34" fill={f} />
      <rect x={8} y={34} width={84} height={54} rx={8} fill={f} />
      <circle cx={50} cy={61} r={20} fill="#fff" />
      <circle cx={50} cy={61} r={12} fill={SCREEN} />
      <circle cx={80} cy={44} r={4} fill="#facc15" />
    </>
  )),
  printer: T("printer", "#94a3b8", (f) => (
    <>
      <rect x={28} y={12} width={44} height={28} fill="#fff" />
      <rect x={8} y={38} width={84} height={36} rx={7} fill={f} />
      <rect x={26} y={60} width={48} height={32} fill="#fff" />
      <path d="M34 70 H 66 M 34 80 H 58" strokeWidth={3} />
      <circle cx={80} cy={49} r={3} fill="#22c55e" />
    </>
  )),
  robot: T("robot", "#14b8a6", (f) => (
    <>
      <path d="M50 20 V 10" />
      <circle cx={50} cy={8} r={4} fill="#facc15" />
      <rect x={24} y={20} width={52} height={36} rx={9} fill={f} />
      <circle cx={39} cy={36} r={6} fill="#fff" />
      <circle cx={61} cy={36} r={6} fill="#fff" />
      <circle cx={39} cy={36} r={2} fill={INK} />
      <circle cx={61} cy={36} r={2} fill={INK} />
      <path d="M42 48 H 58" />
      <rect x={30} y={58} width={40} height={24} rx={6} fill={f} />
      <circle cx={38} cy={88} r={6} fill={INK} />
      <circle cx={62} cy={88} r={6} fill={INK} />
    </>
  )),
  headphones: T("pair of headphones", "#7c3aed", (f) => (
    <>
      <path d="M18 62 V 50 Q 18 16 50 16 Q 82 16 82 50 V 62" fill="none" strokeWidth={7} />
      <rect x={10} y={56} width={20} height={34} rx={8} fill={f} />
      <rect x={70} y={56} width={20} height={34} rx={8} fill={f} />
    </>
  ), "pairs of headphones"),
  microphone: T("microphone", "#94a3b8", (f) => (
    <>
      <rect x={36} y={8} width={28} height={46} rx={14} fill={f} />
      <path d="M38 24 H 62 M 38 36 H 62" strokeWidth={2.5} />
      <path d="M26 42 Q 26 68 50 68 Q 74 68 74 42 M 50 68 V 88 M 32 90 H 68" fill="none" />
    </>
  )),
  speaker: T("speaker", "#334155", (f) => (
    <>
      <rect x={24} y={8} width={52} height={84} rx={8} fill={f} />
      <circle cx={50} cy={30} r={10} fill="#cbd5e1" />
      <circle cx={50} cy={65} r={18} fill="#cbd5e1" />
      <circle cx={50} cy={65} r={6} fill={INK} />
    </>
  )),
  television: T("television", "#334155", (f) => (
    <>
      <rect x={5} y={16} width={90} height={60} rx={6} fill={f} />
      <rect x={12} y={23} width={76} height={46} fill={SCREEN} />
      <path d="M34 76 L 28 90 M 66 76 L 72 90" strokeWidth={5} />
    </>
  )),
  washer: T("washing machine", "#f1f5f9", (f) => (
    <>
      <rect x={16} y={8} width={68} height={84} rx={6} fill={f} />
      <path d="M16 28 H 84" />
      <circle cx={28} cy={18} r={4} fill="#3b82f6" />
      <rect x={52} y={14} width={24} height={8} fill={SCREEN} strokeWidth={2.5} />
      <circle cx={50} cy={60} r={23} fill="#cbd5e1" />
      <circle cx={50} cy={60} r={15} fill={SCREEN} />
    </>
  )),
  microwave: T("microwave", "#cbd5e1", (f) => (
    <>
      <rect x={4} y={34} width={92} height={56} rx={6} fill={f} />
      <rect x={12} y={43} width={54} height={38} rx={4} fill="#475569" />
      <rect x={73} y={43} width={16} height={9} fill="#86efac" strokeWidth={2.5} />
      <circle cx={81} cy={64} r={3} fill={INK} />
      <circle cx={81} cy={75} r={3} fill={INK} />
    </>
  )),
  remote: T("remote control", "#334155", (f) => (
    <>
      <rect x={34} y={6} width={32} height={88} rx={9} fill={f} />
      <circle cx={50} cy={19} r={5} fill="#ef4444" />
      {[36, 50, 64, 78].flatMap((y) => [43, 57].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={3.4} fill="#e2e8f0" stroke="none" />))}
    </>
  )),
  trafficlight: T("traffic light", "#334155", (f) => (
    <>
      <path d="M50 76 V 94" strokeWidth={8} />
      <rect x={31} y={6} width={38} height={72} rx={9} fill={f} />
      <circle cx={50} cy={19} r={8.5} fill="#ef4444" />
      <circle cx={50} cy={42} r={8.5} fill="#f59e0b" />
      <circle cx={50} cy={65} r={8.5} fill="#22c55e" />
    </>
  )),
  till: T("shop till", "#94a3b8", (f) => (
    <>
      <rect x={24} y={12} width={52} height={28} rx={4} fill={f} />
      <rect x={30} y={18} width={40} height={16} fill={SCREEN} strokeWidth={2.5} />
      <path d="M22 44 H 78 L 88 72 H 12 Z" fill={f} />
      <path d="M32 53 H 40 M 46 53 H 54 M 60 53 H 68 M 29 63 H 38 M 46 63 H 54 M 62 63 H 71" />
      <rect x={10} y={72} width={80} height={20} rx={3} fill={f} />
      <path d="M44 82 H 56" />
    </>
  )),
  torch: T("torch", "#ef4444", (f) => (
    <>
      <path d="M36 14 H 64 L 58 38 H 42 Z" fill="#fde047" />
      <rect x={41} y={38} width={18} height={54} rx={5} fill={f} />
      <rect x={46} y={50} width={8} height={13} rx={3} fill="#fff" />
    </>
  ), "torches"),
  padlock: T("padlock", "#f59e0b", (f) => (
    <>
      <path d="M32 46 V 32 Q 32 12 50 12 Q 68 12 68 32 V 46" fill="none" strokeWidth={8} />
      <rect x={20} y={44} width={60} height={48} rx={8} fill={f} />
      <circle cx={50} cy={64} r={6} fill={INK} />
      <path d="M50 66 V 78" strokeWidth={5} />
    </>
  )),
  envelope: T("message", "#fef3c7", (f) => (
    <>
      <rect x={6} y={28} width={88} height={60} rx={5} fill={f} />
      <path d="M6 32 L 50 64 L 94 32" fill="none" />
    </>
  )),
  folder: T("folder", "#fbbf24", (f) => (
    <>
      <path d="M6 26 H 38 L 46 36 H 94 V 88 H 6 Z" fill={f} />
      <path d="M6 46 H 94" />
    </>
  )),
  router: T("wireless router", "#e2e8f0", (f) => (
    <>
      <path d="M24 62 V 28 M 76 62 V 28" strokeWidth={5} />
      <rect x={8} y={62} width={84} height={26} rx={7} fill={f} />
      <circle cx={24} cy={75} r={3} fill="#22c55e" />
      <circle cx={36} cy={75} r={3} fill="#22c55e" />
      <circle cx={48} cy={75} r={3} fill="#f59e0b" />
      <path d="M40 40 Q 50 30 60 40 M 45 49 Q 50 44 55 49" fill="none" />
    </>
  )),
  server: T("server", "#64748b", (f) => (
    <>
      {[8, 37, 66].map((y) => (
        <g key={y}>
          <rect x={18} y={y} width={64} height={25} rx={5} fill={f} />
          <circle cx={30} cy={y + 12.5} r={3.4} fill="#86efac" stroke="none" />
          <path d={`M44 ${y + 12.5} H 72`} stroke="#e2e8f0" />
        </g>
      ))}
    </>
  )),
  calculator: T("calculator", "#64748b", (f) => (
    <>
      <rect x={22} y={8} width={56} height={86} rx={8} fill={f} />
      <rect x={30} y={17} width={40} height={18} rx={3} fill="#d9f99d" />
      {[46, 61, 76].map((y) => [31, 45, 59].map((x) => <rect key={`${x} ${y}`} x={x} y={y} width={10} height={9} rx={2} fill={x === 59 ? "#fb923c" : "#f8fafc"} strokeWidth={2} />))}
    </>
  )),
};
