// The 3D shape of each decoration in src/core/pip/decorations.ts, built from simple solids: no files to download.
// To add one: give it an id there, and a function here that builds it in place on Pip's body (see parts.ts for the units).
// Hats must stay under y = 1.85 and everything within 1.6 of the middle, or the edge of the picture cuts them off.
import {
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  type Object3D,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import type { DecorationId } from "../core/pip/decorations";
import { ball, BODY, clay, front, girth, gold, group, mesh, onFront, sheet, slab, starShape, tube, type Vec } from "./parts";

/** Where Pip's holding hand is. */
const HAND: Vec = [-1.2, -0.28, 0.34];
const EYE = { x: 0.34, y: 0.42, z: 0.83 };
const { PI, sin, cos } = Math;

/** Points of a necklace: `n` places round the body, hanging lower at the front. */
function necklace(n: number, lift: number): Vec[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * PI;
    const y = -0.16 - 0.24 * ((1 + cos(a)) / 2) ** 2;
    const r = girth(y) + lift;
    return [sin(a) * r, y, cos(a) * r * BODY.z];
  });
}

const flower = (petal: string, size: number): Group =>
  group(
    ...[0, 1, 2, 3, 4].map((i) => ball([size * 0.55, size * 0.55, size * 0.3], clay(petal), [cos((i * 2 * PI) / 5) * size * 0.6, sin((i * 2 * PI) / 5) * size * 0.6, 0])),
    ball([size * 0.42, size * 0.42, size * 0.36], clay("#ffd23f"), [0, 0, size * 0.1]),
  );

/** A pair, mirrored left and right. */
const both = (make: (side: 1 | -1) => Object3D): Object3D[] => [make(-1), make(1)];

