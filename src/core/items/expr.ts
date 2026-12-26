// A small, safe expression language for item templates and misconception rules (no eval).
//   numbers, 'strings', true/false, [lists], names, + - * / % ** , == != < <= > >=, && || !, a ? b : c,
//   and the functions in FUNCS: floor(x), tens(n), words(n), sum(xs), sorted(xs) … plus the maths library in
//   ./maths.ts (sqrt, sin in degrees, gcd, sf, stdForm, surd, nCr, quartiles, polar …) and the constant pi.
import { numberToWords, time12, time24, timeInWords } from "./words";
import { shapeFact } from "../content/shape-facts";
import { fewestCoins, formatPence } from "../grader/money";
import { WRITTEN_METHODS, writtenExchanges, writtenLayout, writtenProblems, writtenSlip, type WrittenMethod } from "./written";

const writtenAnswerOf = (m: string, a: number, b: number) => (writtenProblems(m, a, b).length ? null : writtenLayout(m as WrittenMethod, a, b).answer);
import { MATHS_FUNCS } from "./maths";
import { meets, readDoc, styleWords, type DocGoal, type DocRow, type Look } from "../doc/doc";
import { countBlocks, runProgram, type CodeBlock, type World } from "../code/program";

export type Value = number | string | boolean | null | Value[] | { [k: string]: Value };
export type Env = Record<string, Value>;

const isTimeObj = (v: Value): v is { h: number; m: number } => typeof v === "object" && v !== null && !Array.isArray(v) && "h" in v;
/** (h, m) or ({h, m}) → [h, m]. */
const hm = (h: Value, m?: Value): [number, number] => (isTimeObj(h) ? [asNum(h.h), asNum(h.m)] : [asNum(h), m === undefined ? 0 : asNum(m)]);

const digitAt = (n: number, place: number) => Math.floor(Math.abs(n) / 10 ** place) % 10;
const asNum = (v: Value) => {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "string" && v.trim() !== "" && !isNaN(Number(v))) return Number(v);
  return NaN;
};
const asList = (v: Value): Value[] => (Array.isArray(v) ? v : [v]);

