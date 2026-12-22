// Maths input for equation-entry / algebra-entry: a small parser (no eval) for what children and teens type —
// 3x + 2, 2(x − 1)², x/2, √x, 3 × 4 = 12, y = 2x + 1, sec²x, sin⁻¹(0.5), log_2(8) — and numeric equivalence checks.
//
// Grading is by value, not by string: two expressions are equivalent when they agree at many sample points.
// Form checks ("expanded", "factorised", "simplified") are structural heuristics on top (see formProblems).
//
// Letters: when `vars` is given, only those letters (plus `constants`, pi and e) can be typed; anything else is
// "can't read" rather than silently multiplied (sec(x) is the secant, not s·e·c·x; q in an x-question is an error).

export type MathNode =
  | { k: "num"; v: number }
  | { k: "var"; name: string }
  | { k: "const"; name: "pi" | "e" }
  | { k: "neg"; a: MathNode }
  | { k: "bin"; op: "+" | "-" | "*" | "/" | "^"; a: MathNode; b: MathNode }
  | { k: "fn"; fn: MathFn; a: MathNode; base?: MathNode; deg?: boolean };

const FNS = ["sqrt", "cbrt", "sin", "cos", "tan", "sec", "csc", "cot", "asin", "acos", "atan", "ln", "log", "abs", "exp"] as const;
export type MathFn = (typeof FNS)[number];
const TRIG = new Set<MathFn>(["sin", "cos", "tan", "sec", "csc", "cot"]);
const ANGLED = new Set<MathFn>([...TRIG, "asin", "acos", "atan"]);
const INVERSE: Partial<Record<MathFn, MathFn>> = { sin: "asin", cos: "acos", tan: "atan" };

/** Every name a pupil may type for a function, longest first so "cosec" wins over "cos" and "arcsin" over "sin". */
const FN_NAMES: [string, MathFn][] = (
  [...FNS.map((f) => [f, f]), ["arcsin", "asin"], ["arccos", "acos"], ["arctan", "atan"], ["cosec", "csc"]] as [string, MathFn][]
).sort((a, b) => b[0].length - a[0].length);

export interface ParseOptions {
  /** Trig functions take degrees and inverse trig gives degrees (sin 30 = 0.5). Default: radians. */
  angle?: "deg" | "rad";
  /** Extra letters allowed besides `vars`, e.g. the constant of integration ["c"]. */
  constants?: readonly string[];
}

export class MathError extends Error {}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const supDigits = (m: string) => [...m].map((c) => SUP.indexOf(c)).join("");

/** Unicode and keypad symbols → plain ASCII the tokenizer knows. */
export function normaliseMath(src: string): string {
  return src
    .replace(/⁻([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, m: string) => `^-${supDigits(m)}`) // x⁻², sin⁻¹
    .replace(/²/g, "^2") // before NFKC, which would turn ² into a plain 2
    .replace(/³/g, "^3")
    .replace(/[⁰¹⁴-⁹]+/g, (m) => `^${supDigits(m)}`)
    .normalize("NFKC")
    .replace(/[×·⋅∙✕]/g, "*")
    .replace(/[÷∶⁄∕]/g, "/") // ÷, ratio colon, fraction slash (NFKC turns ½ into 1⁄2)
    .replace(/[−–—]/g, "-")
    .replace(/√/g, "sqrt")
    .replace(/∛/g, "cbrt")
    .replace(/π/g, "pi")
    .replace(/°/g, "")
    .replace(/\*\*/g, "^")
    .replace(/(\d),(\d{3})(?!\d)/g, "$1$2")
    .replace(/\bof\b/gi, "*"); // "1/2 of 6" = 1/2 × 6
}

type Tok = { t: "num"; v: number } | { t: "var"; v: string } | { t: "fn"; v: MathFn } | { t: "const"; v: "pi" | "e" } | { t: "op"; v: string };

function tokenize(src: string, vars?: readonly string[], opts: ParseOptions = {}): Tok[] {
  const s = normaliseMath(src);
  const allowed = vars ? new Set([...vars, ...(opts.constants ?? [])]) : undefined;
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (num) {
      out.push({ t: "num", v: Number(num[0]) });
      i += num[0].length;
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      // A run of letters: function names and pi first, otherwise single-letter variables (xy = x·y).
      const word = /^[a-zA-Z]+/.exec(s.slice(i))![0];
      let j = 0;
      while (j < word.length) {
        const rest = word.slice(j);
        const fn = FN_NAMES.find(([name]) => rest.startsWith(name));
        if (fn) {
          out.push({ t: "fn", v: fn[1] });
          j += fn[0].length;
        } else if (rest.startsWith("pi") && !vars?.includes("p")) {
          out.push({ t: "const", v: "pi" });
          j += 2;
        } else {
          const ch = rest[0];
          if (ch === "e" && vars && !vars.includes("e")) out.push({ t: "const", v: "e" });
          else if (allowed && !allowed.has(ch))
            throw new MathError(`"${ch}" isn't a letter in this question (use ${[...allowed].join(", ")})`);
          else out.push({ t: "var", v: ch });
          j++;
        }
      }
      i += word.length;
      continue;
    }
    if ("+-*/^()=".includes(c) || (c === "_" && out.at(-1)?.t === "fn" && out.at(-1)!.v === "log")) {
      out.push({ t: "op", v: c });
      i++;
      continue;
    }
    throw new MathError(`can't read "${c}"`);
  }
  return out;
}

