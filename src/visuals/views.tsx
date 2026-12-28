// Representations as SVG views. Scenes animate them by passing `pop`/`fade`; widgets render them static.
import type { NumberLineInterval, PlaceName, ThemeShape, Visual } from "../core/content/types";
import { MoreVisualView } from "./more";
import { svgPoint } from "./layout";
import { C } from "./palette";
import { fractionLabel, fractionText, lineNum, type FractionLabel, type LineValue } from "../core/content/line-values";
import { Cube, HundredFlat, TenStick, ThemeItem } from "./shapes";

type Pop = (index: number) => number; // scale 0..1 for the nth block (hundreds, then tens, then ones)
const full: Pop = () => 1;

export const CHART_W = 600;
export const CHART_H = 430;
const COL_W = 300;

const PLACE_COLOR: Record<PlaceName, [string, string]> = {
  hundreds: [C.hundred, C.hundredDark],
  tens: [C.ten, C.tenDark],
  ones: [C.one, C.oneDark],
};
const PLACE_LABEL: Record<PlaceName, string> = { hundreds: "Hundreds", tens: "Tens", ones: "Ones" };

/** Tens/ones chart, or hundreds/tens/ones when `hundreds` is given (even 0). */
export function ChartSVG({
  hundreds,
  tens,
  ones,
  digits = false,
  highlight,
  pop = full,
  digitOpacity = 1,
  glow = 1,
}: {
  hundreds?: number;
  tens: number;
  ones: number;
  digits?: boolean;
  highlight?: PlaceName;
  pop?: Pop;
  digitOpacity?: number;
  glow?: number;
}) {
  const places: PlaceName[] = hundreds !== undefined ? ["hundreds", "tens", "ones"] : ["tens", "ones"];
  const W = COL_W * places.length;
  const h = hundreds ?? 0;
  const s = ones > 9 || tens > 9 ? 22 : 26;
  const top = 70;
  const colX = (p: PlaceName) => places.indexOf(p) * COL_W;
  const tensGap = Math.min(8, (COL_W - 24 - tens * s) / Math.max(1, tens));
  const tensStartX = colX("tens") + (COL_W - (tens * s + Math.max(0, tens - 1) * tensGap)) / 2;
  const onesCols = ones > 9 ? 5 : 3;
  const onesW = Math.min(ones, onesCols) * (s + 6);
  const flat = 7.4; // small-cube size inside a hundred flat (flat = 74px)
  const value = { hundreds: h, tens, ones };
  return (
    <svg viewBox={`0 0 ${W} ${CHART_H}`} width="100%" height="100%" role="img" aria-label={`${hundreds !== undefined ? `${h} hundreds, ` : ""}${tens} tens and ${ones} ones`}>
      {highlight && places.includes(highlight) && (
        <rect x={colX(highlight) + 4} y={4} width={COL_W - 8} height={CHART_H - 8} rx={22} fill={PLACE_COLOR[highlight][0]} opacity={0.14 * glow} />
      )}
      <rect x={2} y={2} width={W - 4} height={CHART_H - 4} rx={22} fill="none" stroke={C.line} strokeWidth={4} />
      {places.slice(1).map((p) => (
        <line key={p} x1={colX(p)} x2={colX(p)} y1={10} y2={CHART_H - 10} stroke={C.line} strokeWidth={4} />
      ))}
      <line x1={10} x2={W - 10} y1={top - 10} y2={top - 10} stroke={C.line} strokeWidth={4} />
      {digits && <line x1={10} x2={W - 10} y1={CHART_H - 95} y2={CHART_H - 95} stroke={C.line} strokeWidth={4} />}
      {places.map((p) => (
        <text key={p} x={colX(p) + COL_W / 2} y={44} textAnchor="middle" fontSize={30} fontWeight={800} fill={PLACE_COLOR[p][1]}>
          {PLACE_LABEL[p]}
        </text>
      ))}
      {Array.from({ length: h }, (_, i) => (
        <HundredFlat
          key={`h${i}`}
          x={colX("hundreds") + 24 + (i % 3) * 86}
          y={top + 6 + Math.floor(i / 3) * 86}
          s={flat}
          scale={pop(i)}
          opacity={pop(i) > 0 ? 1 : 0}
        />
      ))}
      {Array.from({ length: tens }, (_, i) => (
        <TenStick key={`t${i}`} x={tensStartX + i * (s + tensGap)} y={top + 6} s={s} scale={pop(h + i)} opacity={pop(h + i) > 0 ? 1 : 0} />
      ))}
      {Array.from({ length: ones }, (_, i) => (
        <Cube
          key={`o${i}`}
          x={colX("ones") + (COL_W - onesW) / 2 + (i % onesCols) * (s + 6)}
          y={top + 6 + Math.floor(i / onesCols) * (s + 6)}
          s={s}
          scale={pop(h + tens + i)}
          opacity={pop(h + tens + i) > 0 ? 1 : 0}
        />
      ))}
      {digits && (
        <g opacity={digitOpacity} fontSize={72} fontWeight={900} textAnchor="middle">
          {places.map((p) => (
            <text key={p} x={colX(p) + COL_W / 2} y={CHART_H - 25} fill={PLACE_COLOR[p][1]}>
              {value[p]}
            </text>
          ))}
        </g>
      )}
    </svg>
  );
}

