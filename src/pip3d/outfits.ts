// The pieces of the themed outfits (OUTFITS in src/core/pip/decorations.ts) that only came with them: clothes, shoes and
// what goes with those. Older pieces, such as the space helmet, are in decorations.ts. See parts.ts for the units.
import { CapsuleGeometry, ConeGeometry, CylinderGeometry, type MeshStandardMaterial, type Object3D, Shape, SphereGeometry, TorusGeometry } from "three";
import type { DecorationId } from "../core/pip/decorations";
import { ball, BODY, both, cape, clay, collar, EYE, flower, front, gold, group, HAND, mesh, necklace, onFront, sheet, slab, starShape, tube, type Vec } from "./parts";

const { PI, sin, cos, min, acos } = Math;

/** What a decoration changes about the body under it. */
interface Fit {
  /** Clothes with sleeves, and gloves. */
  sleeves?: MeshStandardMaterial;
  gloves?: MeshStandardMaterial;
  /** Hold the arms out, clear of a wide skirt. */
  armsOut?: boolean;
  /** Covers the whole head but the face. */
  hood?: boolean;
  /** Sits beside the body, so wings and a tail can stay. */
  beside?: boolean;
}

const WHITE = "#f4f6fb";
const ORANGE = "#ff7a2f";
const NAVY = "#2b2d42";
const ROYAL = "#3157d5";
const DINO = "#5cb84a";
const DINO_PALE = "#f3efa8";
const leather = clay("#6f4326", { roughness: 0.5 });

export const FIT: Partial<Record<DecorationId, Fit>> = {
  "space-suit": { sleeves: clay(WHITE), gloves: clay(ORANGE) },
  "pirate-coat": { sleeves: clay("#fdf6e8") },
  "ball-gown": { armsOut: true },
  "fairy-dress": { armsOut: true },
  "royal-jacket": { sleeves: clay(ROYAL), gloves: clay("#ffffff") },
  "dino-suit": { sleeves: clay(DINO), gloves: clay(DINO) },
  "dino-hood": { hood: true },
  parrot: { beside: true },
};

/** The top edge of clothes, `a` radians round from the front: lower there, to leave Pip's mouth clear. */
const neckline = (a: number) => -0.1 - 0.22 * ((1 + cos(a)) / 2) ** 1.5;

/** A point just outside Pip's body: `k` times as far from the middle as the body's surface. */
const around = (a: number, y: number, k: number): Vec => {
  const r = Math.sqrt(1 - (y / BODY.y) ** 2) * k;
  return [sin(a) * r * BODY.x, y * k, cos(a) * r * BODY.z];
};

/** Cloth wrapped round the body between two heights, never above the neckline. `half` is how far round it goes each way from `middle`. */
const wrap = (material: MeshStandardMaterial, top: number, bottom: number, k = 1.03, half = PI, middle = 0) =>
  sheet(
    (u, v) => {
      const a = middle + (u * 2 - 1) * half;
      const [from, to] = [top, bottom].map((y) => acos(min(y, neckline(a)) / BODY.y));
      return around(a, BODY.y * cos(from + (to - from) * v), k);
    },
    material,
    72,
    20,
  );
const HEM = -0.94;
/** All of Pip below the neck. */
const onesie = (material: MeshStandardMaterial) => wrap(material, 1, HEM);

const trim = (material: MeshStandardMaterial, thick: number, k = 1.03) =>
  tube(
    Array.from({ length: 28 }, (_, i) => around((i / 28) * 2 * PI, neckline((i / 28) * 2 * PI), k)),
    thick,
    material,
    true,
  );

/** A pair of boots over Pip's feet. */
function boots(upper: MeshStandardMaterial, sole: MeshStandardMaterial, ...more: ((side: 1 | -1) => Object3D[])[]) {
  return group(
    ...both((s) => {
      const boot = group(
        ball([0.29, 0.19, 0.37], upper, [0, 0.06, 0.05]),
        mesh(new CylinderGeometry(0.235, 0.235, 0.26, 32), upper, [0, 0.14, 0]),
        ball([0.305, 0.07, 0.385], sole, [0, -0.06, 0.05]),
        ...more.flatMap((make) => make(s)),
      );
      boot.position.set(s * 0.42, -0.95, 0.36);
      return boot;
    }),
  );
}
const cuff = (material: MeshStandardMaterial, y = 0.23, thick = 0.055) => mesh(new TorusGeometry(0.23, thick, 12, 36), material, [0, y, 0], [PI / 2, 0, 0]);

