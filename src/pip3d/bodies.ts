// What makes each of Pip's bodies different: ears, horns, manes, tails and wings, added to the same round Pip so that every
// hat and decoration still fits. Pip's own colours are used wherever they can be, so every body comes in every colour.
// To add one: give it an id in BODIES in src/core/pip/decorations.ts and a function here (see parts.ts for the units).
import { ConeGeometry, CylinderGeometry, type Group, type MeshStandardMaterial, type Object3D, Shape, SphereGeometry, TorusGeometry, Vector2 } from "three";
import type { BodyId, DecorationId, Slot } from "../core/pip/decorations";
import { around, lotus, nezhaHair } from "./outfits";
import { ball, BODY, both, clay, front, gold, group, mesh, onFront, sheet, slab, spiralHorn, tail, tube, type Vec } from "./parts";

/** Pip's own materials, in the colour the child picked. */
export interface Skin {
  skin: MeshStandardMaterial;
  pale: MeshStandardMaterial;
  dark: MeshStandardMaterial;
}

export interface Species {
  /** Left and right. They tilt outwards by `tilt` radians, and droop or perk up with Pip's mood. */
  ears?: Object3D[];
  tilt?: number;
  /** The rest of the body. */
  parts?: Object3D[];
  /** Parts that give way when Pip wears something in the same place. */
  under?: Partial<Record<Slot, Object3D[]>>;
  /** Too tall for the space helmet, so squashed under it. */
  tall?: Object3D[];
  /** Two horns would be odd, so these parts go when Pip wears the decoration that is like them. */
  twin?: { of: DecorationId; parts: Object3D[] };
  /** Tucked away inside a hood. */
  hair?: Object3D[];
  /** Seen only when Pip smiles. */
  teeth?: Object3D[];
  /** Arms in the dark colour. */
  darkArms?: boolean;
  /** No pale tummy. */
  plainTummy?: boolean;
}

const { PI, sin, cos } = Math;
const INK = "#1f2937";
const RAINBOW = ["#ff9ecb", "#ffd98a", "#a8ecc9", "#9fd2ff", "#c9b2ff"];

const at = <T extends Object3D>(o: T, position: Vec, rotation: Vec = [0, 0, 0]): T => {
  o.position.set(...position);
  o.rotation.set(...rotation);
  return o;
};
/** A place on a line over the middle of Pip's head: 0 is the top, minus is towards the face, plus is down the back. */
const overHead = (a: number, lift: number): Vec => [0, cos(a) * (BODY.y + lift), -sin(a) * (BODY.z + lift)];
const nose = (colour: string, size = 1) => onFront(ball([0.085 * size, 0.06 * size, 0.05], clay(colour, { roughness: 0.3 })), 0, 0.17, 0.02);
const nostrils = (colour: string) => both((s) => onFront(ball([0.026, 0.034, 0.015], clay(colour)), s * 0.075, 0.2, 0.004));

/** A point on the forehead, a little proud of it. */
const stripe = (x: number, y: number, z: number): Vec => {
  const r = Math.hypot(x / BODY.x, y / BODY.y, z / BODY.z) / 1.012;
  return [x / r, y / r, z / r];
};

/** A flat wing. Named so that body.ts flaps it. */
function wing(side: 1 | -1, make: () => Object3D[], position: Vec): Group {
  const w = group(...make());
  w.name = side < 0 ? "wing-left" : "wing-right";
  w.scale.x = side;
  return at(w, [side * position[0], position[1], position[2]]);
}

function pointedEar(width: number, height: number, outer: MeshStandardMaterial, inner: MeshStandardMaterial): Group {
  const triangle = (w: number, h: number) => {
    const s = new Shape();
    s.moveTo(-w, 0);
    s.quadraticCurveTo(-w * 0.75, h * 0.62, 0, h);
    s.quadraticCurveTo(w * 0.75, h * 0.62, w, 0);
    s.closePath();
    return s;
  };
  const middle = slab(triangle(width * 0.55, height * 0.6), 0.02, inner, 0.02);
  middle.position.set(0, height * 0.12, 0.12);
  return group(slab(triangle(width, height), 0.1, outer, 0.06), middle);
}