/** Hundred flats, ten-sticks and ones laid out tidily, no chart. */
export function BlocksSVG({ hundreds = 0, tens, ones, pop = full }: { hundreds?: number; tens: number; ones: number; pop?: Pop }) {
  const s = 30;
  const gap = 10;
  const flatS = 15; // a flat is 150 wide
  const flatsCols = Math.min(hundreds, 3);
  const flatsW = hundreds ? flatsCols * (flatS * 10 + gap) + 14 : 0;
  const onesCols = ones > 10 ? 5 : 2;
  const onesRows = Math.ceil(ones / onesCols);
  const tensW = tens * (s + gap);
  const w = Math.max(flatsW + tensW + (ones ? 24 + onesCols * (s + 6) : 0), s) + 20;
  const h = Math.max(s * 10, onesRows * (s + 6), Math.ceil(hundreds / 3) * (flatS * 10 + gap)) + 20;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" role="img" aria-label={`${hundreds ? `${hundreds} hundreds, ` : ""}${tens} tens and ${ones} ones`}>
      {Array.from({ length: hundreds }, (_, i) => (
        <HundredFlat
          key={`h${i}`}
          x={10 + (i % 3) * (flatS * 10 + gap)}
          y={10 + Math.floor(i / 3) * (flatS * 10 + gap)}
          s={flatS}
          scale={pop(i)}
          opacity={pop(i) > 0 ? 1 : 0}
        />
      ))}
      {Array.from({ length: tens }, (_, i) => (
        <TenStick key={`t${i}`} x={10 + flatsW + i * (s + gap)} y={10} s={s} scale={pop(hundreds + i)} opacity={pop(hundreds + i) > 0 ? 1 : 0} />
      ))}
      {Array.from({ length: ones }, (_, i) => (
        <Cube
          key={`o${i}`}
          x={10 + flatsW + tensW + (tens ? 24 : 0) + (i % onesCols) * (s + 6)}
          y={10 + s * 10 - (Math.floor(i / onesCols) + 1) * (s + 6) + 6}
          s={s}
          scale={pop(hundreds + tens + i)}
          opacity={pop(hundreds + tens + i) > 0 ? 1 : 0}
        />
      ))}
    </svg>
  );
}