function parseTokens(toks: Tok[], opts: ParseOptions = {}): MathNode {
  let i = 0;
  const peek = () => toks[i];
  const isOp = (v: string) => peek()?.t === "op" && peek()!.v === v;
  const startsPrimary = () => {
    const t = peek();
    return !!t && (t.t === "num" || t.t === "var" || t.t === "fn" || t.t === "const" || (t.t === "op" && t.v === "("));
  };
  const expr = (): MathNode => {
    let a = term();
    while (isOp("+") || isOp("-")) {
      const op = (toks[i++] as { v: "+" | "-" }).v;
      a = { k: "bin", op, a, b: term() };
    }
    return a;
  };
  const term = (): MathNode => {
    let a = unary();
    for (;;) {
      if (isOp("*") || isOp("/")) {
        const op = (toks[i++] as { v: "*" | "/" }).v;
        a = { k: "bin", op, a, b: unary() };
      } else if (startsPrimary()) a = { k: "bin", op: "*", a, b: power() }; // implicit: 2x, 3(x+1), (a+b)(a−b)
      else return a;
    }
  };
  const unary = (): MathNode => {
    if (isOp("-")) {
      i++;
      return { k: "neg", a: unary() };
    }
    if (isOp("+")) {
      i++;
      return unary();
    }
    return power();
  };
  const power = (): MathNode => {
    const base = primary();
    if (isOp("^")) {
      i++;
      return { k: "bin", op: "^", a: base, b: unary() };
    }
    return base;
  };
  const primary = (): MathNode => {
    const t = toks[i++];
    if (!t) throw new MathError("unfinished expression");
    if (t.t === "num") return { k: "num", v: t.v };
    if (t.t === "var") return { k: "var", name: t.v };
    if (t.t === "const") return { k: "const", name: t.v };
    if (t.t === "fn") return fnCall(t.v);
    if (t.v === "(") {
      const e = expr();
      if (!isOp(")")) throw new MathError("missing )");
      i++;
      return e;
    }
    throw new MathError(`unexpected "${t.v}"`);
  };
  /** sin x, sin(x), sin²x = (sin x)², sin⁻¹x = asin x, log_2(8), log_b x. */
  const fnCall = (name: MathFn): MathNode => {
    let fn = name;
    let base: MathNode | undefined;
    let pow: MathNode | undefined;
    if (fn === "log" && isOp("_")) {
      i++;
      base = primary();
    }
    if (isOp("^")) {
      i++;
      const neg = isOp("-");
      if (neg) i++;
      const e = primary();
      if (neg && e.k === "num" && e.v === 1 && INVERSE[fn]) fn = INVERSE[fn]!;
      else pow = neg ? { k: "neg", a: e } : e;
    }
    const a = isOp("(") ? primary() : power();
    const node: MathNode = { k: "fn", fn, a, ...(base ? { base } : {}), ...(opts.angle === "deg" && ANGLED.has(fn) ? { deg: true } : {}) };
    return pow ? { k: "bin", op: "^", a: node, b: pow } : node;
  };
  const node = expr();
  if (i < toks.length) throw new MathError(`unexpected "${(toks[i] as { v: unknown }).v}"`);
  return node;
}

/** Parse one expression (no "="). Throws MathError with a readable reason. */
export function parseExpression(src: string, vars?: readonly string[], opts: ParseOptions = {}): MathNode {
  const toks = tokenize(src, vars, opts);
  if (!toks.length) throw new MathError("empty");
  if (toks.some((t) => t.t === "op" && t.v === "=")) throw new MathError('unexpected "="');
  return parseTokens(toks, opts);
}

