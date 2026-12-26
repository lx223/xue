// The Moon's phases, from where the Moon is on its way round the Earth. No drawing here: see moon-scene.ts.

export const PHASES = [
  "new moon",
  "waxing crescent",
  "first quarter",
  "waxing gibbous",
  "full moon",
  "waning gibbous",
  "last quarter",
  "waning crescent",
] as const;
export type Phase = (typeof PHASES)[number];

/** Any angle as 0 up to 360. */
export const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;

/** The shortest way round from one angle to another, −180 to 180. */
export const between = (from: number, to: number) => wrap(to - from + 180) - 180;

/** `angle` is how far the Moon has gone since new moon, in degrees: 90 is first quarter and 180 is full. */
export function phaseAt(angle: number): Phase {
  const a = wrap(angle);
  // The four exact moments get a band each, wide enough to land on by hand.
  const exact = [0, 90, 180, 270].find((x) => Math.abs(between(a, x)) <= 18);
  if (exact !== undefined) return PHASES[exact / 45];
  return PHASES[Math.floor(a / 90) * 2 + 1];
}

/** The middle of a phase. */
export const angleOf = (phase: Phase) => PHASES.indexOf(phase) * 45;

/** The bright part of a Moon of radius 1 centred on 0,0, as an SVG path, seen from the UK. */
export function litPath(angle: number): string {
  const a = wrap(angle);
  const waxing = a <= 180;
  const bulge = Math.cos((a * Math.PI) / 180); // 1 new, 0 half, −1 full
  const edge = waxing ? 1 : 0; // which way round the outer edge goes
  const inner = bulge > 0 ? 1 - edge : edge;
  return `M0 -1A1 1 0 0 ${edge} 0 1A${Math.abs(bulge).toFixed(3)} 1 0 0 ${inner} 0 -1Z`;
}
