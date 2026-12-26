// Draws the representation visuals added with the widget set (see MoreVisual in core/content/types.ts),
// plus tables, sets (Venn, Carroll), reading passages, data-drawn diagrams, pictures and spoken audio.
import { UnitMeasureSVG } from "./measure-units";
import { type CSSProperties, useContext, useEffect, useRef, useState } from "react";
import { markedLines, splitText } from "../core/content/text";
import type { DiagramElement, MoreVisual, Visual } from "../core/content/types";
import { readInTurn, speak, stopSpeaking } from "../ui/speech";
import { AutoRead } from "./auto-read";
import { Pic } from "./pictures";
import type { IconName } from "../core/content/icon-names";
import type { PictureName } from "../core/content/picture-names";
import { BarModelView } from "./barmodel";
import { BarChartSVG, BlockDiagramSVG, DotPlotSVG, LineGraphSVG, PictogramView, PieChartSVG, StemLeafView, TallyChartView } from "./charts";
import { ClockView } from "./clock";
import { CodeView } from "./code";
import { ScreenView } from "./screen";
import { CoinsView } from "./coins";
import { BalanceView, FingersView, FlashView, PictureSceneView, PicturesView } from "./early";
import { FigureSVG } from "./figure";
import { FractionShapeSVG, FractionWallSVG } from "./fractions";
import { GridSVG } from "./grid";
import { GaugeView, ProtractorSVG } from "./measures";
import { SolidVisual } from "../solids/SolidVisual";
import { C } from "./palette";
import { ShapeSVG } from "./shapes2d";
import { BoxPlotSVG, HistogramSVG, TreeSVG } from "./stats";
import { WrittenSVG } from "./written";
import { writtenLayout } from "../core/items/written";

/** A small picture beside a table's row or column name (round 9: names a pre-reader can't read). */
const CellPic = ({ pic }: { pic: PictureName | null | undefined }) =>
  pic ? (
    <svg viewBox="0 0 100 100" width={40} height={40} className="v-cell-pic" aria-hidden>
      <Pic pic={pic} x={0} y={0} s={100} />
    </svg>
  ) : null;

