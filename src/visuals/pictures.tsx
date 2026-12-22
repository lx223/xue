// A small original picture set for early-years maths: fruit, animals, toys, vehicles, everyday things, weather,
// 2-D shapes, counters and cubes. Each picture is drawn in a 100 × 100 box, bottom-centred, so it can be counted,
// scattered, crossed out, placed in a scene or put on a balance.
//
// Colour is never the only cue: a picture given a `colour` is filled with that colour AND a texture
// (stripes, dots, checks …) that tells the colours apart in greyscale, and the colour name can be written under it.
import { useId } from "react";
import { COLOUR_NAMES, PICTURE_NAMES, type ColourName, type PictureName } from "../core/content/picture-names";
import { TECH_PICTURES } from "./pictures-tech";

export { COLOUR_NAMES, PICTURE_NAMES, type ColourName, type PictureName };

const INK = "#1f2937";
const W = 3.5; // stroke width in the 100-unit box

// ---- colours: fill + texture + name ----------------------------------------------------------------------------

export const COLOURS = {
  red: { fill: "#ef4444", mark: "#7f1d1d", texture: "stripes" },
  blue: { fill: "#3b82f6", mark: "#1e3a8a", texture: "dots" },
  yellow: { fill: "#facc15", mark: "#854d0e", texture: "plain" },
  green: { fill: "#22c55e", mark: "#14532d", texture: "checks" },
  orange: { fill: "#fb923c", mark: "#7c2d12", texture: "rings" },
  purple: { fill: "#a855f7", mark: "#3b0764", texture: "waves" },
  pink: { fill: "#f9a8d4", mark: "#831843", texture: "hearts" },
  brown: { fill: "#a16207", mark: "#3f2a06", texture: "grain" },
  black: { fill: "#374151", mark: "#f9fafb", texture: "stars" },
  white: { fill: "#ffffff", mark: "#9ca3af", texture: "plain" },
} satisfies Record<ColourName, { fill: string; mark: string; texture: string }>;

/** SVG <pattern>s for every colour, ids `${uid}-c-<name>`. Put once inside each <svg> that uses colours. */
export function ColourDefs({ uid }: { uid: string }) {
  return (
    <defs>
      {COLOUR_NAMES.map((name) => {
        const c = COLOURS[name];
        const m = c.mark;
        let marks: React.ReactNode = null;
        switch (c.texture) {
          case "stripes":
            marks = <path d="M -2 4 L 4 -2 M 0 12 L 12 0 M 8 14 L 14 8" stroke={m} strokeWidth={2.2} />;
            break;
          case "dots":
            marks = (
              <>
                <circle cx={3} cy={3} r={1.8} fill={m} />
                <circle cx={9} cy={9} r={1.8} fill={m} />
              </>
            );
            break;
          case "checks":
            marks = (
              <>
                <rect x={0} y={0} width={6} height={6} fill={m} opacity={0.45} />
                <rect x={6} y={6} width={6} height={6} fill={m} opacity={0.45} />
              </>
            );
            break;
          case "rings":
            marks = <circle cx={6} cy={6} r={3.4} fill="none" stroke={m} strokeWidth={1.6} />;
            break;
          case "waves":
            marks = <path d="M 0 6 Q 3 2 6 6 T 12 6" fill="none" stroke={m} strokeWidth={1.8} />;
            break;
          case "hearts":
            marks = <path d="M 6 9 L 2.6 5.4 A 1.9 1.9 0 0 1 6 3.6 A 1.9 1.9 0 0 1 9.4 5.4 Z" fill={m} opacity={0.7} />;
            break;
          case "grain":
            marks = <path d="M 0 3 Q 6 1 12 3 M 0 9 Q 6 7 12 9" fill="none" stroke={m} strokeWidth={1.3} />;
            break;
          case "stars":
            marks = <path d="M 6 2 L 7 5 L 10 5 L 7.6 7 L 8.5 10 L 6 8.2 L 3.5 10 L 4.4 7 L 2 5 L 5 5 Z" fill={m} opacity={0.8} />;
            break;
        }
        return (
          <pattern key={name} id={`${uid}-c-${name}`} width={12} height={12} patternUnits="userSpaceOnUse">
            <rect width={12} height={12} fill={c.fill} />
            {marks}
          </pattern>
        );
      })}
    </defs>
  );
}
export const colourFill = (uid: string, colour?: ColourName) => (colour ? `url(#${uid}-c-${colour})` : undefined);

// ---- the pictures ----------------------------------------------------------------------------------------------

type Draw = (f: string) => React.ReactNode;
interface PicDef {
  one: string;
  many: string;
  /** Default main fill (replaced by a colour pattern when a colour is given). */
  fill: string;
  draw: Draw;
}
const st = { stroke: INK, strokeWidth: W, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const eye = (x: number, y: number, r = 3.2) => <circle cx={x} cy={y} r={r} fill={INK} />;
const wheel = (x: number, y: number, r = 9) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={INK} />
    <circle cx={x} cy={y} r={r * 0.4} fill="#d1d5db" />
  </g>
);
const P = (one: string, fill: string, draw: Draw, many = `${one}s`): PicDef => ({ one, many, fill, draw });

