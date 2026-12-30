// Pip in 3D: the same character as the flat drawing in src/ui/FlatPip.tsx, with moods, a colour and decorations.
import { CapsuleGeometry, CircleGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D, Vector3 } from "three";
import { type BodyId, colourOf, type DecorationId, type Look, type OutfitId, playing, SLOTS } from "../core/pip/decorations";
import type { MoveId } from "../core/pip/moves";
import type { Mood } from "../core/stages/types";
import { buildSpecies, type Species } from "./bodies";
import { STEPS } from "./dances";
import { buildDecoration } from "./decorations";
import { buildHands, OFFERS } from "./greetings";
import { FIT } from "./outfits";
import { ball, BODY, clay, front, group, HAND, mesh, onFront, tube, type Vec } from "./parts";
import { alarmClock, SNOOZE, zed } from "./sleepy";
import { type Reach, REST, STILL_AT, type Strike, STRIKES } from "./poses";

export interface Pose {
  mood: Mood;
  /** For the "wow" mood, instead of the costume's own way to celebrate. */
  move?: MoveId;
  /** Seconds since the child joined in with a greeting, if they have. */
  met?: number;
  talking: boolean;
  /** Seconds since Pip appeared. */
  t: number;
  /** Seconds since the mood last changed. */
  since: number;
  /** Which way Pip faces: 0 = towards the child, in radians. */
  turn: number;
  /** 0–1: how far through a hop after a decoration is put on. 1 = standing still. */
  hop: number;
}

const INK = "#1f2937";
const { PI, sin, abs, max, min } = Math;
const ARM = 0.35; // from shoulder to paw
const MOVES = { ...STEPS, ...OFFERS };

export interface Pip {
  root: Group;
  dress(look: Look): void;
  pose(p: Pose): void;
}

