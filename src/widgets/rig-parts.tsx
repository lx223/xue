// What the pictures on the test bench are made of.
import type { CSSProperties, ReactNode } from "react";
import type { IconName } from "../core/content/icon-names";
import { rigOf, type RigName, type Settings } from "../core/making/experiment";
import { iconUrl } from "../visuals/more";

export interface RigView {
  set: Settings;
  on: boolean;
  /** How long the test takes to watch. */
  ms: number;
  /** How many times this same test was done before. */
  before: number;
}
export const value = (rig: RigName, set: Settings, i = 0, before = 0) => rigOf({ rig }).read(set, before)[i].value;

export const Icon = ({ name, x, y, size, flip }: { name: IconName; x: number; y: number; size: number; flip?: boolean }) => <image href={iconUrl(name)} x={flip ? -x - size : x} y={y} width={size} height={size} transform={flip ? "scale(-1 1)" : undefined} />;
/** How something moves while a test is watched: it ends with this transform, and starts from `from`. */
export const move = (on: boolean, ms: number, to: string, { from = "none", at, ease = "ease-out" }: { from?: string; at?: [number, number]; ease?: string } = {}) =>
  ({ transform: on ? to : from, transformOrigin: at && `${at[0]}px ${at[1]}px`, animation: on ? `rig-go ${ms}ms ${ease} both` : undefined, "--from": from }) as CSSProperties;
/** Something that glides across by `x` and down by `y` when the test is on. */
export const Glide = ({ on, ms, x = 0, y = 0, turn, at, ease, children }: { on: boolean; ms: number; x?: number; y?: number; turn?: number; at?: [number, number]; ease?: string; children: ReactNode }) => (
  <g className="rig-move" style={move(on, ms, turn === undefined ? `translate(${x}px, ${y}px)` : `rotate(${turn}deg)`, { at, ease, from: turn === undefined ? undefined : "rotate(0deg)" })}>
    {children}
  </g>
);
