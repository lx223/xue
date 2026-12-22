// Set a clock to a time. Analogue: drag the minute hand (the hour hand follows, as on a real clock) or drag the
// hour hand; buttons and arrow keys step minutes/hours. Digital: hour and minute steppers. Answer: {h, m}.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { angleAt, ClockSVG, DigitalClock, distFromCentre, handAngles } from "../../visuals/clock";
import { VisualView } from "../../visuals/views";
import { svgPoint } from "../parts";
import { defineWidget } from "../types";

/** Add minutes to a time on a 12- or 24-hour dial. */
export function addMinutes(t: { h: number; m: number }, d: number, hour24 = false) {
  const span = hour24 ? 1440 : 720;
  const total = (((t.h % (hour24 ? 24 : 12)) * 60 + t.m + d) % span + span) % span;
  const h = Math.floor(total / 60);
  return { h: hour24 ? h : h === 0 ? 12 : h, m: total % 60 };
}

/** Dragging the minute hand to `angle`: snap to `step` minutes and carry the hour when passing 12. */
export function dragMinute(t: { h: number; m: number }, angle: number, step: number, hour24 = false) {
  const m = (Math.round(angle / 6 / step) * step) % 60;
  let d = m - t.m;
  if (d > 30) d -= 60; // went back past 12
  if (d < -30) d += 60; // went forward past 12
  return addMinutes(t, d, hour24);
}

export function dragHour(t: { h: number; m: number }, angle: number, hour24 = false) {
  const h12 = Math.round((angle - t.m / 2) / 30 + 12) % 12;
  if (hour24) return { h: (t.h >= 12 ? 12 : 0) + h12, m: t.m };
  return { h: h12 === 0 ? 12 : h12, m: t.m };
}

export const widget = defineWidget("clock-set", ({ spec, onAnswer }) => {
  const step = spec.step ?? 5;
  const hour24 = !!spec.hour24;
  const [t, setT] = useState(spec.start ?? { h: 12, m: 0 });
  const [drag, setDrag] = useState<"hour" | "minute" | null>(null);
  const [focusHand, setFocusHand] = useState<"hour" | "minute">("minute");
  const svg = useRef<SVGSVGElement>(null);
  const digital = spec.style === "digital";

  const grab = (e: React.PointerEvent) => {
    const p = svgPoint(svg.current!, e);
    const a = angleAt(p.x, p.y);
    const angles = handAngles(t.h, t.m);
    const near = (x: number, y: number) => Math.min(Math.abs(x - y), 360 - Math.abs(x - y));
    // Near the centre and close to the hour hand → hour hand; otherwise the minute hand.
    const hand = distFromCentre(p.x, p.y) < 90 && near(a, angles.hour) < near(a, angles.minute) ? "hour" : "minute";
    setDrag(hand);
    setFocusHand(hand);
    (e.target as Element).setPointerCapture?.(e.pointerId);
    move(e, hand);
  };
  const move = (e: React.PointerEvent, hand = drag) => {
    if (!hand) return;
    const p = svgPoint(svg.current!, e);
    const a = angleAt(p.x, p.y);
    setT((x) => (hand === "minute" ? dragMinute(x, a, step, hour24) : dragHour(x, a, hour24)));
  };
  const nudge = (d: number) => setT((x) => addMinutes(x, d, hour24));

  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="widget-split">
        {digital ? (
          <div className="visual v-clock-wrap">
            <DigitalClock h={t.h} m={t.m} hour24={hour24} ampm={spec.ampm} />
          </div>
        ) : (
          <div
            className="visual v-clock w-clock-set"
            tabIndex={0}
            role="slider"
            aria-label={`clock, set the ${focusHand} hand`}
            aria-valuetext={`${t.h}:${String(t.m).padStart(2, "0")}`}
            onKeyDown={(e) => {
              const big = focusHand === "hour" ? 60 : step;
              if (e.key === "ArrowRight" || e.key === "ArrowUp") nudge(big);
              else if (e.key === "ArrowLeft" || e.key === "ArrowDown") nudge(-big);
              else if (e.key === "PageUp") nudge(60);
              else if (e.key === "PageDown") nudge(-60);
              else if (e.key === "h" || e.key === "m") setFocusHand(e.key === "h" ? "hour" : "minute");
              else return;
              e.preventDefault();
            }}
          >
            <ClockSVG
              svgRef={svg}
              h={t.h}
              m={t.m}
              numerals={spec.numerals}
              ticks={spec.ticks}
              active={drag ?? undefined}
              onPointerDown={grab}
              onPointerMove={(e) => move(e)}
              onPointerUp={() => setDrag(null)}
              onPointerCancel={() => setDrag(null)}
              style={{ touchAction: "none", cursor: "grab" }}
            />
          </div>
        )}
        <div className="w-clock-controls">
          <div className="w-clock-row">
            <span className="w-clock-label">Hour</span>
            <Button className="btn btn-round" aria-label="hour back" onClick={() => nudge(-60)}>
              −
            </Button>
            <Button className="btn btn-round" aria-label="hour on" onClick={() => nudge(60)}>
              +
            </Button>
          </div>
          <div className="w-clock-row">
            <span className="w-clock-label">Minutes</span>
            <Button className="btn btn-round" aria-label={`${step} minutes back`} onClick={() => nudge(-step)}>
              −
            </Button>
            <Button className="btn btn-round" aria-label={`${step} minutes on`} onClick={() => nudge(step)}>
              +
            </Button>
          </div>
          {hour24 && !digital && (
            <Button className="btn btn-soft" onClick={() => nudge(720)} aria-label="switch morning and afternoon">
              {t.h < 12 ? "am → pm" : "pm → am"}
            </Button>
          )}
          <Button className="btn btn-go" onClick={() => onAnswer(t)}>
            Check ✓
          </Button>
        </div>
      </div>
    </div>
  );
});
