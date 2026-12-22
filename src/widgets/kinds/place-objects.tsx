// Put counters into places: ten frames (build a number), plates (share equally, make doubles), boxes or a row
// (take some away, measure with cubes). Tap a place to add one from the pool; tap a counter to take it out.
// Round 9: two ten frames side by side ("two-frames", any split), a tower of cubes that grows upwards ("tower"),
// and zones lined up under a drawn object (`object`), so measuring with cubes is done by placing them.
// Answer: the count in the one place, or one count per place.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { C } from "../../visuals/palette";
import { ThemeItem } from "../../visuals/shapes";
import { LengthObjectSVG, UNIT_PX, UnitShape } from "../../visuals/measure-units";
import { zoneCapacity } from "../../core/content/widget-specs";
import type { LengthObject } from "../../core/content/measure-units";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

type Shape = "marble" | "bone" | "ball" | "star" | "gem" | "dot" | "cube";

function Counter({ shape, s = 40 }: { shape: Shape; s?: number }) {
  return (
    <svg viewBox="0 0 44 44" width={s} height={s} aria-hidden>
      {shape === "dot" ? (
        <circle cx={22} cy={22} r={18} fill={C.one} stroke={C.oneDark} strokeWidth={3} />
      ) : shape === "cube" ? (
        <UnitShape unit="cube" x={2} y={2} w={40} h={40} />
      ) : (
        <ThemeItem shape={shape} x={2} y={2} s={40} />
      )}
    </svg>
  );
}

/** A row of unit slots under a drawn object (or a tower beside a plant): the placed cubes line up with it. */
function ObjectZone({ object, length, n, cap, shape, onRemove }: { object: LengthObject; length: number; n: number; cap: number; shape: Shape; onRemove: () => void }) {
  const U = UNIT_PX;
  const unit = shape === "cube" || shape === "dot" ? "cube" : undefined;
  const cell = (x: number, y: number, k: number, vertical = false) =>
    k < n ? (
      <g key={k} role="button" aria-label="take one out" onClick={(e) => (e.stopPropagation(), onRemove())} style={{ cursor: "pointer" }}>
        {unit ? <UnitShape unit="cube" x={x} y={y} w={U} h={U} vertical={vertical} /> : <ThemeItem shape={shape as never} x={x + 6} y={y + 6} s={U - 12} />}
      </g>
    ) : (
      <rect key={k} x={x + 2} y={y + 2} width={U - 4} height={U - 4} rx={6} fill="none" stroke={C.line} strokeWidth={2} strokeDasharray="5 5" />
    );
  if (object === "plant") {
    const H = Math.max(length, cap) * U + 40;
    return (
      <svg viewBox={`0 0 220 ${H}`} width={180} height={Math.min(420, (H * 180) / 220)} aria-hidden>
        <line x1={0} x2={220} y1={H - 10} y2={H - 10} stroke={C.ink} strokeWidth={4} />
        <LengthObjectSVG object="plant" x={20} y={H - 70} len={length * U} h={60} />
        {Array.from({ length: cap }, (_, k) => cell(130, H - 10 - (k + 1) * U, k, true))}
      </svg>
    );
  }
  const W = (Math.max(length, cap) + 1) * U;
  return (
    <svg viewBox={`0 0 ${W} 150`} width={Math.min(760, W)} aria-hidden>
      <LengthObjectSVG object={object} x={U / 2} y={8} len={length * U} h={50} />
      <line x1={U / 2} x2={U / 2} y1={0} y2={150} stroke={C.line} strokeWidth={2} strokeDasharray="6 6" />
      {Array.from({ length: cap }, (_, k) => cell(U / 2 + k * U, 76, k))}
    </svg>
  );
}

