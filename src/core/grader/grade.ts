// Grading: compare a response with the expected answer under an AnswerCheck, then name the misconception.
import type { Answer, AnswerCheck } from "../content/types";
import type { Item } from "../items/types";
import { defaultCheck } from "../content/schemas";
import { equationsMatch, expressionsMatch, sentenceFormOk } from "./algebra";
import { isPointList, onLine, polygonsMatch, samePoints } from "./geometry";
import { fractionsEqual, ratiosEqual, standardEqual, surdsEqual } from "./exact";
import { sameInequality, sameSolutions } from "./solutions";
import { coinsTotal, fewestCoins } from "./money";
import { evaluate, type Value } from "../items/expr";
import { isProgram, programProblem } from "../code/program";
import { isCircuit, unmetGoal as unmetCircuitGoal } from "../circuit/circuit";
import { isDataWork, unmetGoal as unmetDataGoal } from "../database/database";
import { isDeskWork, unmetGoal as unmetDeskGoal } from "../files/files";
import { unmetGoal as unmetMadeGoal } from "../making/making";
import { isLightWork, unmetGoal as unmetLightGoal } from "../light/light";
import { isMagnetWork, unmetGoal as unmetMagnetGoal } from "../magnets/magnets";
import { isSheetWork, unmetGoal as unmetSheetGoal } from "../sheet/sheet";
import { isDoc, readDoc, unmetGoal } from "../doc/doc";
import { clean, sf as roundSf } from "../items/maths";

export interface Grade {
  correct: boolean;
  misconception?: string;
  nearMiss: boolean;
}

const isTensOnes = (a: unknown): a is { tens: number; ones: number; hundreds?: number } =>
  typeof a === "object" && a !== null && !Array.isArray(a) && "tens" in a && "ones" in a;
const isPoint = (a: unknown): a is { x: number; y: number } =>
  typeof a === "object" && a !== null && !Array.isArray(a) && "x" in a && "y" in a;
const isObj = (a: unknown): a is Record<string, unknown> => typeof a === "object" && a !== null && !Array.isArray(a);
export const isTime = (a: unknown): a is { h: number; m: number } => isObj(a) && typeof a.h === "number" && typeof a.m === "number";
export const isFraction = (a: unknown): a is { n: number; d: number } => isObj(a) && typeof a.n === "number" && typeof a.d === "number";
export const isDims = (a: unknown): a is { rows: number; cols: number } => isObj(a) && typeof a.rows === "number" && typeof a.cols === "number";

/** Minutes past midnight, folded onto a 12-hour face unless hour24. */
export const timeMinutes = (t: { h: number; m: number }, hour24 = false) => ((t.h % (hour24 ? 24 : 12)) * 60 + t.m) % (hour24 ? 1440 : 720);

/** The check used when an item doesn't declare one, from the shape of the expected answer. */
export function inferCheck(expected: Answer): AnswerCheck {
  if (typeof expected === "number") return { kind: "number" };
  if (typeof expected === "string") return { kind: "choice" };
  if (isPointList(expected)) return { kind: "points" };
  if (isProgram(expected) && expected.length) return { kind: "program" };
  if (Array.isArray(expected)) return expected.every(Array.isArray) && expected.length ? { kind: "pairs" } : { kind: "list" };
  if (isTensOnes(expected)) return { kind: "tens_ones" };
  if (isPoint(expected)) return { kind: "point" };
  if (isTime(expected)) return { kind: "time" };
  if (isFraction(expected)) return { kind: "fraction" };
  if (isDims(expected)) return { kind: "array" };
  return { kind: "choice" };
}

export const toNumber = (r: unknown): number | undefined => {
  if (typeof r === "number") return Number.isFinite(r) ? r : undefined;
  if (typeof r === "string") {
    const t = r.trim().replace(/,/g, "").replace(/^−/, "-");
    return t !== "" && !isNaN(Number(t)) ? Number(t) : undefined;
  }
  return undefined;
};

