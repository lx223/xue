// Place-value scenes (the original seven). Each declares its params; packs are checked against them.
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { s } from "../../core/schema";
import { C } from "../../visuals/palette";
import { looseLayout } from "../../visuals/layout";
import { Cube, TenStick } from "../../visuals/shapes";
import { BlocksSVG, ChartSVG, PartWholeSVG } from "../../visuals/views";
import { defineScene, Item, Stage, useSpringAt, type SceneInput } from "../common";

const item = s.opt(s.str(["theme", "base10"]));
const place = s.opt(s.str(["hundreds", "tens", "ones"]));

// ---- Spill: things tumble onto the floor -----------------------------------

type SpillP = { count: number; item?: "theme" | "base10" };
const Spill: React.FC<SceneInput<SpillP>> = ({ props, shape }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = props.count;
  const base10 = props.item === "base10";
  const sz = 46;
  const pts = looseLayout(count, { x: 140, y: 140, w: 1000, h: 420 }, sz, count);
  return (
    <Stage>
      {pts.map((p, i) => {
        const t = spring({ frame: frame - i * 1.2, fps, config: { damping: 9, mass: 0.6 } });
        const y = interpolate(t, [0, 1], [-80, p.y]);
        return <Item key={i} base10={base10} shape={shape} x={p.x} y={y} s={sz} rotate={(1 - t) * (i % 2 ? 90 : -90)} />;
      })}
    </Stage>
  );
};

// ---- BundleTens: loose things gather into tens -----------------------------

type BundleP = { count: number; item?: "theme" | "base10"; auto?: boolean };
const BundleTens: React.FC<SceneInput<BundleP>> = ({ props, shape }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = props.count;
  const base10 = props.item === "base10";
  const auto = props.auto !== false;
  const tens = Math.floor(count / 10);
  const ones = count % 10;
  const sz = 40;
  const loose = looseLayout(count, { x: 140, y: 120, w: 1000, h: 440 }, sz, count);
  const perGroup = 38;
  const start = 12;
  const stickX = (g: number) => 200 + g * 90;
  const stickY = 150;
  const onesStartX = stickX(tens) + 60;
  const onesDelay = start + tens * perGroup;
  const labelT = spring({ frame: frame - (onesDelay + 20), fps, config: { damping: 20 } });

  return (
    <Stage
      caption={auto ? `${tens} ten${tens === 1 ? "" : "s"} and ${ones} one${ones === 1 ? "" : "s"}` : undefined}
      captionOpacity={labelT}
    >
      {loose.map((p, i) => {
        const g = Math.floor(i / 10);
        const grouped = g < tens;
        const delay = grouped ? start + g * perGroup + (i % 10) * 1.5 : onesDelay;
        const t = auto ? spring({ frame: frame - delay, fps, config: { damping: 15 } }) : 0;
        const target = grouped
          ? { x: stickX(g), y: stickY + (i % 10) * sz }
          : { x: onesStartX + ((i - tens * 10) % 2) * (sz + 8), y: stickY + 10 * sz - (Math.floor((i - tens * 10) / 2) + 1) * (sz + 8) };
        const x = interpolate(t, [0, 1], [p.x, target.x]);
        const y = interpolate(t, [0, 1], [p.y, target.y]);
        // Once a group has landed, cubes become a solid ten-stick (base10) or get a ribbon (theme items).
        const landed = grouped && auto ? spring({ frame: frame - (start + g * perGroup + 22), fps, config: { damping: 18 } }) : 0;
        if (base10 && landed > 0.5) return null;
        return <Item key={i} base10={base10} shape={shape} x={x} y={y} s={sz} />;
      })}
      {auto &&
        Array.from({ length: tens }, (_, g) => {
          const landed = spring({ frame: frame - (start + g * perGroup + 22), fps, config: { damping: 18 } });
          return base10 ? (
            <TenStick
              key={g}
              x={stickX(g)}
              y={stickY}
              s={sz}
              opacity={landed > 0.5 ? 1 : 0}
              scale={interpolate(landed, [0.5, 1], [1.08, 1], { extrapolateLeft: "clamp" })}
            />
          ) : (
            <g key={g} opacity={landed}>
              <rect x={stickX(g) - 8} y={stickY + 4.5 * sz} width={sz + 16} height={sz * 0.6} rx={8} fill="#ef4444" />
              <text x={stickX(g) + sz / 2} y={stickY - 16} textAnchor="middle" fontSize={34} fontWeight={900} fill={C.tenDark}>
                10
              </text>
            </g>
          );
        })}
    </Stage>
  );
};

// ---- PlaceValueChart: blocks pop into a (H)/T/O chart, digits appear ----------

