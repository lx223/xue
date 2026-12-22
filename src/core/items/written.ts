// Written methods (round 8), laid out the UK way. One pure layout per calculation feeds the `written` visual, the
// `Written` scene (cells appear step by step) and the `written-method` widget (the child fills the answer cells,
// graded digit by digit). Exchange marks are computed here, so a picture can never disagree with the sum.
//
//   add / sub        column addition and subtraction. Addition: exchanged digits small under the answer line, in
//                    the column they move to. Subtraction: the exchanged digit crossed out with its new value small
//                    above, and a small 1 in front of the digit that gains ten.
//   short-mul        a × one digit; carried digits small under the answer line.
//   long-mul         a × two digits: a × ones, then a × tens with a placeholder 0, then the rows added
//                    (exchanges of the addition under the answer line).
//   short-div        bus stop: divisor outside the bracket, answer on top, each remainder carried small in front of
//                    the next digit; "r n" after the answer if one is left.
//   long-div         divisor outside the bracket, answer on top, then under the dividend: the multiple taken away,
//                    a line, what's left with the next digit brought down.
// Child text says "exchange"; never "carry" or "borrow".

export type WrittenMethod = "add" | "sub" | "short-mul" | "long-mul" | "short-div" | "long-div";
export const WRITTEN_METHODS: readonly WrittenMethod[] = ["add", "sub", "short-mul", "long-mul", "short-div", "long-div"];

/** What a cell holds. `answer`/`rem` cells are the child's to fill; `work` cells too when working is asked for. */
export type CellKind = "given" | "op" | "answer" | "rem" | "work" | "mark" | "placeholder";

export interface Cell {
  r: number; // row, top = 0
  c: number; // column, left = 0
  t: string; // a digit, an operator, "r"
  kind: CellKind;
  /** Small marks: an exchanged digit under the line (add, mul), a new value above a crossed digit (sub), a small 1
   * in front of a digit that gained ten (sub), a remainder carried in front of the next digit (short-div). */
  small?: "below" | "above" | "before";
  cross?: boolean; // crossed out by an exchange
  step: number; // when it appears (0 = with the question)
}

export interface Line {
  r: number; // drawn under row r
  c0: number;
  c1: number; // inclusive
  step: number;
}

export interface WrittenLayout {
  method: WrittenMethod;
  a: number;
  b: number;
  rows: number;
  cols: number;
  cells: Cell[];
  lines: Line[];
  /** short-div / long-div: the bracket over the dividend, from row r, columns c0..c1. */
  bracket?: { r: number; c0: number; c1: number };
  steps: number; // the last step
  /** The answer the cells spell: a number, or "q r n" for a division with a remainder. */
  answer: number | string;
  exchanges: number; // exchanges (add, sub, mul: carried digits; div: remainders carried)
}

const digits = (n: number) => String(n).split("").map(Number);

export function writtenProblems(method: string, a: unknown, b: unknown): string[] {
  if (!WRITTEN_METHODS.includes(method as WrittenMethod)) return [`method must be one of ${WRITTEN_METHODS.join(", ")}`];
  if (!Number.isInteger(a) || !Number.isInteger(b) || (a as number) < 0 || (b as number) < 0) return [`a and b must be whole numbers ≥ 0`];
  const A = a as number;
  const B = b as number;
  if (A > 9_999_999 || B > 9_999_999) return [`numbers up to 7 digits`];
  if (method === "sub" && B > A) return [`sub: b (${B}) is more than a (${A})`];
  if (method === "short-mul" && B > 12) return [`short-mul: multiply by one digit (or 10–12 as a known fact); use long-mul for ${B}`];
  if (method === "long-mul" && (B < 10 || B > 99)) return [`long-mul: b must have two digits`];
  if (method === "short-div" && (B < 2 || B > 99)) return [`short-div: divide by 2–99`];
  if (method === "long-div" && (B < 2 || B > 99)) return [`long-div: divide by 2–99`];
  return [];
}

/** The layout of a written calculation. Throws on a calculation the method can't do (see writtenProblems). */
export function writtenLayout(method: WrittenMethod, a: number, b: number): WrittenLayout {
  const p = writtenProblems(method, a, b);
  if (p.length) throw new Error(`written ${method} ${a}, ${b}: ${p[0]}`);
  if (method === "add" || method === "sub") return method === "add" ? addLayout(a, b) : subLayout(a, b);
  if (method === "short-mul") return shortMulLayout(a, b);
  if (method === "long-mul") return longMulLayout(a, b);
  return method === "short-div" ? shortDivLayout(a, b) : longDivLayout(a, b);
}