export const FUNCS: Record<string, (...a: Value[]) => Value> = {
  // the secondary maths library (./maths.ts): sqrt, sin (degrees), gcd, sf, stdForm, surd, nCr, quartiles, polar …
  ...MATHS_FUNCS,
  floor: (x) => Math.floor(asNum(x)),
  ceil: (x) => Math.ceil(asNum(x)),
  round: (x, dp = 0) => {
    const f = 10 ** asNum(dp);
    return Math.round(asNum(x) * f) / f;
  },
  abs: (x) => Math.abs(asNum(x)),
  min: (...xs) => Math.min(...xs.flatMap(asList).map(asNum)),
  max: (...xs) => Math.max(...xs.flatMap(asList).map(asNum)),
  ones: (n) => digitAt(asNum(n), 0),
  tens: (n) => digitAt(asNum(n), 1),
  hundreds: (n) => digitAt(asNum(n), 2),
  thousands: (n) => digitAt(asNum(n), 3),
  digit: (n, place) => digitAt(asNum(n), asNum(place)),
  digits: (n) => String(Math.abs(Math.trunc(asNum(n)))).split("").map(Number),
  words: (n) => numberToWords(asNum(n)),
  str: (x) => (Array.isArray(x) ? x.join(", ") : String(x)),
  num: (x) => asNum(x),
  len: (x) => (Array.isArray(x) || typeof x === "string" ? x.length : 0),
  sum: (xs) => asList(xs).reduce<number>((a, b) => a + asNum(b), 0),
  sorted: (xs) => [...asList(xs)].sort((a, b) => asNum(a) - asNum(b) || String(a).localeCompare(String(b))),
  reversed: (xs) => [...asList(xs)].reverse(),
  unique: (xs) => [...new Map(asList(xs).map((x) => [JSON.stringify(x), x])).values()],
  join: (xs, sep = ", ") => asList(xs).join(String(sep)),
  at: (xs, i) => asList(xs)[asNum(i)] ?? null,
  has: (xs, x) => asList(xs).some((y) => JSON.stringify(y) === JSON.stringify(x)),
  range: (a, b, step = 1) => {
    const out: number[] = [];
    for (let x = asNum(a); x <= asNum(b) && out.length < 1000; x += asNum(step)) out.push(x);
    return out;
  },
  concat: (...xs) => xs.flatMap(asList),
  repeat: (x, n) => Array.from({ length: Math.max(0, Math.min(1000, asNum(n))) }, () => x),
  indexOf: (xs, x) => asList(xs).findIndex((y) => JSON.stringify(y) === JSON.stringify(x)),
  slice: (xs, a, b) => (typeof xs === "string" ? xs.slice(asNum(a), b === undefined ? undefined : asNum(b)) : asList(xs).slice(asNum(a), b === undefined ? undefined : asNum(b))),
  /** Put x at index i (for "right answer at a random position": i from a var {int:[0, n]}). */
  insertAt: (xs, i, x) => {
    const out = [...asList(xs)];
    out.splice(Math.max(0, Math.min(out.length, asNum(i))), 0, x);
    return out;
  },
  keys: (o) => (o && typeof o === "object" && !Array.isArray(o) ? Object.keys(o) : []),
  /** Facts about a library shape, checked against its drawing: shapeFact('kite', 'rightAngles') → 0. */
  shapeFact: (name, key) => shapeFact(String(name), String(key)),
  upper: (s) => String(s).toUpperCase(),
  lower: (s) => String(s).toLowerCase(),
  plural: (n, word) => `${asNum(n)} ${word}${asNum(n) === 1 ? "" : "s"}`,
  even: (n) => asNum(n) % 2 === 0,
  odd: (n) => Math.abs(asNum(n)) % 2 === 1,
  // answer shapes for the newer widgets (clock, fractions, arrays, coordinates) and UK money text
  time: (h, m = 0) => ({ h: asNum(h), m: asNum(m) }),
  tensOnes: (n) => ({ tens: Math.floor(asNum(n) / 10), ones: asNum(n) % 10 }),
  frac: (n, d) => ({ n: asNum(n), d: asNum(d) }),
  dims: (rows, cols) => ({ rows: asNum(rows), cols: asNum(cols) }),
  pt: (x, y) => ({ x: asNum(x), y: asNum(y) }),
  // written methods (round 8): the answer, a known slip's answer (for misconception rules), how many exchanges
  written: (m, a, b) => writtenAnswerOf(String(m), asNum(a), asNum(b)),
  writtenSlip: (m, a, b, slip) => (WRITTEN_METHODS.includes(String(m) as WrittenMethod) ? writtenSlip(String(m) as WrittenMethod, asNum(a), asNum(b), String(slip)) : null),
  exchanges: (m, a, b) => (writtenProblems(String(m), asNum(a), asNum(b)).length ? null : writtenExchanges(String(m) as WrittenMethod, asNum(a), asNum(b))),
  coinsFor: (p) => fewestCoins(asNum(p)) ?? [], // the fewest UK coins (1p–£2) that make p pence, largest first
  money: (p, style) => formatPence(asNum(p), style === "and" ? "and" : "decimal"), // money(345) → £3.45; money(345, 'and') → £3 and 45p
  // block programs: what one does when it runs, so answers about programs are worked out, not typed
  /** codeRun(program, world, inputs, answers) → {x, y, dir, vars, out, bumped, stars}. World may be null. */
  codeRun: (code, world = null, inputs = null, answers = []) => {
    const r = runProgram(code as unknown as CodeBlock[], { world: (world ?? undefined) as unknown as World | undefined, inputs: (inputs ?? {}) as Env, answers: asList(answers) as (number | string)[] });
    return { x: r.x, y: r.y, dir: r.dir, vars: r.vars, out: r.out, bumped: r.bumped, stars: r.stars.length };
  },
  /** The square a robot stops on, as code-read's tap answer. */
  codeEnd: (code, world) => {
    const { x, y } = runProgram(code as unknown as CodeBlock[], { world: world as unknown as World });
    return { x, y };
  },
  codeCount: (code) => countBlocks(code as unknown as CodeBlock[]),
  /** docHas(response, {words: 'Cake sale', look: {bold: true}}): does a page from the text editor meet this goal? */
  docHas: (doc, goal) => meets(readDoc(doc as unknown as DocRow[]), goal as unknown as DocGoal),
  /** docWith(page, 'Cake sale', {bold: true}): the page with those words in that look. */
  docWith: (doc, text, look) => styleWords(readDoc(doc as unknown as DocRow[]), String(text), look as unknown as Look) as unknown as Value,
  pad2: (n) => String(asNum(n)).padStart(2, "0"),
  // time as text; each takes (h, m) or a time object {h, m}
  /** "quarter past seven", "twenty-five to eight", "thirteen minutes past seven" (UK school phrasing). */
  timeWords: (h, m) => timeInWords(...hm(h, m)),
  /** "7:05"; timeDigital(h, m, 'ampm') → "7:05 pm"; timeDigital(h, m, '24') → "19:05". */
  timeDigital: (h, m, mode) => {
    const [hh, mm] = hm(h, m);
    const md = isTimeObj(h) ? m : mode;
    return md === "24" || md === 24 ? time24(hh, mm) : time12(hh, mm, md === "ampm");
  },
  /** 24-hour clock with leading zeros: "07:05", "19:30". */
  time24: (h, m) => time24(...hm(h, m)),
};

