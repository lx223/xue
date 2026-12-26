// Draws a series circuit on a board: pictures of the parts, or the symbols of a circuit diagram. Bulbs glow, buzzers buzz
// and motors turn as much as the electricity in the loop makes them.
import { flowIn, isLoad, isThing, type Slot, THINGS } from "../core/circuit/circuit";
import { iconUrl } from "./more";

export const BOARD = { w: 420, h: 330 };
const EDGE = { left: 56, right: 364, top: 96, bottom: 268 };
const HALF = 34; // half the length of a part, along the wire

export interface Place {
  x: number;
  y: number;
  /** Which way the loop runs here, in degrees: 0 is to the right. */
  heading: number;
}

/** Where the places are, clockwise from the top left: one on each side, and the others shared by the top and the bottom. */
export function placesFor(n: number): Place[] {
  const top = Math.ceil((n - 2) / 2);
  const along = (k: number, y: number): Place[] => Array.from({ length: k }, (_, i) => ({ x: EDGE.left + ((EDGE.right - EDGE.left) * (i + 1)) / (k + 1), y, heading: 0 }));
  const midY = (EDGE.top + EDGE.bottom) / 2;
  return [...along(top, EDGE.top), { x: EDGE.right, y: midY, heading: 90 }, ...along(n - 2 - top, EDGE.bottom).reverse().map((p) => ({ ...p, heading: 180 })), { x: EDGE.left, y: midY, heading: 270 }];
}

const LOOP_PATH = `M ${EDGE.left} ${EDGE.top} H ${EDGE.right} V ${EDGE.bottom} H ${EDGE.left} Z`;
const WIRE = "#dc2626";
const INK = "#1f2937";

/** How bright: 0 (off) to 1. One cell for one bulb is a little over half. */
const glowOf = (share: number) => (share <= 0 ? 0 : Math.min(1, 0.2 + share * 0.38));

export function CircuitBoard({ loop, symbols }: { loop: readonly Slot[]; symbols?: boolean }) {
  const { share, hot } = flowIn(loop);
  const places = placesFor(loop.length);
  const glow = glowOf(share);
  const ink = symbols ? INK : hot ? "#f97316" : WIRE;
  const paper = symbols ? "#fff" : "#f1f5f9";
  return (
    <svg className="circuit" viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} aria-hidden="true">
      <rect x="2" y="2" width={BOARD.w - 4} height={BOARD.h - 4} rx="20" fill={paper} stroke="#cbd5e1" strokeWidth="3" />
      <path d={LOOP_PATH} fill="none" stroke={ink} strokeWidth={symbols ? 4 : hot ? 9 : 6} strokeLinejoin={symbols ? "miter" : "round"} />
      {(share > 0 || hot) && !symbols && <Electricity speed={hot ? 3 : share} />}
      {places.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <Part piece={loop[i]} heading={p.heading} glow={glow} share={share} symbols={symbols} paper={paper} />
        </g>
      ))}
    </svg>
  );
}

const DOTS = 8;
/** Yellow dots going round: the more push, the faster. */
function Electricity({ speed }: { speed: number }) {
  const seconds = Math.max(2.5, 8 / Math.max(speed, 0.4));
  return (
    <g className="circuit-dots" key={seconds}>
      {Array.from({ length: DOTS }, (_, i) => (
        <circle key={i} r="5" fill="#fde047" stroke="#a16207" strokeWidth="1.5">
          <animateMotion dur={`${seconds}s`} begin={`${(-seconds * i) / DOTS}s`} repeatCount="indefinite" path={LOOP_PATH} />
        </circle>
      ))}
    </g>
  );
}

interface PartProps {
  piece: Slot;
  heading: number;
  glow: number;
  share: number;
  symbols?: boolean;
  paper: string;
}