type ChartP = { hundreds?: number; tens: number; ones: number; digits?: boolean; highlight?: "hundreds" | "tens" | "ones" };
const PlaceValueChartScene: React.FC<SceneInput<ChartP>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { tens, ones } = props;
  const hundreds = props.hundreds ?? 0;
  const pop = (i: number) => spring({ frame: frame - 6 - i * 4, fps, config: { damping: 12 } });
  const digitT = spring({ frame: frame - (12 + (hundreds + tens + ones) * 4), fps, config: { damping: 18 } });
  const glow = interpolate(Math.sin(frame / 6), [-1, 1], [0.5, 1.4]);
  const wide = props.hundreds !== undefined;
  return (
    <Stage>
      <svg x={wide ? 140 : 310} y={40} width={wide ? 1000 : 660} height={640} viewBox={wide ? "0 0 900 430" : "0 0 600 430"}>
        <ChartSVG
          hundreds={props.hundreds}
          tens={tens}
          ones={ones}
          digits={props.digits === true}
          highlight={props.highlight}
          pop={pop}
          digitOpacity={digitT}
          glow={glow}
        />
      </svg>
    </Stage>
  );
};

// ---- DigitValue: one digit grows and shows what it's worth ------------------

type DigitP = { n: number; focus?: "tens" | "ones" };
const DigitValue: React.FC<SceneInput<DigitP>> = ({ props }) => {
  const n = props.n;
  const focus = props.focus === "ones" ? "ones" : "tens";
  const t = Math.floor(n / 10);
  const o = n % 10;
  const grow = useSpringAt(10);
  const reveal = useSpringAt(45, 18);
  const value = focus === "tens" ? t * 10 : o;
  const isT = focus === "tens";
  return (
    <Stage>
      <g fontWeight={900} textAnchor="middle">
        <text
          x={540}
          y={330}
          fontSize={interpolate(isT ? grow : 0, [0, 1], [220, 300])}
          fill={C.tenDark}
          opacity={isT ? 1 : interpolate(grow, [0, 1], [1, 0.35])}
        >
          {t}
        </text>
        <text
          x={740}
          y={330}
          fontSize={interpolate(!isT ? grow : 0, [0, 1], [220, 300])}
          fill={C.oneDark}
          opacity={!isT ? 1 : interpolate(grow, [0, 1], [1, 0.35])}
        >
          {o}
        </text>
        <text x={isT ? 540 : 740} y={420} fontSize={44} fill={C.soft} opacity={grow}>
          {isT ? "tens place" : "ones place"}
        </text>
        <g opacity={reveal}>
          <text x={640} y={540} fontSize={96} fill={isT ? C.tenDark : C.oneDark}>
            worth {value}
          </text>
        </g>
      </g>
      <svg x={isT ? 120 : 1000} y={140} width={180} height={420} opacity={reveal}>
        <BlocksSVG tens={isT ? t : 0} ones={isT ? 0 : o} />
      </svg>
    </Stage>
  );
};

// ---- PartWhole: the whole splits into parts ----------------------------------

