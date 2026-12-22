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
