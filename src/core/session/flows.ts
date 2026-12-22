// Flows are config: an ordered list of stages plus branch rules. Change the flow here, not in the stages.
import type { StageName } from "../events/types";
import type { FlowName } from "../planner/planner";
import { line } from "../buddy/lines";
import { STAGES } from "../stages/stages";
import type { StageContext, Step, StepResponse } from "../stages/types";

export const FLOWS: Record<FlowName, StageName[]> = {
  learn: ["check", "teach", "practise", "quiz", "reflect"],
  relearn: ["teach", "practise", "quiz", "reflect"],
  review: ["revisit"],
  again: ["teach", "practise"],
};

type BranchAction =
  | { do: "next" }
  | { do: "end" } // stop this flow
  | { do: "retry"; stages: { stage: StageName; reteach?: boolean }[]; max: number; say: "quiz_fail_retry" };

export const BRANCHES: Partial<Record<StageName, Record<string, BranchAction>>> = {
  check: { known: { do: "end" }, step_back: { do: "end" }, teach: { do: "next" } },
  quiz: {
    pass: { do: "next" },
    fail: {
      do: "retry",
      stages: [{ stage: "teach", reteach: true }, { stage: "practise" }, { stage: "quiz" }],
      max: 1,
      say: "quiz_fail_retry",
    },
  },
};

export type FlowResult = "known" | "step_back" | "secure" | "struggling" | "pass" | "fail" | "done";

/** Run a flow for one unit, applying branch rules. */
export function* runFlow(flow: FlowName, ctx: StageContext): Generator<Step, FlowResult, StepResponse> {
  let quizOutcome: string | undefined;
  for (const name of FLOWS[flow]) {
    const outcome = yield* STAGES[name].run(ctx);
    if (name === "quiz") quizOutcome = outcome;
    if (name === "revisit") return outcome as "pass" | "fail";

    const rule = BRANCHES[name]?.[outcome] ?? { do: "next" };
    if (rule.do === "end") return outcome as FlowResult;
    if (rule.do === "retry") {
      for (let r = 0; r < rule.max && quizOutcome !== "pass"; r++) {
        yield { kind: "say", mood: "happy", line: line(ctx.lines, rule.say, ctx.rng, { name: ctx.child.name }) };
        for (const s of rule.stages) {
          const o = yield* STAGES[s.stage].run(ctx, { reteach: s.reteach });
          if (s.stage === "quiz") quizOutcome = o;
        }
      }
      if (quizOutcome !== "pass") {
        ctx.log({ type: "flagged_for_parent", unit: ctx.unit.id, reason: "failed quiz twice" });
        yield { kind: "say", mood: "happy", line: line(ctx.lines, "quiz_fail_again", ctx.rng, { name: ctx.child.name }) };
      }
    }
  }
  return quizOutcome === "pass" ? "secure" : quizOutcome === "fail" ? "struggling" : "done";
}
