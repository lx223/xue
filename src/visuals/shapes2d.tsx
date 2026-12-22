// 2D and 3D shapes by name, for shape-pick and the shape visual. 3D shapes are simple line drawings with
// hidden edges dashed, as in UK textbooks.
import type { ShapeName } from "../core/content/types";
import { C } from "./palette";

const TONE = { a: ["#bfdbfe", C.tenDark], b: ["#fed7aa", C.oneDark], c: ["#bbf7d0", C.hundredDark], none: ["#ffffff", C.ink] } as const;

const regular = (n: number, r = 80, cx = 100, cy = 100, rot = -90) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((rot + (i * 360) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const pts = (xs: number[][]) => xs.map(([x, y]) => `${x},${y}`).join(" ");

/** Straight-sided 2D shapes as corner coordinates (exported: tests compare them with SHAPE_FACTS). */
export const POLY: Partial<Record<ShapeName, number[][]>> = {
  triangle: regular(3, 88, 100, 112),
  "right-triangle": [[30, 170], [30, 40], [170, 170]],
  "isosceles-triangle": [[100, 20], [150, 175], [50, 175]],
  "scalene-triangle": [[20, 170], [130, 40], [185, 170]],
  square: [[35, 35], [165, 35], [165, 165], [35, 165]],
  rectangle: [[15, 55], [185, 55], [185, 145], [15, 145]],
  rhombus: [[100, 15], [165, 100], [100, 185], [35, 100]],
  parallelogram: [[55, 50], [190, 50], [145, 150], [10, 150]],
  trapezium: [[60, 50], [140, 50], [185, 150], [15, 150]],
  kite: [[100, 15], [152, 82], [100, 185], [48, 82]], // no right angle anywhere (the old top corner was exactly 90°)
  pentagon: regular(5, 88, 100, 106),
  hexagon: regular(6, 88, 100, 100, 0),
  heptagon: regular(7, 88),
  octagon: regular(8, 88, 100, 100, -67.5),
  decagon: regular(10, 88),
  star: Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 36 : 88;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    return [100 + r * Math.cos(a), 106 + r * Math.sin(a)];
  }),
  cross: [[70, 20], [130, 20], [130, 70], [180, 70], [180, 130], [130, 130], [130, 180], [70, 180], [70, 130], [20, 130], [20, 70], [70, 70]],
  // round 9: the tip was 81.8° (it looked like a right angle); now 70°, every corner ≥ 10° from 90° except the true ones
  arrow: [[15, 75], [100, 75], [100, 40], [186, 100], [100, 160], [100, 125], [15, 125]],
};

/**
 * Flat-faced solids as data: projected vertices, every edge once ([from, to, hidden?]; hidden edges dashed, as in
 * UK textbooks) and the visible faces to shade. Exported: tests check edges/vertices/faces against SHAPE_FACTS.
 */
export interface SolidDrawing {
  v: number[][];
  edges: [number, number, boolean?][];
  faces: number[][];
}

function box(w: number, h: number): SolidDrawing {
  const d = 45;
  const x = 20;
  const y = 185 - h;
  // 0–3 front face (TL, TR, BR, BL), 4–7 back face
  const v = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x + d, y - d], [x + w + d, y - d], [x + w + d, y + h - d], [x + d, y + h - d]];
  return {
    v,
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [0, 4], [1, 5], [2, 6], [4, 7, true], [7, 6, true], [3, 7, true]],
    faces: [[0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 6, 5]],
  };
}

function hexPrism(): SolidDrawing {
  const top = regular(6, 60, 85, 60, 0).map(([x, y]) => [x, 60 + (y - 60) * 0.35]);
  const bot = top.map(([x, y]) => [x, y + 110]);
  // Corners 1, 2 are at the front; 4, 5 at the back (their verticals and bottom edges are hidden).
  const hiddenCorner = (i: number) => i === 4 || i === 5;
  const edges: [number, number, boolean?][] = [];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    edges.push([i, j]); // top
    edges.push([6 + i, 6 + j, hiddenCorner(i) || hiddenCorner(j) ? true : undefined]); // bottom
    edges.push([i, 6 + i, hiddenCorner(i) ? true : undefined]); // vertical
  }
  return { v: [...top, ...bot], edges, faces: [[0, 1, 7, 6], [1, 2, 8, 7], [2, 3, 9, 8], [0, 1, 2, 3, 4, 5]] };
}