// ---- tokenizer ---------------------------------------------------------------

type Tok = { t: "num"; v: number } | { t: "str"; v: string } | { t: "id"; v: string } | { t: "op"; v: string };

const OPS = ["**", "==", "!=", "<=", ">=", "&&", "||", "+", "-", "*", "/", "%", "<", ">", "!", "?", ":", "(", ")", "[", "]", "{", "}", ".", ","];

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      const m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i))!;
      out.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (c === "'" || c === '"') {
      // Strings may contain escaped quotes: 'it\'s', "say \"hi\"".
      let j = i + 1;
      let v = "";
      while (j < src.length && src[j] !== c) {
        if (src[j] === "\\" && j + 1 < src.length) j++;
        v += src[j++];
      }
      if (j >= src.length) throw new Error(`unterminated string in: ${src}`);
      out.push({ t: "str", v });
      i = j + 1;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      out.push({ t: "id", v: m[0] });
      i += m[0].length;
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new Error(`unexpected "${c}" in: ${src}`);
    out.push({ t: "op", v: op });
    i += op.length;
  }
  return out;
}

// ---- parser (precedence climbing) → AST -------------------------------------

type Node =
  | { k: "lit"; v: Value }
  | { k: "var"; name: string }
  | { k: "list"; items: Node[] }
  | { k: "obj"; entries: [string, Node][] }
  | { k: "get"; a: Node; key: Node } // x.h, xs[0]
  | { k: "call"; fn: string; args: Node[] }
  | { k: "un"; op: string; a: Node }
  | { k: "bin"; op: string; a: Node; b: Node }
  | { k: "if"; c: Node; a: Node; b: Node };

const BIN: Record<string, number> = {
  "||": 1, "&&": 2, "==": 3, "!=": 3, "<": 4, "<=": 4, ">": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6, "**": 7,
};

