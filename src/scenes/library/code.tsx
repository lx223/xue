// CodeRun: a block program runs, one block at a time. The block being run is ringed, the robot moves on its grid,
// and what the program says or keeps in its variables is written underneath.
import { blockText, codeRows, exprText, runProgram, type CodeBlock, type RunResult, type World } from "../../core/code/program";
import { ANSWERS_SCHEMA, INPUTS_SCHEMA, PROGRAM_SCHEMA, WORLD_SCHEMA } from "../../core/code/schema";
import type { Env } from "../../core/items/expr";
import { check, s } from "../../core/schema";
import { CodeList, poseOf, WorldSVG, worldWidth } from "../../visuals/code";
import { defineScene, Layer, Stage, type SceneInput } from "../common";
import { useTimeline } from "../timeline";
import { FitBox } from "./generic";

type CodeRunP = { code: CodeBlock[]; world?: World; inputs?: Env; answers?: (number | string)[]; caption?: string };

/** Which step is showing at this frame: 0 = not started, k = the k-th block has begun. Leaves time to look at each end. */
export function stepAt(frame: number, frames: number, steps: number): number {
  const lead = Math.min(24, frames * 0.15);
  const per = (frames - lead * 2) / Math.max(1, steps);
  return Math.max(0, Math.min(steps, Math.floor((frame - lead) / per) + 1));
}

/** The words under the program: what it has said, or what its variables (and inputs) hold. */
export function statusLine(run: RunResult, step: number, inputs?: Env): string {
  const at = step > 0 ? run.trace[step - 1] : undefined;
  const said = at?.out.at(-1);
  const vars = Object.entries({ ...inputs, ...at?.vars }).map(([k, v]) => `${exprText(k)}: ${v}`);
  return [...vars, ...(said ? [`→ ${said}`] : [])].join("   ");
}

const CodeRun: React.FC<SceneInput<CodeRunP>> = ({ props }) => {
  const { frame, frames } = useTimeline();
  const run = runProgram(props.code, props);
  const step = stepAt(frame, frames, run.trace.length);
  const at = step > 0 ? run.trace[step - 1] : undefined;
  const status = statusLine(run, step, props.inputs);
  const talks = run.out.length > 0 || Object.keys(run.vars).length > 0 || Object.keys(props.inputs ?? {}).length > 0;
  const now = codeRows(props.code).find((r) => r.path === at?.path)?.block;
  return (
    <Layer>
      <Stage caption={props.caption ?? (props.world && !talks && now ? blockText(now) : undefined)}>{null}</Stage>
      <div className="scene-visual" data-kind="code">
        <FitBox>
          <div className="visual v-code">
            <CodeList code={props.code} highlight={at?.path} />
            {(props.world || talks) && (
              <div>
                {props.world && (
                  <div className="v-world" style={{ width: worldWidth(props.world) }}>
                    <WorldSVG world={props.world} robot={at && poseOf(at)} trail={at?.trail} taken={at?.stars} />
                  </div>
                )}
                {talks && (
                  <p className="w-code-said" style={{ width: 340, minHeight: 56 }}>
                    {status || " "}
                  </p>
                )}
              </div>
            )}
          </div>
        </FitBox>
      </div>
    </Layer>
  );
};

export const scenes = [
  defineScene<CodeRunP>({
    name: "CodeRun",
    description:
      "A block program running, one block at a time: {code, world?, inputs?, answers?, caption?}. Give it about a second for each block that runs.",
    params: s.custom("CodeRun params", (v, p) => {
      const out = check(s.obj({ code: PROGRAM_SCHEMA, world: s.opt(WORLD_SCHEMA), inputs: s.opt(INPUTS_SCHEMA), answers: s.opt(ANSWERS_SCHEMA), caption: s.opt(s.str()) }), v, p);
      if (out.length) return out;
      const c = v as CodeRunP;
      if (!c.code.length) return [`${p}.code: needs a block`];
      try {
        const r = runProgram(c.code, c);
        return r.endless ? [`${p}.code: never stops`] : r.trace.length > 40 ? [`${p}.code: runs ${r.trace.length} blocks; at most 40 can be followed`] : [];
      } catch (e) {
        return [`${p}.code: ${(e as Error).message}`];
      }
    }),
    component: CodeRun,
  }),
];