const BUILD: Record<BodyId, (s: Skin) => Species> = {
  pip: ({ skin, pale }) => ({ ears: both(() => at(group(ball([0.21, 0.36, 0.14], skin, [0, 0.24, 0]), ball([0.1, 0.21, 0.06], pale, [0, 0.24, 0.1])), [0.56, 0.7, 0.05])) }),
  unicorn: ({ skin, pale }) => {
    const horn = at(spiralHorn(["#ffcf5c", "#fff1c2"], 9, 0.115), [0, 0.74, 0.55], [0.42, 0, 0]);
    const lock = (a: number, i: number, x = 0, turn = 0) => {
      const [, y, z] = overHead(a, 0.06);
      return ball([0.15, 0.22, 0.15], clay(RAINBOW[i % RAINBOW.length]), [x, y, z], [-a - 0.5, 0, turn]);
    };
    const mane = (places: number[]) => places.flatMap((a) => [lock(a, Math.round(a * 3), -0.07, 0.3), lock(a + 0.17, Math.round(a * 3) + 2, 0.08, -0.3)]);
    const neckHair = mane([0.95, 1.3]);
    const strands = RAINBOW.map((c, i) => {
      const out = i * 0.09;
      return tail([[0.2, -0.42, -0.72], [0.75, -0.3 + out * 0.6, -0.75], [1.2 + out * 0.2, -0.45 + out, -0.55], [1.32 + out * 0.4, -0.86 + out * 1.2, -0.35]], 0.12, 0.05, clay(c));
    });
    return {
      ears: both(() => at(group(ball([0.15, 0.32, 0.1], skin, [0, 0.22, 0]), ball([0.075, 0.19, 0.05], pale, [0, 0.21, 0.07])), [0.52, 0.74, 0.05])),
      parts: [...nostrils("#9f5f80"), horn, ...neckHair],
      twin: { of: "unicorn-horn", parts: [horn] },
      hair: [horn, ...neckHair],
      under: {
        hat: [lock(-0.3, 0, -0.17, 0.7), lock(-0.28, 4, 0.18, -0.7), ...[0, 0.3, 0.6].map((a, i) => lock(a, i, (i % 2 ? 1 : -1) * 0.06, i % 2 ? -0.3 : 0.3))],
        back: [...mane([1.65, 2]), ...strands],
      },
    };
  },
  dragon: ({ skin, dark }) => {
    const bone = clay("#fff0cf", { roughness: 0.45 });
    const spike = (a: number, size: number) => {
      const s = mesh(new ConeGeometry(size * 0.6, size * 1.4, 20), dark, overHead(a, size * 0.5), [-a, 0, 0]);
      s.scale.x = 0.5;
      return s;
    };
    const membrane = new Shape();
    membrane.moveTo(0, 0);
    membrane.quadraticCurveTo(0.3, 0.75, 0.98, 0.82);
    membrane.quadraticCurveTo(0.78, 0.5, 0.95, 0.2);
    membrane.quadraticCurveTo(0.68, 0.22, 0.62, -0.08);
    membrane.quadraticCurveTo(0.38, 0.02, 0, -0.22);
    membrane.closePath();
    const wings = both((side) =>
      wing(side, () => [slab(membrane, 0.02, dark, 0.02), tube([[0, 0, 0.03], [0.32, 0.58, 0.03], [0.98, 0.83, 0.03]], 0.045, skin), tube([[0.3, 0.56, 0.03], [0.5, 0.3, 0.03], [0.62, -0.06, 0.03]], 0.028, skin), tube([[0.4, 0.66, 0.03], [0.75, 0.45, 0.03], [0.94, 0.21, 0.03]], 0.028, skin)], [0.62, 0.05, -0.6]),
    );
    const spade = new Shape([[0, 0.24], [0.2, 0], [0.08, -0.05], [0, -0.14], [-0.08, -0.05], [-0.2, 0]].map(([x, y]) => new Vector2(x, y)));
    const ridges = [-0.36, -0.54, -0.72].map((y, i) => {
      const half = [0.32, 0.36, 0.27][i];
      const on = (x: number): Vec => [x, y - 0.03 * cos((x / half) * (PI / 2)), 0.37 + 0.5 * Math.sqrt(1 - (x / 0.58) ** 2 - ((y + 0.46) / 0.46) ** 2)];
      return tube([-1, -0.5, 0, 0.5, 1].map((k) => on(k * half)), 0.017, skin);
    });
    return {
      ears: both((s) => group(tail([[0, -0.05, 0], [0, 0.16, 0], [s * 0.06, 0.34, -0.03], [s * 0.02, 0.5, -0.08]], 0.13, 0.03, bone))).map((e) => at(e, [0.5, 0.74, 0.08])),
      parts: nostrils(INK),
      under: {
        suit: ridges,
        hat: [spike(-0.25, 0.2), spike(0.15, 0.25), spike(0.58, 0.28)],
        back: [spike(1.02, 0.28), spike(1.44, 0.24), ...wings, tail([[0.25, -0.62, -0.55], [0.75, -0.82, -0.62], [1.15, -0.8, -0.45], [1.36, -0.5, -0.3], [1.36, -0.25, -0.25]], 0.25, 0.06, skin), at(slab(spade, 0.05, dark, 0.03), [1.36, -0.16, -0.25])],
      },
    };
  },
  cat: ({ skin, dark }) => ({
    ears: both(() => at(pointedEar(0.27, 0.48, skin, clay("#ffb3c1")), [0.52, 0.66, 0.05])),
    parts: [
      nose("#f47c94"),
      ...both((s) => group(...[-1, 0, 1].map((k) => tube([[s * 0.5, 0.05 + k * 0.05, front(0.5, 0.05) + 0.01], [s * 0.8, 0.06 + k * 0.11, 0.74], [s * 1.1, 0.04 + k * 0.18, 0.62]], 0.013, clay("#64748b"))))),
      ...[-0.17, 0, 0.17].map((x) => tube([0.5, 0.45, 0.4].map((z, i) => stripe(x, 0.74 + i * 0.035 + (x ? 0 : 0.02), z)), 0.035, dark)),
    ],
    under: { back: [tail([[0.3, -0.6, -0.65], [0.85, -0.78, -0.62], [1.25, -0.55, -0.45], [1.28, -0.1, -0.35], [1.42, 0.25, -0.3]], 0.15, 0.11, skin, dark)] },
  }),
  bunny: ({ skin, pale }) => {
    const ears = both(() => at(group(ball([0.18, 0.5, 0.11], skin, [0, 0.42, 0]), ball([0.09, 0.36, 0.05], pale, [0, 0.42, 0.08])), [0.46, 0.74, 0.02]));
    const teeth = both((s) => mesh(new CylinderGeometry(0.036, 0.042, 0.1, 16), clay("#ffffff", { roughness: 0.3 }), [s * 0.041, -0.14, front(0, -0.14) + 0.005]));
    return { ears, tilt: 0.26, tall: ears, parts: [nose("#ff8fa8"), ...teeth], teeth, under: { back: [ball(0.27, clay("#ffffff", { roughness: 1 }), [0, -0.5, -0.86])] } };
  },
  lion: ({ skin, pale, dark }) => {
    const n = 17;
    const mane = Array.from({ length: n }, (_, i) => {
      const a = -0.42 + (i / (n - 1)) * (PI + 0.84); // from one cheek, over the head, to the other
      return { x: cos(a), tuft: ball([0.24, 0.3, 0.2], dark, [cos(a) * 0.98, 0.1 + sin(a) * 0.86, 0.02 - (i % 2) * 0.14], [0, 0, a - PI / 2]) };
    });
    const cheeks = mane.filter((m) => Math.abs(m.x) > 0.6).map((m) => m.tuft);
    const tuft = ball([0.17, 0.24, 0.17], dark, [1.38, -0.02, -0.3], [0, 0, -0.3]);
    return {
      ears: both(() => at(group(ball([0.2, 0.2, 0.12], skin, [0, 0.12, 0]), ball([0.11, 0.11, 0.05], pale, [0, 0.12, 0.09])), [0.6, 0.76, 0.24])),
      parts: [nose("#6b3a2a", 1.25), ...both((s) => group(...[[0.26, 0.12], [0.34, 0.06], [0.24, 0.05]].map(([x, y]) => onFront(ball([0.016, 0.016, 0.01], clay(INK)), s * x, y)))), ...cheeks],
      hair: cheeks,
      under: {
        hat: mane.filter((m) => Math.abs(m.x) <= 0.6).map((m) => m.tuft),
        back: [tail([[0.3, -0.6, -0.65], [0.85, -0.8, -0.62], [1.25, -0.6, -0.45], [1.36, -0.15, -0.3]], 0.11, 0.09, skin), tuft],
      },
    };
  },
  panda: ({ dark }) => ({
    ears: both(() => at(ball([0.27, 0.27, 0.15], dark), [0.64, 0.78, 0.02])),
    parts: [nose(INK), ...both((s) => ball([0.32, 0.36, 0.1], dark, [s * 0.37, 0.38, 0.66], [-0.3, s * 0.42, s * 0.35]))],
    darkArms: true,
  }),
  robot: ({ dark }) => {
    const metal = clay("#dfe6ee", { roughness: 0.3, metalness: 0.25 });
    const glow = (c: string) => clay(c, { emissive: c, emissiveIntensity: 0.45, roughness: 0.3 });
    const panel = new Shape();
    const [w, h, r] = [0.33, 0.17, 0.07];
    panel.moveTo(-w + r, -h);
    for (const [x, y, from] of [[w - r, -h + r, -PI / 2], [w - r, h - r, 0], [-w + r, h - r, PI / 2], [-w + r, -h + r, PI]]) panel.absarc(x, y, r, from, from + PI / 2, false);
    const chest = group(slab(panel, 0.04, metal, 0.02), ...["#ff5a6e", "#ffd23f", "#3ddc84"].map((c, i) => ball([0.065, 0.065, 0.04], glow(c), [-0.18 + i * 0.18, 0, 0.045])));
    const chestPart = at(chest, [0, -0.5, 0.875], [0.12, 0, 0]);
    return {
      parts: [
        ...both((s) => group(mesh(new CylinderGeometry(0.2, 0.24, 0.18, 32), metal, [s * 0.99, 0.36, 0], [0, 0, -s * (PI / 2)]), mesh(new CylinderGeometry(0.1, 0.1, 0.1, 24), dark, [s * 1.1, 0.36, 0], [0, 0, PI / 2]))),
        ...both((s) => onFront(ball([0.04, 0.04, 0.02], metal), s * 0.62, 0.62)),
      ],
      under: {
        neck: [chestPart],
        suit: [chestPart],
        hat: [mesh(new CylinderGeometry(0.17, 0.21, 0.1, 32), metal, [0, 0.95, 0]), mesh(new CylinderGeometry(0.028, 0.028, 0.36, 12), metal, [0, 1.16, 0]), ball(0.11, glow("#ff5a6e"), [0, 1.38, 0])],
      },
    };
  },
  nezha: () => {
    const { buns, hair } = nezhaHair();
    const bib = ball([0.62, 0.5, 0.52], clay("#e0302b"), [0, -0.46, 0.37]);
    const flower = at(lotus(0.24), [0, -0.52, 0.91], [0.1, 0, 0]);
    return {
      ears: buns,
      tilt: 0.3,
      parts: [...hair, onFront(ball([0.04, 0.055, 0.02], clay("#e0302b")), 0, 0.58, 0)],
      hair,
      twin: { of: "hair-buns", parts: [...buns, ...hair] },
      plainTummy: true,
      under: { suit: [bib, flower], neck: [flower] },
    };
  },
  wukong: ({ skin, pale, dark }) => {
    // The bare part of a monkey's face, like a heart.
    const face = sheet((u, v) => {
      const t = u * 2 * PI;
      const wide = 0.68 - 0.06 * cos(2 * t);
      const tall = sin(t) > 0 ? 0.5 - 0.17 * Math.exp(-((cos(t) / 0.22) ** 2)) : 0.46;
      const [x, y] = [cos(t) * wide * v, 0.24 + sin(t) * tall * v];
      const k = 1.007;
      return [x * k, y * k, front(x, y) * k];
    }, pale, 80, 14);
    face.material = pale; // sheet() copies it, and a copy would keep the first colour
    face.castShadow = false;
    const circlet = tube(Array.from({ length: 28 }, (_, i) => around((i / 28) * 2 * PI, 0.78, 1.02)), 0.045, gold(), true);
    const curls = both((s) => mesh(new TorusGeometry(0.075, 0.03, 12, 28), gold(), [s * 0.075, 0.84, 0.54], [-0.5, 0, 0]));
    const tuft = [-0.35, 0, 0.35].map((t) => ball([0.08, 0.2, 0.08], skin, [t * 0.35, 1.05, 0], [0, 0, -t * 1.6]));
    return {
      ears: both(() => at(group(ball([0.26, 0.29, 0.1], skin, [0.12, 0, 0]), ball([0.16, 0.19, 0.05], pale, [0.13, 0, 0.075])), [0.95, 0.4, 0])),
      tilt: 0.05,
      parts: [face, ...both((s) => onFront(ball([0.022, 0.028, 0.015], clay(INK)), s * 0.05, 0.17, 0.008)), ...both((s) => ball([0.12, 0.035, 0.05], dark, [s * 0.33, 0.725, 0.59], [0, 0, -s * 0.18]))],
      under: {
        hat: [circlet, ...curls, ...tuft],
        back: [tail([[0.3, -0.6, -0.65], [0.9, -0.82, -0.62], [1.35, -0.6, -0.45], [1.5, -0.1, -0.35], [1.28, 0.2, -0.3], [1.1, 0, -0.3], [1.22, -0.14, -0.3]], 0.1, 0.07, skin)],
      },
    };
  },
  bee: () => {
    const black = clay("#33302e", { roughness: 0.6 });
    const band = (top: number, bottom: number) => {
      const [a, b] = [top, bottom].map((y) => Math.acos(y / BODY.y));
      const m = mesh(new SphereGeometry(1, 56, 10, 0, 2 * PI, a, b - a), black);
      m.scale.copy(BODY).multiplyScalar(1.012);
      return m;
    };
    const film = clay("#e3f4ff", { transparent: true, opacity: 0.72, roughness: 0.15 });
    return {
      ears: both((s) => at(group(tube([[0, 0, 0], [s * 0.02, 0.24, 0.03], [s * 0.12, 0.42, 0.1]], 0.032, black), ball(0.085, black, [s * 0.13, 0.46, 0.11])), [0.42, 0.78, 0.2])),
      tilt: 0.2,
      parts: [band(-0.29, -0.5), band(-0.7, -0.88)],
      plainTummy: true,
      under: {
        back: [
          ...both((side) => wing(side, () => [ball([0.52, 0.27, 0.035], film, [0.48, 0.3, 0], [0, 0, 0.55]), ball([0.36, 0.2, 0.03], film, [0.42, -0.06, -0.02], [0, 0, -0.12])], [0.62, 0.2, -0.6])),
          mesh(new ConeGeometry(0.09, 0.26, 20), black, [0, -0.35, -0.96], [-PI / 2 - 0.3, 0, 0]),
        ],
      },
    };
  },
};

export function buildSpecies(id: BodyId, skin: Skin): Species {
  const s = BUILD[id](skin);
  s.ears?.forEach((ear, i) => (ear.position.x *= i ? 1 : -1)); // built on the right-hand side
  return s;
}

/** Everything this body adds, for the check that it fits in the picture. */
export const allParts = (s: Species) => group(...(s.ears ?? []), ...(s.parts ?? []), ...Object.values(s.under ?? {}).flat());
