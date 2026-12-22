// Non-standard measuring units (round 9, KS1): the objects measured and the units measured with. Drawn by
// src/visuals/measure-units.tsx (the unit_measure visual and place-objects zones beside an object).
export const LENGTH_OBJECTS = ["pencil", "ribbon", "snake", "stick", "plant"] as const;
export type LengthObject = (typeof LENGTH_OBJECTS)[number];
export const MEASURE_UNITS = ["cube", "paperclip", "hand", "straw"] as const;
export type MeasureUnit = (typeof MEASURE_UNITS)[number];
export const unitWords: Record<MeasureUnit, [string, string]> = { cube: ["cube", "cubes"], paperclip: ["paperclip", "paperclips"], hand: ["hand", "hands"], straw: ["straw", "straws"] };

export interface UnitMeasureProps {
  object: LengthObject;
  /** How long the object is, in units (may be a half: "about 6"). */
  length: number;
  unit: MeasureUnit;
  /** How many units are drawn (default: the length rounded up); 0 = the object alone. */
  units?: number;
  /** Units with gaps between them (a misconception to spot). */
  gaps?: boolean;
  /** Units start this many units in from the object's end (another misconception). */
  offset?: number;
}