/** Right-align a number's digits so its ones sit in column `onesCol`. */
function place(n: number | string, onesCol: number, r: number, kind: CellKind, step: number | ((i: number) => number)): Cell[] {
  const ds = String(n).split("");
  return ds.map((t, i) => {
    const fromRight = ds.length - 1 - i;
    return { r, c: onesCol - fromRight, t, kind, step: typeof step === "number" ? step : step(fromRight) };
  });
}

function addLayout(a: number, b: number): WrittenLayout {
  const sum = a + b;
  // + the operator column, + a spare column so the boxes don't give away whether the answer gains a digit
  const cols = Math.max(String(a).length, String(b).length) + 2;
  const ones = cols - 1;
  const cells: Cell[] = [...place(a, ones, 0, "given", 0), { r: 1, c: 0, t: "+", kind: "op", step: 0 }, ...place(b, ones, 1, "given", 0)];
  const da = digits(a).reverse();
  const db = digits(b).reverse();
  let carry = 0;
  let exchanges = 0;
  const n = String(sum).length;
  for (let k = 0; k < n; k++) {
    const s = (da[k] ?? 0) + (db[k] ?? 0) + carry;
    const step = k + 1;
    cells.push({ r: 2, c: ones - k, t: String(s % 10), kind: "answer", step });
    carry = s >= 10 ? 1 : 0;
    if (carry && k + 1 < n) {
      cells.push({ r: 3, c: ones - k - 1, t: "1", kind: "mark", small: "below", step });
      exchanges++;
    }
  }
  return {
    method: "add",
    a,
    b,
    rows: 4,
    cols,
    cells,
    lines: [
      { r: 1, c0: 0, c1: ones, step: 0 },
      { r: 2, c0: 0, c1: ones, step: 0 },
    ],
    steps: n,
    answer: sum,
    exchanges,
  };
}

function subLayout(a: number, b: number): WrittenLayout {
  const diff = a - b;
  const cols = String(a).length + 1;
  const ones = cols - 1;
  const da = digits(a).reverse(); // working copy, changed by exchanges
  const db = digits(b).reverse();
  const cells: Cell[] = [...place(a, ones, 1, "given", 0), { r: 2, c: 0, t: "−", kind: "op", step: 0 }, ...place(b, ones, 2, "given", 0)];
  let exchanges = 0;
  let step = 0;
  const cell = (k: number) => cells.find((x) => x.r === 1 && x.c === ones - k && !x.small)!;
  const cur = [...da];
  for (let k = 0; k < da.length; k++) {
    step++;
    if (cur[k] < (db[k] ?? 0)) {
      // exchange: find the nearest column to the left with something to give, then pass ten down to column k
      let j = k + 1;
      while (cur[j] === 0) j++;
      for (let m = j; m > k; m--) {
        cur[m] -= 1;
        if (m < j) cur[m] += 10; // a zero column first gains ten, then gives one ten on: 0 → 10 → 9
        const c = cell(m);
        c.cross = true;
        cells.push({ r: 0, c: ones - m, t: String(cur[m]), kind: "mark", small: "above", step });
        exchanges++;
      }
      cur[k] += 10;
      cells.push({ r: 1, c: ones - k, t: "1", kind: "mark", small: "before", step });
    }
    const d = cur[k] - (db[k] ?? 0);
    const leading = k >= String(diff).length;
    if (!leading || (k === 0 && diff === 0)) cells.push({ r: 3, c: ones - k, t: String(d), kind: "answer", step });
  }
  // a crossed digit that is crossed again (exchange across a zero) keeps only its latest small value
  const above = cells.filter((x) => x.small === "above");
  const lastAbove = new Map<number, Cell>();
  for (const x of above) lastAbove.set(x.c, x);
  const keep = new Set(lastAbove.values());
  const out = cells.filter((x) => x.small !== "above" || keep.has(x));
  return {
    method: "sub",
    a,
    b,
    rows: 4,
    cols,
    cells: out,
    lines: [
      { r: 2, c0: 0, c1: ones, step: 0 },
      { r: 3, c0: 0, c1: ones, step: 0 },
    ],
    steps: step,
    answer: diff,
    exchanges,
  };
}