type PartWholeP = { whole: number | null; parts: (number | null)[]; split?: boolean };
const PartWholeScene: React.FC<SceneInput<PartWholeP>> = ({ props }) => {
  const frame = useCurrentFrame();
  const split = props.split === true;
  const lines = split ? interpolate(frame, [10, 35], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const partOpacity = split ? interpolate(frame, [30, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return (
    <Stage>
      <svg x={290} y={40} width={700} height={640} viewBox="0 0 600 420">
        <PartWholeSVG whole={props.whole} parts={props.parts} lineProgress={lines} partOpacity={partOpacity} />
      </svg>
    </Stage>
  );
};

// ---- Exchange: crack one ten into ten ones ----------------------------------

type ExchangeP = { tens: number; ones: number };
const Exchange: React.FC<SceneInput<ExchangeP>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { tens, ones } = props;
  const sz = 40;
  const crackAt = 45;
  const shake = frame < crackAt && frame > 15 ? Math.sin(frame * 2.2) * 6 : 0;
  const t = spring({ frame: frame - crackAt, fps, config: { damping: 14 } });
  const stickX = (g: number) => 160 + g * 80;
  const y0 = 140;
  const onesX0 = stickX(tens) + 60;
  const colsAfter = 4;
  const before = `${tens} tens and ${ones} ones`;
  const after = `${tens - 1} tens and ${ones + 10} ones`;
  return (
    <Stage caption={t > 0.5 ? after : before}>
      {Array.from({ length: tens - 1 }, (_, g) => (
        <TenStick key={g} x={stickX(g)} y={y0} s={sz} />
      ))}
      {t < 0.05 ? (
        <TenStick x={stickX(tens - 1) + shake} y={y0} s={sz} />
      ) : (
        Array.from({ length: 10 }, (_, i) => {
          const k = ones + i;
          const tx = onesX0 + (k % colsAfter) * (sz + 8);
          const ty = y0 + Math.floor(k / colsAfter) * (sz + 8);
          return (
            <Cube
              key={`b${i}`}
              x={interpolate(t, [0, 1], [stickX(tens - 1), tx])}
              y={interpolate(t, [0, 1], [y0 + i * sz, ty])}
              s={sz}
              color={t < 0.5 ? C.ten : C.one}
              dark={t < 0.5 ? C.tenDark : C.oneDark}
            />
          );
        })
      )}
      {Array.from({ length: ones }, (_, i) => (
        <Cube key={`o${i}`} x={onesX0 + (i % colsAfter) * (sz + 8)} y={y0 + Math.floor(i / colsAfter) * (sz + 8)} s={sz} />
      ))}
    </Stage>
  );
};

// ---- ZeroPlaceholder: 4 vs 40 vs 14 -----------------------------------------

type ZeroP = { t: number; stage: "ones" | "tens" | "teen" };
const ZeroPlaceholder: React.FC<SceneInput<ZeroP>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { t, stage } = props;
  const appear = spring({ frame: frame - 5, fps, config: { damping: 14 } });
  const zero = spring({ frame: frame - 40, fps, config: { damping: 8 } });
  const tens = stage === "tens" ? t : stage === "teen" ? 1 : 0;
  const ones = stage === "ones" ? t : stage === "teen" ? t : 0;
  return (
    <Stage>
      <svg x={90} y={120} width={520} height={480} opacity={appear}>
        <BlocksSVG tens={tens} ones={ones} />
      </svg>
      <g fontWeight={900} textAnchor="middle" fontSize={260}>
        {stage === "ones" && (
          <text x={900} y={460} fill={C.oneDark} opacity={appear}>
            {t}
          </text>
        )}
        {stage === "tens" && (
          <>
            <text x={790} y={460} fill={C.tenDark} opacity={appear}>
              {t}
            </text>
            <g transform={`translate(1010 380) scale(${zero}) translate(-1010 -380)`}>
              <circle cx={1010} cy={375} r={100} fill={C.gold} opacity={0.18} />
              <text x={1010} y={460} fill={C.gold}>
                0
              </text>
              <text x={1010} y={560} fontSize={40} fill={C.gold}>
                hero zero!
              </text>
            </g>
          </>
        )}
        {stage === "teen" && (
          <>
            <text x={790} y={460} fill={C.tenDark} opacity={appear}>
              1
            </text>
            <text x={1010} y={460} fill={C.oneDark} opacity={appear}>
              {t}
            </text>
          </>
        )}
      </g>
    </Stage>
  );
};

export const scenes = [
  defineScene<SpillP>({
    name: "Spill",
    description: "Objects tumble onto the floor (theme items or base-10 cubes).",
    params: s.obj({ count: s.int(1, 60), item }),
    component: Spill,
  }),
  defineScene<BundleP>({
    name: "BundleTens",
    description: "Loose objects gather into tens; caption 'n tens and m ones'.",
    params: s.obj({ count: s.int(1, 60), item, auto: s.opt(s.bool()) }),
    component: BundleTens,
  }),
  defineScene<ChartP>({
    name: "PlaceValueChart",
    description: "Blocks pop into a place-value chart (H/T/O when hundreds is given), digits appear.",
    params: s.obj({
      hundreds: s.opt(s.int(0, 9)),
      tens: s.int(0, 30),
      ones: s.int(0, 30),
      digits: s.opt(s.bool()),
      highlight: place,
    }),
    component: PlaceValueChartScene,
  }),
  defineScene<DigitP>({
    name: "DigitValue",
    description: "One digit of a two-digit number grows and shows what it's worth.",
    params: s.obj({ n: s.int(10, 99), focus: s.opt(s.str(["tens", "ones"])) }),
    component: DigitValue,
  }),
  defineScene<PartWholeP>({
    name: "PartWhole",
    description: "Part-whole model; split=true animates the parts in.",
    params: s.obj({ whole: s.nullable(s.num()), parts: s.arr(s.nullable(s.num()), 2, 4), split: s.opt(s.bool()) }),
    component: PartWholeScene,
  }),
  defineScene<ExchangeP>({
    name: "Exchange",
    description: "One ten-stick cracks into ten ones.",
    params: s.obj({ tens: s.int(1, 9), ones: s.int(0, 20) }),
    component: Exchange,
  }),
  defineScene<ZeroP>({
    name: "ZeroPlaceholder",
    description: "4 vs 40 vs 14 with blocks: zero holds the ones place.",
    params: s.obj({ t: s.int(1, 9), stage: s.str(["ones", "tens", "teen"]) }),
    component: ZeroPlaceholder,
  }),
];
