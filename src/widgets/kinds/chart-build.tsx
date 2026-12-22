// Build a bar chart, block diagram, dot plot or pictogram from data. Tap a column to set its height
// (bar/block/dot) or use each category's − / + (arrow keys work on focus). Answer: one value per category.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { axisFor, CategoryAxes, PictogramView, SERIES } from "../../visuals/charts";
import { VisualView } from "../../visuals/views";
import { Stepper, svgPoint } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("chart-build", ({ spec, onAnswer }) => {
  const step = spec.step ?? (spec.chart === "pictogram" ? (spec.key ?? 1) : 1);
  const [vals, setVals] = useState<number[]>(spec.start ?? spec.categories.map(() => 0));
  const setAt = (i: number, v: number) => setVals((vs) => vs.map((x, j) => (j === i ? Math.round(Math.min(spec.max, Math.max(0, v)) * 1e6) / 1e6 : x)));
  const svg = useRef<SVGSVGElement | null>(null);
  const d = { categories: spec.categories, values: vals, title: spec.title, yLabel: spec.yLabel };
  const axis = axisFor(spec.max, spec.max, spec.chart === "bar" ? undefined : 1);
  const chart =
    spec.chart === "pictogram" ? (
      <PictogramView {...d} keyValue={spec.key ?? 1} />
    ) : (
      <div className="visual v-chart w-chart-build" ref={(el) => void (svg.current = el?.querySelector("svg") ?? null)}>
        <CategoryAxes d={d} max={axis.max} step={axis.step} yTicks={spec.chart !== "dot"}>
          {({ x, band, Y, base }) =>
            spec.categories.map((_, i) => {
              const v = vals[i];
              const pick = (e: React.PointerEvent) => {
                if (!svg.current) return;
                const p = svgPoint(svg.current, e);
                const raw = (axis.max * (base - p.y)) / (base - Y(axis.max));
                setAt(i, Math.round(raw / step) * step);
              };
              const marks =
                spec.chart === "bar" ? (
                  <rect x={x(i) + band * 0.2} y={Y(v)} width={band * 0.6} height={base - Y(v)} fill={SERIES[0]} stroke="#00000030" strokeWidth={2} />
                ) : (
                  Array.from({ length: Math.round(v) }, (_, k) =>
                    spec.chart === "block" ? (
                      <rect key={k} x={x(i) + band * 0.2} y={Y(k + 1)} width={band * 0.6} height={Y(k) - Y(k + 1)} fill={SERIES[i % SERIES.length]} stroke="#fff" strokeWidth={3} />
                    ) : (
                      <circle key={k} cx={x(i) + band / 2} cy={(Y(k) + Y(k + 1)) / 2} r={Math.min(16, (Y(k) - Y(k + 1)) * 0.42)} fill={SERIES[0]} />
                    ),
                  )
                );
              return (
                <g key={i}>
                  {marks}
                  <rect x={x(i)} y={Y(axis.max)} width={band} height={base - Y(axis.max)} fill="transparent" style={{ cursor: "pointer", touchAction: "none" }} onPointerDown={pick} onPointerMove={(e) => e.buttons === 1 && pick(e)} />
                </g>
              );
            })
          }
        </CategoryAxes>
      </div>
    );
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      {chart}
      <div className="w-chart-steppers">
        {spec.categories.map((c, i) => (
          <div key={c} className="w-chart-stepper">
            <span className="w-step-label">{c}</span>
            <Stepper label={c} value={vals[i]} max={spec.max} step={step} onChange={(n) => setAt(i, n)} />
          </div>
        ))}
      </div>
      <Button className="btn btn-go" onClick={() => onAnswer(vals)}>
        Check ✓
      </Button>
    </div>
  );
});