export function buildPip(): Pip {
  // Pip's own colours are changed by dress(), so they aren't shared with anything else.
  const skin = new MeshStandardMaterial({ roughness: 0.7 });
  const pale = new MeshStandardMaterial({ roughness: 0.75 });
  const paws = new MeshStandardMaterial({ roughness: 0.7 });
  const root = group();
  const body = group();
  const shadow = floorShadow();
  root.add(body, shadow);

  const tummy = ball([0.58, 0.46, 0.5], pale, [0, -0.46, 0.37]);
  body.add(ball(BODY.toArray() as Vec, skin), tummy);

  const eyes = [-1, 1].map((s) => {
    const pupil = group(ball([0.108, 0.115, 0.05], clay(INK, { roughness: 0.25 })), ball([0.038, 0.038, 0.02], clay("#ffffff", { emissive: "#ffffff" }), [0.035, 0.05, 0.045]));
    pupil.traverse((o) => (o.castShadow = false));
    const eye = group(ball([0.225, 0.235, 0.13], clay("#ffffff", { roughness: 0.3 })), pupil);
    const lid = group(ball([0.23, 0.24, 0.134], skin), tube([[-0.15, 0.0, 0.106], [-0.08, -0.055, 0.128], [0, -0.075, 0.134], [0.08, -0.055, 0.128], [0.15, 0.0, 0.106]], 0.03, clay(INK)));
    eye.add(lid);
    eye.position.set(s * 0.34, 0.42, 0.7);
    eye.rotation.set(-0.12, s * 0.16, 0);
    body.add(eye);
    return { eye, pupil, lid };
  });

  for (const s of [-1, 1]) body.add(onFront(ball([0.12, 0.1, 0.02], clay("#ff9aa8")), s * 0.6, 0.12, 0));

  const line = (points: [number, number][]) => tube(points.map(([x, y]) => [x, y, front(x, y) + 0.012]), 0.034, clay(INK));
  const smile = line([[-0.29, 0.07], [-0.2, -0.03], [-0.08, -0.085], [0.08, -0.085], [0.2, -0.03], [0.29, 0.07]]);
  const mouths = {
    smile,
    hmm: line([[-0.2, -0.06], [-0.07, -0.02], [0.07, -0.02], [0.2, -0.05]]),
    wobble: line([[-0.26, -0.06], [-0.13, 0.02], [0, -0.05], [0.13, -0.11], [0.26, -0.04]]),
    open: onFront(group(ball([0.2, 0.2, 0.05], clay("#7f1d1d")), ball([0.12, 0.09, 0.04], clay("#ff7d8f"), [0, -0.09, 0.025])), 0, -0.03, 0),
  };
  body.add(...Object.values(mouths));

  const arms = [-1, 1].map((s) => {
    const upper = mesh(new CapsuleGeometry(0.12, 0.26, 8, 20), skin, [0, -0.18, 0]);
    const paw = ball(0.14, paws, [0, -0.35, 0]);
    const arm = group(upper, paw);
    arm.position.set(s * 0.88, -0.36, 0.16);
    body.add(arm);
    return { arm, upper, paw };
  });
  const feet = group(...[-1, 1].map((s) => ball([0.27, 0.15, 0.34], paws, [s * 0.4, -0.93, 0.2])));
  root.add(feet);

  const sparkles = group(...[[-1.25, 1.05, 0.13], [1.3, 0.75, 0.1], [1.12, 1.25, 0.08]].map(([x, y, r]) => ball([r * 0.4, r, r * 0.4], clay("#ffc83d", { emissive: "#ff9d00", emissiveIntensity: 0.5 }), [x, y, 0.2])));
  sparkles.add(...sparkles.children.map((c) => {
    const across = c.clone();
    across.rotation.z = PI / 2;
    return across;
  }));
  root.add(sparkles);
  const clock = alarmClock();
  const zeds = [0, 1, 2].map(zed);
  root.add(clock, ...zeds);

  const bodies = new Map<BodyId, Species>();
  let species: Species;
  const wardrobe = new Map<DecorationId, Object3D>();
  const wearing = group(); // with what the body adds: ears, tail and so on
  const shoes = group(); // stay on the ground while the body breathes
  body.add(wearing);
  root.add(shoes);
  // What Pip holds moves with the paw: `grip` is where it is held, and `held` puts that place back in the middle.
  const grip = group(group());
  const [held] = grip.children;
  held.position.set(-HAND[0], -HAND[1], -HAND[2]);
  body.add(grip);
  const hands = ([-1, 1] as const).map(buildHands);
  body.add(...hands.map((h) => h.root));
  let as: OutfitId | undefined;
  let holding = false;
  let armsOut = false;

  return {
    root,
    dress(look) {
      const c = colourOf(look.colour);
      skin.color.set(c.body);
      pale.color.set(c.light);
      paws.color.set(c.dark);
      wearing.clear();
      shoes.clear();
      held.clear();
      as = playing(look);
      species = bodies.get(look.body) ?? buildSpecies(look.body, { skin, pale, dark: paws });
      bodies.set(look.body, species);
      const worn = SLOTS.flatMap((slot) => look.worn[slot] ?? []);
      const fits = worn.map((id) => FIT[id] ?? {});
      const hood = fits.some((f) => f.hood);
      const hidden = new Set<Object3D>(hood ? species.hair : []);
      for (const slot of SLOTS) {
        const id = look.worn[slot];
        if (id && !FIT[id]?.beside) for (const part of species.under?.[slot] ?? []) hidden.add(part);
      }
      if (species.twin && worn.includes(species.twin.of)) for (const part of species.twin.parts) hidden.add(part);
      for (const part of [...(species.ears ?? []), ...(species.parts ?? []), ...Object.values(species.under ?? {}).flat()]) if (!hidden.has(part)) wearing.add(part);
      for (const part of species.tall ?? []) part.scale.y = look.worn.hat === "space-helmet" ? 0.55 : 1;
      tummy.visible = !species.plainTummy && !look.worn.suit;
      feet.visible = !look.worn.feet;
      const sleeves = fits.find((f) => f.sleeves)?.sleeves;
      for (const { upper, paw } of arms) {
        upper.material = sleeves ?? (species.darkArms ? paws : skin);
        upper.scale.set(sleeves ? 1.15 : 1, 1, sleeves ? 1.15 : 1);
        paw.material = fits.find((f) => f.gloves)?.gloves ?? paws;
      }
      armsOut = fits.some((f) => f.armsOut);
      for (const id of worn) {
        let d = wardrobe.get(id);
        if (!d) wardrobe.set(id, (d = buildDecoration(id)));
        (id === look.worn.feet ? shoes : id === look.worn.hand ? held : wearing).add(d);
      }
      holding = !!look.worn.hand;
    },
    pose({ mood, move, met, talking, t, since, turn, hop }) {
      const celebrate = mood === "wow" ? (move ? MOVES[move] : as && STRIKES[as]) : undefined;
      const strike: Strike | undefined = celebrate?.(since === Infinity ? STILL_AT : since, met);
      const into = strike ? min(1, since / 0.35) : 0; // eases into the pose
      const sleepy = mood === "sleepy";
      const asleep = sleepy && !talking && since > 1; // Pip wakes up to talk
      const sat = sleepy ? min(1, since / 0.6) : 0;
      const breath = sin(t * (asleep ? 1.3 : 2.4)) * (asleep ? 2 : 1);
      const cheer = strike ? (strike.up ?? 0) * into : mood === "wow" && since < 1.3 ? abs(sin((since / 1.3) * 2 * PI)) * 0.24 * (1 - since / 2.6) : 0;
      const up = cheer + sin(hop * PI) * 0.2;
      root.rotation.y = turn;
      root.position.set((strike?.side ?? 0) * into, up, 0);
      shadow.position.y = -1.07 - up;
      body.position.y = breath * 0.018 - sat * 0.09 - (strike?.squat ?? 0) * into;
      body.scale.set(1 - breath * 0.006, 1 + breath * 0.01, 1 - breath * 0.006);
      body.rotation.set((strike?.bow ?? 0) * into + sat * 0.07, (strike?.turn ?? 0) * into, sleepy ? sat * -0.09 : mood === "thinking" ? 0.07 : (strike?.lean ?? 0) * into);
      feet.rotation.y = shoes.rotation.y = (strike?.heels ?? 0) * into;
      for (const pair of [feet, ...shoes.children]) {
        pair.children.forEach((foot, i) => {
          foot.userData.y ??= foot.position.y;
          foot.userData.z ??= foot.position.z;
          foot.position.z = foot.userData.z + sat * 0.22; // sitting, with the feet out in front
          foot.position.y = foot.userData.y + (strike?.feet?.[i] ?? 0) * into;
        });
      }
      species.ears?.forEach((ear, i) => (ear.rotation.z = (i ? -1 : 1) * ((species.tilt ?? 0.35) + sin(t * 2.4 - 0.7) * 0.03 + (mood === "oops" ? 0.4 : sat * 0.25) - up * 0.5)));

      const blink = t % 3.7 > 3.58 ? 0.12 : sleepy ? 0.8 : 1;
      for (const { eye, pupil, lid } of eyes) {
        eye.scale.y = asleep ? 1 : blink;
        for (const part of eye.children) part.visible = (part === lid) === asleep;
        if (mood === "thinking") pupil.position.set(0.06, 0.09, 0.095);
        else pupil.position.set(0.01, 0, 0.11);
      }

      mouths.open.visible = mood === "wow" || talking;
      mouths.open.scale.y = talking ? 0.35 + 0.65 * abs(sin(t * 8) * sin(t * 3.1 + 1)) : 1;
      mouths.smile.visible = !mouths.open.visible && (mood === "happy" || mood === "wave" || sleepy);
      mouths.hmm.visible = !mouths.open.visible && mood === "thinking";
      mouths.wobble.visible = !mouths.open.visible && mood === "oops";

      for (const tooth of species.teeth ?? []) tooth.visible = mouths.smile.visible;

      const [right, left] = arms.map((a) => a.arm);
      right.scale.y = left.scale.y = 1;
      right.position.set(-0.88, mood === "wow" && !holding ? -0.12 : -0.36, 0.16);
      right.rotation.set(-0.35, 0, holding ? -1.15 : armsOut ? -1.05 : -0.45 - (mood === "wow" ? 1.7 : 0));
      const waving = mood === "wave" || (sleepy && !asleep);
      const raised = waving || mood === "wow";
      left.position.set(0.88, raised ? -0.12 : -0.36, 0.16);
      left.rotation.set(-0.35, 0, waving ? 2.3 + sin(t * (sleepy ? 4 : 7)) * 0.3 : mood === "wow" ? 2.15 : armsOut ? 1.05 : 0.45);
      grip.position.set(...HAND);
      grip.rotation.z = (strike?.tip ?? 0) * into;
      const at = [strike?.held && reach(right, REST.held, strike.held, into), strike?.free && reach(left, REST.free, strike.free, into)];
      if (at[0]) grip.position.copy(at[0]);
      grip.visible = !strike?.empty;
      hands.forEach((hand, i) => {
        const offered = strike?.hands?.[i];
        hand.show(offered?.shape, arms[i].paw.material);
        arms[i].paw.visible = !offered;
        if (!offered) return;
        hand.root.position.copy(at[i]!).z += 0.13; // in front of the end of the arm
        hand.root.rotation.set(0, offered.turn ?? 0, offered.tilt ?? 0);
        hand.root.scale.setScalar(0.5 + 0.9 * into);
      });

      if (asleep) reach(left, REST.free, SNOOZE, 1);

      clock.visible = sleepy;
      clock.rotation.z = since < 1.4 ? sin(since * 55) * 0.09 : 0; // it rings
      zeds.forEach((z, i) => {
        z.visible = asleep;
        const k = (t * 0.28 + 0.2 + i / 3) % 1;
        z.position.set(0.82 + 0.6 * k, 0.86 + 0.82 * k, 0.75);
        z.rotation.z = -0.12 + sin(t * 1.5 + i * 2) * 0.12;
        z.scale.setScalar((0.5 + 0.7 * k) * min(1, k * 6, (1 - k) * 6));
      });

      sparkles.visible = mood === "wow";
      sparkles.scale.setScalar(1 + sin(t * 5) * 0.06);

      const beat = strike?.flap ? sin(since === Infinity ? 0 : since * 3 * strike.flap) * 0.35 : sin(t * 3) * 0.22;
      let flames = 0;
      for (const worn of [wearing, shoes]) worn.traverse((o) => {
        if (o.name === "wing-left") o.rotation.y = 0.35 + beat;
        else if (o.name === "wing-right") o.rotation.y = -0.35 - beat;
        else if (o.name === "wheel") o.rotation.z = -t * (strike ? 9 : 2.5);
        else if (o.name.startsWith("flame")) o.scale.y = max(0.7, 1 + sin(t * 23 + 2 * flames++) * 0.14); // each in its own time
      });
    },
  };
}

const DOWN = new Vector3(0, -1, 0);
/** Move an arm part of the way, `k` from 0 to 1, from one reach to another. Gives the place of the paw. */
function reach(arm: Object3D, from: Reach, to: Reach, k: number): Vector3 {
  const between = (end: keyof Reach) => new Vector3(...from[end]).lerp(new Vector3(...to[end]), k);
  const [shoulder, paw] = [between("from"), between("to")];
  const along = paw.clone().sub(shoulder);
  arm.position.copy(shoulder);
  arm.scale.y = along.length() / ARM;
  arm.quaternion.setFromUnitVectors(DOWN, along.normalize());
  return paw;
}

/** The soft dark patch under Pip's feet. */
function floorShadow(): Mesh {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(60, 40, 10, 0.34)");
  fade.addColorStop(0.55, "rgba(60, 40, 10, 0.16)");
  fade.addColorStop(1, "rgba(60, 40, 10, 0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  const m = new Mesh(new CircleGeometry(1.15, 40), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -PI / 2;
  m.scale.y = 0.75;
  m.renderOrder = -1;
  return m;
}
