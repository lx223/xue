// True size: choose a size for each thing, and see it at that size next to something everyone knows. It's fine to make a
// ladybird as long as 2 cars. The child decides what is sensible; the picture only shows what the size means.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import type { IconName } from "../../core/content/icon-names";
import { beside, type Of, readSize, real, saySize, type SizeItem, sizeNote, type SizeWork } from "../../core/making/true-size";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const ASK: Record<Of, string> = { long: "How long?", heavy: "How heavy?", holds: "How much?", hot: "How hot or cold?" };
const HOW = { tall: "How tall?", far: "How far?", thick: "How thick?" };
const capital = (t: string) => t[0].toUpperCase() + t.slice(1);
/** More than this many are drawn as one, and a number. */
const MOST = 24;

export const widget = defineWidget("true-size", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<SizeWork>(spec.start);
  const [open, setOpen] = useState(() => Math.max(0, spec.start.set.findIndex((n) => n >= 0))); // the thing on show
  const { things } = spec;
  const item = things[open];
  const size = item.sizes[work.set[open]];
  const choose = (i: number, n: number) => {
    const next = { set: work.set.map((was, k) => (k === i ? n : was)) };
    setOpen(i);
    setWork(next);
    onWork?.(next);
    void speak(sizeNote(things[i], things[i].sizes[n], saySize(things[i].sizes[n])));
  };
  return (
    <div className="widget-choice ts">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="ts-show" key={`${open} ${size}`}>
        <div className="ts-scene" data-of={item.of}>
          <Scene item={item} size={size} />
        </div>
        <p className="ts-note" aria-live="polite">{size ? sizeNote(item, size) : "Choose a size, and see it!"}</p>
      </div>
      <div className="ts-items">
        {things.map((it, i) => {
          const { icon, name, how } = real(it.thing);
          return (
            <div key={i} role="group" aria-label={`the ${name}`} data-open={open === i || undefined}>
              <p>
                <img src={iconUrl(icon)} alt="" draggable={false} />
                <span>
                  <b>{capital(name)}</b> {it.of === "long" && how ? HOW[how] : ASK[it.of]}
                </span>
              </p>
              <div>
                {it.sizes.map((t, n) => (
                  <Button key={t} className="btn btn-soft" aria-label={saySize(t)} aria-pressed={work.set[i] === n} onClick={() => choose(i, n)}>
                    {t}
                  </Button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

const Pic = ({ icon, px }: { icon: IconName | "sand"; px: number }) =>
  icon === "sand" ? <i className="ts-sand" style={{ width: px, height: px }} /> : <img src={iconUrl(icon)} alt="" draggable={false} style={{ width: px, height: px }} />;

/** The thing at this size, and what is as big as that. Lengths are drawn to scale; so is how much a balance has on each side. */
function Scene({ item, size }: { item: SizeItem; size?: string }) {
  const { icon, how } = real(item.thing);
  if (!size || readSize(size)!.of !== item.of) return <Pic icon={icon} px={110} />;
  if (item.of === "hot") return <Hot icon={icon} item={item} size={size} />;
  const { icon: mark, many = 1, part = 1 } = beside(item.thing, size);
  if (item.of === "long") {
    const [big, few] = [Math.min(130, 130 / part), many <= MOST];
    const each = few ? (big * part) / many : 44;
    return (
      <div className="ts-long" data-tall={how === "tall" || undefined}>
        <span className="ts-thing" style={{ width: mark ? big : 34, height: mark ? big : 34 }}>
          <Pic icon={icon} px={mark ? big : 34} />
        </span>
        <span className="ts-marks">{mark ? <Marks icon={mark} many={many} px={each} /> : <Pic icon="sand" px={60} />}</span>
      </div>
    );
  }
  const px = many === 1 ? 84 : many <= 4 ? 52 : many <= 9 ? 36 : many <= MOST ? 26 : 60;
  return (
    <div className="ts-pans">
      <span>
        <Pic icon={icon} px={84} />
      </span>
      <b aria-hidden="true">{item.of === "heavy" ? "" : "="}</b>
      <span className="ts-marks">{mark ? <Marks icon={mark} many={many} px={px} /> : <Pic icon={item.of === "holds" ? "droplet" : "feather"} px={36} />}</span>
    </div>
  );
}
function Marks({ icon, many, px }: { icon: IconName | "sand"; many: number; px: number }) {
  if (many > MOST)
    return (
      <>
        <Pic icon={icon} px={px} />
        <em>× {many.toLocaleString("en-GB")}</em>
      </>
    );
  return Array.from({ length: many }, (_, n) => <Pic key={n} icon={icon} px={px} />);
}

function Hot({ icon, item, size }: { icon: IconName; item: SizeItem; size: string }) {
  const all = item.sizes.map((t) => readSize(t)!).filter((t) => t.of === "hot");
  const [low, high] = [Math.min(-20, ...all.map((t) => t.value)), Math.max(110, ...all.map((t) => t.value))];
  const y = (t: number) => 140 - ((t - low) / (high - low)) * 126;
  const { value } = readSize(size)!;
  return (
    <div className="ts-hot">
      <Pic icon={icon} px={110} />
      <svg viewBox="0 0 196 176" aria-hidden="true">
        <rect x={22} y={6} width={20} height={150} rx={10} fill="#fff" stroke="#334155" strokeWidth={4} />
        <circle cx={32} cy={156} r={16} fill={value < 4 ? "#38bdf8" : "#ef4444"} stroke="#334155" strokeWidth={4} />
        <rect x={27} y={y(value)} width={10} height={150 - y(value)} rx={3} fill={value < 4 ? "#38bdf8" : "#ef4444"} />
        {([[0, "ice"], [100, "boiling"]] as const).map(([t, name]) => (
          <g key={t}>
            <path d={`M44 ${y(t)} h14`} stroke="#334155" strokeWidth={3} />
            <text x={62} y={y(t) + 6} fontSize={17} fontWeight={800} fill="#334155">{`${t} °C ${name}`}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
