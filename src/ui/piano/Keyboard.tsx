// Piano keys: to play on, or (with no onPress) a small picture that shows where a key is.
import { useRef } from "react";
import { isWhite, keyName, letterOf, type Midi, MIDDLE_C, whiteKeys } from "../../core/piano/notes";

/** A key that was just played. "heard": neither right nor wrong. `n` counts up, so the same key can light up twice in a row. */
export interface Mark {
  midi: Midi;
  kind: "right" | "wrong" | "heard";
  n: number;
}

interface KeyboardProps {
  low: Midi;
  high: Midi;
  /** Letters on every white key, or on middle C only. */
  letters: "all" | "middle-c";
  glow?: Midi[];
  mark?: Mark;
  onPress?: (m: Midi) => (() => void) | undefined;
}

export function Keyboard({ low, high, letters, glow = [], mark, onPress }: KeyboardProps) {
  const whites = whiteKeys(low, high);
  const blacks = whites.slice(0, -1).flatMap((m, i) => (isWhite(m + 1) ? [] : [{ midi: m + 1, after: i + 1 }]));
  const face = (m: Midi) => (isWhite(m) && (letters === "all" || m === MIDDLE_C) ? letterOf(m) : "");
  const share = 100 / whites.length;
  const keys = [
    ...whites.map((midi, i) => ({ midi, left: i * share, width: share, className: "pn-white" })),
    ...blacks.map(({ midi, after }) => ({ midi, left: (after - 0.3) * share, width: 0.6 * share, className: "pn-black" })),
  ];
  return (
    <div className={`pn-keys ${onPress ? "" : "pn-picture"}`} role={onPress ? "group" : "img"} aria-label={onPress ? "piano keys" : glow.length ? `piano keys, showing ${glow.map(keyName).join(", ")}` : "piano keys"}>
      {keys.map(({ midi, left, width, className }) => {
        const shared = { className, style: { left: `${left}%`, width: `${width}%` }, "data-glow": glow.includes(midi) || undefined, "data-mark": mark?.midi === midi ? mark.kind : undefined, "data-c": midi === MIDDLE_C || undefined };
        return onPress ? (
          <Key key={midi} {...shared} label={keyName(midi)} onPress={() => onPress(midi)}>
            {face(midi)}
          </Key>
        ) : (
          <span key={mark?.midi === midi ? `${midi}, ${mark.n}` : midi} {...shared}>
            {face(midi)}
          </span>
        );
      })}
    </div>
  );
}

interface KeyProps extends React.HTMLAttributes<HTMLButtonElement> {
  label: string;
  onPress: () => (() => void) | undefined;
}

/** A plain button, not the UI SDK's: it must sound the moment it is touched, and several can be held at once. */
function Key({ label, onPress, children, ...rest }: KeyProps) {
  const letGo = useRef<(() => void) | undefined>(undefined);
  const up = () => {
    letGo.current?.();
    letGo.current = undefined;
  };
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={() => {
        up();
        letGo.current = onPress();
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={up}
      onClick={(e) => {
        if (e.detail === 0) setTimeout(onPress() ?? (() => undefined), 400); // Enter, Space or a screen reader: no pointer to let go
      }}
      onContextMenu={(e) => e.preventDefault()}
      {...rest}
    >
      {children}
    </button>
  );
}