function shortMulLayout(a: number, b: number): WrittenLayout {
  const prod = a * b;
  const cols = Math.max(String(prod).length, String(a).length + 1, String(b).length) + 1;
  const ones = cols - 1;
  const cells: Cell[] = [...place(a, ones, 0, "given", 0), { r: 1, c: 0, t: "×", kind: "op", step: 0 }, ...place(b, ones, 1, "given", 0)];
  const da = digits(a).reverse();
  let carry = 0;
  let exchanges = 0;
  const n = String(prod).length;
  for (let k = 0; k < n; k++) {
    const s = (da[k] ?? 0) * b + carry;
    const step = k + 1;
    cells.push({ r: 2, c: ones - k, t: String(k < da.length ? s % 10 : s), kind: "answer", step });
    if (k >= da.length) {
      // the last carry is written whole in the answer (it may have two digits: 9 × 12)
      cells.pop();
      place(s, ones - k, 2, "answer", step).forEach((x) => cells.push(x));
      break;
    }
    carry = Math.floor(s / 10);
    if (carry && k + 1 < da.length) {
      cells.push({ r: 3, c: ones - k - 1, t: String(carry), kind: "mark", small: "below", step });
      exchanges++;
    } else if (carry && k + 1 === da.length) {
      exchanges++;
    }
  }
  return {
    method: "short-mul",
    a,
    b,
    rows: 4,
    cols,
    cells: cells.filter((x) => !(x.kind === "answer" && x.c < 1)),
    lines: [
      { r: 1, c0: 0, c1: ones, step: 0 },
      { r: 2, c0: 0, c1: ones, step: 0 },
    ],
    steps: Math.min(n, da.length + 1),
    answer: prod,
    exchanges,
  };
}

function longMulLayout(a: number, b: number): WrittenLayout {
  const bo = b % 10;
  const bt = Math.floor(b / 10);
  const p1 = a * bo;
  const p2 = a * bt * 10;
  const prod = a * b;
  const cols = Math.max(String(prod).length, String(a).length + 2) + 1; // room for the longest possible product
  const ones = cols - 1;
  const cells: Cell[] = [
    ...place(a, ones, 0, "given", 0),
    { r: 1, c: 0, t: "×", kind: "op", step: 0 },
    ...place(b, ones, 1, "given", 0),
    ...place(p1, ones, 2, "work", 1),
    ...place(a * bt, ones - 1, 3, "work", 2),
    { r: 3, c: ones, t: "0", kind: "placeholder", step: 2 },
  ];
  // add the two rows
  const d1 = digits(p1).reverse();
  const d2 = digits(p2).reverse();
  let carry = 0;
  let exchanges = 0;
  const n = String(prod).length;
  for (let k = 0; k < n; k++) {
    const s = (d1[k] ?? 0) + (d2[k] ?? 0) + carry;
    cells.push({ r: 4, c: ones - k, t: String(s % 10), kind: "answer", step: 3 + k });
    carry = s >= 10 ? 1 : 0;
    if (carry && k + 1 < n) {
      cells.push({ r: 5, c: ones - k - 1, t: "1", kind: "mark", small: "below", step: 3 + k });
      exchanges++;
    }
  }
  return {
    method: "long-mul",
    a,
    b,
    rows: 6,
    cols,
    cells,
    lines: [
      { r: 1, c0: 0, c1: ones, step: 0 },
      { r: 3, c0: 0, c1: ones, step: 3 },
      { r: 4, c0: 0, c1: ones, step: 3 },
    ],
    steps: 2 + n,
    answer: prod,
    exchanges,
  };
}

const withRemainder = (q: number, r: number) => (r ? `${q} r ${r}` : q);