/** Part-whole model: one whole and 2–4 parts. */
export function PartWholeSVG({
  whole,
  parts,
  partOpacity = 1,
  lineProgress = 1,
}: {
  whole: number | null;
  parts: (number | null)[];
  partOpacity?: number;
  lineProgress?: number;
}) {
  const W = 600;
  const H = 420;
  const top = { x: 300, y: 95 };
  const n = Math.max(1, parts.length);
  const r = n > 2 ? 62 : 78;
  const xs = n === 2 ? [150, 450] : Array.from({ length: n }, (_, i) => 80 + (i * 440) / (n - 1));
  const bottom = xs.map((x) => ({ x, y: 320 }));
  const colors = [C.ten, C.one, C.pip, C.gold];
  const circle = (c: { x: number; y: number }, v: number | null, color: string, opacity = 1) => (
    <g opacity={opacity}>
      <circle
        cx={c.x}
        cy={c.y}
        r={r}
        fill={v === null ? "#fffbeb" : "#fff"}
        stroke={v === null ? C.gold : color}
        strokeWidth={8}
        strokeDasharray={v === null ? "16 10" : undefined}
      />
      <text x={c.x} y={c.y + 24} textAnchor="middle" fontSize={String(v ?? "?").length > 2 ? 48 : 68} fontWeight={900} fill={v === null ? C.gold : C.ink}>
        {v === null ? "?" : v}
      </text>
    </g>
  );
  const seg = (a: { x: number; y: number }, b: { x: number; y: number }, key: number) => (
    <line
      key={key}
      x1={a.x}
      y1={a.y + r}
      x2={a.x + (b.x - a.x) * lineProgress}
      y2={a.y + r + (b.y - r - a.y - r) * lineProgress}
      stroke={C.line}
      strokeWidth={8}
      strokeLinecap="round"
    />
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label="part-whole model">
      {bottom.map((b, i) => seg(top, b, i))}
      {circle(top, whole, C.pipDark)}
      {bottom.map((b, i) => (
        <g key={i}>{circle(b, parts[i] ?? null, colors[i % colors.length], partOpacity)}</g>
      ))}
    </svg>
  );
}