/** Upright in Pip's hand, leaning out by `lean`. */
function held(lean: number, ...parts: Object3D[]) {
  const g = group(...parts);
  g.position.set(...HAND);
  g.rotation.z = lean;
  return g;
}

const eye = (size: number, at: Vec) => group(ball(size, clay("#ffffff", { roughness: 0.3 }), at), ball(size * 0.55, clay("#1f2937", { roughness: 0.25 }), [at[0], at[1], at[2] + size * 0.62]));

export const OUTFIT_PIECES = {
  // ---------- astronaut ----------
  "space-suit": () => {
    const [white, orange, grey] = [clay(WHITE), clay(ORANGE), clay("#94a3b8")];
    const plate = new Shape();
    plate.absarc(0.2, 0.1, 0.07, 0, PI / 2, false);
    plate.absarc(-0.2, 0.1, 0.07, PI / 2, PI, false);
    plate.absarc(-0.2, -0.1, 0.07, PI, PI * 1.5, false);
    plate.absarc(0.2, -0.1, 0.07, PI * 1.5, PI * 2, false);
    const lamp = (c: string, x: number) => ball([0.042, 0.042, 0.03], clay(c, { emissive: c, emissiveIntensity: 0.4 }), [x, -0.07, 0.05]);
    const panel = group(
      slab(plate, 0.05, clay("#dbe3ee"), 0.02),
      mesh(new CapsuleGeometry(0.045, 0.26, 4, 12), clay("#1d4ed8", { roughness: 0.25 }), [0, 0.06, 0.04], [0, 0, PI / 2]),
      lamp("#ff5a6e", -0.14),
      lamp("#ffd23f", 0),
      lamp("#3ddc84", 0.14),
    );
    return group(
      onesie(white),
      trim(orange, 0.06),
      wrap(grey, -0.78, -0.82, 1.045),
      ...both((s) => wrap(orange, -0.2, HEM, 1.036, 0.07, s * 0.95)),
      onFront(panel, 0, -0.58, 0.05),
      ...both((s) => tube([[s * 0.24, -0.6, 0.8], [s * 0.42, -0.72, 0.72], [s * 0.62, -0.62, 0.62], [s * 0.72, -0.42, 0.6]], 0.035, grey)),
    );
  },
  "moon-boots": () => boots(clay(WHITE), clay("#64748b"), () => [cuff(clay(ORANGE)), cuff(clay("#dbe3ee"), 0.14, 0.05)]),
  "space-flag": () => {
    const cloth = sheet((u, v) => [-0.03 - u * 0.4, 1.04 - v * 0.34 + sin(u * 5) * 0.02, sin(u * 6) * 0.05], clay("#3157d5"), 30, 8);
    const star = slab(starShape(0.11), 0.11, gold(), 0.01);
    star.position.set(-0.23, 0.88, 0.02);
    return held(-0.04, mesh(new CylinderGeometry(0.026, 0.026, 1.36, 14), clay("#cbd5e1", { roughness: 0.35 }), [0, 0.42, 0]), ball(0.055, gold(), [0, 1.13, 0]), cloth, star);
  },

  // ---------- pirate ----------
  "pirate-coat": () => {
    const [cream, red, navy] = [clay("#fdf6e8"), clay("#e4483d"), clay(NAVY)];
    const stripes = [-0.3, -0.42].map((y) => wrap(red, y - 0.02, y - 0.075, 1.034, 0.75));
    const edges = both((s) => tube(Array.from({ length: 9 }, (_, i) => around(s * (0.6 + i * 0.012), neckline(s * 0.6) - i * 0.035, 1.07)), 0.03, gold()));
    const buckle = new Shape();
    buckle.moveTo(-0.13, -0.1);
    for (const [x, y] of [[0.13, -0.1], [0.13, 0.1], [-0.13, 0.1]]) buckle.lineTo(x, y);
    buckle.closePath();
    return group(
      onesie(cream),
      ...stripes,
      wrap(navy, 1, -0.88, 1.06, PI - 0.65, PI),
      ...edges,
      wrap(leather, -0.53, -0.65, 1.075),
      onFront(slab(buckle, 0.04, gold(), 0.02), 0, -0.56, 0.1),
      onFront(slab(new Shape().moveTo(-0.07, -0.045).lineTo(0.07, -0.045).lineTo(0.07, 0.045).lineTo(-0.07, 0.045), 0.02, leather, 0.01), 0, -0.56, 0.14),
      ...both((s) => group(...[-0.28, -0.42].map((y) => ball([0.045, 0.045, 0.03], gold(), around(s * 0.78, y, 1.075))))),
    );
  },
  "eye-patch": () => {
    const black = clay(NAVY, { roughness: 0.5 });
    const patch = ball([0.275, 0.285, 0.09], black, [EYE.x, EYE.y, 0.83], [-0.12, 0.16, 0]);
    const strap = Array.from({ length: 24 }, (_, i): Vec => {
      const a = (i / 24) * 2 * PI + 0.42;
      return around(a, 0.42 + 0.26 * sin(0.42 - a), 1.012);
    });
    return group(patch, tube(strap, 0.032, black, true));
  },
  "pirate-boots": () => boots(leather, clay("#3b2417"), () => [cuff(clay("#8a5733"), 0.23, 0.07), onFrontOfBoot(slab(new Shape().moveTo(-0.08, -0.06).lineTo(0.08, -0.06).lineTo(0.08, 0.06).lineTo(-0.08, 0.06), 0.03, gold(), 0.012))]),
  parrot: () => {
    const [red, blue, yellow] = [clay("#ef4444"), clay("#3b82f6"), clay("#ffd23f")];
    const bird = group(
      ball([0.17, 0.25, 0.16], red, [0, 0, 0]),
      ball([0.11, 0.16, 0.07], yellow, [0, -0.04, 0.11]),
      ball(0.16, red, [0, 0.29, 0.03]),
      ...both((s) => ball([0.06, 0.2, 0.12], blue, [s * 0.16, -0.02, -0.02], [0.25, 0, s * 0.2])),
      ...both((s) => ball([0.03, 0.1, 0.07], yellow, [s * 0.2, 0.05, 0.02], [0.25, 0, s * 0.2])),
      ...both((s) => ball([0.075, 0.08, 0.05], clay("#ffffff"), [s * 0.075, 0.32, 0.14], [0, s * 0.35, 0])),
      ...both((s) => ball(0.03, clay("#1f2937", { roughness: 0.25 }), [s * 0.08, 0.325, 0.185])),
      mesh(new ConeGeometry(0.065, 0.16, 20), clay("#ffb020"), [0, 0.24, 0.2], [2.5, 0, 0]),
      ...[-0.05, 0, 0.05].map((x, i) => ball([0.035, 0.2, 0.03], [blue, red, yellow][i], [x, -0.33, -0.12], [0.35, 0, x * 3])),
      ...[-0.06, 0, 0.06].map((x) => ball([0.03, 0.09, 0.03], x ? yellow : red, [x, 0.46, 0], [-0.3, 0, -x * 5])),
      ...both((s) => ball([0.05, 0.03, 0.07], clay("#ffb020"), [s * 0.06, -0.24, 0.07])),
    );
    bird.position.set(1.13, 0.55, 0.12);
    bird.rotation.set(0, -0.2, -0.08);
    return bird;
  },
  telescope: () => {
    const brass = clay("#d9a441", { roughness: 0.3, metalness: 0.2, emissive: "#6b4300", emissiveIntensity: 0.2 });
    const tubeOf = (r: number, length: number, y: number, m: MeshStandardMaterial) => mesh(new CylinderGeometry(r, r, length, 28), m, [0, y, 0]);
    return held(
      0.35,
      tubeOf(0.085, 0.34, -0.02, brass),
      tubeOf(0.11, 0.34, 0.28, leather),
      tubeOf(0.14, 0.32, 0.58, brass),
      ...[[0.095, 0.13], [0.12, 0.44], [0.15, 0.74], [0.095, -0.19]].map(([r, y]) => mesh(new TorusGeometry(r, 0.025, 10, 30), gold(), [0, y, 0], [PI / 2, 0, 0])),
      ball([0.135, 0.05, 0.135], clay("#bfe6ff", { roughness: 0.08 }), [0, 0.74, 0]),
    );
  },

  // ---------- fairy ----------
  "flower-crown": () => {
    const petals = ["#ff8cc0", "#ffffff", "#c4a5ff", "#ffb35c"];
    const n = 12;
    const place = (i: number) => around((i / n) * 2 * PI, 0.75 + 0.05 * cos((i / n) * 2 * PI), 1.04);
    const stick = (o: Object3D, at: Vec) => {
      o.position.set(...at);
      o.lookAt(at[0] * 3, at[1] * 2.2, at[2] * 3);
      return o;
    };
    return group(
      tube(Array.from({ length: n }, (_, i) => place(i)), 0.045, clay("#4caf50"), true),
      ...Array.from({ length: n }, (_, i) => stick(flower(petals[i % petals.length], i % 2 ? 0.12 : 0.15), place(i))),
      ...Array.from({ length: n }, (_, i) => stick(group(...both((s) => ball([0.05, 0.1, 0.025], clay("#6cc644"), [0, s * 0.09, 0], [0, 0, s * 0.4]))), place(i + 0.5))),
    );
  },
  "fairy-dress": () => {
    const [leaf, lilac, mint] = [clay("#5fbf57"), clay("#c4a5ff", { roughness: 0.5 }), clay("#c8f5d3", { roughness: 0.5 })];
    /** A ring of petals from the waist, `n` of them, coming to a point `out` from the middle. */
    const petals = (n: number, turn: number, hem: number, out: number, m: MeshStandardMaterial) =>
      Array.from({ length: n }, (_, i) =>
        sheet((u, v) => {
          const wide = (1.5 * PI * Math.sqrt(1 - v ** 3)) / n; // they overlap at the waist, and narrow to the tip
          const a = ((i + turn) / n) * 2 * PI + (u - 0.5) * wide;
          const r = 0.92 + (out - 0.92) * v ** 0.8 + 0.05 * cos((u - 0.5) * PI) * (1 - v);
          return [sin(a) * r, -0.41 + (hem + 0.41) * v, cos(a) * r * 0.95];
        }, m, 14, 12),
      );
    return group(
      onesie(leaf),
      trim(leaf, 0.045),
      ...petals(9, 0.5, -0.76, 1.22, mint),
      ...petals(9, 0, -0.68, 1.25, lilac),
      mesh(new TorusGeometry(0.905, 0.04, 12, 64), clay("#4caf50"), [0, -0.41, 0], [PI / 2, 0, 0]),
      ...[-0.5, 0, 0.5].map((a, i) => {
        const f = flower(["#ffffff", "#ff8cc0", "#ffffff"][i], 0.1);
        f.position.set(sin(a) * 0.96, -0.41, cos(a) * 0.93);
        f.rotation.y = a;
        return f;
      }),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * 2 * PI;
        return ball(0.03, gold(), [sin(a) * 1.25, -0.69, cos(a) * 1.19]); // a dewdrop on each tip
      }),
    );
  },
  "fairy-slippers": () => {
    const lilac = clay("#9b72f2", { roughness: 0.45 });
    return group(
      ...both((s) => {
        const bloom = flower("#ffd6e8", 0.12);
        bloom.position.set(0, 0.1, 0.3);
        bloom.rotation.x = -0.45;
        const slipper = group(ball([0.27, 0.17, 0.35], lilac), bloom, ...both((k) => ball([0.07, 0.035, 0.03], clay("#5fbf57"), [k * 0.15, 0.06, 0.29], [0, k * 0.5, k * -0.3])));
        slipper.position.set(s * 0.4, -0.92, 0.5);
        return slipper;
      }),
    );
  },

  // ---------- princess ----------
  tiara: () => {
    const silver = clay("#e8ecf6", { roughness: 0.25, metalness: 0.2, emissive: "#8088a8", emissiveIntensity: 0.18 });
    const arc = (y: number, n = 13): Vec[] => Array.from({ length: n }, (_, i) => {
      const a = (i / (n - 1) - 0.5) * 2.5;
      return [sin(a) * 0.5, y, cos(a) * 0.36];
    });
    const points = [0.17, 0.25, 0.36, 0.25, 0.17].map((h, i) => {
      const a = (i - 2) * 0.46;
      const at: Vec = [sin(a) * 0.5, 0, cos(a) * 0.36];
      return group(
        ...both((s) => tube([[at[0] + s * 0.1 * cos(a), 0, at[2] - s * 0.1 * sin(a)], [at[0] + s * 0.05 * cos(a), h * 0.6, at[2]], [at[0], h, at[2]]], 0.022, silver)),
        ball(0.045, clay("#ffffff", { roughness: 0.15 }), [at[0], h + 0.03, at[2]]),
        ball([0.04, 0.055, 0.035], clay(i % 2 ? "#a78bfa" : "#ff5fa2", { roughness: 0.12 }), [at[0], h * 0.42, at[2] + 0.01]),
      );
    });
    const band = group(tube(arc(0), 0.036, silver), ...points);
    band.position.set(0, 0.86, 0.14);
    band.rotation.x = -0.1;
    return band;
  },
  pearls: () => {
    const heart = new Shape();
    heart.moveTo(0, -0.12);
    heart.bezierCurveTo(-0.2, 0.02, -0.12, 0.16, 0, 0.07);
    heart.bezierCurveTo(0.12, 0.16, 0.2, 0.02, 0, -0.12);
    const pearl = clay("#fff7f0", { roughness: 0.18, emissive: "#ffd9e6", emissiveIntensity: 0.12 });
    const pendant = slab(heart, 0.06, clay("#ff3d81", { roughness: 0.15 }), 0.025);
    pendant.position.set(0, -0.41, 0.99);
    return group(...necklace(34, 0.06).map((at) => ball(0.078, pearl, at)), pendant);
  },
  "ball-gown": () => {
    const [pink, pale, deep] = [clay("#ff8cc0", { roughness: 0.5 }), clay("#ffd6e8", { roughness: 0.5 }), clay("#f0559c", { roughness: 0.5 })];
    /** A gathered skirt from the waist, `out` wide at the hem. */
    const skirt = (top: number, bottom: number, out: number, folds: number, m: MeshStandardMaterial) =>
      sheet((u, v) => {
        const a = u * 2 * PI;
        const r = 0.93 + (out - 0.93) * v ** 0.75 + sin(a * folds) * 0.04 * v;
        return [sin(a) * r, top + (bottom - top) * v + cos(a * folds) * 0.012 * v, cos(a) * r * 0.95];
      }, m, 200, 12);
    const sashBow = group(...both((s) => ball([0.2, 0.12, 0.07], deep, [s * 0.17, 0.02, 0], [0, 0, s * 0.35])), ...both((s) => ball([0.07, 0.17, 0.04], deep, [s * 0.09, -0.16, 0], [0, 0, s * 0.3])), ball(0.075, deep));
    sashBow.position.set(0, -0.38, -1); // at the back
    return group(
      onesie(pink),
      trim(deep, 0.05),
      skirt(-0.44, -0.7, 1.24, 14, pale),
      skirt(-0.42, -0.59, 1.2, 14, pink),
      mesh(new TorusGeometry(0.905, 0.045, 12, 64), deep, [0, -0.42, 0], [PI / 2, 0, 0]),
      sashBow,
      ...both((s) => ball([0.2, 0.18, 0.2], pale, [s * 0.9, -0.26, 0.14])),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * 2 * PI + 0.35;
        const r = 1.16;
        return ball(0.028, clay("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.3 }), [sin(a) * r, -0.53, cos(a) * r * 0.95]);
      }),
    );
  },
  "sparkly-shoes": () => {
    const pink = clay("#ff5fa2", { roughness: 0.15, emissive: "#ff2f80", emissiveIntensity: 0.15 });
    const glint = clay("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.5 });
    return group(
      ...both((s) => {
        const shoe = group(
          ball([0.29, 0.17, 0.38], pink, [0, 0.02, 0]),
          ...[[-0.16, 0.13, 0.12], [0.17, 0.11, 0.16], [0.05, 0.12, 0.28], [-0.1, 0.06, 0.33]].map(([x, y, z]) => ball(0.024, glint, [x, y, z])),
          ...both((k) => ball([0.075, 0.05, 0.035], clay("#ffffff"), [k * 0.065, 0.19, 0.17], [0, 0, k * 0.4])),
          ball(0.04, gold(), [0, 0.19, 0.19]),
        );
        shoe.position.set(s * 0.4, -0.92, 0.52);
        return shoe;
      }),
    );
  },
  bouquet: () => {
    const blooms = [["#ff5fa2", 0, 0.62, 0.1], ["#ffffff", -0.2, 0.55, 0.06], ["#a78bfa", 0.2, 0.55, 0.06], ["#ffb020", -0.12, 0.74, -0.04], ["#ff8cc0", 0.13, 0.75, -0.04], ["#7dd3fc", 0, 0.45, 0.17]] as const;
    return held(
      0.16,
      mesh(new ConeGeometry(0.25, 0.56, 32), clay("#fff3dc"), [0, 0.2, 0], [PI, 0, 0]),
      ball([0.29, 0.13, 0.22], clay("#4caf50"), [0, 0.47, 0]),
      ...blooms.map(([c, x, y, z]) => {
        const f = flower(c, 0.15);
        f.position.set(x, y, z + 0.05);
        f.rotation.set(-0.25, x, x * 3);
        return f;
      }),
      ...both((s) => ball([0.09, 0.05, 0.03], clay("#ff5fa2"), [s * 0.08, 0.06, 0.12], [0, 0, s * 0.4])),
    );
  },

  // ---------- prince ----------
  "royal-jacket": () => {
    const blue = clay(ROYAL);
    const fringe = (s: 1 | -1) =>
      group(ball([0.2, 0.075, 0.19], gold(), [s * 0.93, -0.12, 0.2], [0, 0, -s * 0.5]), ...Array.from({ length: 7 }, (_, i) => mesh(new CapsuleGeometry(0.024, 0.07, 4, 8), gold(), [s * 1.06, -0.2, 0.02 + i * 0.045], [0, 0, s * 0.2])));
    const sash = sheet((u, v) => {
      const x = 0.78 - v * 1.25;
      const slope = 0.02 - v * 0.66 + (u - 0.5) * 0.17;
      const y = min(slope, neckline(Math.atan2(x, front(x, slope))));
      const k = 1.045;
      return [x * k, y * k, front(x, y) * k];
    }, clay("#e11d48"), 8, 40);
    const star = slab(starShape(0.13), 0.04, gold(), 0.012);
    return group(onesie(blue), trim(gold(), 0.05), sash, ...both(fringe), onFront(star, -0.42, -0.38, 0.1), wrap(clay("#ffffff"), -0.62, -0.69, 1.05), ...[-0.4, -0.5].map((y) => onFront(ball([0.045, 0.045, 0.03], gold()), 0.12, y, 0.06)));
  },
  "royal-boots": () => boots(clay("#23263a", { roughness: 0.3 }), clay("#11131f"), () => [cuff(gold(), 0.23, 0.045), onFrontOfBoot(ball([0.05, 0.07, 0.03], gold()))]),
  "royal-cape": () => {
    const fur = clay("#f6ecd9", { roughness: 1 });
    const spots = Array.from({ length: 13 }, (_, i) => {
      const a = PI + (i / 6 - 1) * 1.45;
      return ball([0.022, 0.045, 0.022], clay(NAVY), [sin(a) * 1.145, 0.12 + (i % 2) * 0.05, cos(a) * 1.115]);
    });
    return group(cape(clay("#8b2fc9")), cape(fur, 0.88, 1, 0.02), tube(collar(1.7), 0.13, fur), ...spots);
  },
  sceptre: () =>
    held(
      0.14,
      mesh(new CylinderGeometry(0.036, 0.036, 1.02, 18), gold(), [0, 0.2, 0]),
      ...[-0.31, 0.5, 0.68].map((y) => ball([0.075, 0.05, 0.075], gold(), [0, y, 0])),
      ball(0.15, clay("#ff3355", { roughness: 0.1 }), [0, 0.86, 0]),
      ...[0, PI / 2].map((turn) => mesh(new TorusGeometry(0.155, 0.02, 10, 36), gold(), [0, 0.86, 0], [0, turn, 0])),
      ball(0.05, gold(), [0, 1.04, 0]),
    ),

  // ---------- dinosaur ----------
  "dino-hood": () => {
    const [green, pale, white] = [clay(DINO), clay(DINO_PALE), clay("#ffffff", { roughness: 0.3 })];
    // The hole for the face, `a` radians round from the front: high over the eyes, down to the neckline behind the cheeks.
    const rim = (a: number) => {
      const side = min(1, Math.abs(a) / 1.35);
      return 0.76 - 0.95 * side ** 3.2;
    };
    const k = 1.055;
    const hood = sheet((u, v) => {
      const a = (u * 2 - 1) * PI;
      const low = Math.abs(a) < 1.35 ? rim(a) : -0.2;
      return around(a, BODY.y * cos(acos(low / BODY.y) * v), k);
    }, green, 96, 30);
    const edge = tube(Array.from({ length: 25 }, (_, i) => {
      const a = (i / 12 - 1) * 1.35;
      return around(a, rim(a), k);
    }), 0.045, green);
    const teeth = [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72].map((a) => mesh(new ConeGeometry(0.055, 0.13, 16), white, around(a, rim(a) - 0.055, k + 0.005), [PI - 0.15, 0, 0]));
    const snout = group(ball([0.4, 0.17, 0.3], green, [0, 0.95, 0.5], [0.25, 0, 0]), ...both((s) => ball([0.035, 0.045, 0.025], clay("#2f6b28"), [s * 0.13, 1.0, 0.77])));
    const eyes = both((s) => group(ball([0.17, 0.17, 0.15], green, [s * 0.34, 1.1, 0.26]), eye(0.11, [s * 0.35, 1.14, 0.36])));
    return group(hood, edge, snout, ...teeth, ...eyes, ...both((s) => ball([0.09, 0.07, 0.03], pale, [s * 0.62, 0.86, 0.1], [0, s * 1.1, -s * 0.8])));
  },
  "dino-suit": () => {
    const [green, pale, dark] = [clay(DINO), clay(DINO_PALE), clay("#3f9333")];
    const belly = [-0.36, -0.5, -0.64, -0.78].map((y, i) => wrap(pale, y + 0.01, y - 0.115, 1.045, [0.55, 0.62, 0.66, 0.68][i]));
    const spots = [[1.15, -0.3, 0.1], [1.45, -0.55, 0.13], [2.2, -0.35, 0.12], [2.7, -0.62, 0.1]].flatMap(([a, y, r]) =>
      both((s) => {
        const spot = ball([r, r, 0.03], dark, around(s * a, y, 1.03));
        spot.lookAt(spot.position.clone().multiplyScalar(2));
        return spot;
      }),
    );
    return group(onesie(green), trim(green, 0.05), ...belly, ...spots);
  },
  "dino-feet": () => boots(clay(DINO), clay("#3f9333"), () => [-1, 0, 1].map((k) => mesh(new ConeGeometry(0.07, 0.2, 18), clay("#fffbe6", { roughness: 0.35 }), [k * 0.16, 0.0, 0.42 - Math.abs(k) * 0.05], [PI / 2, 0, -k * 0.3]))),
  "dino-egg": () => {
    const shell = clay("#fff4d6", { roughness: 0.5 });
    const bowl = mesh(new SphereGeometry(1, 40, 20, 0, 2 * PI, PI * 0.46, PI * 0.54), shell);
    bowl.scale.set(0.27, 0.34, 0.27);
    const lid = mesh(new SphereGeometry(1, 40, 14, 0, 2 * PI, 0, PI * 0.36), shell, [0.02, 0.27, -0.03], [-0.25, 0, -0.22]);
    lid.scale.set(0.27, 0.34, 0.27);
    const cracks = Array.from({ length: 12 }, (_, i) => mesh(new ConeGeometry(0.075, 0.1, 4), shell, [sin((i / 12) * 2 * PI) * 0.25, 0.06, cos((i / 12) * 2 * PI) * 0.25]));
    const baby = group(ball([0.2, 0.2, 0.19], clay("#8b6cf0"), [0, 0.17, 0.02]), ...both((s) => eye(0.055, [s * 0.075, 0.22, 0.17])), ball([0.1, 0.07, 0.07], clay("#a78bfa"), [0, 0.13, 0.19]));
    const dots = [[0.4, -0.14], [-0.5, -0.1], [0, -0.2], [1.3, -0.12], [-1.4, -0.16]].map(([a, y]) => {
      const r = 0.27 * Math.sqrt(1 - (y / 0.34) ** 2);
      return ball([0.045, 0.045, 0.02], clay("#ff9f45"), [sin(a) * r, y, cos(a) * r], [0, a, 0]);
    });
    const egg = held(0.1, bowl, lid, ...cracks, baby, ...dots);
    egg.position.y += 0.3;
    egg.position.z += 0.06;
    return egg;
  },
} satisfies Partial<Record<DecorationId, () => Object3D>>;

function onFrontOfBoot(o: Object3D) {
  o.position.set(0, 0.16, 0.3);
  o.rotation.x = -0.5;
  return o;
}
