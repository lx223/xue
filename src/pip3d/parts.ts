// Building blocks shared by Pip's body and decorations. One unit is the width of Pip's body from the middle to the side;
// (0, 0, 0) is the middle of the body, y is up and Pip looks along +z.
import {
  BufferGeometry,
  CatmullRomCurve3,
  type ColorRepresentation,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  type Object3D,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";

/** Half-width, half-height and half-depth of Pip's body. */
export const BODY = new Vector3(1, 0.95, 0.9);

const materials = new Map<string, MeshStandardMaterial>();
/** A soft, clay-like material. Shared, so don't change one after making it. */
export function clay(color: ColorRepresentation, extra: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
  const key = JSON.stringify([color, extra]);
  let m = materials.get(key);
  if (!m) materials.set(key, (m = new MeshStandardMaterial({ color, roughness: 0.62, ...extra })));
  return m;
}
export const gold = () => clay("#ffc83d", { roughness: 0.32, metalness: 0.15, emissive: "#7a4a00", emissiveIntensity: 0.25 });

export type Vec = [number, number, number];

export function mesh(geometry: BufferGeometry, material: MeshStandardMaterial, at: Vec = [0, 0, 0], rotate: Vec = [0, 0, 0]): Mesh {
  const m = new Mesh(geometry, material);
  m.position.set(...at);
  m.rotation.set(...rotate);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function group(...children: Object3D[]): Group {
  const g = new Group();
  if (children.length) g.add(...children);
  return g;
}

const BALL = new SphereGeometry(1, 32, 24);
/** A ball, or an egg when given three radii. */
export function ball(radius: number | Vec, material: MeshStandardMaterial, at: Vec = [0, 0, 0], rotate: Vec = [0, 0, 0]): Mesh {
  const m = mesh(BALL, material, at, rotate);
  m.scale.set(...(typeof radius === "number" ? ([radius, radius, radius] as Vec) : radius));
  return m;
}

/** How far forward the front of the body is at (x, y). */
export const front = (x: number, y: number) => BODY.z * Math.sqrt(Math.max(0, 1 - (x / BODY.x) ** 2 - (y / BODY.y) ** 2));

/** Half-width of the body at height y. */
export const girth = (y: number) => BODY.x * Math.sqrt(Math.max(0, 1 - (y / BODY.y) ** 2));

/** Stick something flat onto the front of the body at (x, y), facing outwards. */
export function onFront<T extends Object3D>(o: T, x: number, y: number, lift = 0): T {
  const at = new Vector3(x, y, front(x, y));
  const out = new Vector3(at.x / BODY.x ** 2, at.y / BODY.y ** 2, at.z / BODY.z ** 2).normalize();
  o.position.copy(at).addScaledVector(out, lift);
  o.lookAt(o.position.clone().add(out));
  return o;
}

export function tube(points: Vec[], radius: number, material: MeshStandardMaterial, closed = false): Mesh {
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    closed,
  );
  return mesh(new TubeGeometry(curve, points.length * 8, radius, 10, closed), material);
}

/** A pair, mirrored left and right. */
export const both = (make: (side: 1 | -1) => Object3D): Object3D[] => [make(-1), make(1)];

/** A tail along these points, getting thinner from `thick` to `thin`, with rings of another colour if given. */
export function tail(points: Vec[], thick: number, thin: number, material: MeshStandardMaterial, rings?: MeshStandardMaterial): Group {
  const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const radius = (t: number) => thick + (thin - thick) * t;
  /** The stretch of tail between two places on the path, from 0 to 1. */
  const stretch = (from: number, to: number, lift: number, m: MeshStandardMaterial) => {
    const part = new CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => path.getPoint(from + ((to - from) * i) / 8)));
    const [along, around] = [Math.ceil((to - from) * 40), 16];
    const g = new TubeGeometry(part, along, 1, around);
    const p = g.getAttribute("position");
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      const t = Math.floor(i / (around + 1)) / along;
      const middle = part.getPointAt(t);
      v.fromBufferAttribute(p, i).sub(middle).multiplyScalar(radius(from + (to - from) * t) + lift).add(middle);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return mesh(g, m);
  };
  const g = group(stretch(0, 1, 0, material), ball(thin, rings ?? material, points[points.length - 1]));
  if (rings) for (const from of [0.4, 0.58, 0.76, 0.93]) g.add(stretch(from, Math.min(1, from + 0.08), 0.008, rings));
  return g;
}