/** A part at 0,0, joined to the wire at both ends. Bulbs and other things people look at stay the right way up. */
function Part({ piece, heading, glow, share, symbols, paper }: PartProps) {
  if (piece === "wire") return null;
  const upright = heading % 180 !== 0;
  const isCell = piece === "cell" || piece === "cell-back";
  const along = isCell ? `rotate(${heading})` : upright ? "rotate(90)" : undefined; // only a cell has a front and a back
  const space = <rect x={-HALF} y={-14} width={HALF * 2} height={28} fill={paper} transform={along} />;
  if (piece === "gap") {
    return (
      <>
        {space}
        <g transform={along}>
          <circle cx={-HALF} r="5" fill={symbols ? INK : "#b45309"} />
          <circle cx={HALF} r="5" fill={symbols ? INK : "#b45309"} />
        </g>
      </>
    );
  }
  if (isThing(piece)) {
    return (
      <>
        {space}
        <g transform={along}>
          <path d={`M ${-HALF - 4} -7 L ${-HALF + 14} 0 L ${-HALF - 4} 7 Z M ${HALF + 4} -7 L ${HALF - 14} 0 L ${HALF + 4} 7 Z`} fill="#475569" />
        </g>
        <image className={thingClass(piece)} href={iconUrl(THINGS[piece].icon)} x="-29" y="-29" width="58" height="58" />
      </>
    );
  }
  const halo = isLoad(piece) && glow > 0 && piece === "bulb" && <circle cy={symbols ? 0 : -28} r={30 + glow * 42} fill="#fde047" opacity={0.25 + glow * 0.45} />;
  if (symbols) {
    return (
      <>
        {space}
        {halo}
        <g transform={along}>
          <Symbol piece={piece} upright={upright} />
        </g>
      </>
    );
  }
  switch (piece) {
    case "cell":
    case "cell-back":
      return (
        <>
          {space}
          <g transform={along}>
            <CellPicture back={piece === "cell-back"} />
          </g>
        </>
      );
    case "bulb":
      return (
        <>
          {halo}
          <BulbPicture glow={glow} />
        </>
      );
    case "buzzer":
      return <BuzzerPicture share={share} />;
    case "motor":
      return <MotorPicture share={share} />;
    default:
      return (
        <>
          {space}
          <g transform={along}>
            <SwitchPicture closed={piece === "switch-closed"} />
          </g>
        </>
      );
  }
}

/** A plastic spoon has the same picture as a steel one, in another colour. */
export const thingClass = (t: Slot) => (t === "plastic spoon" ? "circuit-plastic" : undefined);

const CellPicture = ({ back }: { back?: boolean }) => (
  <g transform={back ? "scale(-1 1)" : undefined}>
    <rect x="-34" y="-17" width="62" height="34" rx="4" fill="#facc15" stroke={INK} strokeWidth="2.5" />
    <rect x="-34" y="-17" width="16" height="34" rx="4" fill={INK} />
    <rect x="28" y="-7" width="8" height="14" fill="#94a3b8" stroke={INK} strokeWidth="2" />
    <path d="M 8 0 H 22 M 15 -7 V 7" stroke={INK} strokeWidth="3.5" />
    <path d="M -32 0 H -22" stroke="#fff" strokeWidth="3.5" />
  </g>
);

function BulbPicture({ glow }: { glow: number }) {
  const rays = glow > 0 ? [-90, -45, 0, 180, 225].map((a) => (a * Math.PI) / 180) : [];
  return (
    <>
      {rays.map((a) => (
        <line key={a} x1={Math.cos(a) * 32} y1={-30 + Math.sin(a) * 32} x2={Math.cos(a) * (34 + glow * 24)} y2={-30 + Math.sin(a) * (34 + glow * 24)} stroke="#f59e0b" strokeWidth={2 + glow * 4} strokeLinecap="round" />
      ))}
      <circle cy="-30" r="26" fill={glow > 0 ? "#fde047" : "#fff"} fillOpacity={glow > 0 ? 0.35 + glow * 0.65 : 1} stroke={INK} strokeWidth="2.5" />
      <path d="M -8 -10 L -5 -32 L 0 -26 L 5 -32 L 8 -10" fill="none" stroke={glow > 0 ? "#c2410c" : INK} strokeWidth="2.5" />
      <rect x="-13" y="-8" width="26" height="18" rx="3" fill="#94a3b8" stroke={INK} strokeWidth="2.5" />
      <path d="M -13 1 H 13" stroke={INK} strokeWidth="2" />
    </>
  );
}

function BuzzerPicture({ share }: { share: number }) {
  const waves = share <= 0 ? 0 : share < 0.75 ? 1 : share < 1.5 ? 2 : 3;
  return (
    <>
      <circle r="25" fill="#1f2937" stroke="#475569" strokeWidth="3" />
      <circle r="8" fill="#94a3b8" />
      <g className="circuit-buzz">
        {Array.from({ length: waves }, (_, k) => (
          <path key={k} d={`M ${-14 - k * 5} ${-32 - k * 9} Q 0 ${-44 - k * 11} ${14 + k * 5} ${-32 - k * 9}`} fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
        ))}
      </g>
    </>
  );
}