function shortDivLayout(a: number, b: number): WrittenLayout {
  const da = digits(a);
  const bw = String(b).length;
  const first = bw; // dividend starts after the divisor (bracket drawn at its left edge)
  const remW = a % b ? String(a % b).length + 2 : 0; // room for " r n"
  const cols = first + da.length + remW;
  const cells: Cell[] = [...place(b, bw - 1, 1, "given", 0), ...da.map((d, i) => ({ r: 1, c: first + i, t: String(d), kind: "given" as CellKind, step: 0 }))];
  let rem = 0;
  let exchanges = 0;
  let started = false;
  da.forEach((d, i) => {
    const cur = rem * 10 + d;
    const q = Math.floor(cur / b);
    rem = cur % b;
    const step = i + 1;
    if (q > 0 || started || i === da.length - 1) {
      started = true;
      cells.push({ r: 0, c: first + i, t: String(q), kind: "answer", step });
    }
    if (rem && i < da.length - 1) {
      cells.push({ r: 1, c: first + i + 1, t: String(rem), kind: "mark", small: "before", step });
      exchanges++;
    }
  });
  const q = Math.floor(a / b);
  if (rem) {
    cells.push({ r: 0, c: first + da.length, t: "r", kind: "op", step: da.length });
    place(rem, first + da.length + String(rem).length, 0, "rem", da.length).forEach((x) => cells.push(x));
  }
  return {
    method: "short-div",
    a,
    b,
    rows: 2,
    cols,
    cells,
    lines: [],
    bracket: { r: 1, c0: first, c1: first + da.length - 1 },
    steps: da.length,
    answer: withRemainder(q, rem),
    exchanges,
  };
}

function longDivLayout(a: number, b: number): WrittenLayout {
  const da = digits(a);
  const bw = String(b).length;
  const first = bw;
  const cells: Cell[] = [...place(b, bw - 1, 1, "given", 0), ...da.map((d, i) => ({ r: 1, c: first + i, t: String(d), kind: "given" as CellKind, step: 0 }))];
  const lines: Line[] = [];
  let cur = 0;
  let started = false;
  let row = 2;
  let step = 0;
  let exchanges = 0;
  da.forEach((d, i) => {
    cur = cur * 10 + d;
    if (!started && cur < b && i < da.length - 1) return;
    started = true;
    step++;
    const q = Math.floor(cur / b);
    cells.push({ r: 0, c: first + i, t: String(q), kind: "answer", step });
    // under the dividend: the multiple taken away, a line, what's left (+ the next digit brought down)
    const take = q * b;
    place(take, first + i, row, "work", step).forEach((x) => cells.push(x));
    cells.push({ r: row, c: first + i - String(cur).length, t: "−", kind: "op", step });
    lines.push({ r: row, c0: first + i - String(cur).length + 1, c1: first + i, step });
    cur -= take;
    if (cur) exchanges++;
    const last = i === da.length - 1;
    const left = last ? String(cur) : `${cur || ""}${da[i + 1]}`;
    place(left, last ? first + i : first + i + 1, row + 1, "work", step).forEach((x) => cells.push(x));
    row += 2;
  });
  const q = Math.floor(a / b);
  const rem = a % b;
  if (rem) {
    cells.push({ r: 0, c: first + da.length, t: "r", kind: "op", step });
    place(rem, first + da.length + String(rem).length, 0, "rem", step).forEach((x) => cells.push(x));
  }
  return {
    method: "long-div",
    a,
    b,
    rows: row,
    cols: first + da.length + (rem ? String(rem).length + 2 : 0),
    cells,
    lines,
    bracket: { r: 1, c0: first, c1: first + da.length - 1 },
    steps: step,
    answer: withRemainder(q, rem),
    exchanges,
  };
}

// ---- slips: what each known mistake gives, for misconception rules (`writtenSlip(method, a, b, slip)`) ----------

/** The slips a method can model. */
export const WRITTEN_SLIPS: Record<WrittenMethod, readonly string[]> = {
  add: ["no_exchange", "exchange_written", "misaligned"],
  sub: ["smaller_from_larger", "exchange_not_taken", "misaligned"],
  "short-mul": ["no_exchange", "exchange_added_first"],
  "long-mul": ["no_placeholder", "tens_row_missing"],
  "short-div": ["remainder_dropped", "remainder_ignored"],
  "long-div": ["remainder_ignored"],
};

const columns = (n: number, width: number) => digits(n).reverse().concat(Array(Math.max(0, width - String(n).length)).fill(0));

