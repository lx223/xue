// What the scenes of the living lab look like: a backdrop, where each place is on it, and what is moving through it.
import type { ReactNode } from "react";
import type { SceneName } from "../core/making/living";
import { iconUrl } from "../visuals/more";
import { EARTH_VIEWS } from "./earth-views";
import { CYCLE_VIEWS } from "./life-scenes";

export interface SceneView {
  /** Where each place's button is, and (from there) where to put what is moving. */
  places: Record<string, [x: number, y: number, dx?: number, dy?: number]>;
  high: number;
  /** `was`: what was ever so. */
  Back: (p: { so: Set<string>; was: Set<string> }) => ReactNode;
  /** What moves from place to place. */
  token?: (so: Set<string>) => ReactNode;
  /** What to show below the picture while it is so. */
  chips: [flag: string, text: string, tone?: "good" | "bad"][];
}

const SKIN = "#f3cfa8";
const Sandwich = ({ so }: { so: Set<string> }) => (
  <>
    <rect width="360" height="330" fill="#eef6ff" />
    <path d="M180 6 Q226 6 226 54 Q226 84 206 96 L206 108 Q286 112 292 150 L292 330 H68 L68 150 Q74 112 154 108 L154 96 Q134 84 134 54 Q134 6 180 6Z" fill={SKIN} stroke="#b98556" strokeWidth="2" />
    <circle cx="164" cy="36" r="3" fill="#1f2937" />
    <circle cx="196" cy="36" r="3" fill="#1f2937" />
    <path d="M284 58 H198 M66 108 H172 M300 150 L246 162 M300 240 H222 M52 226 H112 M296 306 H200" stroke="#64748b" strokeWidth="2" strokeDasharray="4 4" />
    <path d="M180 64 V142" stroke="#fb7185" strokeWidth="15" strokeLinecap="round" />
    <path d="M176 138 Q176 158 196 154 Q250 140 254 172 Q250 210 204 204 Q178 200 178 186" fill="#fda4af" stroke="#be123c" strokeWidth="2.5" />
    <path d="M118 296 V226 Q118 214 130 214 H232 Q244 214 244 226 V290 Q244 302 230 302 H188 V326" fill="none" stroke="#c08457" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M140 236 H218 Q228 236 228 244 Q228 252 218 252 H146 Q136 252 136 260 Q136 268 146 268 H218 Q228 268 228 276 Q228 284 218 284 H140" fill="none" stroke={so.has("goodness") ? "#f9a8d4" : "#f472b6"} strokeWidth="9" strokeLinecap="round" />
  </>
);

const [RED, BLUE] = ["#dc2626", "#2563eb"];
const Tube = ({ d, tone, head }: { d: string; tone: string; head: string }) => (
  <>
    <path d={d} fill="none" stroke={tone} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity="0.75" />
    <path d={head} fill={tone} />
  </>
);
const Blood = ({ so }: { so: Set<string> }) => (
  <>
    <rect width="360" height="330" fill="#fff7ed" />
    <Tube tone={BLUE} d="M166 128 Q104 128 104 84 Q104 46 142 44" head="M94 92 l10 -16 l10 16Z" />
    <Tube tone={RED} d="M218 44 Q256 46 256 84 Q256 128 194 128" head="M246 76 l10 16 l10 -16Z" />
    <Tube tone={RED} d="M200 146 H342 V312 M342 208 H58 M50 208 M46 208" head="M332 176 l10 16 l10 -16Z" />
    <Tube tone={BLUE} d="M342 312 H18 V146 H160" head="M8 192 l10 -16 l10 16Z" />
    {[52, 138, 224, 306].map((x) => (
      <path key={x} d={`M${x} 208 V312`} stroke="#a855f7" strokeWidth="5" opacity="0.5" />
    ))}
    <image href={iconUrl("lungs")} x="138" y="2" width="84" height="84" opacity={so.has("at:lungs") ? 1 : 0.55} />
    <image href={iconUrl("anatomical-heart")} x="146" y="98" width="68" height="68" />
  </>
);

export const SCENE_VIEWS: Record<SceneName, SceneView> = {
  sandwich: {
    high: 330,
    places: { plate: [46, 40, 0, 0], mouth: [292, 58, -112, 8], tube: [66, 108, 114, 4], stomach: [308, 150, -84, 22], small: [308, 240, -124, 20], large: [62, 226, 56, 26], out: [302, 306, -110, 8] },
    Back: Sandwich,
    token: (so) => (so.has("mush") || so.has("soup") ? <i className="lv-food" data-form={so.has("water") ? "waste" : so.has("goodness") ? "left" : so.has("soup") ? "soup" : "mush"} /> : <img src={iconUrl("sandwich")} alt="" />),
    chips: [["goodness", "✓ goodness in the blood", "good"], ["water", "✓ water back in the blood", "good"]],
  },
  blood: {
    high: 330,
    places: { lungs: [52, 34, 128, 10], heart: [180, 186, 0, -56], brain: [54, 238, 0, -32], muscles: [138, 288, 0, -36], gut: [222, 238, 0, -36], kidneys: [304, 288, 0, -34] },
    Back: Blood,
    token: (so) => <i className="lv-blood" data-oxygen={so.has("oxygen") || undefined} />,
    chips: [["oxygen", "oxygen", "good"], ["sugar", "sugar", "good"], ["co2", "carbon dioxide", "bad"], ["waste", "waste", "bad"]],
  },
  ...CYCLE_VIEWS,
  ...EARTH_VIEWS,
};
