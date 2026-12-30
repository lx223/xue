// What goes with a sleepy Pip, for when today's learning time is up: an alarm clock beside Pip, and Zs.
import { CapsuleGeometry, CylinderGeometry, type Group } from "three";
import { ball, both, clay, gold, group, mesh } from "./parts";
import type { Reach } from "./poses";

/** The free paw on the tummy while asleep. */
export const SNOOZE: Reach = { from: [0.86, -0.32, 0.4], to: [0.5, -0.5, 0.86] };

const { PI } = Math;

/** A round clock with two bells, at 12 o'clock. It stands in front of Pip's free side, clear of what is held. */
export function alarmClock(): Group {
  const red = clay("#ef4444", { roughness: 0.4 });
  const ink = clay("#1f2937");
  const flat = (r: number, depth: number, z: number, m = red) => mesh(new CylinderGeometry(r, r, depth, 40), m, [0, 0, z], [PI / 2, 0, 0]);
  const hand = (length: number, turn: number) => {
    const h = group(mesh(new CapsuleGeometry(0.014, length, 4, 10), ink, [0, length / 2, 0]));
    h.rotation.z = turn;
    h.position.z = 0.085;
    return h;
  };
  const clock = group(
    flat(0.25, 0.13, 0),
    flat(0.2, 0.02, 0.066, clay("#ffffff")),
    ...[0, 1, 2, 3].map((i) => ball([0.018, 0.018, 0.01], ink, [Math.sin((i * PI) / 2) * 0.165, Math.cos((i * PI) / 2) * 0.165, 0.078])),
    hand(0.13, 0),
    hand(0.08, 0.06),
    ball([0.024, 0.024, 0.014], ink, [0, 0, 0.09]),
    ...both((s) => ball([0.1, 0.075, 0.09], gold(), [s * 0.15, 0.25, 0], [0, 0, -s * 0.55])),
    ...both((s) => mesh(new CapsuleGeometry(0.026, 0.08, 4, 10), ink, [s * 0.15, -0.24, 0], [0, 0, s * 0.5])),
    ball(0.035, ink, [0, 0.3, 0]),
  );
  clock.position.set(1.02, -0.76, 0.78);
  clock.rotation.y = -0.25;
  return clock;
}

/** One Z of a snore. */
export function zed(): Group {
  const blue = clay("#6366f1", { roughness: 0.4 });
  const bar = (length: number, y: number, turn: number) => mesh(new CapsuleGeometry(0.035, length, 6, 12), blue, [0, y, 0], [0, 0, turn]);
  return group(bar(0.18, 0.12, PI / 2), bar(0.3, 0, -0.645), bar(0.18, -0.12, PI / 2));
}
