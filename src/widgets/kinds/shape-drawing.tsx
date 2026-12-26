// A drawing made of shapes, like a vector drawing app: tap one to pick it, drag it, and use the tools on what is picked.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { addShape, copyShape, type DrawnShape, type DrawTool, type DrawWork, drop, groupUp, KINDS, moveShapes, type Paint, paint, PAINTS, resize, tall, toBack, toFront, withGroup } from "../../core/making/drawing";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const COLOURS: Record<Paint, string> = { red: "#dc2626", orange: "#f97316", yellow: "#facc15", green: "#16a34a", blue: "#2563eb", purple: "#7c3aed", grey: "#94a3b8", black: "#1f2937", white: "#ffffff" };
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };

export const widget = defineWidget("shape-drawing", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<DrawWork>(spec.start);
  const [before, setBefore] = useState<DrawWork[]>([]); // for Undo
  const [picked, setPicked] = useState<string[]>([]);
  const page = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; from: DrawWork; ids: string[] }>(undefined);
  const can = (t: DrawTool) => spec.tools.includes(t);
  const change = (next: DrawWork) => {
    setBefore([...before, work]);
    setWork(next);
    onWork?.(next);
  };
  const undo = () => {
    const last = before.at(-1)!;
    setBefore(before.slice(0, -1));
    setWork(last);
    setPicked([]);
    onWork?.(last);
  };
  const point = (e: React.PointerEvent) => {
    const box = page.current!.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 };
  };
  const dragged = (e: React.PointerEvent) => {
    const { x, y, from, ids } = drag.current!;
    const to = point(e);
    return moveShapes(from, ids, Math.round(to.x - x), Math.round(to.y - y));
  };
  const tool = (label: string, on: () => void, disabled = false) => (
    <button type="button" disabled={disabled} onClick={on}>
      {label}
    </button>
  );
  const none = !picked.length;
  const grouped = !none && picked.length > 1 && withGroup(work, picked[0]).length === picked.length;

  return (
    <div className="widget-choice sd">
      {spec.show && <VisualView visual={spec.show} />}
      <svg ref={page} className="sd-page" viewBox="0 0 100 100" role="group" aria-label="your drawing" onPointerDown={(e) => e.target === e.currentTarget && setPicked([])}>
        {work.shapes.map((x) => (
          <g
            key={x.id}
            role="button"
            tabIndex={0}
            aria-label={x.id}
            aria-pressed={picked.includes(x.id)}
            onPointerDown={(e) => {
              const ids = withGroup(work, x.id);
              setPicked(ids);
              if (!can("move")) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { ...point(e), from: work, ids };
            }}
            onPointerMove={(e) => drag.current && setWork(dragged(e))}
            onPointerUp={(e) => {
              if (!drag.current) return;
              const { from } = drag.current;
              const next = dragged(e);
              drag.current = undefined;
              setWork(next);
              if (JSON.stringify(next) === JSON.stringify(from)) return;
              setBefore([...before, from]);
              onWork?.(next);
            }}
            onPointerCancel={() => (drag.current = undefined)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setPicked(withGroup(work, x.id));
              else if (ARROWS[e.key] && can("move")) change(moveShapes(work, withGroup(work, x.id), ...ARROWS[e.key]));
              else return;
              e.preventDefault();
            }}
          >
            <Shape shape={x} />
          </g>
        ))}
        {work.shapes.filter((x) => picked.includes(x.id)).map((x) => (
          <rect key={x.id} className="sd-picked" x={x.x - x.size / 2 - 1.5} y={x.y - (x.size * tall(x.kind)) / 2 - 1.5} width={x.size + 3} height={x.size * tall(x.kind) + 3} />
        ))}
      </svg>
      <div className="sm-tools">
        {can("add") &&
          KINDS.map((kind) => (
            <button key={kind} type="button" className="sd-add" aria-label={`add a ${kind}`} onClick={() => change(addShape(work, kind))}>
              +
              <svg viewBox="-12 -12 24 24" aria-hidden>
                <Shape shape={{ id: "", kind, x: 0, y: 0, size: 20, colour: "blue" }} />
              </svg>
            </button>
          ))}
        {can("group") && tool("Pick all", () => setPicked(work.shapes.map((x) => x.id)))}
        {can("group") && tool(grouped ? "Grouped ✓" : "Group", () => change(groupUp(work, picked)), picked.length < 2 || grouped)}
        {can("layer") && tool("To front", () => change(toFront(work, picked)), none)}
        {can("layer") && tool("To back", () => change(toBack(work, picked)), none)}
        {can("size") && tool("Bigger", () => change(resize(work, picked, 4)), none)}
        {can("size") && tool("Smaller", () => change(resize(work, picked, -4)), none)}
        {can("copy") && tool("Copy", () => change(copyShape(work, picked[0])), picked.length !== 1)}
        {can("delete") && tool("Delete", () => (change(drop(work, picked)), setPicked([])), none)}
        {tool("Undo", undo, !before.length)}
      </div>
      {can("colour") && (
        <div className="sd-paints" role="group" aria-label="colours">
          {PAINTS.map((c) => (
            <button key={c} type="button" aria-label={c} disabled={none} style={{ background: COLOURS[c] }} onClick={() => change(paint(work, picked, c))} />
          ))}
        </div>
      )}
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

function Shape({ shape: { kind, x, y, size, colour } }: { shape: DrawnShape }) {
  const h = size * tall(kind);
  const look = { fill: COLOURS[colour], stroke: "#0f172a", strokeWidth: 0.7 };
  if (kind === "circle") return <circle cx={x} cy={y} r={size / 2} {...look} />;
  if (kind === "triangle") return <path d={`M${x} ${y - h / 2} L${x + size / 2} ${y + h / 2} H${x - size / 2}Z`} {...look} />;
  return <rect x={x - size / 2} y={y - h / 2} width={size} height={h} {...look} />;
}