/**
 * The answer a mistake gives:
 * - add no_exchange: each column's ones, exchanges dropped (47 + 36 → 73); exchange_written: each column's whole sum
 *   written (47 + 36 → 713); misaligned: the shorter number lined up on the left (345 + 21 → 555).
 * - sub smaller_from_larger: each column the smaller digit from the larger (41 − 17 → 36); exchange_not_taken: ten
 *   added to the ones but the ten not taken from the tens (41 − 17 → 11 − 7 = 4, 4 − 1 = 3 → 34); misaligned as for
 *   add (345 − 21 → 135).
 * - short-mul no_exchange: exchanged digits dropped (26 × 3 → 68); exchange_added_first: the exchanged digit added
 *   before multiplying (26 × 3 → (2 + 1) × 3 = 9 → 98).
 * - long-mul no_placeholder: the tens row not moved one place (23 × 14 → 23 × 4 + 23 × 1 = 115);
 *   tens_row_missing: only the ones row (23 × 14 → 92).
 * - short-div remainder_dropped: each digit divided alone, remainders not carried (74 ÷ 2 → 32);
 *   remainder_ignored: the answer without its remainder (75 ÷ 2 → 37).
 * Returns null when the slip doesn't apply to the method.
 */
export function writtenSlip(method: WrittenMethod, a: number, b: number, slip: string): number | string | null {
  if (!(WRITTEN_SLIPS[method] ?? []).includes(slip)) return null;
  const w = Math.max(String(a).length, String(b).length);
  const ca = columns(a, w);
  const cb = columns(b, w);
  const fromCols = (ds: (number | string)[]) => Number(ds.slice().reverse().join(""));
  const shift = 10 ** Math.max(0, String(a).length - String(b).length);
  switch (`${method}:${slip}`) {
    case "add:no_exchange":
      return fromCols(ca.map((x, k) => (x + cb[k]) % 10));
    case "add:exchange_written":
      return fromCols(ca.map((x, k) => x + cb[k]));
    case "add:misaligned":
      return a + b * shift;
    case "sub:smaller_from_larger":
      return fromCols(ca.map((x, k) => Math.abs(x - cb[k])));
    case "sub:exchange_not_taken":
      return fromCols(ca.map((x, k) => (x < cb[k] ? x + 10 - cb[k] : x - cb[k])));
    case "sub:misaligned":
      return a - b * shift >= 0 ? a - b * shift : null;
    case "short-mul:no_exchange":
      return Number(
        digits(a)
          .map((x, i) => (i === 0 ? x * b : (x * b) % 10))
          .join(""),
      );
    case "short-mul:exchange_added_first": {
      const ds = digits(a).reverse();
      let carry = 0;
      const out: number[] = [];
      ds.forEach((x, k) => {
        const s = (x + carry) * b;
        if (k === ds.length - 1) out.push(s);
        else {
          out.push(s % 10);
          carry = Math.floor((x * b) / 10);
        }
      });
      return Number(out.reverse().join(""));
    }
    case "long-mul:no_placeholder":
      return a * (b % 10) + a * Math.floor(b / 10);
    case "long-mul:tens_row_missing":
      return a * (b % 10);
    case "short-div:remainder_dropped":
      return Number(
        digits(a)
          .map((x) => Math.floor(x / b))
          .join(""),
      );
    case "short-div:remainder_ignored":
    case "long-div:remainder_ignored":
      return a % b ? Math.floor(a / b) : null;
  }
  return null;
}

/** How many exchanges the written method needs (for bands and `when` guards). */
export const writtenExchanges = (method: WrittenMethod, a: number, b: number) => writtenLayout(method, a, b).exchanges;

/** The child's answer from the digits typed in the answer (and remainder) boxes, or undefined if a gap is left. */
export function readAnswer(layout: WrittenLayout, typed: Record<string, string>): number | string | undefined {
  const boxes = answerBoxes(layout);
  const read = (kind: CellKind) => {
    const ds = boxes.filter((x) => x.kind === kind).map((x) => typed[`${x.r}:${x.c}`] ?? "");
    const first = ds.findIndex((d) => d !== "");
    if (first < 0) return "";
    // the remainder is written from the left after "r", so blanks after it are fine; elsewhere a blank is a gap
    const last = kind === "rem" ? ds.length - 1 - [...ds].reverse().findIndex((d) => d !== "") : ds.length - 1;
    if (ds.slice(first, last + 1).some((d) => d === "")) return undefined; // a gap inside the number
    return String(Number(ds.join("")));
  };
  const q = read("answer");
  if (q === undefined || q === "") return undefined;
  if (!boxes.some((x) => x.kind === "rem")) return Number(q);
  const r = read("rem");
  if (r === undefined) return undefined;
  return r && Number(r) ? `${q} r ${Number(r)}` : Number(q);
}

/**
 * Digit-by-digit marks for what the child typed: true = right, false = wrong; boxes left blank where a digit is
 * expected are wrong, and a leading 0 where nothing is expected is fine (some children write 0 in front).
 */
