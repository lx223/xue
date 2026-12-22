// Block programs and the robot's grid (computing). One drawing for the `code` visual, the CodeRun scene and the
// code-read / code-build widgets. What a program does comes from src/core/code/program.ts, never from here.
import { blockIcon, blockText, codeRows, inputsText, programText, runProgram, worldText, type Cell, type CodeBlock, type CodeRow, type Dir, type World } from "../core/code/program";
import type { Visual } from "../core/content/types";
import type { Env } from "../core/items/expr";
import { C } from "./palette";
import "./code.css";

/** Block families share a colour; the words and icon say the same thing. */
const FAMILY: Record<CodeBlock["do"], string> = {
  when: "event", move: "motion", back: "motion", left: "motion", right: "motion", go: "motion", say: "output", act: "output",
  set: "data", change: "data", ask: "input", repeat: "control", until: "control", if: "control",
};

export function BlockFace({ block }: { block: CodeBlock }) {
  const icon = blockIcon(block);
  return (
    <>
      {icon && (
        <span className="cb-icon" aria-hidden>
          {icon}
        </span>
      )}
      <span className="cb-text">{blockText(block)}</span>
    </>
  );
}

export const blockClass = (b: CodeBlock) => `cb cb-${FAMILY[b.do]}`;

/** A program as a stack of blocks. Blocks inside a repeat or an if are set in, with a bar down their side. */
export function CodeList({
  code,
  highlight,
  onTap,
  picked,
  label,
  inputs,
}: {
  code: CodeBlock[];
  highlight?: string;
  onTap?: (row: CodeRow) => void;
  picked?: string;
  label?: string;
  /** What the program is given, written above it. */
  inputs?: Env;
}) {
  const list = (
    <ol className="cb-list" aria-label={label ?? `program: ${programText(code)}`}>
      {codeRows(code).map((r) => {
        const cls = `${r.block ? blockClass(r.block) : "cb cb-control cb-else"} ${highlight === r.path ? "cb-now" : ""} ${picked === r.path ? "cb-picked" : ""}`;
        const face = r.block ? <BlockFace block={r.block} /> : <span className="cb-text">else</span>;
        return (
          <li key={r.path} style={{ ["--depth" as string]: r.depth }} className="cb-row">
            {onTap && r.block ? (
              <button type="button" className={cls} aria-pressed={picked === r.path} onClick={() => onTap(r)}>
                {face}
              </button>
            ) : (
              <span className={cls}>{face}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
  if (!inputs || !Object.keys(inputs).length) return list;
  return (
    <div className="cb-given">
      <p className="cb-in">{inputsText(inputs)}</p>
      {list}
    </div>
  );
}

const S = 80; // one square
const ANGLE: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };

/** The robot from above: two wheels, two eyes and a nose at the front. */
function Robot({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x * S + S / 2} ${y * S + S / 2}) rotate(${angle})`}>
      <rect x={-31} y={-14} width={9} height={30} rx={4} fill={C.ink} />
      <rect x={22} y={-14} width={9} height={30} rx={4} fill={C.ink} />
      <path d="M 0 -35 L 12 -20 L -12 -20 Z" fill={C.gold} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      <rect x={-23} y={-22} width={46} height={48} rx={13} fill={C.pip} stroke={C.ink} strokeWidth={3} />
      <circle cx={-9} cy={-9} r={6} fill="#fff" stroke={C.ink} strokeWidth={2} />
      <circle cx={9} cy={-9} r={6} fill="#fff" stroke={C.ink} strokeWidth={2} />
      <circle cx={-9} cy={-11} r={2.6} fill={C.ink} />
      <circle cx={9} cy={-11} r={2.6} fill={C.ink} />
    </g>
  );
}

export interface RobotPose {
  x: number;
  y: number;
  angle: number; // degrees, 0 = up
}
export const poseOf = (r: { x: number; y: number; dir: Dir }): RobotPose => ({ x: r.x, y: r.y, angle: ANGLE[r.dir] });

export function WorldSVG({
  world,
  robot,
  trail,
  taken = [],
  picked,
  onTap,
  label,
}: {
  world: World;
  robot?: RobotPose;
  trail?: Cell[];
  /** Stars already picked up. */
  taken?: Cell[];
  picked?: { x: number; y: number };
  onTap?: (c: { x: number; y: number }) => void;
  label?: string;
}) {
  const W = world.cols * S;
  const H = world.rows * S;
  const mid = ([x, y]: Cell) => [x * S + S / 2, y * S + S / 2] as const;
  const at = robot ?? poseOf({ x: world.start[0], y: world.start[1], dir: world.dir ?? "right" });
  const has = (xs: Cell[] | undefined, x: number, y: number) => !!xs?.some((c) => c[0] === x && c[1] === y);
  const what = (x: number, y: number) =>
    [has(world.walls, x, y) && "wall", has(world.stars, x, y) && "star", world.goal?.[0] === x && world.goal[1] === y && "flag", at.x === x && at.y === y && "robot"].filter(Boolean).join(", ");
  return (
    <svg
      viewBox={`-3 -3 ${W + 6} ${H + 6}`}
      width="100%"
      height="100%"
      role={onTap ? "group" : "img"}
      aria-label={label ?? worldText(world)}
      style={{ aspectRatio: `${W + 6} / ${H + 6}` }}
    >
      <rect x={0} y={0} width={W} height={H} rx={8} fill="#fff" />
      {Array.from({ length: world.cols * world.rows }, (_, i) => {
        const x = i % world.cols;
        const y = Math.floor(i / world.cols);
        return <rect key={i} x={x * S} y={y * S} width={S} height={S} fill={(x + y) % 2 ? "#fff" : "#f3f7fb"} stroke="#cbd5e1" strokeWidth={2} />;
      })}
      {world.walls?.map(([x, y]) => (
        <g key={`w${x},${y}`} transform={`translate(${x * S} ${y * S})`}>
          <rect x={4} y={4} width={S - 8} height={S - 8} rx={6} fill="#b45309" stroke={C.ink} strokeWidth={3} />
          <path d={`M4 28 H76 M4 52 H76 M40 4 V28 M22 28 V52 M58 28 V52 M40 52 V76`} stroke="#fde68a" strokeWidth={3} />
        </g>
      ))}
      {world.goal && (
        <g transform={`translate(${world.goal[0] * S} ${world.goal[1] * S})`}>
          <path d="M26 68 V12" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
          <path d="M28 13 L 62 25 L 28 38 Z" fill="#ef4444" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
        </g>
      )}
      {world.stars
        ?.filter((c) => !taken.some((t) => t[0] === c[0] && t[1] === c[1]))
        .map(([x, y]) => (
          <path key={`s${x},${y}`} transform={`translate(${x * S + 15} ${y * S + 14}) scale(0.5)`} d="M50 8 L 61 38 L 94 40 L 68 60 L 77 92 L 50 74 L 23 92 L 32 60 L 6 40 L 39 38 Z" fill="#facc15" stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
        ))}
      {trail && trail.length > 1 && (
        <polyline
          points={trail.map((c) => mid(c).join(",")).join(" ")}
          fill="none"
          stroke={world.pen ? "#7c3aed" : C.gold}
          strokeWidth={world.pen ? 8 : 6}
          strokeDasharray={world.pen ? undefined : "4 12"}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <Robot {...at} />
      {onTap &&
        Array.from({ length: world.cols * world.rows }, (_, i) => {
          const x = i % world.cols;
          const y = Math.floor(i / world.cols);
          const on = picked?.x === x && picked.y === y;
          const extra = what(x, y);
          return (
            <rect
              key={`t${i}`}
              className="cb-cell"
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={`column ${x + 1}, row ${y + 1}${extra ? ` (${extra})` : ""}`}
              data-cell={`${x},${y}`}
              x={x * S + 4}
              y={y * S + 4}
              width={S - 8}
              height={S - 8}
              rx={10}
              fill={on ? "#fde68a" : "transparent"}
              fillOpacity={on ? 0.55 : 1}
              stroke={on ? C.gold : "transparent"}
              strokeWidth={7}
              onClick={() => onTap({ x, y })}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onTap({ x, y });
              }}
            />
          );
        })}
    </svg>
  );
}

/** Whole pixels per square, so a big grid stays a sensible size and a small one isn't blown up. */
export const worldWidth = (w: World) => Math.min(380, w.cols * 76);

export function CodeView({ v }: { v: Extract<Visual, { kind: "code" }> }) {
  const run = v.ran && v.code && v.world ? runProgram(v.code, { world: v.world, inputs: v.inputs }) : undefined;
  return (
    <div className="visual v-code">
      {v.code && v.code.length > 0 && <CodeList code={v.code} highlight={v.highlight} label={v.label} inputs={v.inputs} />}
      {v.world && (
        <div className="v-world" style={{ width: worldWidth(v.world) }}>
          <WorldSVG world={v.world} robot={run && poseOf(run)} trail={run?.trail} taken={run?.stars} />
        </div>
      )}
    </div>
  );
}