/** Parse "left = right". */
export function parseEquation(src: string, vars?: readonly string[], opts: ParseOptions = {}): [MathNode, MathNode] {
  const sides = normaliseMath(src).split("=");
  if (sides.length !== 2) throw new MathError(sides.length < 2 ? 'needs an "="' : 'only one "=" please');
  return [parseExpression(sides[0], vars, opts), parseExpression(sides[1], vars, opts)];
}

const D = Math.PI / 180;
const FN_IMPL: Record<MathFn, (x: number) => number> = {
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sec: (x) => 1 / Math.cos(x),
  csc: (x) => 1 / Math.sin(x),
  cot: (x) => Math.cos(x) / Math.sin(x),
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  ln: Math.log,
  log: Math.log10,
  abs: Math.abs,
  exp: Math.exp,
};
/** sin in degrees, exact at multiples of 30° and 45° (sin 30 is 0.5, not 0.49999999999999994). */
function sinDeg(x: number): number {
  const r = ((x % 360) + 360) % 360;
  const ref = r <= 90 ? r : r <= 180 ? 180 - r : r <= 270 ? r - 180 : 360 - r;
  const exact = { 0: 0, 30: 0.5, 45: Math.SQRT1_2, 60: Math.sqrt(3) / 2, 90: 1 }[ref];
  return exact === undefined ? Math.sin(x * D) : (r > 180 ? -1 : 1) * exact;
}
export function trigDeg(fn: MathFn, x: number): number {
  const s = sinDeg(x);
  const c = sinDeg(x + 90);
  return { sin: s, cos: c, tan: c === 0 ? NaN : s / c, sec: c === 0 ? NaN : 1 / c, csc: s === 0 ? NaN : 1 / s, cot: s === 0 ? NaN : c / s }[fn as "sin"];
}

export function evalMath(n: MathNode, env: Record<string, number>): number {
  switch (n.k) {
    case "num":
      return n.v;
    case "var":
      return Object.hasOwn(env, n.name) ? env[n.name] : NaN;
    case "const":
      return n.name === "pi" ? Math.PI : Math.E;
    case "neg":
      return -evalMath(n.a, env);
    case "fn": {
      const a = evalMath(n.a, env);
      if (n.base) return Math.log(a) / Math.log(evalMath(n.base, env));
      if (n.deg && TRIG.has(n.fn)) return trigDeg(n.fn, a);
      const v = FN_IMPL[n.fn](a);
      return n.deg ? v / D : v;
    }
    case "bin": {
      const a = evalMath(n.a, env);
      const b = evalMath(n.b, env);
      switch (n.op) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          return a / b;
        case "^":
          return a ** b;
      }
    }
  }
}

export function varsOf(n: MathNode, out = new Set<string>()): Set<string> {
  if (n.k === "var") out.add(n.name);
  else if (n.k === "neg" || n.k === "fn") {
    varsOf(n.a, out);
    if (n.k === "fn" && n.base) varsOf(n.base, out);
  }
  else if (n.k === "bin") {
    varsOf(n.a, out);
    varsOf(n.b, out);
  }
  return out;
}

function numbersOf(n: MathNode, out: number[] = []): number[] {
  if (n.k === "num") out.push(n.v);
  else if (n.k === "neg" || n.k === "fn") {
    if (n.k === "fn" && n.base) numbersOf(n.base, out);
    numbersOf(n.a, out);
  }
  else if (n.k === "bin") {
    numbersOf(n.a, out);
    numbersOf(n.b, out);
  }
  return out;
}

// Sample values: non-integers, both signs, away from common singularities.
const SAMPLES = [0.731, 1.618, 2.414, -1.303, 3.142, -0.577, 1.189, 4.47, -2.236, 0.318];
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

function envs(vars: string[], count = 8): Record<string, number>[] {
  return Array.from({ length: count }, (_, k) => Object.fromEntries(vars.map((v, j) => [v, SAMPLES[(k + j * 3) % SAMPLES.length] * (1 + j * 0.37)])));
}

/** Do two expressions agree wherever the expected one is defined (at least 4 sample points)? */
export function sameValue(expected: MathNode, response: MathNode): boolean {
  const vars = [...new Set([...varsOf(expected), ...varsOf(response)])].sort();
  let checked = 0;
  for (const env of envs(vars, vars.length ? 10 : 1)) {
    const e = evalMath(expected, env);
    if (!Number.isFinite(e)) continue;
    const r = evalMath(response, env);
    if (!Number.isFinite(r) || !close(e, r)) return false;
    checked++;
  }
  return checked >= (vars.length ? 4 : 1);
}