export function digitMarks(layout: WrittenLayout, typed: Record<string, string>, working = false): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  const boxes = answerBoxes(layout, working);
  for (const x of boxes) {
    const k = `${x.r}:${x.c}`;
    const got = typed[k] ?? "";
    if (got === x.want) {
      if (got) out[k] = true;
      continue;
    }
    const leading = x.want === "" && got === "0" && boxes.filter((y) => y.r === x.r && y.kind === x.kind && y.c < x.c).every((y) => y.want === "");
    out[k] = leading;
  }
  return out;
}

/**
 * Division: where the remainder boxes go — after "r", as many as the largest possible remainder (b − 1) needs, so
 * whether there is a remainder isn't given away. Undefined for column methods.
 */
export function remBoxes(layout: WrittenLayout): { r: number; c0: number; c1: number } | undefined {
  if (!layout.bracket) return undefined;
  const c0 = layout.bracket.c1 + 2;
  return { r: 0, c0, c1: c0 + String(layout.b - 1).length - 1 };
}

/** The layout as the widget shows it: a division always has "r" and room for the remainder boxes. */
export function inputLayout(layout: WrittenLayout): WrittenLayout {
  const rem = remBoxes(layout);
  if (!rem) return layout;
  const hasR = layout.cells.some((x) => x.r === 0 && x.c === rem.c0 - 1 && x.t === "r");
  return {
    ...layout,
    cols: Math.max(layout.cols, rem.c1 + 1),
    cells: hasR ? layout.cells : [...layout.cells, { r: 0, c: rem.c0 - 1, t: "r", kind: "op", step: layout.steps }],
  };
}

/** The row the answer is written in. */
export const answerRow = (layout: WrittenLayout) => layout.cells.find((x) => x.kind === "answer")!.r;

/** Cells the child fills: the answer (and remainder), plus the working rows when `working`. */
export function inputCells(layout: WrittenLayout, working = false): Cell[] {
  return layout.cells.filter((x) => x.kind === "answer" || x.kind === "rem" || (working && (x.kind === "work" || x.kind === "placeholder")));
}

/**
 * Answer boxes for the child: one per column the answer could use (so the number of boxes doesn't give the number
 * of digits away). Each box knows the digit expected ("" = leave blank).
 */
export function answerBoxes(layout: WrittenLayout, working = false): { r: number; c: number; want: string; kind: CellKind }[] {
  const out: { r: number; c: number; want: string; kind: CellKind }[] = [];
  const at = new Map(layout.cells.map((x) => [`${x.r}:${x.c}:${x.small ?? ""}`, x]));
  const rowsOf = (kind: CellKind) => [...new Set(layout.cells.filter((x) => x.kind === kind || (kind === "work" && x.kind === "placeholder")).map((x) => x.r))];
  const span = (r: number, kinds: CellKind[]) => {
    const cs = layout.cells.filter((x) => x.r === r && kinds.includes(x.kind));
    return [Math.min(...cs.map((x) => x.c)), Math.max(...cs.map((x) => x.c))];
  };
  const isDiv = layout.method === "short-div" || layout.method === "long-div";
  const ar = answerRow(layout);
  {
    // answer row: column methods from column 1 to the ones; division over the whole dividend
    const [lo, hi] = isDiv ? [layout.bracket!.c0, layout.bracket!.c1] : [1, layout.cols - 1];
    for (let c = lo; c <= hi; c++) out.push({ r: ar, c, want: at.get(`${ar}:${c}:`)?.kind === "answer" ? at.get(`${ar}:${c}:`)!.t : "", kind: "answer" });
  }
  const rem = remBoxes(layout);
  if (rem) for (let c = rem.c0; c <= rem.c1; c++) out.push({ r: rem.r, c, want: at.get(`${rem.r}:${c}:`)?.kind === "rem" ? at.get(`${rem.r}:${c}:`)!.t : "", kind: "rem" });
  if (working)
    for (const r of rowsOf("work")) {
      const [lo, hi] = isDiv ? span(r, ["work", "placeholder"]) : [1, layout.cols - 1];
      for (let c = lo; c <= hi; c++) {
        const x = at.get(`${r}:${c}:`);
        out.push({ r, c, want: x && (x.kind === "work" || x.kind === "placeholder") ? x.t : "", kind: "work" });
      }
    }
  return out;
}
