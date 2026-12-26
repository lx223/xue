// A lab bench: a glass dish with something in it, and things to do to it. After each one, a line says what can be seen.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { canDo, type Dish, dishNow, type Form, LAB_TOOLS, type LabTool, type LabWork, nameOf, STUFF } from "../../core/making/materials";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const LABELS: Record<LabTool, string> = { hot: "🔥 Hotter", cold: "❄️ Colder", stir: "🥄 Stir", sieve: "Sieve it", filter: "Filter it", magnet: "🧲 Use a magnet", lid: "Cold lid", balloon: "🎈 Balloon", wait: "⏳ Wait a day", light: "A grown-up lights it" };

export const widget = defineWidget("material-lab", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<LabWork>(spec.start);
  const change = (did: string[]) => {
    setWork({ did });
    onWork?.({ did });
  };
  const { did } = work;
  const dish = dishNow(spec, work);
  const began = spec.start.did.length;
  const tool = (op: string, label: string, pressed?: boolean) => (
    <button key={op} type="button" data-do={op} aria-pressed={pressed} disabled={!canDo(spec, dish, op) || did.length >= 40} onClick={() => change([...did, op])}>
      {label}
    </button>
  );

  return (
    <div className="widget-choice mt">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="mt-bench">
        {spec.temps && <Thermometer temps={spec.temps} temp={dish.temp} />}
        <Glass dish={dish} />
        {(dish.tray.length > 0 || spec.tools.some((t) => t === "sieve" || t === "filter" || t === "magnet")) && (
          <figure className="mt-tray" role="img" aria-label={`caught: ${dish.tray.map((id) => nameOf(id)).join(", ") || "nothing yet"}`}>
            <svg viewBox="0 0 100 70" aria-hidden>
              <ellipse cx="50" cy="54" rx="47" ry="13" fill="#fff" stroke="#94a3b8" strokeWidth="2.5" />
              {dish.tray.map((id, i) => (
                <Solid key={id} id={id} x={(100 / (dish.tray.length + 1)) * (i + 1)} y={56} wide={70 / dish.tray.length} />
              ))}
            </svg>
            <figcaption>Caught</figcaption>
          </figure>
        )}
      </div>
      <p className="mt-note" aria-live="polite" data-hint={dish.note ? undefined : true}>
        {dish.note || "What will happen? Try it."}
      </p>
      <div className="sm-tools mt-tools" role="group" aria-label="things to do">
        {spec.shelf?.map((id) => tool(`+${id}`, `Put in ${nameOf(id)}`))}
        {LAB_TOOLS.filter((t) => spec.tools.includes(t)).map((t) => tool(t, LABELS[t], t === "lid" || t === "balloon" ? dish.cover === t : undefined))}
        {did.length > began && (
          <button type="button" onClick={() => change(spec.start.did)}>
            Start again
          </button>
        )}
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

function Thermometer({ temps, temp }: { temps: number[]; temp: number }) {
  const [low, high] = [temps[0], temps.at(-1)!];
  const y = (t: number) => 116 - ((t - low) / (high - low)) * 96;
  return (
    <div className="mt-temp" role="img" aria-label={`${temp} degrees Celsius`}>
      <svg viewBox="0 0 34 140" aria-hidden>
        <rect x="10" y="10" width="14" height="112" rx="7" fill="#fff" stroke="#64748b" strokeWidth="2.5" />
        <rect x="14" y={y(temp)} width="6" height={122 - y(temp)} fill="#dc2626" />
        <circle cx="17" cy="124" r="11" fill="#dc2626" stroke="#64748b" strokeWidth="2.5" />
        {temps.length < 9 && temps.map((t) => <path key={t} d={`M25 ${y(t)} h6`} stroke="#64748b" strokeWidth="2" />)}
      </svg>
      <b>{String(temp).replace("-", "−")} °C</b>
    </div>
  );
}

const FLOOR = 128;
function Glass({ dish }: { dish: Dish }) {
  const { pot, forms, level, cover, temp, air } = dish;
  const water = pot.includes("water") && forms.water === "liquid";
  const pour = pot.find((id) => id !== "water" && STUFF[id].look === "liquid");
  const melted = pot.filter((id) => id !== "water" && STUFF[id].look === "block" && forms[id] === "liquid");
  const solids = pot.filter((id) => forms[id] === "solid");
  const gases = pot.filter((id) => forms[id] === "gas");
  const deep = water || pour ? 14 + (water ? level : 3) * 10 : 0;
  const seen = pot.filter((id) => forms[id] !== "dissolved" && !(id === "water" && forms[id] === "gas" && !cover));
  const word = (id: string, form: Form) => `${nameOf(id, form)}${form === "liquid" && id !== "water" && STUFF[id].look === "block" ? ", melted" : ""}`;
  return (
    <svg className="mt-glass" viewBox="0 0 200 150" role="img" aria-label={`in the dish: ${seen.map((id) => word(id, forms[id])).join("; ") || "nothing"}${cover ? `; with a ${cover === "lid" ? "cold lid" : "balloon"} on it` : ""}`}>
      {deep > 0 && <rect x="25" y={FLOOR - deep} width="150" height={deep} fill={water ? STUFF.water.colour : STUFF[pour!].colour} opacity="0.75" />}
      {melted.map((id, i) => (
        <ellipse key={id} cx="100" cy={FLOOR - 5 - i * 8 - (deep && deep - 6)} rx="66" ry="7" fill={STUFF[id].colour} />
      ))}
      {solids.map((id, i) => (
        <Solid key={id} id={id} x={25 + (150 / (solids.length + 1)) * (i + 1)} y={FLOOR} wide={130 / solids.length} />
      ))}
      {(gases.length > 0 || (temp >= 100 && water)) && <Wisps y={62} />}
      <path d="M22 44 V122 Q22 130 30 130 H170 Q178 130 178 122 V44" fill="none" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
      {cover === "lid" && (
        <>
          <rect x="14" y="34" width="172" height="9" rx="4" fill="#94a3b8" />
          <text x="100" y="29" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1e3a8a">
            ❄ cold lid
          </text>
          {gases.length > 0 && [50, 85, 120, 150].map((x) => <ellipse key={x} cx={x} cy="48" rx="3" ry="4.5" fill="#38bdf8" />)}
        </>
      )}
      {cover === "balloon" && (
        <>
          <path d={gases.length ? "M94 36 Q50 26 66 2 Q100 -26 134 2 Q150 26 106 36Z" : "M94 36 L88 20 Q100 12 112 20 L106 36Z"} fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
          <path d="M22 44 H92 V34 M108 34 V44 H178" fill="none" stroke="#64748b" strokeWidth="4" strokeLinejoin="round" />
        </>
      )}
      {cover !== "lid" && cover !== "balloon" && air.length > 0 && (
        <>
          <Wisps y={34} />
          <text x="100" y="12" textAnchor="middle" fontSize="13" fontWeight="700" fill="#475569">
            {[...new Set(air)].map((id) => nameOf(id, "gas")).join(", ")}
          </text>
        </>
      )}
      {temp >= 60 && <image href={iconUrl("fire")} x="88" y="130" width="22" height="20" />}
      {temp <= 0 && <image href={iconUrl("snowflake")} x="90" y="131" width="18" height="18" />}
    </svg>
  );
}
const Wisps = ({ y }: { y: number }) => <path d={[60, 100, 140].map((x) => `M${x} ${y + 14} q-8 -7 0 -14 t0 -14`).join(" ")} fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />;

/** Dots in a heap, always the same ones. */
const HEAP = Array.from({ length: 26 }, (_, i) => ({ x: ((i * 37) % 100) / 50 - 1, y: (i * 53) % 100 }));
function Solid({ id, x, y, wide }: { id: string; x: number; y: number; wide: number }) {
  const { look, colour } = STUFF[id];
  const r = Math.min(34, wide / 2);
  if (id === "clips") return [-1, 0, 1].map((k) => <image key={k} href={iconUrl("paperclip")} x={x + k * r * 0.6 - 9} y={y - 20 + Math.abs(k) * 3} width="18" height="18" />);
  if (look === "egg")
    return (
      <>
        <path d={`M${x - 40} ${y} q-6 -16 16 -14 q10 -10 26 -4 q22 -6 30 6 q16 4 8 12Z`} fill={colour} opacity={id === "egg" ? 0.75 : 1} stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx={x} cy={y - 13} r="9" fill="#f59e0b" />
      </>
    );
  if (look === "block")
    return [-1, 0, 1].map((k) => {
      const size = Math.min(26, wide / 3);
      return <rect key={k} x={x + k * (size + 3) - size / 2} y={y - size} width={size} height={size} rx="4" fill={id === "water" ? "#e0f2fe" : colour} stroke={id === "water" ? "#38bdf8" : "rgb(15 23 42 / 0.3)"} strokeWidth="2" />;
    });
  if (look === "bits")
    return HEAP.slice(0, 20).map((p, i) => <ellipse key={i} cx={x + p.x * r} cy={y - 5 - (p.y / 100) * 14 * (1 - Math.abs(p.x) * 0.7)} rx={id === "rice" ? 5 : 5.5} ry={id === "rice" ? 2.4 : 5} fill={colour} stroke="rgb(15 23 42 / 0.45)" />);
  return (
    <>
      <path d={`M${x - r} ${y} Q${x} ${y - 26} ${x + r} ${y}Z`} fill={colour} stroke="rgb(15 23 42 / 0.25)" />
      {HEAP.map((p, i) => (
        <circle key={i} cx={x + p.x * r * 0.9} cy={y - 1 - (p.y / 100) * 11 * (1 - Math.abs(p.x))} r="1" fill="rgb(15 23 42 / 0.45)" />
      ))}
    </>
  );
}