export function parse(src: string): Node {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek()?.t === "op" && peek().v === v;
  const expect = (v: string) => {
    if (!isOp(v)) throw new Error(`expected "${v}" in: ${src}`);
    p++;
  };
  const primary = (): Node => {
    const t = toks[p++];
    if (!t) throw new Error(`unexpected end of: ${src}`);
    if (t.t === "num" || t.t === "str") return { k: "lit", v: t.v };
    if (t.t === "id") {
      if (t.v === "true" || t.v === "false") return { k: "lit", v: t.v === "true" };
      if (t.v === "null") return { k: "lit", v: null };
      if (isOp("(")) {
        p++;
        const args: Node[] = [];
        if (!isOp(")"))
          for (;;) {
            args.push(ternary());
            if (isOp(",")) p++;
            else break;
          }
        expect(")");
        if (!Object.hasOwn(FUNCS, t.v) && !LAZY.includes(t.v)) throw new Error(`unknown function ${t.v}() in: ${src}`);
        return { k: "call", fn: t.v, args };
      }
      return { k: "var", name: t.v };
    }
    if (t.v === "{") {
      // Object literal: {kind: 'clock', h: h, m: 0}. Keys are names or strings.
      const entries: [string, Node][] = [];
      if (!isOp("}"))
        for (;;) {
          const k = toks[p++];
          if (!k || (k.t !== "id" && k.t !== "str")) throw new Error(`expected a key in: ${src}`);
          expect(":");
          entries.push([String(k.v), ternary()]);
          if (isOp(",")) p++;
          else break;
        }
      expect("}");
      return { k: "obj", entries };
    }
    if (t.v === "(") {
      const e = ternary();
      expect(")");
      return e;
    }
    if (t.v === "[") {
      const items: Node[] = [];
      if (!isOp("]"))
        for (;;) {
          items.push(ternary());
          if (isOp(",")) p++;
          else break;
        }
      expect("]");
      return { k: "list", items };
    }
    if (t.v === "-" || t.v === "!") return { k: "un", op: t.v, a: unary() };
    throw new Error(`unexpected "${t.v}" in: ${src}`);
  };
  // Postfix field/index access: time.h, xs[0], pts[1].x
  const unary = (): Node => {
    let a = primary();
    for (;;) {
      if (isOp(".")) {
        p++;
        const k = toks[p++];
        if (!k || k.t !== "id") throw new Error(`expected a field name after "." in: ${src}`);
        a = { k: "get", a, key: { k: "lit", v: k.v } };
      } else if (isOp("[")) {
        p++;
        const key = ternary();
        expect("]");
        a = { k: "get", a, key };
      } else return a;
    }
  };
  const binary = (min: number): Node => {
    let a = unary();
    for (;;) {
      const t = peek();
      if (t?.t !== "op" || BIN[t.v] === undefined || BIN[t.v] < min) return a;
      p++;
      const prec = BIN[t.v];
      const b = binary(t.v === "**" ? prec : prec + 1);
      a = { k: "bin", op: t.v, a, b };
    }
  };
  const ternary = (): Node => {
    const c = binary(1);
    if (!isOp("?")) return c;
    p++;
    const a = ternary();
    expect(":");
    const b = ternary();
    return { k: "if", c, a, b };
  };
  const e = ternary();
  if (p < toks.length) throw new Error(`unexpected "${(toks[p] as { v: unknown }).v}" in: ${src}`);
  return e;
}

const eq = (a: Value, b: Value) => {
  if (typeof a === "number" || typeof b === "number") return asNum(a) === asNum(b);
  return JSON.stringify(a) === JSON.stringify(b);
};

function run(n: Node, env: Env): Value {
  switch (n.k) {
    case "lit":
      return n.v;
    case "var":
      if (!Object.hasOwn(env, n.name)) {
        if (n.name === "pi") return Math.PI; // the constant, unless a template var is called pi
        throw new Error(`unknown name "${n.name}"`); // own props only: no prototype access
      }
      return env[n.name];
    case "list":
      return n.items.map((x) => run(x, env));
    case "obj":
      return Object.fromEntries(n.entries.map(([k, v]) => [k, run(v, env)]));
    case "get": {
      const a = run(n.a, env);
      const key = run(n.key, env);
      if (Array.isArray(a)) return a[asNum(key) < 0 ? a.length + asNum(key) : asNum(key)] ?? null;
      if (a && typeof a === "object" && typeof key === "string" && Object.hasOwn(a, key)) return (a as Record<string, Value>)[key];
      return null;
    }
    case "call":
      if (LAZY.includes(n.fn)) return runLazy(n.fn, n.args, env);
      return FUNCS[n.fn](...n.args.map((x) => run(x, env)));
    case "un": {
      const a = run(n.a, env);
      return n.op === "-" ? -asNum(a) : !a;
    }
    case "if":
      return run(n.c, env) ? run(n.a, env) : run(n.b, env);
    case "bin": {
      if (n.op === "&&") return run(n.a, env) && run(n.b, env);
      if (n.op === "||") return run(n.a, env) || run(n.b, env);
      const a = run(n.a, env);
      const b = run(n.b, env);
      switch (n.op) {
        case "+":
          if (Array.isArray(a) || Array.isArray(b)) return [...asList(a), ...asList(b)]; // list concatenation
          return typeof a === "string" || typeof b === "string" ? `${a}${b}` : asNum(a) + asNum(b);
        case "-":
          return asNum(a) - asNum(b);
        case "*":
          return asNum(a) * asNum(b);
        case "/":
          return asNum(a) / asNum(b);
        case "%":
          return asNum(a) % asNum(b);
        case "**":
          return asNum(a) ** asNum(b);
        case "==":
          return eq(a, b);
        case "!=":
          return !eq(a, b);
        case "<":
          return asNum(a) < asNum(b);
        case "<=":
          return asNum(a) <= asNum(b);
        case ">":
          return asNum(a) > asNum(b);
        case ">=":
          return asNum(a) >= asNum(b);
      }
      throw new Error(`bad operator ${n.op}`);
    }
  }
}