/** A twisted horn, `width` across at the bottom, made of `n` rings in turn. */
export function spiralHorn(colours: string[], n: number, width: number): Group {
  const shiny = (i: number) => clay(colours[i % colours.length], { roughness: 0.35 });
  const rings = Array.from({ length: n }, (_, i) => {
    const r = width * (1 - i / (n + 0.5));
    return mesh(new TorusGeometry(r * 0.6, r * 0.4 + 0.012, 14, 32), shiny(i), [0, 0.02 + i * 0.056, 0], [Math.PI / 2 + 0.2, 0, 0]);
  });
  return group(...rings, ball([0.03, 0.05, 0.03], shiny(0), [0, 0.016 + n * 0.056, 0]));
}

/** A bent sheet: `at(u, v)` gives the point for u and v from 0 to 1. Seen from both sides. */
export function sheet(at: (u: number, v: number) => Vec, material: MeshStandardMaterial, across = 32, down = 12): Mesh {
  const points: number[] = [];
  const faces: number[] = [];
  for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) points.push(...at(i / across, j / down));
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++) {
      const a = j * (across + 1) + i;
      const b = a + across + 1;
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const both = material.clone();
  both.side = DoubleSide;
  return mesh(g, both);
}

/** A star with `points` tips, centred on (0, 0). */
export function starShape(outer: number, inner = outer * 0.5, points = 5): Shape {
  const s = new Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / points;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

/** Give a flat shape some thickness, with soft edges. Centred on z = 0. */
export function slab(shape: Shape, depth: number, material: MeshStandardMaterial, bevel = 0.02): Mesh {
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  return mesh(g, material);
}

/** Where Pip's holding hand is. */
export const HAND: Vec = [-1.2, -0.28, 0.34];
export const EYE = { x: 0.34, y: 0.42, z: 0.83 };
const { PI, sin, cos } = Math;

/** Points of a necklace: `n` places round the body, hanging lower at the front. */
export function necklace(n: number, lift: number): Vec[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * PI;
    const y = -0.16 - 0.24 * ((1 + cos(a)) / 2) ** 2;
    const r = girth(y) + lift;
    return [sin(a) * r, y, cos(a) * r * BODY.z];
  });
}

export const flower = (petal: string, size: number): Group =>
  group(
    ...[0, 1, 2, 3, 4].map((i) => ball([size * 0.55, size * 0.55, size * 0.3], clay(petal), [cos((i * 2 * PI) / 5) * size * 0.6, sin((i * 2 * PI) / 5) * size * 0.6, 0])),
    ball([size * 0.42, size * 0.42, size * 0.36], clay("#ffd23f"), [0, 0, size * 0.1]),
  );

/** A point on a cape, `u` across and `v` down, from 0 to 1. */
const capeAt = (u: number, v: number, lift = 0): Vec => {
  const a = PI + (u * 2 - 1) * (1.5 - 0.1 * v);
  const y = 0.12 - 0.98 * v;
  const r = Math.max(girth(y * 0.8) + 0.04, 0.99 + 0.05 * v) + 0.32 * v ** 1.6 + sin(u * 26) * 0.045 * v + lift;
  return [sin(a) * r, y, cos(a) * r * 0.95];
};

/** A cape down Pip's back, or the strip of it between `from` and `to` of the way down. */
export const cape = (cloth: MeshStandardMaterial, from = 0, to = 1, lift = 0): Mesh => sheet((u, v) => capeAt(u, from + (to - from) * v, lift), cloth, 90, 20);

/** Points round Pip's back from one side to the other, along the top of a cape, `reach` radians each way. */
export const collar = (reach: number): Vec[] =>
  Array.from({ length: 13 }, (_, i) => {
    const a = PI + (i / 6 - 1) * reach;
    return [sin(a) * 1.03, 0.13 + 0.04 * cos(a - PI), cos(a)];
  });
