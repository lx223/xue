import type { Rep, UnitId } from "../curriculum/types";
import type { Answer, AnswerCheck, WidgetSpec } from "../content/types";
import type { Schema } from "../schema";
import type { Rng } from "../util/rng";

export interface Item {
  id: string;
  unit: UnitId;
  kind: string; // generator name
  rep: Rep;
  prompt: string; // shown on screen
  say: string; // read aloud
  widget: WidgetSpec;
  answer: Answer; // what a perfect child submits
  check?: AnswerCheck; // how to compare; inferred from `answer` (and the widget) when absent
  answerText: string; // how the right answer is said, e.g. "4 tens and 7 ones"
  explain: string; // worked answer, said after a wrong second try
  /** Name the misconception behind a wrong response, if recognisable. */
  diagnose(response: Answer): string | undefined;
  /** For checking content: a sample wrong response per misconception id that `diagnose` must recognise. */
  examples?: Record<string, Answer>;
  /** Rule ids marked `overlapOk`: their wrong answer is meant to equal a shown number or the answer ± 1. */
  lintOk?: string[];
  /** Names the question when its cards can come in any order, so one round doesn't ask it twice. */
  key?: string;
  /** For content:check (round 9): the template's variables for this item (band-3 trap `when`, option `isRight`). */
  vars?: Record<string, unknown>;
  /** For content:check (round 9): how many options the template listed, before equal ones were merged. */
  optionsAuthored?: number;
}

export interface GeneratorInput {
  rng: Rng;
  unit: UnitId;
  params: Record<string, unknown>;
  seq: number;
  band?: number; // difficulty band 1–3 from the item spec or the knowledge point
}

/** Generators are code: numbers come from code and answers are computed by code, never by a model. */
export type Generator = (input: GeneratorInput) => Item;

/**
 * A registered generator. Modules in src/core/items/generators/ export `generators: GeneratorDef[]`
 * and are discovered automatically.
 */
export interface GeneratorDef {
  name: string;
  generate: Generator;
  /** Params a pack may pass; checked when packs load. */
  params: Schema;
  /** What a lesson pack needs of these params beyond their schema. The end of a journey asks one question, so it doesn't. */
  packProblems?(params: Record<string, unknown>): string[];
  /** Misconception ids this generator can emit for these params. Packs must explain each one. */
  emits(params: Record<string, unknown>): string[];
  /** What band 3 makes harder, when the content:check difficulty measure can't see it (see core/content/lint.ts). */
  band3Trap?: string;
  /** Representations it can produce for these params (documentation + pack checks). */
  reps?(params: Record<string, unknown>): Rep[];
}