export const PICTURES = {
  // fruit and food
  apple: P("apple", "#ef4444", (f) => (
    <g {...st}>
      <path d="M50 30 C 30 18 10 30 14 56 C 18 82 36 96 50 88 C 64 96 82 82 86 56 C 90 30 70 18 50 30 Z" fill={f} />
      <path d="M50 30 Q 52 18 58 10" fill="none" />
      <path d="M56 20 Q 70 8 80 16 Q 68 26 56 20 Z" fill="#22c55e" />
    </g>
  )),
  banana: P("banana", "#facc15", (f) => (
    <g {...st}>
      <path d="M14 40 Q 30 86 86 72 Q 92 68 88 62 Q 44 70 26 34 Q 22 28 14 40 Z" fill={f} />
      <path d="M86 72 L 92 74" />
    </g>
  )),
  pear: P("pear", "#a3e635", (f) => (
    <g {...st}>
      <path d="M50 18 C 40 18 38 34 36 44 C 22 54 20 86 50 92 C 80 86 78 54 64 44 C 62 34 60 18 50 18 Z" fill={f} />
      <path d="M50 18 Q 50 10 54 6" fill="none" />
    </g>
  )),
  orange: P("orange", "#fb923c", (f) => (
    <g {...st}>
      <circle cx={50} cy={56} r={36} fill={f} />
      <circle cx={50} cy={22} r={3} fill="#22c55e" />
      <path d="M36 50 L 38 50 M 62 64 L 64 64 M 50 74 L 52 74 M 60 44 L 62 44" />
    </g>
  )),
  strawberry: P("strawberry", "#ef4444", (f) => (
    <g {...st}>
      <path d="M20 34 Q 50 24 80 34 Q 78 70 50 94 Q 22 70 20 34 Z" fill={f} />
      <path d="M30 32 L 38 18 L 46 30 L 54 16 L 62 30 L 72 20 L 72 34 Z" fill="#22c55e" />
      {[[38, 50], [56, 48], [46, 64], [62, 64], [50, 78], [34, 62]].map(([x, y]) => (
        <ellipse key={`${x}${y}`} cx={x} cy={y} rx={1.6} ry={2.6} fill="#fef08a" stroke="none" />
      ))}
    </g>
  )),
  cherry: P("cherry", "#dc2626", (f) => (
    <g {...st}>
      <path d="M32 66 Q 40 30 62 12 Q 64 40 70 62" fill="none" stroke="#15803d" />
      <circle cx={30} cy={74} r={16} fill={f} />
      <circle cx={70} cy={72} r={16} fill={f} />
    </g>
  ), "cherries"),
  grapes: P("bunch of grapes", "#a855f7", (f) => (
    <g {...st}>
      <path d="M50 14 L 50 24" />
      {[[38, 32], [62, 32], [50, 34], [32, 50], [50, 50], [68, 50], [40, 66], [60, 66], [50, 82]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={11} fill={f} />
      ))}
    </g>
  ), "bunches of grapes"),
  carrot: P("carrot", "#fb923c", (f) => (
    <g {...st}>
      <path d="M50 96 L 32 34 Q 50 24 68 34 Z" fill={f} />
      <path d="M40 30 L 34 8 M 50 28 L 50 4 M 60 30 L 66 8" stroke="#15803d" strokeWidth={5} />
      <path d="M42 52 L 50 52 M 46 68 L 54 68" />
    </g>
  )),
  cake: P("cake", "#f9a8d4", (f) => (
    <g {...st}>
      <rect x={16} y={48} width={68} height={42} rx={4} fill={f} />
      <path d="M16 60 Q 26 68 34 60 Q 42 68 50 60 Q 58 68 66 60 Q 74 68 84 60" fill="none" />
      <rect x={46} y={26} width={8} height={22} fill="#fef3c7" />
      <path d="M50 14 Q 56 20 50 26 Q 44 20 50 14 Z" fill="#fbbf24" />
    </g>
  )),
  cookie: P("cookie", "#d6a15a", (f) => (
    <g {...st}>
      <circle cx={50} cy={56} r={36} fill={f} />
      {[[38, 44], [60, 40], [52, 60], [34, 66], [66, 68]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={4.5} fill="#5b3a1a" stroke="none" />
      ))}
    </g>
  )),
  egg: P("egg", "#fef9c3", (f) => <ellipse cx={50} cy={58} rx={28} ry={36} fill={f} {...st} />),
  sweet: P("sweet", "#ec4899", (f) => (
    <g {...st}>
      <path d="M30 56 L 8 40 L 12 72 Z M 70 56 L 92 40 L 88 72 Z" fill={f} />
      <circle cx={50} cy={56} r={22} fill={f} />
    </g>
  )),
  // animals
  cat: P("cat", "#fb923c", (f) => (
    <g {...st}>
      <path d="M22 40 L 24 10 L 44 28 L 56 28 L 76 10 L 78 40 Z" fill={f} />
      <ellipse cx={50} cy={58} rx={32} ry={30} fill={f} />
      {eye(38, 54)}
      {eye(62, 54)}
      <path d="M46 66 L 54 66 L 50 70 Z" fill={INK} />
      <path d="M20 64 L 38 68 M 20 74 L 38 72 M 80 64 L 62 68 M 80 74 L 62 72" strokeWidth={2} />
    </g>
  )),
  dog: P("dog", "#d6a15a", (f) => (
    <g {...st}>
      <ellipse cx={50} cy={56} rx={28} ry={30} fill={f} />
      <path d="M24 34 Q 8 44 14 70 Q 24 66 28 50 Z M 76 34 Q 92 44 86 70 Q 76 66 72 50 Z" fill="#7c4a1e" />
      {eye(40, 50)}
      {eye(60, 50)}
      <ellipse cx={50} cy={66} rx={7} ry={5} fill={INK} />
      <path d="M50 71 L 50 78 Q 44 82 40 78 M 50 78 Q 56 82 60 78" fill="none" strokeWidth={2.5} />
    </g>
  )),
  fish: P("fish", "#38bdf8", (f) => (
    <g {...st}>
      <path d="M70 56 L 94 36 L 94 76 Z" fill={f} />
      <ellipse cx={44} cy={56} rx={34} ry={22} fill={f} />
      {eye(26, 50)}
      <path d="M48 40 Q 56 56 48 72" fill="none" strokeWidth={2.5} />
    </g>
  )),
  bird: P("bird", "#60a5fa", (f) => (
    <g {...st}>
      <ellipse cx={48} cy={60} rx={32} ry={26} fill={f} />
      <path d="M78 50 L 94 56 L 78 62 Z" fill="#fbbf24" />
      {eye(66, 50)}
      <path d="M30 56 Q 44 74 58 60" fill="none" />
      <path d="M40 86 L 40 96 M 56 86 L 56 96" />
    </g>
  )),
  duck: P("duck", "#facc15", (f) => (
    <g {...st}>
      <path d="M14 62 Q 16 90 50 90 Q 86 90 86 64 Q 70 70 60 62 Z" fill={f} />
      <circle cx={66} cy={42} r={18} fill={f} />
      <path d="M82 40 L 98 46 L 82 50 Z" fill="#fb923c" />
      {eye(70, 38)}
    </g>
  )),
  frog: P("frog", "#22c55e", (f) => (
    <g {...st}>
      <ellipse cx={50} cy={64} rx={38} ry={26} fill={f} />
      <circle cx={32} cy={38} r={12} fill={f} />
      <circle cx={68} cy={38} r={12} fill={f} />
      <circle cx={32} cy={38} r={5} fill="#fff" />
      <circle cx={68} cy={38} r={5} fill="#fff" />
      {eye(32, 38, 2.4)}
      {eye(68, 38, 2.4)}
      <path d="M34 70 Q 50 80 66 70" fill="none" />
    </g>
  )),
  ladybird: P("ladybird", "#ef4444", (f) => (
    <g {...st}>
      <circle cx={50} cy={30} r={14} fill={INK} />
      <ellipse cx={50} cy={62} rx={32} ry={30} fill={f} />
      <path d="M50 34 L 50 92" />
      {[[36, 52], [64, 52], [34, 74], [66, 74]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={6} fill={INK} stroke="none" />
      ))}
    </g>
  )),
  bee: P("bee", "#facc15", (f) => (
    <g {...st}>
      <ellipse cx={36} cy={34} rx={14} ry={18} fill="#e0f2fe" />
      <ellipse cx={62} cy={34} rx={14} ry={18} fill="#e0f2fe" />
      <ellipse cx={50} cy={64} rx={34} ry={24} fill={f} />
      <path d="M40 42 L 40 86 M 56 42 L 56 86" strokeWidth={7} />
      {eye(76, 58)}
    </g>
  )),
  rabbit: P("rabbit", "#e5e7eb", (f) => (
    <g {...st}>
      <ellipse cx={38} cy={26} rx={8} ry={22} fill={f} />
      <ellipse cx={62} cy={26} rx={8} ry={22} fill={f} />
      <circle cx={50} cy={64} r={28} fill={f} />
      {eye(40, 58)}
      {eye(60, 58)}
      <path d="M46 70 L 54 70 L 50 74 Z" fill="#f9a8d4" />
    </g>
  )),
  snail: P("snail", "#d6a15a", (f) => (
    <g {...st}>
      <path d="M6 86 L 92 86 Q 96 76 86 72 L 70 72" fill="#bbf7d0" />
      <circle cx={48} cy={56} r={30} fill={f} />
      <path d="M48 56 m -6 0 a 6 6 0 1 1 12 0 a 12 12 0 1 1 -24 0 a 18 18 0 1 1 36 0" fill="none" strokeWidth={2.5} />
      <path d="M84 72 L 88 52 M 90 72 L 96 54" />
    </g>
  )),
  // toys
  teddy: P("teddy", "#c08552", (f) => (
    <g {...st}>
      <circle cx={30} cy={22} r={10} fill={f} />
      <circle cx={70} cy={22} r={10} fill={f} />
      <circle cx={50} cy={36} r={24} fill={f} />
      <ellipse cx={50} cy={74} rx={26} ry={22} fill={f} />
      <ellipse cx={50} cy={44} rx={9} ry={7} fill="#e8c39e" />
      {eye(41, 32, 2.8)}
      {eye(59, 32, 2.8)}
      <circle cx={50} cy={42} r={2.8} fill={INK} />
    </g>
  ), "teddies"),
  ball: P("ball", "#3b82f6", (f) => (
    <g {...st}>
      <circle cx={50} cy={54} r={40} fill={f} />
      <path d="M14 40 Q 50 62 86 40 M 14 68 Q 50 46 86 68" fill="none" />
    </g>
  )),
  kite: P("kite", "#f472b6", (f) => (
    <g {...st}>
      <path d="M50 6 L 78 38 L 50 76 L 22 38 Z" fill={f} />
      <path d="M50 6 L 50 76 M 22 38 L 78 38" />
      <path d="M50 76 Q 40 86 52 90 Q 64 94 54 100" fill="none" />
    </g>
  )),
  block: P("block", "#ef4444", (f) => (
    <g {...st}>
      <rect x={14} y={34} width={72} height={56} rx={4} fill={f} />
      {[28, 50, 72].map((x) => (
        <rect key={x} x={x - 8} y={22} width={16} height={12} rx={3} fill={f} />
      ))}
    </g>
  )),
  drum: P("drum", "#ef4444", (f) => (
    <g {...st}>
      <path d="M14 36 L 14 80 Q 50 96 86 80 L 86 36" fill={f} />
      <ellipse cx={50} cy={36} rx={36} ry={12} fill="#fef3c7" />
      <path d="M14 46 L 32 80 L 50 50 L 68 84 L 86 46" fill="none" />
    </g>
  )),
  balloon: P("balloon", "#ef4444", (f) => (
    <g {...st}>
      <ellipse cx={50} cy={36} rx={28} ry={32} fill={f} />
      <path d="M46 68 L 54 68 L 50 74 Z" fill={f} />
      <path d="M50 74 Q 42 84 52 90 Q 60 96 50 100" fill="none" />
    </g>
  )),
  // vehicles
  car: P("car", "#ef4444", (f) => (
    <g {...st}>
      <path d="M6 72 L 6 56 Q 8 48 18 46 L 28 30 Q 32 26 40 26 L 66 26 Q 72 26 76 32 L 84 46 Q 94 48 94 58 L 94 72 Z" fill={f} />
      <path d="M32 46 L 38 32 L 50 32 L 50 46 Z M 56 46 L 56 32 L 66 32 L 74 46 Z" fill="#e0f2fe" />
      {wheel(26, 74, 11)}
      {wheel(74, 74, 11)}
    </g>
  )),
  bus: P("bus", "#facc15", (f) => (
    <g {...st}>
      <rect x={4} y={24} width={92} height={54} rx={8} fill={f} />
      {[12, 32, 52].map((x) => (
        <rect key={x} x={x} y={32} width={14} height={16} rx={2} fill="#e0f2fe" />
      ))}
      <rect x={72} y={32} width={16} height={34} rx={2} fill="#e0f2fe" />
      {wheel(24, 80, 10)}
      {wheel(76, 80, 10)}
    </g>
  ), "buses"),
  boat: P("boat", "#ef4444", (f) => (
    <g {...st}>
      <path d="M50 10 L 50 66 L 84 66 Z" fill="#fff" />
      <path d="M46 20 L 46 66 L 20 66 Z" fill="#fef3c7" />
      <path d="M6 70 L 94 70 L 80 90 L 20 90 Z" fill={f} />
    </g>
  )),
  train: P("train", "#22c55e", (f) => (
    <g {...st}>
      <rect x={8} y={20} width={36} height={56} rx={4} fill={f} />
      <rect x={14} y={28} width={24} height={18} rx={2} fill="#e0f2fe" />
      <rect x={44} y={42} width={48} height={34} rx={4} fill={f} />
      <rect x={62} y={24} width={12} height={18} fill={INK} />
      {wheel(24, 80, 10)}
      {wheel(56, 80, 10)}
      {wheel(80, 80, 10)}
    </g>
  )),
  plane: P("plane", "#e5e7eb", (f) => (
    <g {...st}>
      <path d="M8 56 Q 8 46 24 46 L 84 46 Q 96 50 84 62 L 24 62 Q 8 62 8 56 Z" fill={f} />
      <path d="M44 46 L 58 18 L 66 18 L 60 46 Z M 44 62 L 58 88 L 66 88 L 60 62 Z M 14 46 L 8 30 L 16 30 L 26 46 Z" fill={f} />
      {[54, 66, 78].map((x) => (
        <circle key={x} cx={x} cy={54} r={3} fill="#93c5fd" />
      ))}
    </g>
  )),
  bike: P("bike", "#3b82f6", (f) => (
    <g {...st}>
      <circle cx={24} cy={70} r={18} fill="none" />
      <circle cx={76} cy={70} r={18} fill="none" />
      <path d="M24 70 L 42 40 L 70 40 L 76 70 M 42 40 L 54 70 L 70 40 M 54 70 L 24 70" fill="none" stroke={f} strokeWidth={5} />
      <path d="M38 34 L 48 34 M 70 40 L 68 28 L 78 28" fill="none" />
    </g>
  )),
  rocket: P("rocket", "#e5e7eb", (f) => (
    <g {...st}>
      <path d="M50 4 Q 70 24 68 70 L 32 70 Q 30 24 50 4 Z" fill={f} />
      <circle cx={50} cy={38} r={9} fill="#93c5fd" />
      <path d="M32 52 L 16 76 L 32 70 Z M 68 52 L 84 76 L 68 70 Z" fill="#ef4444" />
      <path d="M40 72 Q 50 100 60 72 Z" fill="#fbbf24" />
    </g>
  )),
  // everyday things
  cup: P("cup", "#60a5fa", (f) => (
    <g {...st}>
      <path d="M18 28 L 24 88 L 68 88 L 74 28 Z" fill={f} />
      <path d="M72 40 Q 94 42 90 60 Q 86 72 70 70" fill="none" strokeWidth={5} />
    </g>
  )),
  sock: P("sock", "#ef4444", (f) => (
    <g {...st}>
      <path d="M32 8 L 62 8 L 62 58 Q 92 62 90 80 Q 88 94 66 92 L 44 90 Q 30 88 32 70 Z" fill={f} />
      <rect x={32} y={8} width={30} height={12} fill="#fff" />
    </g>
  )),
  shoe: P("shoe", "#3b82f6", (f) => (
    <g {...st}>
      <path d="M8 84 L 8 46 Q 10 38 22 40 L 40 42 Q 52 58 70 60 Q 94 64 94 84 Z" fill={f} />
      <path d="M6 84 L 96 84" strokeWidth={6} />
      <path d="M30 48 L 38 54 M 36 44 L 46 52" />
    </g>
  )),
  hat: P("hat", "#ef4444", (f) => (
    <g {...st}>
      <path d="M20 78 Q 20 30 50 28 Q 80 30 80 78 Z" fill={f} />
      <rect x={14} y={74} width={72} height={14} rx={6} fill="#fff" />
      <circle cx={50} cy={22} r={9} fill="#fff" />
    </g>
  )),
  book: P("book", "#3b82f6", (f) => (
    <g {...st}>
      <rect x={18} y={12} width={64} height={80} rx={4} fill={f} />
      <path d="M28 12 L 28 92" />
      <rect x={38} y={28} width={34} height={14} rx={2} fill="#fff" />
    </g>
  )),
  pencil: P("pencil", "#facc15", (f) => (
    <g {...st}>
      <path d="M8 62 L 70 34 L 80 56 L 18 84 Z" fill={f} />
      <path d="M70 34 L 94 34 L 80 56 Z" fill="#fde68a" />
      <path d="M88 34 L 94 34 L 90 40 Z" fill={INK} />
      <path d="M8 62 L 18 84 L 10 88 L 2 68 Z" fill="#f9a8d4" />
    </g>
  )),
  spoon: P("spoon", "#d1d5db", (f) => (
    <g {...st}>
      <ellipse cx={30} cy={34} rx={16} ry={22} fill={f} transform="rotate(-40 30 34)" />
      <path d="M40 46 L 88 92" strokeWidth={8} stroke={INK} />
      <path d="M40 46 L 88 92" strokeWidth={4} stroke={f} />
    </g>
  )),
  key: P("key", "#facc15", (f) => (
    <g {...st}>
      <circle cx={28} cy={50} r={18} fill={f} />
      <circle cx={28} cy={50} r={7} fill="#fff" />
      <path d="M46 46 L 92 46 L 92 54 L 84 54 L 84 64 L 76 64 L 76 54 L 46 54 Z" fill={f} />
    </g>
  )),
  clock: P("clock", "#ffffff", (f) => (
    <g {...st}>
      <circle cx={50} cy={52} r={40} fill={f} />
      <path d="M50 52 L 50 26 M 50 52 L 68 52" strokeWidth={5} />
      {[0, 90, 180, 270].map((a) => (
        <circle key={a} cx={50 + 32 * Math.sin((a * Math.PI) / 180)} cy={52 - 32 * Math.cos((a * Math.PI) / 180)} r={2.6} fill={INK} />
      ))}
    </g>
  )),
  door: P("door", "#b45309", (f) => (
    <g {...st}>
      <rect x={24} y={6} width={52} height={90} rx={2} fill={f} />
      <circle cx={66} cy={54} r={4} fill="#fde047" />
    </g>
  )),
  window: P("window", "#bae6fd", (f) => (
    <g {...st}>
      <rect x={12} y={12} width={76} height={76} rx={2} fill={f} />
      <path d="M50 12 L 50 88 M 12 50 L 88 50" strokeWidth={5} />
    </g>
  )),
  sandwich: P("sandwich", "#fde68a", (f) => (
    <g {...st}>
      <path d="M10 88 L 90 88 L 10 14 Z" fill={f} />
      <path d="M10 76 L 78 76" stroke="#22c55e" strokeWidth={5} />
    </g>
  )),
  plate: P("plate", "#ffffff", (f) => (
    <g {...st}>
      <ellipse cx={50} cy={70} rx={44} ry={18} fill={f} />
      <ellipse cx={50} cy={68} rx={28} ry={10} fill="none" strokeWidth={2} />
    </g>
  )),
  tin: P("tin", "#ef4444", (f) => (
    <g {...st}>
      <path d="M22 20 L 22 82 Q 50 96 78 82 L 78 20" fill={f} />
      <ellipse cx={50} cy={20} rx={28} ry={9} fill="#d1d5db" />
      <rect x={22} y={44} width={56} height={18} fill="#fff" stroke="none" />
    </g>
  )),
  dice: P("dice", "#ffffff", (f) => (
    <g {...st}>
      <path d="M14 30 L 50 14 L 86 30 L 50 46 Z" fill={f} />
      <path d="M14 30 L 14 72 L 50 90 L 50 46 Z" fill="#e5e7eb" />
      <path d="M86 30 L 86 72 L 50 90 L 50 46 Z" fill="#d1d5db" />
      <circle cx={50} cy={30} r={4} fill={INK} />
      {[[26, 48], [38, 72]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={3.5} fill={INK} />
      ))}
    </g>
  ), "dice"),
  box: P("box", "#d6a15a", (f) => (
    <g {...st}>
      <path d="M8 34 L 34 20 L 92 20 L 66 34 Z" fill={f} />
      <path d="M8 34 L 66 34 L 66 88 L 8 88 Z" fill={f} />
      <path d="M66 34 L 92 20 L 92 74 L 66 88 Z" fill="#a16207" />
    </g>
  ), "boxes"),
  partyhat: P("party hat", "#a855f7", (f) => (
    <g {...st}>
      <path d="M50 8 L 80 86 Q 50 96 20 86 Z" fill={f} />
      <circle cx={50} cy={8} r={6} fill="#fde047" />
      <path d="M36 50 L 64 50 M 28 70 L 72 70" stroke="#fde047" strokeWidth={4} />
    </g>
  )),
  icecream: P("ice cream", "#f9a8d4", (f) => (
    <g {...st}>
      <path d="M26 46 L 50 96 L 74 46 Z" fill="#d6a15a" />
      <circle cx={50} cy={34} r={26} fill={f} />
      <path d="M26 46 L 74 46" />
    </g>
  ), "ice creams"),
  table: P("table", "#b45309", (f) => (
    <g {...st}>
      <rect x={4} y={40} width={92} height={10} rx={2} fill={f} />
      <path d="M12 50 L 12 96 M 88 50 L 88 96" strokeWidth={7} />
    </g>
  )),
  chair: P("chair", "#b45309", (f) => (
    <g {...st}>
      <rect x={60} y={10} width={10} height={86} fill={f} />
      <rect x={24} y={54} width={46} height={10} fill={f} />
      <path d="M28 64 L 28 96" strokeWidth={7} />
    </g>
  )),
  bed: P("bed", "#60a5fa", (f) => (
    <g {...st}>
      <path d="M8 96 L 8 40 M 92 96 L 92 56" strokeWidth={6} />
      <rect x={8} y={58} width={84} height={20} fill={f} />
      <rect x={14} y={46} width={24} height={12} rx={5} fill="#fff" />
    </g>
  )),
  jug: P("jug", "#bae6fd", (f) => (
    <g {...st}>
      <path d="M26 20 L 18 12 L 64 12 L 70 20 Q 76 60 70 92 L 30 92 Q 22 60 26 20 Z" fill={f} />
      <path d="M70 30 Q 94 34 90 56 Q 86 72 72 72" fill="none" strokeWidth={5} />
    </g>
  )),
  bottle: P("bottle", "#86efac", (f) => (
    <g {...st}>
      <path d="M42 6 L 58 6 L 58 26 Q 74 34 74 52 L 74 92 L 26 92 L 26 52 Q 26 34 42 26 Z" fill={f} />
      <rect x={40} y={2} width={20} height={8} fill="#ef4444" />
    </g>
  )),
  bucket: P("bucket", "#ef4444", (f) => (
    <g {...st}>
      <path d="M14 30 L 24 92 L 76 92 L 86 30 Z" fill={f} />
      <path d="M14 30 Q 50 -6 86 30" fill="none" />
    </g>
  )),
  bowl: P("bowl", "#facc15", (f) => (
    <g {...st}>
      <path d="M8 46 L 92 46 Q 90 86 50 88 Q 10 86 8 46 Z" fill={f} />
    </g>
  )),
  // weather and nature
  flower: P("flower", "#f472b6", (f) => (
    <g {...st}>
      <path d="M50 56 L 50 98" stroke="#15803d" strokeWidth={5} />
      <path d="M50 84 Q 66 70 76 80 Q 64 92 50 84 Z" fill="#22c55e" />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={50 + 17 * Math.sin((a * Math.PI) / 180)} cy={34 - 17 * Math.cos((a * Math.PI) / 180)} r={12} fill={f} />
      ))}
      <circle cx={50} cy={34} r={9} fill="#fde047" />
    </g>
  )),
  leaf: P("leaf", "#22c55e", (f) => (
    <g {...st}>
      <path d="M14 86 Q 10 20 86 14 Q 90 80 14 86 Z" fill={f} />
      <path d="M14 86 L 70 30" fill="none" />
    </g>
  )),
  tree: P("tree", "#22c55e", (f) => (
    <g {...st}>
      <rect x={42} y={58} width={16} height={38} fill="#a16207" />
      <circle cx={50} cy={36} r={30} fill={f} />
    </g>
  )),
  sun: P("sun", "#facc15", (f) => (
    <g {...st}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const r = (a * Math.PI) / 180;
        return <path key={a} d={`M${50 + 30 * Math.sin(r)} ${50 - 30 * Math.cos(r)} L ${50 + 44 * Math.sin(r)} ${50 - 44 * Math.cos(r)}`} strokeWidth={5} stroke="#eab308" />;
      })}
      <circle cx={50} cy={50} r={22} fill={f} />
    </g>
  ), "suns"),
  cloud: P("cloud", "#e5e7eb", (f) => (
    <g {...st}>
      <path d="M20 74 Q 4 74 8 58 Q 12 44 28 48 Q 30 26 52 28 Q 70 28 72 44 Q 92 42 92 60 Q 92 74 76 74 Z" fill={f} />
    </g>
  )),
  raindrop: P("raindrop", "#60a5fa", (f) => <path d="M50 8 Q 80 52 78 66 Q 74 92 50 92 Q 26 92 22 66 Q 20 52 50 8 Z" fill={f} {...st} />),
  snowflake: P("snowflake", "#bae6fd", (f) => (
    <g {...st} stroke={INK}>
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a} 50 50)`}>
          <path d="M50 10 L 50 90" strokeWidth={6} />
          <path d="M50 10 L 50 90" strokeWidth={2.5} stroke={f} />
          <path d="M40 18 L 50 26 L 60 18 M 40 82 L 50 74 L 60 82" fill="none" />
        </g>
      ))}
    </g>
  )),
  umbrella: P("umbrella", "#a855f7", (f) => (
    <g {...st}>
      <path d="M6 50 Q 10 12 50 10 Q 90 12 94 50 Q 84 42 72 50 Q 62 42 50 50 Q 38 42 28 50 Q 16 42 6 50 Z" fill={f} />
      <path d="M50 50 L 50 86 Q 50 96 40 94 Q 34 92 34 84" fill="none" />
    </g>
  )),
  snowman: P("snowman", "#ffffff", (f) => (
    <g {...st}>
      <circle cx={50} cy={70} r={26} fill={f} />
      <circle cx={50} cy={32} r={18} fill={f} />
      {eye(44, 28, 2.6)}
      {eye(56, 28, 2.6)}
      <path d="M50 34 L 62 38 L 50 38 Z" fill="#fb923c" />
      <rect x={36} y={4} width={28} height={12} fill={INK} />
    </g>
  )),
  // counters and 2-D shapes (for sorting, patterns and colour work)
  counter: P("counter", "#ef4444", (f) => <circle cx={50} cy={54} r={36} fill={f} {...st} />),
  cube: P("cube", "#3b82f6", (f) => (
    <g {...st}>
      <rect x={18} y={22} width={64} height={64} rx={8} fill={f} />
      <rect x={38} y={10} width={24} height={12} rx={3} fill={f} />
    </g>
  )),
  circle: P("circle", "#facc15", (f) => <circle cx={50} cy={54} r={38} fill={f} {...st} />),
  square: P("square", "#3b82f6", (f) => <rect x={16} y={20} width={68} height={68} fill={f} {...st} />),
  triangle: P("triangle", "#ef4444", (f) => <path d="M50 12 L 90 88 L 10 88 Z" fill={f} {...st} />),
  rectangle: P("rectangle", "#22c55e", (f) => <rect x={4} y={34} width={92} height={50} fill={f} {...st} />),
  oval: P("oval", "#a855f7", (f) => <ellipse cx={50} cy={56} rx={44} ry={28} fill={f} {...st} />),
  star: P("star", "#facc15", (f) => (
    <path d="M50 8 L 61 38 L 94 40 L 68 60 L 77 92 L 50 74 L 23 92 L 32 60 L 6 40 L 39 38 Z" fill={f} {...st} />
  )),
  heart: P("heart", "#ef4444", (f) => (
    <path d="M50 90 L 14 52 Q 2 36 14 22 Q 30 8 50 28 Q 70 8 86 22 Q 98 36 86 52 Z" fill={f} {...st} />
  )),
  // a sorting hoop from above: a thick ring, so a colour's texture still shows
  hoop: P("hoop", "#f97316", (f) => <path d="M50 4 A 46 46 0 1 0 50.01 4 Z M50 13 A 37 37 0 1 1 49.99 13 Z" fill={f} fillRule="evenodd" {...st} />),
  ...TECH_PICTURES,
} satisfies Record<PictureName, PicDef>;

/** "1 apple", "3 apples", "2 cherries". */
export const pictureWords = (pic: PictureName, n: number) => `${n} ${n === 1 ? PICTURES[pic].one : PICTURES[pic].many}`;

/** One picture at (x, y) with side s (top-left of its box). */
export function Pic({
  pic,
  x,
  y,
  s,
  colour,
  uid,
  flip,
}: {
  pic: PictureName;
  x: number;
  y: number;
  s: number;
  colour?: ColourName;
  uid?: string;
  flip?: boolean;
}) {
  const def: PicDef = PICTURES[pic];
  const f = (uid && colourFill(uid, colour)) ?? def.fill;
  const k = s / 100;
  return <g transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})${flip ? " translate(-100 0)" : ""}`}>{def.draw(f)}</g>;
}