export const widget = defineWidget("place-objects", ({ spec, onAnswer }) => {
  const shape = (spec.shape ?? "dot") as Shape;
  const [counts, setCounts] = useState(spec.zones.map((z) => z.start ?? 0));
  const startTotal = spec.zones.reduce((n, z) => n + (z.start ?? 0), 0);
  const placed = counts.reduce((a, b) => a + b, 0);
  const left = spec.pool === undefined ? Infinity : spec.pool + startTotal - placed;
  const cap = (i: number) => zoneCapacity(spec.zones[i]);
  const change = (i: number, d: number) => setCounts((cs) => cs.map((c, j) => (j === i ? Math.max(0, Math.min(cap(i), c + d)) : c)));
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      {spec.pool !== undefined && (
        <div className="w-pool" aria-live="polite">
          <span className="pill">{left} left</span>
          <div className="w-pool-items" aria-hidden>
            {Array.from({ length: Math.min(left, 30) }, (_, k) => (
              <Counter key={k} shape={shape} s={30} />
            ))}
          </div>
        </div>
      )}
      <div className="w-zones">
        {spec.zones.map((z, i) => {
          const kind = z.kind ?? "plate";
          const n = counts[i];
          const name = z.label ?? `${kind === "ten-frame" ? "ten frame" : kind === "two-frames" ? "two ten frames" : z.object ? `the ${z.object.object}` : kind} ${spec.zones.length > 1 ? i + 1 : ""}`.trim();
          return (
            <div key={i} className={`w-zone w-zone-${z.object ? "object" : kind}`}>
              <div className="w-zone-label">{z.label}</div>
              <div
                className="w-zone-body"
                role="button"
                tabIndex={0}
                aria-label={`${name}: ${n}. Tap to add one.`}
                onClick={() => left > 0 && change(i, 1)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " " || e.key === "+" || e.key === "ArrowUp") {
                    if (left > 0) change(i, 1);
                  } else if (e.key === "Backspace" || e.key === "-" || e.key === "ArrowDown") change(i, -1);
                  else return;
                  e.preventDefault();
                }}
              >
                {z.object ? (
                  <ObjectZone object={z.object.object} length={z.object.length} n={n} cap={cap(i)} shape={shape} onRemove={() => change(i, -1)} />
                ) : kind === "tower" ? (
                  <span className="w-tower">
                    {Array.from({ length: n }, (_, k) => (
                      <span
                        key={k}
                        role="button"
                        aria-label="take one out"
                        onClick={(e) => {
                          e.stopPropagation();
                          change(i, -1);
                        }}
                      >
                        <Counter shape={shape === "dot" ? "cube" : shape} s={44} />
                      </span>
                    ))}
                  </span>
                ) : kind === "two-frames" ? (
                  [0, 1].map((f) => (
                    <span key={f} className="w-two-frame">
                      {Array.from({ length: 10 }, (_, k) => (
                        <span key={k} className="w-frame-cell">
                          {f * 10 + k < n && (
                            <span
                              role="button"
                              aria-label="take one out"
                              onClick={(e) => {
                                e.stopPropagation();
                                change(i, -1);
                              }}
                            >
                              <Counter shape={shape} s={36} />
                            </span>
                          )}
                        </span>
                      ))}
                    </span>
                  ))
                ) : kind === "ten-frame"
                  ? Array.from({ length: Math.max(10, Math.ceil(cap(i) / 10) * 10) }, (_, k) => (
                      <span key={k} className="w-frame-cell">
                        {k < n && (
                          <span
                            role="button"
                            aria-label="take one out"
                            onClick={(e) => {
                              e.stopPropagation();
                              change(i, -1);
                            }}
                          >
                            <Counter shape={shape} s={36} />
                          </span>
                        )}
                      </span>
                    ))
                  : Array.from({ length: n }, (_, k) => (
                      <span
                        key={k}
                        className="w-zone-item"
                        role="button"
                        aria-label="take one out"
                        onClick={(e) => {
                          e.stopPropagation();
                          change(i, -1);
                        }}
                      >
                        <Counter shape={shape} />
                      </span>
                    ))}
              </div>
              <div className="w-zone-buttons">
                <Button className="btn btn-round" aria-label={`take one from ${name}`} disabled={n === 0} onClick={() => change(i, -1)}>
                  −
                </Button>
                <Button className="btn btn-round" aria-label={`add one to ${name}`} disabled={left <= 0 || n >= cap(i)} onClick={() => change(i, 1)}>
                  +
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      <Button className="btn btn-go" onClick={() => onAnswer(spec.zones.length === 1 ? counts[0] : counts)}>
        Check ✓
      </Button>
    </div>
  );
});
