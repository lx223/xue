// Pip as a flat drawing: shown while the 3D Pip (src/pip3d) downloads, and in browsers that can't draw 3D.
// Mood changes face; "talking" animates the mouth. Wears a colour but no decorations.
import type { ColourId } from "../core/pip/decorations";
import { colourOf } from "../core/pip/decorations";
import type { Mood } from "../core/stages/types";
import { C } from "../visuals/palette";

export function FlatPip({ mood, talking, size, colour }: { mood: Mood; talking: boolean; size: number; colour: ColourId }) {
  const { body, light, dark, ear } = { ...colourOf(colour), ear: colour === "teal" ? "#99f6e4" : colourOf(colour).light };
  const eyeY = mood === "thinking" ? 70 : 78;
  const asleep = mood === "sleepy" && !talking;
  const mouth = {
    happy: "M 72 112 Q 100 134 128 112",
    wave: "M 72 112 Q 100 134 128 112",
    wow: "M 78 108 Q 100 148 122 108 Z",
    sleepy: "M 86 114 Q 100 124 114 114",
    thinking: "M 82 118 Q 100 112 118 118",
    oops: "M 76 120 Q 88 110 100 120 Q 112 130 124 118",
  }[mood];
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={`buddy mood-${mood} ${talking ? "talking" : ""}`} aria-label="Pip">
      <g className="buddy-body">
        {/* ears */}
        <ellipse cx={52} cy={40} rx={16} ry={26} fill={body} transform="rotate(-20 52 40)" />
        <ellipse cx={148} cy={40} rx={16} ry={26} fill={body} transform="rotate(20 148 40)" />
        <ellipse cx={52} cy={42} rx={7} ry={14} fill={ear} transform="rotate(-20 52 42)" />
        <ellipse cx={148} cy={42} rx={7} ry={14} fill={ear} transform="rotate(20 148 42)" />
        {/* body */}
        <ellipse cx={100} cy={110} rx={76} ry={72} fill={body} />
        <ellipse cx={100} cy={128} rx={46} ry={38} fill={light} />
        {/* eyes */}
        {asleep ? (
          <g fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M 60 76 Q 74 90 88 76 M 112 76 Q 126 90 140 76" />
            <path d="M 152 44 h 12 l -12 14 h 12 M 172 14 h 16 l -16 19 h 16" stroke="#6366f1" />
          </g>
        ) : (
          <>
        <circle cx={74} cy={eyeY} r={17} fill="#fff" />
        <circle cx={126} cy={eyeY} r={17} fill="#fff" />
        <circle cx={mood === "thinking" ? 80 : 76} cy={eyeY - (mood === "thinking" ? 5 : 0)} r={8} fill={C.ink} />
        <circle cx={mood === "thinking" ? 132 : 128} cy={eyeY - (mood === "thinking" ? 5 : 0)} r={8} fill={C.ink} />
        <circle cx={79} cy={eyeY - 4} r={3} fill="#fff" />
        <circle cx={131} cy={eyeY - 4} r={3} fill="#fff" />
          </>
        )}
        {/* cheeks */}
        <circle cx={56} cy={104} r={9} fill="#fda4af" opacity={0.7} />
        <circle cx={144} cy={104} r={9} fill="#fda4af" opacity={0.7} />
        {/* mouth */}
        <path className="buddy-mouth" d={mouth} fill={mood === "wow" ? "#7f1d1d" : "none"} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
        {/* waving arm */}
        {mood === "wave" && <ellipse className="buddy-arm" cx={178} cy={110} rx={12} ry={24} fill={dark} />}
        {mood === "wow" && (
          <g fill={C.gold}>
            <path d="M 20 40 l 5 12 l 12 5 l -12 5 l -5 12 l -5 -12 l -12 -5 l 12 -5 z" />
            <path d="M 176 150 l 4 9 l 9 4 l -9 4 l -4 9 l -4 -9 l -9 -4 l 9 -4 z" />
          </g>
        )}
      </g>
    </svg>
  );
}
