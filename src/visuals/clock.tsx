// Analogue and digital clocks. Shared by the clock visual, clock-read and clock-set (draggable hands).
import type { ClockFace } from "../core/content/types";
import { C } from "./palette";

export const CLOCK_SIZE = 300;
const R = 138;
const CX = 150;
const CY = 150;
const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

export const handAngles = (h: number, m: number) => ({ hour: ((h % 12) + m / 60) * 30, minute: m * 6 });
const polar = (deg: number, r: number) => ({ x: CX + r * Math.sin((deg * Math.PI) / 180), y: CY - r * Math.cos((deg * Math.PI) / 180) });

/** Angle in degrees clockwise from 12 of a point in clock coordinates. */
export const angleAt = (x: number, y: number) => ((Math.atan2(x - CX, CY - y) * 180) / Math.PI + 360) % 360;
export const distFromCentre = (x: number, y: number) => Math.hypot(x - CX, y - CY);

/** "3:05", "15:05", "3:05 pm". */
export function formatTime(h: number, m: number, f: Pick<ClockFace, "hour24" | "ampm"> = {}): string {
  const mm = String(m).padStart(2, "0");
  if (f.hour24) return `${String(h).padStart(2, "0")}:${mm}`;
  const h12 = h % 12 || 12;
  return f.ampm ? `${h12}:${mm} ${h < 12 ? "am" : "pm"}` : `${h12}:${mm}`;
}

/** Spoken/aria form: "five past three", "quarter to four", "half past six", "three o'clock". */
export function timeInWords(h: number, m: number): string {
  const n = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
  const mins = (x: number) =>
    x === 15 ? "quarter" : x === 30 ? "half" : x === 1 ? "one minute" : x % 5 === 0 && x <= 25 ? ["five", "ten", "quarter", "twenty", "twenty-five"][x / 5 - 1] : `${x} minutes`;
  if (m === 0) return `${n[h % 12]} o'clock`;
  if (m <= 30) return `${mins(m)} past ${n[h % 12]}`;
  return `${mins(60 - m)} to ${n[(h + 1) % 12]}`;
}

export function ClockSVG({
  h,
  m,
  numerals = "arabic",
  ticks = "minutes",
  active,
  svgRef,
  ...handlers
}: {
  h: number;
  m: number;
  numerals?: ClockFace["numerals"];
  ticks?: ClockFace["ticks"];
  active?: "hour" | "minute";
  svgRef?: React.Ref<SVGSVGElement>;
} & React.SVGProps<SVGSVGElement>) {
  const a = handAngles(h, m);
  const hand = (deg: number, len: number, w: number, color: string, on: boolean) => {
    const tip = polar(deg, len);
    return (
      <g>
        {on && <circle cx={tip.x} cy={tip.y} r={16} fill={C.gold} opacity={0.35} />}
        <line x1={CX} y1={CY} x2={tip.x} y2={tip.y} stroke={color} strokeWidth={w} strokeLinecap="round" />
      </g>
    );
  };
  return (
    <svg ref={svgRef} viewBox={`0 0 ${CLOCK_SIZE} ${CLOCK_SIZE}`} width="100%" height="100%" role="img" aria-label={`clock showing ${timeInWords(h, m)}`} {...handlers}>
      <circle cx={CX} cy={CY} r={R + 6} fill="#fff" stroke={C.ink} strokeWidth={6} />
      {ticks !== "none" &&
        Array.from({ length: 60 }, (_, i) => {
          const five = i % 5 === 0;
          if (!five && ticks === "fives") return null;
          const p1 = polar(i * 6, R);
          const p2 = polar(i * 6, five ? R - 14 : R - 7);
          return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={C.ink} strokeWidth={five ? 4 : 2} />;
        })}
      {numerals !== "none" &&
        Array.from({ length: 12 }, (_, i) => {
          const p = polar(i * 30, R - 36);
          const label = numerals === "roman" ? ROMAN[i] : String(i === 0 ? 12 : i);
          return (
            <text key={i} x={p.x} y={p.y + 10} textAnchor="middle" fontSize={numerals === "roman" ? 22 : 30} fontWeight={800} fill={C.ink}>
              {label}
            </text>
          );
        })}
      {hand(a.hour, 70, 11, C.tenDark, active === "hour")}
      {hand(a.minute, 112, 7, C.oneDark, active === "minute")}
      <circle cx={CX} cy={CY} r={9} fill={C.ink} />
    </svg>
  );
}

export function DigitalClock({ h, m, hour24, ampm }: { h: number; m: number } & Pick<ClockFace, "hour24" | "ampm">) {
  return (
    <div className="v-digital" role="img" aria-label={`digital clock showing ${formatTime(h, m, { hour24, ampm })}`}>
      {formatTime(h, m, { hour24, ampm })}
    </div>
  );
}

export function ClockView({ h, m, style = "analogue", hour24, ampm, numerals, ticks }: { h: number; m: number } & ClockFace) {
  return (
    <div className="visual v-clock-wrap">
      {style !== "digital" && (
        <div className="v-clock">
          <ClockSVG h={h} m={m} numerals={numerals} ticks={ticks} />
        </div>
      )}
      {style !== "analogue" && <DigitalClock h={h} m={m} hour24={hour24} ampm={ampm} />}
    </div>
  );
}