/** A number in big digits, coloured by place. Any number of digits; minus signs and decimals pass through. */
export function NumberView({ n, highlight }: { n: number; highlight?: PlaceName }) {
  const text = String(n);
  const intDigits = text.replace(/^-/, "").split(".")[0].length;
  const placeOf = (i: number): PlaceName | undefined => {
    const fromRight = intDigits - 1 - i;
    return fromRight === 0 ? "ones" : fromRight === 1 ? "tens" : fromRight === 2 ? "hundreds" : undefined;
  };
  const chars = text.replace(/^-/, "").split("");
  return (
    <div className="big-number" aria-label={text}>
      {text.startsWith("-") && <span>−</span>}
      {chars.map((ch, i) => {
        const place = i < intDigits ? placeOf(i) : undefined;
        return (
          <span
            key={i}
            style={{
              color: place ? PLACE_COLOR[place][1] : C.ink,
              textDecoration: highlight && highlight === place ? "underline" : undefined,
              textDecorationThickness: 8,
              textUnderlineOffset: 12,
              opacity: highlight && highlight !== place ? 0.45 : 1,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
}

export function EquationView({ parts }: { parts: (number | string | null)[] }) {
  return (
    <div className="equation">
      {parts.map((p, i) =>
        p === null ? (
          <span key={i} className="blank">
            ?
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </div>
  );
}

/** Number line from min to max with ticks every `step`, labels every `labelEvery`, optional marks and an arrow. */
/** A fraction label drawn stacked (n over d), with an optional whole number in front; centred on x. */
export function FracText({ x, y, label, size = 34, fill = C.ink }: { x: number; y: number; label: FractionLabel; size?: number; fill?: string }) {
  if ("whole" in label)
    return (
      <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={800} fill={fill}>
        {label.whole}
      </text>
    );
  const f = size * 0.8;
  const wide = Math.max(String(label.n).length, String(label.d).length) * f * 0.6 + 8;
  const lead = `${label.sign}${label.w ?? ""}`;
  const leadW = lead ? lead.length * size * 0.6 + 4 : 0;
  const fx = x + leadW / 2;
  return (
    <g aria-hidden>
      {lead && (
        <text x={fx - wide / 2 - 4} y={y - f * 0.15} textAnchor="end" fontSize={size} fontWeight={800} fill={fill}>
          {lead}
        </text>
      )}
      <text x={fx} y={y - f * 0.75} textAnchor="middle" fontSize={f} fontWeight={800} fill={fill}>
        {label.n}
      </text>
      <line x1={fx - wide / 2} x2={fx + wide / 2} y1={y - f * 0.6} y2={y - f * 0.6} stroke={fill} strokeWidth={3} />
      <text x={fx} y={y + f * 0.35} textAnchor="middle" fontSize={f} fontWeight={800} fill={fill}>
        {label.d}
      </text>
    </g>
  );
}

export function NumberLineSVG({
  min,
  max,
  step,
  labelEvery,
  marks = [],
  arrow,
  placed,
  onPick,
  intervals = [],
  denominator,
  mixed = false,
  readout,
  unmarked = false,
}: {
  min: number;
  max: number;
  step?: number;
  labelEvery?: number;
  marks?: LineValue[];
  arrow?: LineValue;
  intervals?: NumberLineInterval[];
  placed?: number;
  onPick?: (value: number) => void;
  /** Fraction mode (round 8): ticks every 1/denominator (unless step says otherwise), labels as fractions. */
  denominator?: number;
  mixed?: boolean;
  /** Show the placed value above the marker (default true; false on an unmarked line). */
  readout?: boolean;
  /** Round 9: only the two ends get a tick and a label (estimating where a number goes). */
  unmarked?: boolean;
}) {
  readout ??= !unmarked;
  const frac = denominator && denominator > 0 ? denominator : undefined;
  step = step ?? (frac ? 1 / frac : 1);
  const W = 1000;
  const H = 200;
  const x0 = 50;
  const x1 = W - 50;
  const y = 110;
  const span = max - min || 1;
  const X = (v: number) => x0 + ((v - min) / span) * (x1 - x0);
  const ticks: number[] = [];
  const st = step > 0 ? step : 1;
  for (let v = min, k = 0; v <= max + 1e-9 && k < 1000; v = min + ++k * st) ticks.push(Math.round(v * 1e6) / 1e6);
  const drawn = unmarked ? [min, max] : ticks;
  const every = labelEvery ?? (frac ? (ticks.length <= 13 ? st : 1) : ticks.length <= 11 ? st : st * Math.ceil(ticks.length / 10));
  const label = (v: number, yy: number, fill?: string) =>
    frac ? <FracText x={X(v)} y={yy} label={fractionLabel(v, frac, mixed)} fill={fill} /> : (
      <text x={X(v)} y={yy} textAnchor="middle" fontSize={34} fontWeight={800} fill={fill ?? C.ink}>
        {v}
      </text>
    );
  const said = (v: number) => (frac ? fractionText(v, frac, mixed) : String(v));
  const isLabel = (v: number) => unmarked || Math.abs(((v - min) / every) % 1) < 1e-6 || Math.abs(((v - min) / every) % 1) > 1 - 1e-6;
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!onPick) return;
    const px = svgPoint(e.currentTarget, e).x; // not the element's box: the line is letterboxed on small screens
    const raw = min + ((px - x0) / (x1 - x0)) * span;
    const snapped = Math.round((raw - min) / st) * st + min;
    onPick(Math.min(max, Math.max(min, Math.round(snapped * 1e6) / 1e6)));
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={`number line from ${min} to ${max}${unmarked ? ", marked only at the ends" : frac ? `, in steps of 1/${frac}` : ""}`} onPointerDown={pick} onPointerMove={(e) => e.buttons === 1 && pick(e)} style={onPick ? { cursor: "pointer", touchAction: "none" } : undefined}>
      {onPick && <rect x={0} y={0} width={W} height={H} fill="transparent" />}
      <line x1={x0 - 20} x2={x1 + 20} y1={y} y2={y} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
      {drawn.map((v) => (
        <g key={v}>
          <line x1={X(v)} x2={X(v)} y1={y - (isLabel(v) ? 22 : 13)} y2={y + (isLabel(v) ? 22 : 13)} stroke={C.ink} strokeWidth={isLabel(v) ? 5 : 3} />
          {isLabel(v) && label(v, frac ? y + 78 : y + 64)}
        </g>
      ))}
      {intervals.map((iv, i) => {
        // a thick bar above the line, with ● (closed) or ○ (open) ends; a missing end runs off with an arrow
        const yy = y - 40 - i * 14;
        const a = iv.from === undefined ? x0 - 30 : X(iv.from);
        const b = iv.to === undefined ? x1 + 30 : X(iv.to);
        return (
          <g key={`iv${i}`} className="nl-interval">
            <line x1={a} x2={b} y1={yy} y2={yy} stroke={C.tenDark} strokeWidth={8} strokeLinecap="butt" />
            {iv.from === undefined && <path d={`M ${a - 18} ${yy} L ${a + 2} ${yy - 14} L ${a + 2} ${yy + 14} Z`} fill={C.tenDark} />}
            {iv.to === undefined && <path d={`M ${b + 18} ${yy} L ${b - 2} ${yy - 14} L ${b - 2} ${yy + 14} Z`} fill={C.tenDark} />}
            {iv.from !== undefined && <circle cx={a} cy={yy} r={13} fill={iv.closedFrom ? C.tenDark : "#fff"} stroke={C.tenDark} strokeWidth={5} />}
            {iv.to !== undefined && <circle cx={b} cy={yy} r={13} fill={iv.closedTo ? C.tenDark : "#fff"} stroke={C.tenDark} strokeWidth={5} />}
          </g>
        );
      })}
      {marks.map(lineNum).map((v) => (
        <circle key={`m${v}`} cx={X(v)} cy={y} r={13} fill={C.ten} stroke={C.tenDark} strokeWidth={4} />
      ))}
      {arrow !== undefined && (
        <g>
          <line x1={X(lineNum(arrow))} x2={X(lineNum(arrow))} y1={18} y2={y - 26} stroke={C.gold} strokeWidth={7} />
          <path d={`M ${X(lineNum(arrow)) - 16} ${y - 44} L ${X(lineNum(arrow))} ${y - 22} L ${X(lineNum(arrow)) + 16} ${y - 44} Z`} fill={C.gold} />
        </g>
      )}
      {placed !== undefined && (
        <g aria-label={`placed at ${said(placed)}`}>
          <circle cx={X(placed)} cy={y} r={18} fill={C.one} stroke={C.oneDark} strokeWidth={5} />
          {readout && label(placed, frac ? y - 40 : y - 34, C.oneDark)}
        </g>
      )}
    </svg>
  );
}

/** Ten frames: 2×5 grids, filled left-to-right, top row first. */
export function TenFrameSVG({ filled, frames }: { filled: number; frames?: number }) {
  const n = frames ?? Math.max(1, Math.ceil(filled / 10));
  const cell = 70;
  const fw = cell * 5 + 20;
  const W = n * fw + (n - 1) * 30 + 20;
  const H = cell * 2 + 40;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={`${filled} on ten frames`}>
      {Array.from({ length: n }, (_, f) => (
        <g key={f} transform={`translate(${10 + f * (fw + 30)} 10)`}>
          <rect width={fw} height={cell * 2 + 20} rx={14} fill="#fff" stroke={C.line} strokeWidth={5} />
          {Array.from({ length: 10 }, (_, i) => {
            const on = f * 10 + i < filled;
            const cx = 10 + (i % 5) * cell + cell / 2;
            const cy = 10 + Math.floor(i / 5) * cell + cell / 2;
            return (
              <g key={i}>
                <rect x={cx - cell / 2} y={cy - cell / 2} width={cell} height={cell} fill="none" stroke={C.line} strokeWidth={3} />
                {on && <circle cx={cx} cy={cy} r={cell * 0.34} fill={C.one} stroke={C.oneDark} strokeWidth={4} />}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** A count of objects, optionally in equal groups. `shown`: how many are there so far, while they appear one by one; the rest keep their places. */
export function ObjectsSVG({ count, shape = "dot", groups, shown = count }: { count: number; shape?: ThemeShape | "dot"; groups?: number; shown?: number }) {
  const g = Math.max(1, groups ?? 1);
  const per = Math.ceil(count / g);
  const s = 44;
  const cols = Math.min(per, groups ? Math.ceil(Math.sqrt(per)) : 10);
  const rows = Math.ceil(per / cols);
  const gw = cols * (s + 8) + 24;
  const gh = rows * (s + 8) + 24;
  const gcols = Math.min(g, 4);
  const W = gcols * (gw + 16) + 16;
  const H = Math.ceil(g / gcols) * (gh + 16) + 16;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={`${count} objects${groups ? ` in ${groups} groups` : ""}`}>
      {Array.from({ length: g }, (_, gi) => {
        const gx = 16 + (gi % gcols) * (gw + 16);
        const gy = 16 + Math.floor(gi / gcols) * (gh + 16);
        const inGroup = Math.min(per, shown - gi * per);
        return (
          <g key={gi}>
            {groups && <rect x={gx} y={gy} width={gw} height={gh} rx={22} fill="none" stroke={C.line} strokeWidth={4} />}
            {Array.from({ length: Math.max(0, inGroup) }, (_, i) => {
              const x = gx + 12 + (i % cols) * (s + 8);
              const y = gy + 12 + Math.floor(i / cols) * (s + 8);
              return shape === "dot" ? (
                <circle key={i} cx={x + s / 2} cy={y + s / 2} r={s * 0.42} fill={C.ten} stroke={C.tenDark} strokeWidth={4} />
              ) : (
                <ThemeItem key={i} shape={shape} x={x} y={y} s={s} />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export function ArraySVG({ rows, cols }: { rows: number; cols: number }) {
  const s = 46;
  const W = cols * (s + 12) + 24;
  const H = rows * (s + 12) + 24;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={`array of ${rows} rows and ${cols} columns`}>
      {Array.from({ length: rows * cols }, (_, i) => (
        <circle key={i} cx={18 + (i % cols) * (s + 12) + s / 2} cy={18 + Math.floor(i / cols) * (s + 12) + s / 2} r={s * 0.42} fill={C.one} stroke={C.oneDark} strokeWidth={4} />
      ))}
    </svg>
  );
}

/** Render any Visual from a widget spec. */
export function VisualView({ visual }: { visual: Visual | undefined }) {
  if (!visual) return null;
  switch (visual.kind) {
    case "none":
      return null;
    case "blocks":
      return (
        <div className="visual visual-blocks">
          <BlocksSVG hundreds={visual.hundreds} tens={visual.tens} ones={visual.ones} />
        </div>
      );
    case "chart":
      return (
        <div className={`visual visual-chart ${visual.hundreds !== undefined ? "visual-chart-h" : ""}`}>
          <ChartSVG hundreds={visual.hundreds} tens={visual.tens} ones={visual.ones} digits={visual.digits} highlight={visual.highlight} />
        </div>
      );
    case "part_whole":
      return (
        <div className="visual visual-pw">
          <PartWholeSVG whole={visual.whole} parts={visual.parts} />
        </div>
      );
    case "equation":
      return <EquationView parts={visual.parts} />;
    case "number":
      return <NumberView n={visual.n} highlight={visual.highlight} />;
    case "words":
      return <div className="words">“{visual.text}”</div>;
    case "text":
      return <div className="visual-text">{visual.text}</div>;
    case "number_line":
      return (
        <div className="visual visual-line">
          <NumberLineSVG {...visual} />
        </div>
      );
    case "ten_frame":
      return (
        <div className="visual visual-frame">
          <TenFrameSVG filled={visual.filled} frames={visual.frames} />
        </div>
      );
    case "objects":
      return (
        <div className="visual visual-objects">
          <ObjectsSVG count={visual.count} shape={visual.shape} groups={visual.groups} />
        </div>
      );
    case "array":
      return (
        <div className="visual visual-array">
          <ArraySVG rows={visual.rows} cols={visual.cols} />
        </div>
      );
    default:
      return <MoreVisualView visual={visual} render={(v) => <VisualView visual={v} />} />;
  }
}
