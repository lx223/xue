// Tap cubes to gather them; every 10 snap into a ten-stick. Same cubes and sticks as the episodes.
import { Button } from "@ui-sdk/react/button";
import { useMemo, useState } from "react";
import { looseLayout } from "../visuals/layout";
import { Cube, TenStick } from "../visuals/shapes";
import { TensOnesInput } from "./NumberPad";

const W = 900;
const H = 470;
const S = 46;

export function BundleWidget({
  count,
  ask,
  onSubmit,
}: {
  count: number;
  ask: boolean;
  onSubmit: (v: { tens: number; ones: number }) => void;
}) {
  const loose = useMemo(() => looseLayout(count, { x: 250, y: 20, w: W - 270, h: H - 40 }, S, count + 3), [count]);
  const [selected, setSelected] = useState<number[]>([]);
  const [bundles, setBundles] = useState<number[][]>([]);
  const [phase, setPhase] = useState<"bundle" | "say">("bundle");
  const bundled = new Set(bundles.flat());
  const remaining = count - bundled.size;

  const tap = (i: number) => {
    if (phase !== "bundle" || bundled.has(i)) return;
    const next = selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i];
    if (next.length === 10) {
      setBundles((b) => [...b, next]);
      setSelected([]);
    } else setSelected(next);
  };

  const stickPos = (g: number) => ({ x: 20 + (g % 4) * 56, y: 10 + Math.floor(g / 4) * 0 });
  const s = S * 0.9;

  return (
    <div className="bundle-widget">
      <svg viewBox={`0 0 ${W} ${H}`} className="bundle-svg">
        <rect x={6} y={6} width={228} height={H - 12} rx={20} fill="#eff6ff" stroke="#bfdbfe" strokeWidth={4} />
        <text x={120} y={H - 24} textAnchor="middle" fontSize={26} fontWeight={800} fill="#1d4ed8">
          Tens
        </text>
        {bundles.map((_, g) => (
          <g key={`s${g}`} className="pop-in">
            <TenStick x={stickPos(g).x} y={stickPos(g).y} s={s} />
          </g>
        ))}
        {loose.map((p, i) => {
          if (bundled.has(i)) return null;
          const sel = selected.includes(i);
          return (
            <g key={i} onPointerDown={() => tap(i)} style={{ cursor: "pointer" }}>
              <rect x={p.x - 6} y={p.y - 6} width={S + 12} height={S + 12} fill="transparent" />
              <Cube x={p.x} y={p.y - (sel ? 6 : 0)} s={S} color={sel ? "#3b82f6" : undefined} dark={sel ? "#1d4ed8" : undefined} />
            </g>
          );
        })}
      </svg>
      <div className="bundle-status">
        {phase === "bundle" ? (
          <>
            <span className="pill">{selected.length > 0 ? `${selected.length} picked — need 10` : "Tap ten cubes"}</span>
            <Button
              className="btn btn-go"
              onClick={() => (ask ? setPhase("say") : onSubmit({ tens: bundles.length, ones: remaining }))}
            >
              {ask ? "Done bundling" : "Done ✓"}
            </Button>
          </>
        ) : (
          <TensOnesInput onSubmit={onSubmit} />
        )}
      </div>
    </div>
  );
}