const isSum = (n: MathNode) => n.k === "bin" && (n.op === "+" || n.op === "-");

/** A sum multiplied by something, raised to a power, or negated: "brackets still to expand". */
function hasBracketProduct(n: MathNode): boolean {
  if (n.k === "neg") return isSum(n.a) || hasBracketProduct(n.a);
  if (n.k === "fn") return hasBracketProduct(n.a);
  if (n.k !== "bin") return false;
  if (n.op === "*" && (isSum(n.a) || isSum(n.b))) return true;
  if (n.op === "^" && isSum(n.a)) return true;
  return hasBracketProduct(n.a) || hasBracketProduct(n.b);
}

function terms(n: MathNode, out: MathNode[] = []): MathNode[] {
  if (n.k === "bin" && (n.op === "+" || n.op === "-")) {
    terms(n.a, out);
    terms(n.op === "-" ? { k: "neg", a: n.b } : n.b, out);
  } else out.push(n);
  return out;
}

/** A term's like-term signature ("x^2·y") and whether it is written in simplest form (one number, each letter once). */
function termShape(n: MathNode): { sig: string; tidy: boolean } {
  let numbers = 0;
  let tidy = true;
  const powers: Record<string, number> = {};
  const other: string[] = [];
  const walk = (x: MathNode) => {
    if (x.k === "neg") return walk(x.a);
    if (x.k === "num") {
      numbers++;
      return;
    }
    if (x.k === "var") {
      if (powers[x.name]) tidy = false;
      powers[x.name] = (powers[x.name] ?? 0) + 1;
      return;
    }
    if (x.k === "bin" && x.op === "*") {
      walk(x.a);
      walk(x.b);
      return;
    }
    if (x.k === "bin" && x.op === "^" && x.a.k === "var" && x.b.k === "num") {
      if (powers[x.a.name]) tidy = false;
      powers[x.a.name] = (powers[x.a.name] ?? 0) + x.b.v;
      return;
    }
    other.push(JSON.stringify(x));
  };
  walk(n);
  if (numbers > 1) tidy = false;
  const sig = [...Object.keys(powers).sort().map((v) => `${v}^${powers[v]}`), ...other.sort()].join("·");
  return { sig, tidy };
}

export type Form = "any" | "expanded" | "factorised" | "simplified" | "completed-square";

const hasVar = (n: MathNode) => varsOf(n).size > 0;
/** (x + p)², k(x + p)², (x + p)²·k, −(x + p)²: a squared linear bracket, maybe scaled by a number. */
function isScaledSquare(n: MathNode): boolean {
  if (n.k === "neg") return isScaledSquare(n.a);
  if (n.k === "bin" && n.op === "*") return (!hasVar(n.a) && isScaledSquare(n.b)) || (!hasVar(n.b) && isScaledSquare(n.a));
  return n.k === "bin" && n.op === "^" && n.b.k === "num" && n.b.v === 2 && isSum(n.a) && varsOf(n.a).size === 1 && !hasBracketProduct(n.a);
}

/** Why a (value-correct) response is not in the asked-for form; empty when it is. */
export function formProblems(response: MathNode, form: Form = "any"): string[] {
  if (form === "any") return [];
  if (form === "completed-square") {
    // a(x + p)² + q: one squared bracket plus (or minus) at most one number
    const ts = terms(response);
    const squares = ts.filter(isScaledSquare);
    const rest = ts.filter((t) => !isScaledSquare(t));
    return squares.length === 1 && rest.length <= 1 && rest.every((t) => !hasVar(t)) ? [] : ["write it as a(x + p)² + q"];
  }
  if (form === "expanded") return hasBracketProduct(response) ? ["expand the brackets"] : [];
  if (form === "factorised") {
    const top = response.k === "neg" ? response.a : response;
    return isSum(top) ? ["write it as a product (factorise)"] : [];
  }
  // simplified: no brackets left, no two like terms, each term tidy
  if (hasBracketProduct(response)) return ["expand the brackets"];
  const shapes = terms(response).map(termShape);
  const sigs = shapes.map((x) => x.sig);
  if (new Set(sigs).size !== sigs.length) return ["collect like terms"];
  if (shapes.some((x) => !x.tidy)) return ["simplify each term"];
  return [];
}