export interface TextOptions {
  caseSensitive?: boolean;
  /** Keep punctuation significant (apostrophes, commas, hyphens). A final full stop etc. is still ignored. */
  keepPunctuation?: boolean;
  /** Round 9, with keepPunctuation: "any" accepts a space for a hyphen ("ninety three" = "ninety-three"). Default
   * "strict" there (the hyphen is being taught); without keepPunctuation hyphens never matter. */
  hyphens?: "any" | "strict";
  /** Round 9: "keep" makes a final full stop / ! / ? count too (default "ignore", for typed text answers). */
  finalPunctuation?: "ignore" | "keep";
}

/** Text normalisation for typed answers: case, spaces, hyphens, curly quotes, trailing punctuation. */
export function normaliseText(v: unknown, opts: TextOptions = {}): string {
  let t = String(v ?? "")
    .normalize("NFKC")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"');
  if (!opts.caseSensitive) t = t.toLowerCase();
  if (!opts.keepPunctuation) t = t.replace(/[-–—_]/g, " ").replace(/[.,!?;:"]/g, "");
  else {
    if (opts.hyphens === "any") t = t.replace(/\s*[-–—]\s*/g, " ");
    if (opts.finalPunctuation === "ignore") t = t.replace(/[\s.,!?;:]+$/, "");
  }
  return t.replace(/\s+/g, " ").trim();
}

const atom = (v: unknown) => {
  const n = toNumber(v);
  return n !== undefined ? `#${n}` : normaliseText(v);
};

/** Lists equal when the values in each group of positions may come in any order (e.g. "{0} + {1} = 10"). */
export function sameUpToOrder(expected: unknown, response: unknown, groups: true | number[][]): boolean {
  if (!Array.isArray(expected) || !Array.isArray(response) || expected.length !== response.length) return false;
  const gs = groups === true ? [expected.map((_, i) => i)] : groups;
  const grouped = new Set(gs.flat());
  if (expected.some((e, i) => !grouped.has(i) && atom(e) !== atom(response[i]))) return false;
  const bag = (xs: unknown[], g: number[]) => g.map((i) => atom(xs[i])).sort().join("|");
  return gs.every((g) => bag(expected, g) === bag(response, g));
}

function equalUnder(check: AnswerCheck, expected: unknown, response: unknown): boolean {
  switch (check.kind) {
    case "number": {
      const e = toNumber(expected);
      const r = toNumber(response);
      if (e === undefined || r === undefined) return false;
      if (check.dp !== undefined || check.sf !== undefined) {
        const want = check.sf !== undefined ? roundSf(e, check.sf) : Math.round(clean(e * 10 ** check.dp!)) / 10 ** check.dp!;
        return Math.abs(want - r) <= 1e-9 * Math.max(1, Math.abs(want));
      }
      return Math.abs(e - r) <= (check.tolerance ?? 0) + 1e-9;
    }
    case "roots":
      return sameSolutions(expected, response, check);
    case "inequality":
      return sameInequality(expected, response, check);
    case "program":
      return isProgram(expected) && !programProblem(expected, response, check);
    case "document":
    case "circuit":
    case "magnets":
    case "light":
    case "files":
    case "made":
    case "sheet":
    case "data":
      return !missingGoal(check, response);
    case "rule":
      try {
        return !!evaluate(check.when, { response: response as Value, answer: expected as Value });
      } catch {
        return false;
      }
    case "text": {
      // typed text: a final full stop never makes an answer wrong (unless the item keeps it: keepFinalPunctuation)
      const o: TextOptions = { ...check, finalPunctuation: check.keepFinalPunctuation ? "keep" : "ignore" };
      const r = normaliseText(response, o);
      return [expected, ...(check.accept ?? [])].some((e) => normaliseText(e, o) === r);
    }
    case "choice":
      return String(expected).trim() === String(response ?? "").trim();
    case "set": {
      if (!Array.isArray(expected) || !Array.isArray(response)) return false;
      const e = new Set(expected.map(atom));
      const r = new Set(response.map(atom));
      return e.size === r.size && [...e].every((x) => r.has(x));
    }
    case "list": {
      const same = (e: unknown) =>
        Array.isArray(e) && Array.isArray(response) && e.length === response.length && e.every((x, i) => atom(x) === atom(response[i]));
      return same(expected) || (check.accept ?? []).some(same) || (check.anyOrder !== undefined && sameUpToOrder(expected, response, check.anyOrder));
    }
    case "pairs": {
      if (!Array.isArray(expected) || !Array.isArray(response)) return false;
      const key = (p: unknown) => (Array.isArray(p) ? `${atom(p[0])}→${atom(p[1])}` : "?");
      const e = new Set(expected.map(key));
      const r = new Set(response.map(key));
      return e.size === r.size && [...e].every((x) => r.has(x));
    }
    case "point":
      return (
        isPoint(expected) &&
        isPoint(response) &&
        Math.abs(expected.x - response.x) <= (check.tolerance ?? 0) &&
        Math.abs(expected.y - response.y) <= (check.tolerance ?? 0)
      );
    case "tens_ones":
      return (
        isTensOnes(expected) &&
        isTensOnes(response) &&
        Number(expected.tens) === Number(response.tens) &&
        Number(expected.ones) === Number(response.ones) &&
        Number(expected.hundreds ?? 0) === Number(response.hundreds ?? 0)
      );
    case "blanks":
      return (
        Array.isArray(expected) &&
        Array.isArray(response) &&
        expected.length === response.length &&
        expected.every((e, i) => equalUnder(check.blanks[i] ?? inferCheck(e as Answer), e, response[i]))
      );
    case "time": {
      if (!isTime(expected) || !isTime(response)) return false;
      const span = check.hour24 ? 1440 : 720;
      const d = Math.abs(timeMinutes(expected, check.hour24) - timeMinutes(response, check.hour24));
      return Math.min(d, span - d) <= (check.tolerance ?? 0);
    }
    case "total": {
      const e = toNumber(expected);
      const coins = Array.isArray(response) ? response.map(toNumber) : [toNumber(response)];
      if (e === undefined || coins.some((c) => c === undefined)) return false;
      const ok = coinsTotal(coins as number[]) === e;
      if (!ok || !check.fewest || !Array.isArray(response)) return ok;
      return response.length === fewestCoins(e, check.coins)?.length;
    }
    case "fraction":
      if (check.simplest || check.mixed || (isObj(expected) && "w" in expected) || (isObj(response) && "w" in response))
        return fractionsEqual(expected, response, check);
      return (
        isFraction(expected) &&
        isFraction(response) &&
        response.d !== 0 &&
        (check.exact ? expected.n === response.n && expected.d === response.d : expected.n * response.d === response.n * expected.d)
      );
    case "ratio":
      return ratiosEqual(expected, response, check);
    case "standard":
      return standardEqual(expected, response);
    case "surd":
      return surdsEqual(expected, response, check);
    case "array":
      return (
        isDims(expected) &&
        isDims(response) &&
        ((expected.rows === response.rows && expected.cols === response.cols) ||
          (check.orientation !== "exact" && expected.rows === response.cols && expected.cols === response.rows))
      );
    case "points": {
      const r = isPoint(response) ? [response] : response;
      const e = isPoint(expected) ? [expected] : expected;
      return isPointList(e) && isPointList(r) && samePoints(e, r, check.tolerance ?? 0, check.ordered);
    }
    case "line":
      return isPointList(expected) && isPointList(response) && onLine(expected, response, check.tolerance ?? 0);
    case "polygon":
      return isPointList(expected) && isPointList(response) && polygonsMatch(expected, response, check);
    case "expression":
      return typeof expected === "string" && typeof response === "string" && expressionsMatch(expected, response, check);
    case "equation":
      return (
        typeof expected === "string" &&
        typeof response === "string" &&
        equationsMatch(expected, response, check) &&
        sentenceFormOk(expected, response, check, check.vars)
      );
    case "joined": {
      const sep = check.sep ?? "";
      const join = (v: unknown) => (Array.isArray(v) ? v.map(String).join(sep) : String(v ?? "")).replace(/\s+([.,!?;:])/g, "$1");
      const r = normaliseText(join(response), check);
      return [join(expected), ...(check.accept ?? [])].some((e) => normaliseText(e, check) === r);
    }
  }
}

/** For work marked by what it must have (a page, a circuit, a test): the first goal it doesn't meet. */
export function missingGoal(check: Extract<AnswerCheck, { kind: "document" | "circuit" | "magnets" | "light" | "files" | "made" | "sheet" | "data" }>, response: unknown): { key?: string } | undefined {
  if (check.kind === "circuit") return isCircuit(response) ? unmetCircuitGoal(response, check.goals, check.start) : {};
  if (check.kind === "magnets") return isMagnetWork(response) ? unmetMagnetGoal(response, check.goals) : {};
  if (check.kind === "made") return unmetMadeGoal(check.spec, response);
  if (check.kind === "files") return isDeskWork(response) ? unmetDeskGoal(response, check.goals) : {};
  if (check.kind === "sheet") return isSheetWork(response) ? unmetSheetGoal(response, check.goals, check.start) : {};
  if (check.kind === "data") return isDataWork(response) ? unmetDataGoal(check.table, response, check.goals) : {};
  if (check.kind === "light") return isLightWork(response) ? unmetLightGoal(response, check.goals) : {};
  return isDoc(response) ? unmetGoal(readDoc(response), check.goals, readDoc(check.start ?? [])) : {};
}

/** True when the response is right. Numbers given as strings ("12") count, as before. */
export function answersEqual(expected: Answer, response: Answer, check?: AnswerCheck): boolean {
  return equalUnder(check ?? inferCheck(expected), expected, response);
}

function isNearMiss(expected: Answer, response: Answer, check: AnswerCheck): boolean {
  if (check.kind === "time" && isTime(expected) && isTime(response)) {
    const d = Math.abs(timeMinutes(expected, check.hour24) - timeMinutes(response, check.hour24));
    return d === 60 || d === 720 - 60 || d <= 5; // an hour out (read the wrong hand position) or nearly there
  }
  if (isTensOnes(expected) && isTensOnes(response)) {
    return (
      (expected.tens === response.tens && Math.abs(expected.ones - response.ones) === 1) ||
      (expected.ones === response.ones && Math.abs(expected.tens - response.tens) === 1)
    );
  }
  if (check.kind === "list" && Array.isArray(expected) && Array.isArray(response) && expected.length === response.length) {
    const diff = expected.map((e, i) => atom(e) !== atom(response[i]));
    const idx = diff.flatMap((d, i) => (d ? [i] : []));
    return idx.length === 2 && idx[1] === idx[0] + 1; // one adjacent swap
  }
  const e = toNumber(expected);
  const r = toNumber(response);
  if (e === undefined || r === undefined) return false;
  const tol = check.kind === "number" ? (check.tolerance ?? 0) : 0;
  return Math.abs(e - r) <= Math.max(1, tol * 2);
}

/** Grade a response. The comparison is the item's `check`, else its widget's default, else inferred from the answer. */
export function grade(item: Pick<Item, "answer" | "check" | "diagnose"> & { widget?: Item["widget"] }, response: Answer): Grade {
  const check = item.check ?? defaultCheck(item.widget) ?? inferCheck(item.answer);
  if (answersEqual(item.answer, response, check)) return { correct: true, nearMiss: false };
  return { correct: false, misconception: item.diagnose(response), nearMiss: isNearMiss(item.answer, response, check) };
}