export function TableView({
  header,
  rows,
  caption,
  cell,
  rowPics,
  headerPics,
}: {
  header?: (string | number)[];
  rows: (string | number | null)[][];
  caption?: string;
  rowPics?: (PictureName | null)[];
  headerPics?: (PictureName | null)[];
  /** Renders blank k (null cells in reading order); default "?". */
  cell?: (k: number, row: number, col: number) => React.ReactNode;
}) {
  let k = 0;
  return (
    <div className="visual v-table-wrap">
      <table className="v-table">
        {caption && <caption>{caption}</caption>}
        {header && (
          <thead>
            <tr>
              {header.map((h, i) => (
                <th key={i} scope="col">
                  <CellPic pic={headerPics?.[i]} />
                  {h}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri}>
              {r.map((c, ci) => {
                const Tag = ci === 0 && header ? "th" : "td";
                const body = c === null ? (cell ? cell(k++, ri, ci) : <span className="v-blank">?</span>) : c;
                return (
                  <Tag key={ci} scope={Tag === "th" ? "row" : undefined} className={c === null ? "v-cell-blank" : undefined}>
                    {ci === 0 && <CellPic pic={rowPics?.[ri]} />}
                    {body}
                  </Tag>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Split a label into lines of about `max` letters, at the spaces. */
export function wrapWords(text: string, max: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Words in a Venn region: one under another, because side by side they run into each other. Outside, they fill the two bottom corners. */
function VennWords({ items, x, y, max, bottom, left }: { items: (string | number)[]; x: number; y: number; max: number; bottom?: number; left?: number }) {
  const LINE = 25;
  const GAP = 7;
  const columns = left === undefined ? [{ x, items }] : [{ x, items: items.filter((_, i) => i % 2 === 0) }, { x: left, items: items.filter((_, i) => i % 2 === 1) }];
  return columns.map((c) => {
    const labels = c.items.map((it) => wrapWords(String(it), max));
    const height = labels.reduce((h, l) => h + l.length * LINE, 0) + GAP * (labels.length - 1);
    let top = bottom === undefined ? y - height / 2 : bottom - height;
    return labels.map((l, i) => {
      const at = top;
      top += l.length * LINE + GAP;
      return (
        <text key={`${c.x}${i}`} textAnchor="middle" fontSize={20} fontWeight={800} fill={C.ink}>
          {l.map((t, j) => (
            <tspan key={j} x={c.x} y={at + j * LINE + 19}>
              {t}
            </tspan>
          ))}
        </text>
      );
    });
  });
}

/** Two- or three-set Venn diagram; items are written in their regions. */
export function VennSVG({ sets, regions }: { sets: string[]; regions: Record<string, (string | number)[]> }) {
  const three = sets.length === 3;
  const W = 640;
  const H = three ? 520 : 400;
  const r = three ? 150 : 160;
  const centres = three
    ? [
        { x: 240, y: 200 },
        { x: 400, y: 200 },
        { x: 320, y: 330 },
      ]
    : [
        { x: 230, y: 205 },
        { x: 410, y: 205 },
      ];
  const anchor: Record<string, { x: number; y: number }> = three
    ? { A: { x: 180, y: 160 }, B: { x: 460, y: 160 }, C: { x: 320, y: 420 }, AB: { x: 320, y: 140 }, AC: { x: 235, y: 300 }, BC: { x: 405, y: 300 }, ABC: { x: 320, y: 245 }, outside: { x: 560, y: 470 } }
    : { A: { x: 150, y: 205 }, B: { x: 490, y: 205 }, AB: { x: 320, y: 205 }, outside: { x: 560, y: 370 } };
  const colours = [C.ten, C.one, C.hundred];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={`Venn diagram: ${sets.join(", ")}`}>
      <rect x={4} y={4} width={W - 8} height={H - 8} rx={14} fill="#fff" stroke={C.ink} strokeWidth={3} />
      {centres.map((c, i) => (
        <g key={i}>
          <circle cx={c.x} cy={c.y} r={r} fill={colours[i]} fillOpacity={0.12} stroke={colours[i]} strokeWidth={4} />
        </g>
      ))}
      {sets.map((s, i) => (
        <text key={s} x={i === 2 ? 320 : i === 0 ? 120 : 520} y={i === 2 ? H - 18 : 36} textAnchor="middle" fontSize={22} fontWeight={900} fill={colours[i]}>
          {s}
        </text>
      ))}
      {Object.entries(regions).map(([k, items]) => {
        const a = anchor[k];
        if (!a) return null;
        if (items.some((it) => String(it).length > 4)) return <VennWords key={k} items={items} x={a.x} bottom={k === "outside" ? H - 18 : undefined} y={a.y} max={three || k.length === 2 ? 11 : 14} left={k === "outside" ? W - a.x : undefined} />;
        const cols = Math.min(3, items.length);
        return items.map((it, i) => (
          <text
            key={`${k}${i}`}
            x={a.x + ((i % cols) - (cols - 1) / 2) * 46}
            y={a.y + (Math.floor(i / cols) - (Math.ceil(items.length / cols) - 1) / 2) * 30 + 8}
            textAnchor="middle"
            fontSize={22}
            fontWeight={800}
            fill={C.ink}
          >
            {it}
          </text>
        ));
      })}
    </svg>
  );
}

export function CarrollView({ cols, rows, cells }: { cols: [string, string]; rows: [string, string]; cells: (string | number)[][][] }) {
  return (
    <div className="visual v-table-wrap">
      <table className="v-table v-carroll">
        <thead>
          <tr>
            <th />
            <th scope="col">{cols[0]}</th>
            <th scope="col">{cols[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri}>
              <th scope="row">{r}</th>
              {[0, 1].map((ci) => (
                <td key={ci}>{(cells[ri]?.[ci] ?? []).join("  ")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const paragraphs = (text: string) => text.split(/\n\s*\n/);

/** A reading passage: paragraphs split on blank lines, comfortable line length. */
export function PassageView({ text, title, read }: { text: string; title?: string; read?: boolean }) {
  if (read) return <SpokenPassage text={text} title={title} />;
  return (
    <article className="visual v-passage">
      {title && <h3>{title}</h3>}
      {paragraphs(text).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </article>
  );
}

/** A passage Pip reads aloud, a sentence at a time (speech engines cut off long texts), with that sentence lit up. */
function SpokenPassage({ text, title }: { text: string; title?: string }) {
  const [at, setAt] = useState(-1);
  const auto = useContext(AutoRead);
  const paras = paragraphs(text).map((p) => splitText(p, "sentence"));
  const lines = paras.flatMap((p) => p.units);
  const stop = useRef<() => void>(undefined);
  useEffect(() => {
    if (auto) stop.current = readInTurn(lines, setAt);
    return () => stop.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each text
  }, [text, auto]);
  const starts = paras.map((_, i) => paras.slice(0, i).reduce((n, p) => n + p.units.length, 0));
  return (
    <article className="visual v-passage">
      {title && <h3>{title}</h3>}
      {paras.map((p, i) => (
        <p key={i}>
          {p.pieces.map((x, k) => (
            <span key={k} className={x.unit !== undefined && starts[i] + x.unit === at ? "v-reading" : undefined}>
              {x.text}
            </span>
          ))}
        </p>
      ))}
      <button
        type="button"
        className="btn btn-soft v-audio"
        onClick={() => {
          stop.current?.();
          stopSpeaking();
          stop.current = readInTurn(lines, setAt);
        }}
      >
        <span aria-hidden>🔊</span> Read it to me
      </button>
    </article>
  );
}

/** Words with some parts coloured and underlined (colour is never the only cue). */
export function MarkedView({ text, label }: { text: string; label?: string }) {
  return (
    <figure className="visual v-marked">
      {markedLines(text).map((parts, i) => (
        <p key={i}>{parts.map((x, k) => (x.tone ? <mark key={k} data-tone={x.tone}>{x.text}</mark> : <span key={k}>{x.text}</span>))}</p>
      ))}
      {label && <figcaption>{label}</figcaption>}
    </figure>
  );
}

/** Icon files sit beside the page (public/icons), at whatever address the site is hosted. */
export const iconUrl = (icon: IconName) => `${import.meta.env.BASE_URL}icons/${icon}.svg`;

export function DiagramEl({ e }: { e: DiagramElement }) {
  const fill = (f?: string) => f ?? "none";
  const stroke = (s?: string) => s ?? C.ink;
  switch (e.el) {
    case "rect":
      return <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={e.r} fill={fill(e.fill)} stroke={stroke(e.stroke)} strokeWidth={3} />;
    case "circle":
      return <circle cx={e.x} cy={e.y} r={e.r} fill={fill(e.fill)} stroke={stroke(e.stroke)} strokeWidth={3} />;
    case "ellipse":
      return <ellipse cx={e.x} cy={e.y} rx={e.rx} ry={e.ry} fill={fill(e.fill)} stroke={stroke(e.stroke)} strokeWidth={3} />;
    case "line":
      return (
        <line
          x1={e.x1}
          y1={e.y1}
          x2={e.x2}
          y2={e.y2}
          stroke={stroke(e.stroke)}
          strokeWidth={e.width ?? 3}
          strokeLinecap={e.width ? "round" : undefined}
          strokeDasharray={e.dashed ? "8 6" : undefined}
          markerEnd={e.arrow ? "url(#v-arrow)" : undefined}
        />
      );
    case "path":
      return <path d={e.d} fill={fill(e.fill)} stroke={stroke(e.stroke)} strokeWidth={e.width ?? 3} strokeLinecap="round" strokeLinejoin="round" />;
    case "icon": {
      const turn = `translate(${e.x} ${e.y})${e.rotate ? ` rotate(${e.rotate})` : ""}${e.flip ? " scale(-1 1)" : ""}`;
      return <image href={iconUrl(e.icon)} x={-e.size / 2} y={-e.size / 2} width={e.size} height={e.size} transform={turn} />;
    }
    case "polygon":
      return <polygon points={e.points.map((p) => p.join(",")).join(" ")} fill={fill(e.fill)} stroke={stroke(e.stroke)} strokeWidth={3} />;
    case "text":
      return (
        <text x={e.x} y={e.y} fontSize={e.size ?? 18} fontWeight={700} textAnchor={e.anchor ?? "middle"} fill={C.ink}>
          {e.text}
        </text>
      );
  }
}

/** The arrowhead diagram lines use. Put once inside each <svg> that draws DiagramEl. */
export const ArrowDefs = () => (
  <defs>
    <marker id="v-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill={C.ink} />
    </marker>
  </defs>
);

/** Simple diagrams drawn from data (circuits, cells, apparatus) — no image files needed. */
export function DiagramSVG({ w, h, elements, label }: { w: number; h: number; elements: DiagramElement[]; label?: string }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" role="img" aria-label={label ?? "diagram"}>
      <ArrowDefs />
      {elements.map((e, i) => (
        <DiagramEl key={i} e={e} />
      ))}
    </svg>
  );
}

/** A speaker button that reads `say` aloud (browser speech synthesis). */
export function AudioButton({ say, label = "Listen", big = false, auto = false }: { say: string; label?: string; big?: boolean; auto?: boolean }) {
  const inWidget = useContext(AutoRead);
  useEffect(() => {
    if (auto && inWidget) return readInTurn([say], () => {});
  }, [say, auto, inWidget]);
  return (
    <button
      type="button"
      className={`btn btn-soft v-audio ${big ? "v-audio-big" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        void speak(say);
      }}
      aria-label={`${label} (plays sound)`}
    >
      <span aria-hidden>🔊</span> {label}
    </button>
  );
}

export function MoreVisualView({ visual, render }: { visual: MoreVisual; render: (v: Visual) => React.ReactNode }) {
  const v = visual;
  switch (v.kind) {
    case "clock":
      return <ClockView {...v} />;
    case "coins":
      return <CoinsView coins={v.coins} total={v.total} />;
    case "fraction":
      return (
        <div className={`visual v-fraction v-fraction-${v.shape ?? "rect"}`}>
          <FractionShapeSVG shape={v.shape} parts={v.parts} rows={v.rows} shaded={v.shaded} />
          {v.label && <div className="v-fine">{v.label}</div>}
        </div>
      );
    case "fraction_wall":
      return (
        <div className="visual v-wall">
          <FractionWallSVG rows={v.rows} shaded={v.shaded} labels={v.labels} />
        </div>
      );
    case "bar_model":
      return <BarModelView bars={v.bars} />;
    case "ruler":
    case "scale":
    case "jug":
    case "thermometer":
      return <GaugeView {...v} />;
    case "protractor":
      return (
        <div className="visual v-protractor">
          <ProtractorSVG angle={v.angle} from={v.from} />
        </div>
      );
    case "bar_chart":
      return (
        <div className="visual v-chart">
          <BarChartSVG {...v} />
          {v.series && v.series.length > 1 && (
            <div className="v-legend">
              {v.series.map((s, i) => (
                <span key={s.name}>
                  <i style={{ background: ["#3b82f6", "#fb923c", "#22c55e", "#a855f7", "#ec4899", "#0ea5e9"][i % 6] }} /> {s.name}
                </span>
              ))}
            </div>
          )}
        </div>
      );
    case "pictogram":
      return <PictogramView {...v} keyValue={v.key} />;
    case "tally_chart":
      return <TallyChartView {...v} />;
    case "block_diagram":
      return (
        <div className="visual v-chart">
          <BlockDiagramSVG {...v} />
        </div>
      );
    case "dot_plot":
      return (
        <div className="visual v-chart">
          <DotPlotSVG {...v} />
        </div>
      );
    case "pie_chart":
      return <PieChartSVG {...v} />;
    case "line_graph":
      return <LineGraphSVG {...v} />;
    case "stem_leaf":
      return <StemLeafView values={v.values} stem={v.stem} keyText={v.key} />;
    case "table":
      return <TableView header={v.header} rows={v.rows} caption={v.caption} rowPics={v.rowPics} headerPics={v.headerPics} />;
    case "venn":
      return (
        <div className="visual v-venn">
          <VennSVG sets={v.sets} regions={v.regions} />
        </div>
      );
    case "carroll":
      return <CarrollView cols={v.cols} rows={v.rows} cells={v.cells} />;
    case "grid":
      return (
        <div className="visual v-grid">
          <GridSVG grid={v} />
        </div>
      );
    case "shape":
      return (
        <div className="visual v-shape">
          <ShapeSVG shape={v.shape} rotate={v.rotate} tone={v.tone} marks={v.marks} />
          {v.label && <div className="v-fine">{v.label}</div>}
        </div>
      );
    case "passage":
      return <PassageView text={v.text} title={v.title} read={v.read} />;
    case "marked":
      return <MarkedView text={v.text} label={v.label} />;
    case "diagram":
      return (
        <div className="visual v-diagram" style={{ "--wide": v.w / v.h } as CSSProperties}>
          <DiagramSVG {...v} />
        </div>
      );
    case "tree":
      return (
        <div className="visual v-tree">
          <TreeSVG branches={v.branches} outcomes={v.outcomes} />
        </div>
      );
    case "box_plot":
      return (
        <div className="visual v-chart">
          <BoxPlotSVG rows={v.rows} min={v.min} max={v.max} step={v.step} label={v.label} />
        </div>
      );
    case "histogram":
      return (
        <div className="visual v-chart">
          <HistogramSVG {...v} />
        </div>
      );
    case "figure":
      return (
        <div className="visual v-figure">
          <FigureSVG figure={v} />
        </div>
      );
    case "solid":
      return <SolidVisual {...v} />;
    case "picture":
      return (
        <div className="visual v-picture">
          <img src={v.src} alt={v.alt} />
        </div>
      );
    case "icon":
      return (
        <figure className="visual v-icon">
          <img src={iconUrl(v.icon)} alt={v.alt ?? v.label ?? v.icon.replace(/-/g, " ")} draggable={false} />
          {v.label && <figcaption>{v.label}</figcaption>}
        </figure>
      );
    case "audio":
      return <AudioButton say={v.say} label={v.label} auto={v.auto} big />;
    case "row":
      return <div className="v-row">{v.items.map((x, i) => <div key={i}>{render(x)}</div>)}</div>;
    case "pictures":
      return <PicturesView v={v} />;
    case "picture_scene":
      return <PictureSceneView v={v} />;
    case "balance":
      return <BalanceView v={v} />;
    case "code":
      return <CodeView v={v} />;
    case "screen":
      return <ScreenView v={v} />;
    case "fingers":
      return <FingersView v={v} />;
    case "unit_measure":
      return (
        <div className="visual v-unit-measure">
          <UnitMeasureSVG {...v} />
        </div>
      );
    case "written":
      return (
        <div className="visual v-written">
          <WrittenSVG layout={writtenLayout(v.method, v.a, v.b)} upTo={v.show === "question" ? 0 : (v.upTo ?? Infinity)} />
        </div>
      );
    case "flash":
      return <FlashView v={v} render={render} />;
  }
}