export const SOLIDS: Partial<Record<ShapeName, SolidDrawing>> = {
  cube: box(100, 100),
  cuboid: box(130, 75),
  // apex 0; base 1 front-left, 2 front-right, 3 back-right, 4 back-left (hidden)
  "square-pyramid": {
    v: [[100, 18], [30, 160], [130, 180], [175, 150], [75, 132]],
    edges: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 4, true], [4, 1, true], [0, 4, true]],
    faces: [[0, 1, 2], [0, 2, 3]],
  },
  "triangular-pyramid": {
    v: [[100, 18], [25, 170], [140, 180], [180, 140]],
    edges: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [1, 3, true]],
    faces: [[0, 1, 2], [0, 2, 3]],
  },
  // front triangle 0–2, back triangle 3–5 (3 hidden)
  "triangular-prism": {
    v: [[20, 170], [60, 100], [100, 170], [110, 120], [150, 50], [190, 120]],
    edges: [[0, 1], [1, 2], [2, 0], [1, 4], [4, 5], [5, 2], [0, 3, true], [3, 4, true], [3, 5, true]],
    faces: [[0, 1, 2], [1, 4, 5, 2]],
  },
  "hexagonal-prism": hexPrism(),
};

export function ShapeSVG({ shape, rotate = 0, tone = "a", marks = false }: { shape: ShapeName; rotate?: number; tone?: keyof typeof TONE; marks?: boolean }) {
  const [fill, stroke] = TONE[tone];
  const common = { fill, stroke, strokeWidth: 5, strokeLinejoin: "round" as const };
  const hidden = { fill: "none", stroke, strokeWidth: 3, strokeDasharray: "8 7" };
  const edge = { fill: "none", stroke, strokeWidth: 5, strokeLinejoin: "round" as const };
  let body: React.ReactNode;
  const poly = POLY[shape];
  const solid = SOLIDS[shape];
  if (solid) {
    body = (
      <g>
        {solid.faces.map((f, i) => (
          <polygon key={`f${i}`} points={pts(f.map((k) => solid.v[k]))} fill={i === 0 ? fill : i === 1 ? "#ffffff99" : `${fill}aa`} stroke="none" />
        ))}
        {solid.edges.map(([a, b, h], i) => (
          <line key={`e${i}`} x1={solid.v[a][0]} y1={solid.v[a][1]} x2={solid.v[b][0]} y2={solid.v[b][1]} {...(h ? hidden : edge)} strokeLinecap="round" />
        ))}
      </g>
    );
  } else if (poly) {
    body = (
      <g>
        <polygon points={pts(poly)} {...common} />
        {marks && shape === "right-triangle" && <path d="M 30 150 h 20 v 20" fill="none" stroke={stroke} strokeWidth={3} />}
        {marks && (shape === "square" || shape === "rectangle") && <path d={shape === "square" ? "M 35 55 h 20 v -20" : "M 15 75 h 20 v -20"} fill="none" stroke={stroke} strokeWidth={3} />}
      </g>
    );
  } else
    switch (shape) {
      case "circle":
        body = <circle cx={100} cy={100} r={85} {...common} />;
        break;
      case "oval":
        body = <ellipse cx={100} cy={100} rx={90} ry={58} {...common} />;
        break;
      case "semicircle":
        body = <path d="M 12 140 A 88 88 0 0 1 188 140 Z" {...common} />;
        break;
      case "heart":
        body = <path d="M 100 178 C 30 128 10 90 30 55 C 50 22 92 28 100 62 C 108 28 150 22 170 55 C 190 90 170 128 100 178 Z" {...common} />;
        break;
      case "sphere":
        body = (
          <g>
            <circle cx={100} cy={100} r={82} {...common} />
            <path d="M 18 100 A 82 26 0 0 0 182 100" {...edge} strokeWidth={3} />
            <path d="M 18 100 A 82 26 0 0 1 182 100" {...hidden} />
          </g>
        );
        break;
      case "hemisphere":
        body = (
          <g>
            <path d="M 18 90 A 82 82 0 0 0 182 90" {...common} />
            <ellipse cx={100} cy={90} rx={82} ry={24} {...common} fill="#ffffff99" />
          </g>
        );
        break;
      case "cylinder":
        body = (
          <g>
            <path d="M 40 40 V 160 A 60 18 0 0 0 160 160 V 40" {...common} />
            <ellipse cx={100} cy={40} rx={60} ry={18} {...common} fill="#ffffff99" />
            <path d="M 40 160 A 60 18 0 0 1 160 160" {...hidden} />
          </g>
        );
        break;
      case "cone":
        body = (
          <g>
            <path d="M 100 18 L 160 160 A 60 18 0 0 1 40 160 Z" {...common} />
            <path d="M 40 160 A 60 18 0 0 1 160 160" {...hidden} />
          </g>
        );
        break;
      default:
        body = <rect x={30} y={30} width={140} height={140} {...common} />;
    }
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="shape">
      <g transform={rotate ? `rotate(${rotate} 100 100)` : undefined}>{body}</g>
    </svg>
  );
}