const MotorPicture = ({ share }: { share: number }) => (
  <>
    <rect x="-26" y="-14" width="52" height="28" rx="6" fill="#64748b" stroke={INK} strokeWidth="2.5" />
    <g transform="translate(0 -26)">
      <g className="circuit-spin" style={share > 0 ? { animationDuration: `${Math.max(0.35, 1.2 / share)}s` } : { animation: "none" }}>
        <path d="M 0 0 C -10 -10 -26 -12 -26 -2 C -26 6 -10 4 0 0 C 10 4 26 6 26 -2 C 26 -12 10 -10 0 0 Z" fill="#38bdf8" stroke={INK} strokeWidth="2" />
      </g>
      <circle r="5" fill={INK} />
    </g>
  </>
);

const SwitchPicture = ({ closed }: { closed: boolean }) => (
  <>
    <rect x="-36" y="4" width="72" height="12" rx="4" fill="#cbd5e1" stroke={INK} strokeWidth="2" />
    <line x1="-26" y1="0" x2={closed ? 27 : 20} y2={closed ? -1 : -26} stroke={INK} strokeWidth="7" strokeLinecap="round" />
    <circle cx="-26" r="7" fill="#f59e0b" stroke={INK} strokeWidth="2" />
    <circle cx="27" r="7" fill="#f59e0b" stroke={INK} strokeWidth="2" />
  </>
);

/** The standard symbols, as in a circuit diagram. The minus end of a cell is on the left, as in its picture. */
export function Symbol({ piece, upright }: { piece: Slot; upright?: boolean }) {
  const line = { stroke: INK, strokeWidth: 4, fill: "none" } as const;
  const round = (inside: React.ReactNode) => (
    <>
      <path d={`M ${-HALF} 0 H -22 M 22 0 H ${HALF}`} {...line} />
      <circle r="22" {...line} fill="#fff" fillOpacity="0.6" />
      {inside}
    </>
  );
  switch (piece) {
    case "cell":
    case "cell-back":
      return (
        <g transform={piece === "cell-back" ? "scale(-1 1)" : undefined}>
          <path d={`M ${-HALF} 0 H -6 M 6 0 H ${HALF} M 6 -22 V 22`} {...line} />
          <path d="M -6 -11 V 11" {...line} strokeWidth="9" />
        </g>
      );
    case "bulb":
      return round(<path d="M -15.5 -15.5 L 15.5 15.5 M -15.5 15.5 L 15.5 -15.5" {...line} />);
    case "motor":
      return round(<text y="9" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK} transform={upright ? "rotate(-90)" : undefined}>M</text>);
    case "buzzer":
      return <path d={`M ${-HALF} 0 H -11 V -12 M ${HALF} 0 H 11 V -12 M -23 -12 H 23 A 23 21 0 0 0 -23 -12 Z`} {...line} />;
    case "switch-open":
    case "switch-closed":
      return (
        <>
          <path d={`M ${-HALF} 0 H -20 M 20 0 H ${HALF} M -20 0 L ${piece === "switch-open" ? "15 -22" : "20 0"}`} {...line} />
          <circle cx="-20" r="5" fill={INK} />
          <circle cx="20" r="5" fill={INK} />
        </>
      );
    case "wire":
      return <path d={`M ${-HALF} 0 H ${HALF}`} {...line} />;
    default:
      return null;
  }
}

/** One part on its own, for the tray. */
export function PartPicture({ piece, symbols }: { piece: Slot; symbols?: boolean }) {
  if (isThing(piece)) return <img className={thingClass(piece)} src={iconUrl(THINGS[piece].icon)} alt="" draggable={false} />;
  const tall = !symbols && (piece === "bulb" || piece === "motor");
  return (
    <svg viewBox={tall ? "-44 -62 88 78" : "-44 -39 88 78"} aria-hidden="true">
      {symbols && piece !== "gap" ? (
        <Symbol piece={piece} />
      ) : piece === "wire" ? (
        <path d="M -36 10 C -20 -30 10 34 36 -8" fill="none" stroke={WIRE} strokeWidth="7" strokeLinecap="round" />
      ) : piece === "gap" ? (
        <rect x="-28" y="-28" width="56" height="56" rx="10" fill="none" stroke="#94a3b8" strokeWidth="4" strokeDasharray="9 7" />
      ) : (
        <Part piece={piece} heading={0} glow={0} share={0} paper="none" />
      )}
    </svg>
  );
}