// ---- layouts -------------------------------------------------------------------------------------------------

export type PictureLayout = "row" | "grid" | "scatter" | "dice" | "ring";

/**
 * The scatter canvas: a fixed size per size class (≤ 6, ≤ 10, ≤ 16), so options in the same class are drawn at the same
 * scale. Cells are 1.3 wide and 1.2 tall in picture units; odd rows shift half a cell.
 */
export function scatterGrid(n: number) {
  if (n <= 6) return { cols: 3, rows: 3 };
  if (n <= 10) return { cols: 5, rows: 3 };
  if (n <= 16) return { cols: 6, rows: 4 };
  const cols = 7;
  return { cols, rows: Math.ceil((n * 1.4) / cols) };
}

/** Positions (top-left of each cell, in cell units) for n things. Deterministic for a seed. */
export function layoutCells(n: number, layout: PictureLayout, seed = 1): { x: number; y: number }[] {
  if (n <= 0) return [];
  switch (layout) {
    case "row":
      return Array.from({ length: n }, (_, i) => ({ x: i, y: 0 }));
    case "grid": // rows of 5, like a ten frame
      return Array.from({ length: n }, (_, i) => ({ x: i % 5, y: Math.floor(i / 5) }));
    case "dice": {
      const D: Record<number, [number, number][]> = {
        1: [[1, 1]],
        2: [[0, 0], [2, 2]],
        3: [[0, 0], [1, 1], [2, 2]],
        4: [[0, 0], [2, 0], [0, 2], [2, 2]],
        5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
        6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
      };
      // up to 6 as one dice face; more as two faces side by side (e.g. 7 = 5 and 2)
      if (n <= 6) return D[n].map(([x, y]) => ({ x, y }));
      const a = Math.min(6, Math.ceil(n / 2) + (n === 7 ? 1 : 0));
      return [...D[a].map(([x, y]) => ({ x, y })), ...D[n - a].map(([x, y]) => ({ x: x + 3.6, y }))];
    }
    case "ring": {
      const r = Math.max(1.1, n / (2 * Math.PI) * 1.25);
      return Array.from({ length: n }, (_, i) => {
        const t = (i / n) * 2 * Math.PI - Math.PI / 2;
        return { x: r + r * Math.cos(t), y: r + r * Math.sin(t) };
      });
    }
    case "scatter": {
      // jittered cells in a loose box, never overlapping (cells are 1.35 apart)
      const { cols, rows } = scatterGrid(n);
      let s = (seed * 7919 + n * 104729) % 2147483647 || 1;
      const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
      const order = Array.from({ length: cols * rows }, (_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      // odd rows shift half a cell, so it doesn't read as a grid
      return order
        .slice(0, n)
        .map((c) => ({ x: (c % cols) * 1.3 + (Math.floor(c / cols) % 2) * 0.55 + (rnd() - 0.5) * 0.25, y: Math.floor(c / cols) * 1.2 + (rnd() - 0.5) * 0.2 }));
    }
  }
}

/** A cross drawn over a picture box (taken away). */
export const CrossOut = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g stroke={INK} strokeWidth={s * 0.08} strokeLinecap="round">
    <path d={`M ${x + s * 0.08} ${y + s * 0.08} L ${x + s * 0.92} ${y + s * 0.92} M ${x + s * 0.92} ${y + s * 0.08} L ${x + s * 0.08} ${y + s * 0.92}`} />
  </g>
);

// ---- visuals --------------------------------------------------------------------------------------------------

export interface PictureSet {
  pic: PictureName;
  count: number;
  colour?: ColourName;
  crossed?: number;
}
export type SequenceItem = { pic: PictureName; colour?: ColourName } | null;

/** Groups of pictures (each with its own layout), or a sequence for patterns (null = a "?" gap). */
export function PicturesSVG({
  sets,
  items,
  layout,
  seed = 1,
  named,
  label,
  marked,
  onTap,
  hoop,
}: {
  /** Round 9: draw the pictures inside a sorting hoop (a ring round them), so a group reads as "in the hoop". */
  hoop?: boolean;
  sets?: PictureSet[];
  items?: SequenceItem[];
  layout?: PictureLayout;
  seed?: number;
  named?: boolean;
  label?: string;
  /** touch-count: which pictures (in drawing order) are counted, and the number said for each. */
  marked?: Record<number, number>;
  onTap?: (i: number) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const S = 100;
  const gap = 24;
  const nameH = named ? 30 : 0;
  type Placed = { pic: PictureName; colour?: ColourName; x: number; y: number; crossed: boolean; gapBox?: boolean };
  const placed: Placed[] = [];
  let width = 0;
  let height = 0;
  if (items) {
    items.forEach((it, i) => {
      const x = i * (S + gap);
      placed.push(it ? { pic: it.pic, colour: it.colour, x, y: 0, crossed: false } : { pic: "counter", x, y: 0, crossed: false, gapBox: true });
    });
    width = items.length * (S + gap) - gap;
    height = S + nameH;
  } else {
    let x0 = 0;
    for (const set of sets ?? []) {
      const lay = layout ?? (set.count <= 10 ? "row" : "grid");
      const cells = layoutCells(set.count, lay, seed);
      const pitch = lay === "row" || lay === "grid" ? S + gap : S * 1.08;
      const g = scatterGrid(set.count);
      const maxX = lay === "scatter" && set.count > 1 ? (g.cols - 1) * 1.3 + 0.55 + 0.15 : Math.max(0, ...cells.map((c) => c.x));
      const maxY = lay === "scatter" && set.count > 1 ? (g.rows - 1) * 1.2 + 0.1 : Math.max(0, ...cells.map((c) => c.y));
      cells.forEach((c, i) =>
        placed.push({ pic: set.pic, colour: set.colour, x: x0 + c.x * pitch, y: c.y * (pitch + nameH), crossed: i >= set.count - (set.crossed ?? 0) }),
      );
      width = x0 + maxX * pitch + S;
      height = Math.max(height, maxY * (pitch + nameH) + S + nameH);
      x0 = width + gap * 2.5;
    }
  }
  // A minimum box keeps one picture size across options and sets (2 ducks aren't drawn bigger than 5).
  // rows and grids of up to 5 share a 5-wide box, so their pictures are one size (scatters have fixed canvases)
  const total = (sets ?? []).reduce((t, x) => t + x.count, 0);
  const boxed = !items && total > 1 && (layout ?? "row") !== "scatter" && layout !== "dice" && layout !== "ring";
  const minW = boxed ? 5 * (S + gap) - gap : S;
  const minH = S;
  // a hoop is an ellipse round the content box: radii √2 × the half-sides reach its corners
  // (round the pictures themselves, not the shared 5-wide box, so they stay big inside it)
  const [hx, hy] = [(Math.max(S, width) / 2) * Math.SQRT2 + 10, (Math.max(S, height) / 2) * Math.SQRT2 + 10];
  const vw = hoop ? 2 * hx + 24 : Math.max(minW, width) + 20;
  const vh = hoop ? 2 * hy + 24 : Math.max(minH, height) + 20;
  return (
    <svg
      viewBox={`${(width - vw) / 2} ${(height - vh) / 2} ${vw} ${vh}`}
      width="100%"
      height="100%"
      role="img"
      aria-label={label ?? `${describe(sets, items)}${hoop ? ", in a hoop" : ""}`}
    >
      <ColourDefs uid={uid} />
      {hoop && <ellipse className="v-hoop" cx={width / 2} cy={height / 2} rx={hx} ry={hy} fill="none" stroke="#f97316" strokeWidth={10} />}
      {placed.map((p, i) => (
        <g
          key={i}
          className={onTap ? `tc-target ${marked?.[i] !== undefined ? "tc-done" : ""}` : undefined}
          onClick={onTap ? () => onTap(i) : undefined}
          role={onTap ? "button" : undefined}
          tabIndex={onTap ? 0 : undefined}
          onKeyDown={onTap ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onTap(i)) : undefined}
          aria-label={onTap ? `${PICTURES[p.pic].one}${marked?.[i] !== undefined ? `, counted ${marked[i]}` : ""}` : undefined}
        >
          {onTap && <rect x={p.x - 4} y={p.y - 4} width={S + 8} height={S + 8} rx={16} fill="transparent" />}
          {p.gapBox ? (
            <g>
              <rect x={p.x + 8} y={p.y + 8} width={S - 16} height={S - 16} rx={12} fill="#fff" stroke={INK} strokeWidth={3.5} strokeDasharray="8 7" />
              <text x={p.x + S / 2} y={p.y + S / 2 + 16} textAnchor="middle" fontSize={46} fontWeight={800} fill={INK}>
                ?
              </text>
            </g>
          ) : (
            <Pic pic={p.pic} x={p.x} y={p.y} s={S} colour={p.colour} uid={uid} />
          )}
          {p.crossed && <CrossOut x={p.x} y={p.y} s={S} />}
          {named && p.colour && (
            <text x={p.x + S / 2} y={p.y + S + 24} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK}>
              {p.colour}
            </text>
          )}
          {marked?.[i] !== undefined && (
            <g>
              <circle cx={p.x + S - 14} cy={p.y + 14} r={18} fill="#16a34a" stroke="#fff" strokeWidth={3} />
              <text x={p.x + S - 14} y={p.y + 22} textAnchor="middle" fontSize={24} fontWeight={800} fill="#fff">
                {marked[i]}
              </text>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

function describe(sets?: PictureSet[], items?: SequenceItem[]): string {
  if (items) return items.map((it) => (it ? `${it.colour ? `${it.colour} ` : ""}${PICTURES[it.pic].one}` : "a gap")).join(", ");
  return (sets ?? [])
    .map((s) => `${s.colour ? `${s.colour} ` : ""}${pictureWords(s.pic, s.count)}${s.crossed ? `, ${s.crossed} crossed out` : ""}`)
    .join(" and ");
}

export interface ScenePlacement {
  pic: PictureName;
  /** Centre of the picture's box, in scene units (scene is w × h, y down). */
  x: number;
  /** Bottom of the picture's box (where it stands). */
  y: number;
  size?: number;
  colour?: ColourName;
  flip?: boolean;
}

/** Pictures placed freely in a w × h box (y down): position words, big/small, scenes. Later items are in front. */
export function PictureSceneSVG({ items, w = 100, h = 60, ground = true, label }: { items: ScenePlacement[]; w?: number; h?: number; ground?: boolean; label?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" role="img" aria-label={label ?? items.map((i) => PICTURES[i.pic].one).join(", ")}>
      <ColourDefs uid={uid} />
      {ground && <line x1={0} x2={w} y1={h - 0.6} y2={h - 0.6} stroke={INK} strokeWidth={0.8} />}
      {items.map((it, i) => {
        const s = it.size ?? 20;
        return <Pic key={i} pic={it.pic} x={it.x - s / 2} y={it.y - s} s={s} colour={it.colour} uid={uid} flip={it.flip} />;
      })}
    </svg>
  );
}

/** A two-pan balance. `down` says which side is heavier (or "level"). */
export function BalanceSVG({ left, right, down = "level", label }: { left: PictureSet[]; right: PictureSet[]; down?: "left" | "right" | "level"; label?: string }) {
  const uid = useId().replace(/:/g, "");
  const tilt = down === "left" ? -12 : down === "right" ? 12 : 0;
  const cx = 220;
  const py = 96;
  const arm = 156;
  const a = (tilt * Math.PI) / 180;
  const L = { x: cx - arm * Math.cos(a), y: py - arm * Math.sin(a) };
  const R = { x: cx + arm * Math.cos(a), y: py + arm * Math.sin(a) };
  const pan = (p: { x: number; y: number }, sets: PictureSet[]) => {
    const all = sets.flatMap((s) => Array.from({ length: s.count }, () => s));
    const s = all.length <= 2 ? 62 : all.length <= 4 ? 46 : 34;
    const perRow = Math.min(all.length, all.length <= 2 ? 2 : s === 34 ? 5 : 4);
    const panY = p.y + 96;
    return (
      <g>
        <path d={`M ${p.x} ${p.y} L ${p.x - 62} ${panY} M ${p.x} ${p.y} L ${p.x + 62} ${panY}`} stroke={INK} strokeWidth={2.5} />
        {all.map((set, i) => {
          const row = Math.floor(i / perRow);
          const inRow = Math.min(perRow, all.length - row * perRow);
          const col = i % perRow;
          return <Pic key={i} pic={set.pic} colour={set.colour} uid={uid} s={s} x={p.x - (inRow * s) / 2 + col * s} y={panY - s - row * (s * 0.85)} />;
        })}
        <path d={`M ${p.x - 66} ${panY} Q ${p.x} ${panY + 26} ${p.x + 66} ${panY} Z`} fill="#cbd5e1" stroke={INK} strokeWidth={3.5} />
      </g>
    );
  };
  const words = (sets: PictureSet[]) => sets.map((s) => pictureWords(s.pic, s.count)).join(" and ") || "nothing";
  return (
    <svg
      viewBox="0 0 440 300"
      width="100%"
      height="100%"
      role="img"
      aria-label={label ?? `a balance: ${words(left)} on the left, ${words(right)} on the right, ${down === "level" ? "level" : `${down} side down`}`}
    >
      <ColourDefs uid={uid} />
      <path d={`M ${cx} ${py} L ${cx - 30} 288 L ${cx + 30} 288 Z`} fill="#cbd5e1" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <line x1={cx - 90} x2={cx + 90} y1={290} y2={290} stroke={INK} strokeWidth={4} />
      {pan(L, left)}
      {pan(R, right)}
      <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <circle cx={cx} cy={py} r={9} fill="#fde047" stroke={INK} strokeWidth={3} />
    </svg>
  );
}

/** Two hands showing 0–10 fingers (left hand fills first, thumbs last). */
export function FingersSVG({ n }: { n: number }) {
  const hand = (x: number, up: number, mirror: boolean) => {
    // finger order little → thumb; `up` raised from the index side
    const fingers = [
      { dx: 18, len: 44 },
      { dx: 36, len: 56 },
      { dx: 54, len: 60 },
      { dx: 72, len: 56 },
    ];
    const order = [3, 2, 1, 0]; // index finger first
    const raised = new Set(order.slice(0, Math.min(4, up)));
    const thumb = up >= 5;
    return (
      <g transform={`translate(${x} 0)${mirror ? " scale(-1 1) translate(-110 0)" : ""}`}>
        {fingers.map((f, i) => (
          <rect
            key={i}
            x={f.dx - 8}
            y={raised.has(i) ? 110 - f.len - 30 : 92}
            width={16}
            height={raised.has(i) ? f.len + 30 : 26}
            rx={8}
            fill="#fcd9b6"
            stroke={INK}
            strokeWidth={3.5}
          />
        ))}
        <path
          d={thumb ? "M 84 128 Q 110 108 112 84 Q 116 74 106 74 Q 98 76 96 92 L 84 112" : "M 84 132 Q 96 120 92 108 Q 88 102 80 108"}
          fill="#fcd9b6"
          stroke={INK}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <rect x={8} y={100} width={84} height={70} rx={24} fill="#fcd9b6" stroke={INK} strokeWidth={3.5} />
      </g>
    );
  };
  const left = Math.min(5, n);
  const right = Math.max(0, n - 5);
  return (
    <svg viewBox="0 0 260 180" width="100%" height="100%" role="img" aria-label={`${n} finger${n === 1 ? "" : "s"}`}>
      {hand(10, left, false)}
      {hand(140, right, true)}
    </svg>
  );
}