const BUILD: Record<DecorationId, () => Object3D> = {
  // ---------- hats ----------
  "party-hat": () => {
    const cone = mesh(new ConeGeometry(0.37, 0.78, 40), clay("#ff5a7a"), [0, 0.39, 0]);
    const dots = ["#ffd23f", "#5ad1ff", "#ffffff"].flatMap((c, ring) =>
      Array.from({ length: 7 - ring * 2 }, (_, i) => {
        const a = (i / (7 - ring * 2)) * 2 * PI + ring * 0.5;
        const y = 0.14 + ring * 0.2;
        const r = 0.37 * (1 - y / 0.78);
        return ball(0.05 - ring * 0.006, clay(c), [sin(a) * r, y, cos(a) * r]);
      }),
    );
    const hat = group(cone, ...dots, ball(0.11, clay("#ffd23f"), [0, 0.8, 0]), mesh(new TorusGeometry(0.36, 0.035, 12, 40), clay("#ffd23f"), [0, 0.02, 0], [PI / 2, 0, 0]));
    hat.position.set(0, 0.86, 0.02);
    hat.rotation.set(0, 0, -0.1);
    return hat;
  },
  "woolly-hat": () => {
    const dome = mesh(new SphereGeometry(0.52, 40, 20, 0, 2 * PI, 0, PI / 2), clay("#e4483d", { roughness: 0.95 }), [0, 0.06, 0]);
    dome.scale.y = 0.95;
    const stripe = mesh(new TorusGeometry(0.475, 0.05, 12, 44), clay("#fff3dc", { roughness: 0.95 }), [0, 0.27, 0], [PI / 2, 0, 0]);
    const rim = Array.from({ length: 26 }, (_, i) => {
      const a = (i / 26) * 2 * PI;
      return mesh(new CapsuleGeometry(0.062, 0.12, 4, 10), clay("#fff3dc", { roughness: 0.95 }), [sin(a) * 0.52, 0.05, cos(a) * 0.52]);
    });
    const hat = group(dome, stripe, ...rim, ball(0.16, clay("#fff3dc", { roughness: 1 }), [0, 0.64, 0]));
    hat.position.set(0, 0.76, 0);
    return hat;
  },
  "wizard-hat": () => {
    const purple = clay("#5b3fd1");
    const profile = [[0.52, 0], [0.5, 0.03], [0.34, 0.07], [0.29, 0.2], [0.22, 0.42], [0.13, 0.64], [0.05, 0.8], [0, 0.84]].map(([x, y]) => new Vector2(x, y));
    const cone = new LatheGeometry(profile, 44);
    // Bend the tip over to one side.
    const p = cone.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.42 * Math.max(0, p.getY(i) - 0.2) ** 2);
    cone.computeVertexNormals();
    const felt = purple.clone();
    felt.side = DoubleSide;
    const star = (at: Vec, size: number, turn: number) => {
      const s = slab(starShape(size), 0.015, gold(), 0.008);
      s.position.set(...at);
      s.rotation.set(-0.3, turn, 0.2);
      return s;
    };
    const hat = group(
      mesh(cone, felt),
      mesh(new TorusGeometry(0.325, 0.045, 12, 44), gold(), [0, 0.1, 0], [PI / 2, 0, 0]),
      star([0.02, 0.33, 0.27], 0.1, 0),
      star([-0.17, 0.21, 0.24], 0.055, -0.6),
      star([0.18, 0.5, 0.16], 0.055, 0.5),
      star([0.05, 0.33, -0.27], 0.1, PI),
    );
    hat.position.set(0, 0.87, 0);
    return hat;
  },
  crown: () => {
    const band = new CylinderGeometry(0.42, 0.37, 0.34, 60, 1, true);
    const p = band.getAttribute("position");
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.02 + 0.24 * Math.abs(((((i % 61) / 60) * 5 + 0.5) % 1) * 2 - 1));
    band.computeVertexNormals();
    const inside = gold().clone();
    inside.side = DoubleSide;
    const hat = group(mesh(band, inside), mesh(new TorusGeometry(0.375, 0.045, 12, 50), gold(), [0, -0.15, 0], [PI / 2, 0, 0]));
    const gems = ["#ff4d6d", "#38bdf8", "#a3e635", "#c084fc", "#ff4d6d"];
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) / 5) * 2 * PI; // the tips of the zigzag
      hat.add(ball(0.06, gold(), [sin(a) * 0.42, 0.29, cos(a) * 0.42]), ball(0.055, clay(gems[i], { roughness: 0.2 }), [sin(a) * 0.4, -0.02, cos(a) * 0.4]));
    }
    hat.position.set(0, 1.02, 0);
    hat.rotation.set(0.06, PI / 5, 0.08);
    return hat;
  },
  "pirate-hat": () => {
    const brim = new Shape();
    brim.moveTo(-0.66, 0.02);
    brim.quadraticCurveTo(-0.44, 0.3, -0.2, 0.46);
    brim.quadraticCurveTo(0, 0.58, 0.2, 0.46);
    brim.quadraticCurveTo(0.44, 0.3, 0.66, 0.02);
    brim.quadraticCurveTo(0, -0.16, -0.66, 0.02);
    const felt = clay("#2b2d42");
    const edge = tube([[-0.68, 0.02, 0.24], [-0.44, 0.27, 0.26], [-0.2, 0.46, 0.27], [0, 0.52, 0.27], [0.2, 0.46, 0.27], [0.44, 0.27, 0.26], [0.68, 0.02, 0.24]], 0.032, gold());
    const face = slab(brim, 0.04, felt);
    face.position.z = 0.22;
    const back = slab(brim, 0.04, felt);
    back.position.z = -0.22;
    const bone = (turn: number) => mesh(new CapsuleGeometry(0.022, 0.24, 4, 10), clay("#ffffff"), [0, 0.11, 0.26], [0, 0, turn]);
    const skull = group(
      ball([0.1, 0.095, 0.05], clay("#ffffff"), [0, 0.24, 0.265]),
      mesh(new BoxGeometry(0.1, 0.07, 0.05), clay("#ffffff"), [0, 0.165, 0.265]),
      ...both((s) => ball([0.028, 0.032, 0.02], felt, [s * 0.04, 0.235, 0.312])),
      bone(1.1),
      bone(-1.1),
    );
    const hat = group(ball([0.44, 0.36, 0.25], felt, [0, 0.12, 0]), face, back, edge, skull);
    hat.position.set(0, 0.93, 0.04);
    return hat;
  },
  "top-hat": () => {
    const silk = clay("#33334d", { roughness: 0.4 });
    const profile = [[0, 0.62], [0.33, 0.62], [0.355, 0.6], [0.31, 0.3], [0.32, 0.05], [0.36, 0.03], [0.52, 0.07], [0.55, 0.05], [0.52, 0.02], [0.34, -0.02], [0, -0.02]].map(([x, y]) => new Vector2(x, y));
    const body = mesh(new LatheGeometry(profile, 48), clay("#33334d", { roughness: 0.4, side: DoubleSide }));
    const band = mesh(new CylinderGeometry(0.325, 0.335, 0.13, 48, 1, true), clay("#ff5a7a"), [0, 0.13, 0]);
    const hat = group(body, band, ball([0.02, 0.02, 0.02], silk, [0, 0.3, 0]));
    const f = flower("#ffffff", 0.11);
    f.position.set(0.17, 0.15, 0.3);
    f.rotation.y = 0.5;
    hat.add(f);
    hat.position.set(0, 0.88, 0);
    hat.rotation.z = -0.12;
    return hat;
  },
  "unicorn-horn": () => {
    const colours = ["#ff9ecb", "#fff0a8", "#b9f0d5", "#a9d8ff", "#cdb8ff"];
    const n = 14;
    const rings = Array.from({ length: n }, (_, i) => {
      const r = 0.17 * (1 - i / (n + 0.5));
      return mesh(new TorusGeometry(r * 0.6, r * 0.4 + 0.012, 14, 32), clay(colours[i % colours.length], { roughness: 0.35 }), [0, 0.02 + i * 0.056, 0], [PI / 2 + 0.2, 0, 0]);
    });
    const horn = group(...rings, ball([0.03, 0.05, 0.03], clay("#ff9ecb", { roughness: 0.35 }), [0, 0.8, 0]));
    horn.position.set(0, 0.92, 0.22);
    horn.rotation.x = 0.16;
    const blooms = [["#ff7eb6", -0.3, 0.13], ["#ffffff", -0.15, 0.16], ["#c4a5ff", 0, 0.15], ["#ffffff", 0.15, 0.16], ["#ff7eb6", 0.3, 0.13]] as const;
    return group(horn, ...blooms.map(([c, x, size], i) => onFront(flower(c, size), x, 0.8 - Math.abs(i - 2) * 0.035, 0.03)));
  },
  "space-helmet": () => {
    const glass = mesh(new SphereGeometry(1.24, 48, 32, 0, 2 * PI, 0, 2.05), clay("#e6f6ff", { transparent: true, opacity: 0.17, roughness: 0.05, depthWrite: false, side: DoubleSide }), [0, 0.2, 0]);
    glass.castShadow = false;
    glass.receiveShadow = false;
    // The gleam on the glass.
    const gleam = tube([[-0.86, 0.72, 0.74], [-0.72, 0.96, 0.66], [-0.5, 1.15, 0.6]], 0.035, clay("#ffffff", { transparent: true, opacity: 0.85, emissive: "#ffffff", emissiveIntensity: 0.6 }));
    const spot = ball(0.045, clay("#ffffff", { transparent: true, opacity: 0.85, emissive: "#ffffff", emissiveIntensity: 0.6 }), [-0.94, 0.52, 0.76]);
    for (const m of [gleam, spot]) m.castShadow = false;
    const collar = mesh(new TorusGeometry(1.08, 0.1, 18, 64), clay("#f4f6fb"), [0, -0.38, 0], [PI / 2, 0, 0]);
    const trim = mesh(new TorusGeometry(1.1, 0.04, 12, 64), clay("#ff7a2f"), [0, -0.27, 0], [PI / 2, 0, 0]);
    collar.castShadow = false; // it would leave Pip's tummy in the dark
    trim.castShadow = false;
    const pods = both((s) =>
      group(
        mesh(new CylinderGeometry(0.17, 0.2, 0.14, 28), clay("#f4f6fb"), [s * 1.24, 0.2, 0], [0, 0, PI / 2]),
        ball([0.05, 0.1, 0.1], clay("#ff7a2f"), [s * 1.31, 0.2, 0]),
      ),
    );
    return group(collar, trim, ...pods, glass, gleam, spot);
  },

  // ---------- face ----------
  "round-glasses": () => {
    const frame = clay("#3b2f7a", { roughness: 0.35 });
    return group(
      ...both((s) => mesh(new TorusGeometry(0.265, 0.035, 14, 44), frame, [s * EYE.x, EYE.y, EYE.z], [0, s * 0.12, 0])),
      tube([[-0.09, 0.47, 0.86], [0, 0.5, 0.88], [0.09, 0.47, 0.86]], 0.03, frame),
      ...both((s) => tube([[s * 0.59, 0.46, 0.8], [s * 0.76, 0.47, 0.45], [s * 0.89, 0.44, 0.02]], 0.028, frame)),
    );
  },
  "star-glasses": () => {
    const frame = clay("#ff4f9a", { roughness: 0.35 });
    const rim = (s: 1 | -1) => {
      const shape = starShape(0.38, 0.235);
      shape.holes.push(new Path(starShape(0.28, 0.17).getPoints()));
      const m = slab(shape, 0.04, frame, 0.015);
      m.position.set(s * 0.355, EYE.y, 0.86);
      m.rotation.y = s * 0.14;
      return m;
    };
    return group(
      ...both(rim),
      mesh(new CapsuleGeometry(0.028, 0.08, 4, 10), frame, [0, 0.44, 0.88], [0, 0, PI / 2]),
      ...both((s) => tube([[s * 0.6, 0.47, 0.8], [s * 0.76, 0.47, 0.45], [s * 0.89, 0.44, 0.02]], 0.028, frame)),
    );
  },
  "hero-mask": () => {
    const mask = sheet((u, v) => {
      const x = (u * 2 - 1) * 0.79;
      const side = Math.abs(x) / 0.79;
      const half = 0.3 - 0.1 * side ** 2 - 0.09 * Math.exp(-((x / 0.12) ** 2)); // pinched over the nose
      const y = EYE.y + 0.12 * side ** 3 + (0.5 - v) * 2 * half * (1 - 0.55 * side ** 8);
      const k = 1.025;
      return [x * k, y * k, front(x, y) * k];
    }, clay("#e11d48", { roughness: 0.5 }), 48, 14);
    const knot = group(
      ball([0.1, 0.09, 0.07], clay("#e11d48"), [0, 0.42, -0.86]),
      ...both((s) => ball([0.07, 0.22, 0.03], clay("#e11d48"), [s * 0.1, 0.22, -0.92], [0.1, 0, s * 0.35])),
      ...both((s) => tube([[s * 0.8, 0.5, 0.2], [s * 0.86, 0.46, -0.1], [s * 0.6, 0.43, -0.62], [0, 0.42, -0.84]], 0.04, clay("#e11d48"))),
    );
    return group(mask, knot);
  },
  "red-nose": () => onFront(ball(0.15, clay("#f43030", { roughness: 0.25 })), 0, 0.2, 0.08),

  // ---------- neck ----------
  "bow-tie": () => {
    const red = clay("#f43f5e");
    const loop = (s: 1 | -1) => {
      const w = new Shape();
      w.moveTo(0, 0.05);
      w.bezierCurveTo(s * 0.12, 0.17, s * 0.27, 0.22, s * 0.31, 0.17);
      w.quadraticCurveTo(s * 0.35, 0, s * 0.31, -0.17);
      w.bezierCurveTo(s * 0.27, -0.22, s * 0.12, -0.17, 0, -0.05);
      const wing = slab(w, 0.07, red, 0.03);
      wing.rotation.y = s * 0.25;
      const spots = [[0.13, 0.03], [0.22, -0.08], [0.23, 0.08]].map(([x, y]) => ball([0.028, 0.028, 0.012], clay("#ffffff"), [s * x, y, 0.066]));
      wing.add(...spots);
      return wing;
    };
    const bow = group(...both(loop), ball([0.075, 0.085, 0.075], clay("#be123c"), [0, 0, 0.03]));
    return onFront(bow, 0, -0.36, 0.06);
  },
  scarf: () => {
    const wool = [clay("#ffb020", { roughness: 0.95 }), clay("#2f6fed", { roughness: 0.95 })];
    const y = -0.3;
    const r = girth(y) + 0.03;
    const n = 20;
    const loop = Array.from({ length: n }, (_, i) => {
      const part = mesh(new TorusGeometry(r, 0.115, 14, 8, (2 * PI) / n + 0.01), wool[i % 2], [0, y, 0], [PI / 2, 0, (i / n) * 2 * PI]);
      part.scale.y = BODY.z;
      return part;
    });
    const tail = (x: number, turn: number, length: number) => {
      const t = group(...Array.from({ length }, (_, i) => mesh(new BoxGeometry(0.2, 0.105, 0.07), wool[i % 2], [0, -i * 0.1, 0.04 - i * i * 0.006])));
      t.position.set(x, y - 0.08, front(x, y) + 0.07);
      t.rotation.set(0.16, 0.35, turn);
      return t;
    };
    return group(...loop, ball([0.15, 0.14, 0.1], wool[1], [0.34, y, front(0.34, y) + 0.09]), tail(0.28, -0.14, 5), tail(0.46, 0.22, 4));
  },
  medal: () => {
    const ribbon = both((s) =>
      sheet((u, v) => {
        const x = s * (0.03 + v * 0.62) + (u - 0.5) * 0.2;
        const y = -0.44 + v * 0.42;
        return [x * 1.02, y * 1.02, front(x, y) * 1.02];
      }, clay(s < 0 ? "#2f6fed" : "#e4483d"), 6, 16),
    );
    const star = slab(starShape(0.11), 0.02, clay("#fff3c4", { emissive: "#7a4a00", emissiveIntensity: 0.15 }), 0.01);
    star.position.z = 0.05;
    const disc = group(mesh(new CylinderGeometry(0.2, 0.2, 0.06, 40), gold(), [0, 0, 0], [PI / 2, 0, 0]), mesh(new TorusGeometry(0.19, 0.03, 12, 40), gold(), [0, 0, 0.03]), star);
    disc.position.set(0, -0.52, 0.93); // hangs straight down, not flat against the tummy
    disc.rotation.x = -0.05;
    return group(...ribbon, disc);
  },
  "marble-necklace": () => {
    const glass = ["#ff4d6d", "#38bdf8", "#ffd23f", "#34d399", "#a78bfa", "#fb923c"];
    return group(...necklace(26, 0.05).map((at, i) => ball(0.105, clay(glass[i % glass.length], { roughness: 0.12 }), at)));
  },
  "flower-garland": () => {
    const petals = ["#ff7eb6", "#ffffff", "#ff9f45", "#c4a5ff"];
    return group(
      ...necklace(20, 0.04).map((at, i) => {
        const f = flower(petals[i % petals.length], 0.16);
        f.position.set(...at);
        f.lookAt(at[0] * 3, at[1] * 1.6, at[2] * 3);
        f.rotateZ(i);
        return f;
      }),
      tube(necklace(20, 0.01), 0.05, clay("#3f9d4b"), true),
    );
  },

  // ---------- back ----------
  cape: () => {
    const cloth = sheet((u, v) => {
      const a = PI + (u * 2 - 1) * (1.5 - 0.1 * v);
      const y = 0.12 - 0.98 * v;
      const r = Math.max(girth(y * 0.8) + 0.04, 0.99 + 0.05 * v) + 0.32 * v ** 1.6 + sin(u * 26) * 0.045 * v;
      return [sin(a) * r, y, cos(a) * r * 0.95];
    }, clay("#e11d48"), 90, 20);
    const star = slab(starShape(0.3), 0.03, gold(), 0.015);
    star.position.set(0, -0.32, -1.14);
    star.rotation.set(0.32, PI, 0);
    const collar = tube(
      Array.from({ length: 13 }, (_, i) => {
        const a = PI + (i / 6 - 1) * 1.55;
        return [sin(a) * 1.03, 0.13 + 0.04 * cos(a - PI), cos(a) * 1.0] as Vec;
      }),
      0.065,
      gold(),
    );
    return group(cloth, star, collar);
  },
  "butterfly-wings": () => {
    const lobe = (points: [number, number][], colour: string, z: number) => {
      const s = new Shape();
      s.moveTo(0, 0);
      s.splineThru([...points.map(([x, y]) => new Vector2(x, y)), new Vector2(0, 0)]);
      const m = slab(s, 0.02, clay(colour), 0.02);
      m.position.z = z;
      return m;
    };
    const wings = both((side) => {
      const wing = group(
        lobe([[0.25, 0.55], [0.62, 0.86], [0.96, 0.72], [0.92, 0.32], [0.5, 0.02]], "#7c4dff", 0),
        lobe([[0.3, 0.46], [0.6, 0.7], [0.84, 0.6], [0.8, 0.34], [0.45, 0.1]], "#ff8ad4", 0.03),
        lobe([[0.45, 0.0], [0.82, -0.14], [0.82, -0.5], [0.5, -0.62], [0.2, -0.35]], "#7c4dff", 0),
        lobe([[0.44, -0.08], [0.7, -0.2], [0.7, -0.42], [0.48, -0.5], [0.25, -0.3]], "#5ad1ff", 0.03),
        ball([0.09, 0.09, 0.05], clay("#fff3a6"), [0.68, 0.53, 0.05]),
        ball([0.06, 0.06, 0.05], clay("#fff3a6"), [0.56, -0.3, 0.05]),
      );
      wing.name = side < 0 ? "wing-left" : "wing-right"; // flapped in body.ts
      wing.scale.x = side;
      wing.position.set(side * 0.6, 0.02, -0.72);
      return wing;
    });
    return group(...wings);
  },
  "dino-spikes": () => {
    const plate = clay("#ff8a3d");
    const spikes = Array.from({ length: 6 }, (_, i) => {
      const a = 0.12 + i * 0.42; // from the top of the head, down the back
      const size = [0.26, 0.3, 0.32, 0.28, 0.23, 0.17][i];
      const s = mesh(new ConeGeometry(size * 0.72, size * 1.5, 20), plate, [0, cos(a) * (BODY.y + size * 0.55), -sin(a) * (BODY.z + size * 0.55)], [-a, 0, 0]);
      s.scale.x = 0.5;
      return s;
    });
    const path: Vec[] = [[0.25, -0.62, -0.55], [0.75, -0.82, -0.62], [1.15, -0.8, -0.45], [1.42, -0.55, -0.3], [1.5, -0.3, -0.25]];
    const tail = Array.from({ length: 60 }, (_, i) => {
      const t = (i / 59) * 4;
      const k = Math.min(3, Math.floor(t));
      const at = path[k].map((p, axis) => p + (path[k + 1][axis] - p) * (t - k)) as Vec;
      return ball(0.27 * (1 - i / 68), clay("#ff8a3d"), at);
    });
    return group(...spikes, ...tail);
  },
  "rocket-pack": () => {
    const tanks = both((s) => {
      const flame = group(ball([0.13, 0.3, 0.13], clay("#ff7a2f", { emissive: "#ff5a00", emissiveIntensity: 0.6 }), [0, -0.62, 0]), ball([0.07, 0.19, 0.07], clay("#ffe66b", { emissive: "#ffd000", emissiveIntensity: 0.7 }), [0, -0.56, 0.08]));
      flame.name = s < 0 ? "flame-left" : "flame-right"; // flickers in body.ts
      const tank = group(
        mesh(new CylinderGeometry(0.23, 0.23, 0.72, 32), clay("#f4f6fb"), [0, 0, 0]),
        mesh(new SphereGeometry(0.23, 32, 16, 0, 2 * PI, 0, PI / 2), clay("#e4483d"), [0, 0.36, 0]),
        mesh(new CylinderGeometry(0.236, 0.236, 0.1, 32), clay("#2f6fed"), [0, 0.12, 0]),
        mesh(new CylinderGeometry(0.13, 0.2, 0.14, 24), clay("#64748b"), [0, -0.43, 0]),
        flame,
      );
      tank.position.set(s * 1.08, 0.2, -0.42);
      return tank;
    });
    return group(...tanks, mesh(new BoxGeometry(1.7, 0.3, 0.2), clay("#64748b"), [0, 0.1, -0.84]));
  },

  // ---------- hand ----------
  balloon: () => {
    const [x, y, z] = HAND;
    const red = clay("#ff4757", { roughness: 0.2 });
    const b = group(
      tube([[x, y, z], [x - 0.05, y + 0.45, z - 0.05], [x - 0.06, y + 0.95, z - 0.1]], 0.012, clay("#6b7280")),
      ball([0.31, 0.37, 0.31], red, [x - 0.06, y + 1.36, z - 0.1]),
      mesh(new ConeGeometry(0.05, 0.07, 16), red, [x - 0.06, y + 0.98, z - 0.1]),
      ball([0.05, 0.09, 0.03], clay("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.4 }), [x - 0.17, y + 1.5, z + 0.15], [0, -0.4, -0.5]),
    );
    return b;
  },
  "magic-wand": () => {
    const star = slab(starShape(0.24), 0.07, gold(), 0.03);
    star.position.y = 0.72;
    const wand = group(
      mesh(new CylinderGeometry(0.032, 0.036, 0.8, 16), clay("#7c4dff"), [0, 0.22, 0]),
      star,
      ...[[-0.2, 1.02, 0.05], [0.24, 1.02, 0], [0.33, 0.62, 0.05]].map(([x, y, s], i) => {
        const sparkle = slab(starShape(0.055 + s * 0.3, 0.02, 4), 0.01, clay("#fff3a6", { emissive: "#ffd000", emissiveIntensity: 0.5 }), 0.005);
        sparkle.position.set(x, y, 0);
        sparkle.rotation.z = i;
        return sparkle;
      }),
    );
    wand.position.set(...HAND);
    wand.rotation.z = 0.2;
    return wand;
  },
  football: () => {
    const r = 0.33;
    const f = group(ball(r, clay("#ffffff", { roughness: 0.4 })));
    const corners = new IcosahedronGeometry(1).getAttribute("position");
    const seen = new Set<string>();
    for (let i = 0; i < corners.count; i++) {
      const v = new Vector3().fromBufferAttribute(corners, i).normalize();
      const key = v.toArray().map((n) => n.toFixed(2)).join();
      if (seen.has(key)) continue;
      seen.add(key);
      const patch = mesh(new CircleGeometry(0.115, 5), clay("#22223b", { side: DoubleSide }));
      patch.position.copy(v).multiplyScalar(r * 0.965);
      patch.lookAt(v.clone().multiplyScalar(2));
      patch.castShadow = false;
      // Flat patches would sink into the ball, so they sit on small domes.
      const dome = ball([0.115, 0.115, 0.03], clay("#22223b"));
      dome.position.copy(v).multiplyScalar(r * 0.95);
      dome.quaternion.copy(patch.quaternion);
      f.add(dome);
    }
    f.position.set(HAND[0] - 0.04, HAND[1] + 0.26, HAND[2] + 0.08);
    f.rotation.set(0.35, 0.25, 0);
    return f;
  },
  "ice-lolly": () => {
    const layer = (colour: string, y: number, top: boolean) =>
      top
        ? mesh(new SphereGeometry(0.19, 32, 16, 0, 2 * PI, 0, PI / 2), clay(colour, { roughness: 0.25 }), [0, y, 0])
        : mesh(new CylinderGeometry(0.19, 0.19, 0.2, 32), clay(colour, { roughness: 0.25 }), [0, y, 0]);
    const lolly = group(
      mesh(new CapsuleGeometry(0.036, 0.36, 4, 12), clay("#e9c391"), [0, 0.08, 0]),
      layer("#ff5a7a", 0.36, false),
      layer("#ffb020", 0.56, false),
      layer("#ffe066", 0.76, false),
      layer("#ffe066", 0.86, true),
    );
    lolly.scale.z = 0.62;
    const held = group(lolly);
    held.position.set(...HAND);
    held.rotation.z = 0.14;
    return held;
  },
};

export const buildDecoration = (id: DecorationId): Object3D => BUILD[id]();