/** Expected vs typed expression: same value everywhere, plus the asked-for form. */
/** Two expressions written the same way (spacing, × and implicit products, outer brackets aside). */
export function sameWriting(a: MathNode, b: MathNode): boolean {
  return readSide(a) === readSide(b);
}

export function expressionsMatch(
  expected: string,
  response: string,
  opts: { form?: Form; vars?: readonly string[]; notSameAs?: readonly string[] } & ParseOptions = {},
): boolean {
  try {
    const e = parseExpression(expected, opts.vars, opts);
    const r = parseExpression(response, opts.vars, opts);
    for (const q of opts.notSameAs ?? []) {
      try {
        if (sameWriting(parseExpression(q, opts.vars, opts), r)) return false; // typed the question back
      } catch {
        /* an unreadable exclusion excludes nothing */
      }
    }
    const same = opts.constants?.length ? sameUpToConstant(e, r, opts.constants) : sameValue(e, r);
    return same && formProblems(r, opts.form).length === 0;
  } catch {
    return false;
  }
}

/**
 * "+ c" answers (integration): the response must use one of the constant letters, and differ from the expected
 * expression by an amount that doesn't depend on the other letters (x² + 5 + c matches x² + c).
 */
export function sameUpToConstant(expected: MathNode, response: MathNode, constants: readonly string[]): boolean {
  const rv = varsOf(response);
  if (!constants.some((c) => rv.has(c))) return false;
  const free = [...new Set([...varsOf(expected), ...rv])].filter((v) => !constants.includes(v)).sort();
  const consts = [...constants].sort();
  let checked = 0;
  for (const k of envs(consts, 3)) {
    let first: number | undefined;
    for (const env of envs(free, free.length ? 8 : 1)) {
      const at = { ...env, ...k };
      const e = evalMath(expected, at);
      const r = evalMath(response, at);
      if (!Number.isFinite(e)) continue;
      if (!Number.isFinite(r)) return false;
      const d = r - e;
      if (first === undefined) first = d;
      else if (!close(first, d)) return false;
      checked++;
    }
  }
  return checked >= 4 || (!free.length && checked >= 1);
}

// ---- equations ------------------------------------------------------------------------------

const diff = (l: MathNode, r: MathNode): MathNode => ({ k: "bin", op: "-", a: l, b: r });

/** Roots of f(t) on [-25, 25] by sign change + bisection. */
function roots(f: (t: number) => number): number[] {
  const out: number[] = [];
  const N = 500;
  let a = -25;
  let fa = f(a);
  for (let k = 1; k <= N; k++) {
    const b = -25 + (50 * k) / N;
    const fb = f(b);
    if (Number.isFinite(fa) && Number.isFinite(fb)) {
      if (fa === 0) out.push(a);
      else if (fa * fb < 0) {
        let lo = a;
        let hi = b;
        let flo = fa;
        for (let it = 0; it < 80; it++) {
          const mid = (lo + hi) / 2;
          const fm = f(mid);
          if (!Number.isFinite(fm)) break;
          if (flo * fm <= 0) hi = mid;
          else {
            lo = mid;
            flo = fm;
          }
        }
        const root = (lo + hi) / 2;
        // A sign change across a pole (1/x) is not a root.
        if (Math.abs(f(root)) < 1e-6 * (1 + Math.abs(fa) + Math.abs(fb))) out.push(root);
      }
    }
    a = b;
    fa = fb;
  }
  return out;
}

const vanishesAt = (f: (t: number) => number, t: number) => {
  const v = f(t);
  if (!Number.isFinite(v)) return false;
  const scale = Math.abs(f(t - 1)) + Math.abs(f(t + 1));
  return Math.abs(v) <= 1e-6 * (1 + (Number.isFinite(scale) ? scale : 0));
};

// ---- structural constraints for number sentences ---------------------------------------------

const OP_ALIAS: Record<string, string> = { "+": "+", "-": "-", "−": "-", "*": "*", "×": "*", x: "*", "/": "/", "÷": "/" };

function opsOf(n: MathNode, out: string[] = []): string[] {
  if (n.k === "bin") {
    out.push(n.op);
    opsOf(n.a, out);
    opsOf(n.b, out);
  } else if (n.k === "neg" || n.k === "fn") opsOf(n.a, out);
  return out;
}