/** Functions whose second argument is an expression over `it` (and `i`), evaluated per element. */
const LAZY = ["map", "filter", "count", "any", "all"];
function runLazy(fn: string, args: Node[], env: Env): Value {
  if (args.length !== 2) throw new Error(`${fn}(list, expression) takes 2 arguments`);
  const xs = asList(run(args[0], env));
  const each = (x: Value, i: number) => run(args[1], { ...env, it: x, i });
  switch (fn) {
    case "map":
      return xs.map(each);
    case "filter":
      return xs.filter((x, i) => !!each(x, i));
    case "count":
      return xs.filter((x, i) => !!each(x, i)).length;
    case "any":
      return xs.some((x, i) => !!each(x, i));
    default:
      return xs.every((x, i) => !!each(x, i));
  }
}

const cache = new Map<string, Node>();
export function evaluate(src: string, env: Env): Value {
  let ast = cache.get(src);
  if (!ast) {
    ast = parse(src);
    if (cache.size > 5000) cache.clear();
    cache.set(src, ast);
  }
  return run(ast, env);
}

/** "{a} + {b} = ?" → "34 + 5 = ?". `{{` and `}}` are literal braces. */
export function interpolate(template: string, env: Env): string {
  return template
    .replace(/\{\{/g, "\u0001")
    .replace(/\}\}/g, "\u0002")
    .replace(/\{([^{}]+)\}/g, (_, e: string) => {
      const v = evaluate(e, env);
      return Array.isArray(v) ? v.join(", ") : String(v);
    })
    .replace(/\u0001/g, "{")
    .replace(/\u0002/g, "}");
}

/**
 * Fill a JSON value: a string that is exactly "{expr}" becomes the expression's value (keeps numbers,
 * lists); other strings are interpolated; objects/arrays are filled recursively.
 */
/** If the whole string is one {…} (braces balanced, so object literals may be inside), the expression in it. */
function wholeExpression(v: string): string | undefined {
  if (!v.startsWith("{") || !v.endsWith("}") || v.startsWith("{{")) {
    // "{{…}}" is either an escaped literal or {objectLiteral}: try the latter below.
    if (!(v.startsWith("{{") && v.endsWith("}}"))) return undefined;
  }
  let depth = 0;
  let quote = "";
  for (let i = 0; i < v.length; i++) {
    const c = v[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
      continue;
    }
    if (c === "'" || c === '"') quote = c;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0 && i !== v.length - 1) return undefined; // "{a} + {b}" is a template
  }
  return depth === 0 ? v.slice(1, -1) : undefined;
}

export function fillValue(v: unknown, env: Env): unknown {
  if (typeof v === "string") {
    const inner = wholeExpression(v);
    if (inner !== undefined && !/^\{\d+\}$/.test(inner)) {
      try {
        parse(inner);
      } catch {
        return interpolate(v, env); // e.g. "{{0}}" (a literal blank marker), not an expression
      }
      return evaluate(inner, env);
    }
    return interpolate(v, env);
  }
  if (Array.isArray(v)) return v.map((x) => fillValue(x, env));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fillValue(x, env)]));
  return v;
}