/** Canonical reading of one side: numbers and operators in written order ("4+3"). */
function readSide(n: MathNode): string {
  switch (n.k) {
    case "num":
      return String(+n.v.toFixed(9));
    case "var":
      return n.name;
    case "const":
      return n.name;
    case "neg":
      return `-${readSide(n.a)}`;
    case "fn":
      return `${n.fn}${n.base ? `_${readSide(n.base)}` : ""}(${readSide(n.a)})`;
    case "bin":
      return `${readSide(n.a)}${n.op}${readSide(n.b)}`;
  }
}

export interface SentenceConstraints {
  operation?: string;
  sameOperation?: boolean;
  sameOrder?: boolean;
  notSameAs?: string[];
}

/** Does the response sentence have the required form? (Truth/equivalence is checked separately.) */
export function sentenceFormOk(expected: string, response: string, c: SentenceConstraints, vars?: readonly string[]): boolean {
  let E: [MathNode, MathNode];
  let R: [MathNode, MathNode];
  try {
    E = parseEquation(expected, vars);
    R = parseEquation(response, vars);
  } catch {
    return false;
  }
  const rOps = [...opsOf(R[0]), ...opsOf(R[1])];
  if (c.operation) {
    const want = OP_ALIAS[c.operation.trim()] ?? c.operation.trim();
    if (!rOps.includes(want)) return false;
  }
  if (c.sameOperation) {
    const eOps = [...opsOf(E[0]), ...opsOf(E[1])].sort().join();
    if (eOps !== [...rOps].sort().join()) return false;
  }
  const sides = (x: [MathNode, MathNode]) => [readSide(x[0]), readSide(x[1])].sort().join("=");
  if (c.sameOrder && sides(E) !== sides(R)) return false;
  for (const not of c.notSameAs ?? []) {
    try {
      if (sides(parseEquation(not, vars)) === sides(R)) return false;
    } catch {
      /* an unparsable exclusion excludes nothing */
    }
  }
  return true;
}

/**
 * Equations match when they have the same solutions: number sentences must be true (and by default use the same
 * numbers); equations with letters must share roots in each letter, other letters held at sample values.
 */
export function equationsMatch(
  expected: string,
  response: string,
  opts: { sameNumbers?: boolean; solvedFor?: string; vars?: readonly string[] } & ParseOptions = {},
): boolean {
  let E: [MathNode, MathNode];
  let R: [MathNode, MathNode];
  try {
    E = parseEquation(expected, opts.vars, opts);
    R = parseEquation(response, opts.vars, opts);
  } catch {
    return false;
  }
  const ev = [...new Set([...varsOf(E[0]), ...varsOf(E[1])])];
  const rv = [...new Set([...varsOf(R[0]), ...varsOf(R[1])])];
  if (opts.solvedFor) {
    const v = opts.solvedFor;
    const isV = (n: MathNode) => n.k === "var" && n.name === v;
    const [l, r] = isV(R[0]) ? R : isV(R[1]) ? [R[1], R[0]] : [null, null];
    if (!l || !r || varsOf(r).has(v)) return false;
  }
  if (!ev.length) {
    if (rv.length) return false;
    const truth = Math.abs(evalMath(R[0], {}) - evalMath(R[1], {})) < 1e-9 * Math.max(1, Math.abs(evalMath(R[0], {})));
    if (!truth) return false;
    if (opts.sameNumbers === false) return true;
    const a = numbersOf(E[0]).concat(numbersOf(E[1])).sort((x, y) => x - y);
    const b = numbersOf(R[0]).concat(numbersOf(R[1])).sort((x, y) => x - y);
    return a.length === b.length && a.every((x, i) => close(x, b[i]));
  }
  const vars = [...new Set([...ev, ...rv])].sort();
  if (vars.some((v) => !ev.includes(v))) return false;
  const fe = diff(E[0], E[1]);
  const fr = diff(R[0], R[1]);
  // Identities (true for every value) must match identities.
  const identity = (f: MathNode) => envs(vars, 6).every((env) => Math.abs(evalMath(f, env)) < 1e-9);
  if (identity(fe) || identity(fr)) return identity(fe) && identity(fr);
  let found = 0;
  for (const v of vars) {
    for (const base of envs(vars, 3)) {
      const along = (f: MathNode) => (t: number) => evalMath(f, { ...base, [v]: t });
      const re = roots(along(fe));
      const rr = roots(along(fr));
      if (!re.every((t) => vanishesAt(along(fr), t)) || !rr.every((t) => vanishesAt(along(fe), t))) return false;
      found += re.length;
    }
  }
  return found > 0 || sameValue(fe, fr);
}
