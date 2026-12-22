// Place value (tens and ones) generators: the original Y2.NPV.2 units, now MA.Y2.NPV.2.k1–k6.
// Discovered by ../registry.ts — any module in this folder exporting `generators` is registered.
import type { Answer, TensOnes } from "../../content/types";
import { s } from "../../schema";
import type { Rng } from "../../util/rng";
import type { Generator, GeneratorDef, GeneratorInput } from "../types";
import { numberToWords, onesOf, tensOf, tensOnesPhrase } from "../words";

// ---- helpers -------------------------------------------------------------

const asNum = (r: Answer): number | undefined =>
  typeof r === "number" ? r : typeof r === "string" && r.trim() !== "" && !isNaN(Number(r)) ? Number(r) : undefined;
const asTO = (r: Answer): TensOnes | undefined =>
  typeof r === "object" && r !== null && !Array.isArray(r) && "tens" in r ? r : undefined;

/** Two-digit number with distinct, non-zero digits (so swaps and face-value errors are detectable). */
function twoDigit(rng: Rng, minTens = 1, maxTens = 9, allowZeroOnes = false): number {
  for (;;) {
    const t = rng.int(minTens, maxTens);
    const o = rng.int(allowZeroOnes ? 0 : 1, 9);
    if (t !== o) return t * 10 + o;
  }
}

/**
 * Difficulty bands (round 4). Band 2 (and no band) is the original behaviour, number for number. Band 1 uses
 * smaller numbers / the easier blank; band 3 forces the trap case each generator is about (bigger numbers, ones
 * greater than tens so a swap is tempting, zero ones, the whole as the blank, breaking more tens, -ty vs -teen).
 */
const bandOf = (i: GeneratorInput) => (i.band === 1 || i.band === 3 ? i.band : 2);
/** Two-digit number with ones > tens (a swapped reading looks plausible). */
function swapTrap(rng: Rng, minTens: number, maxTens: number): number {
  for (;;) {
    const n = twoDigit(rng, minTens, maxTens);
    if (onesOf(n) > tensOf(n)) return n;
  }
}

const id = (i: GeneratorInput, kind: string) => `${i.unit}:${kind}:${i.seq}`;
const swapped = (n: number) => onesOf(n) * 10 + tensOf(n);

// ---- NPV.2-u1: making tens ----------------------------------------------

/** Tap loose cubes into tens, then say how many tens and ones. */
const bundleCount: Generator = (i) => {
  const maxTens = Number(i.params.maxTens ?? 4);
  const b = bandOf(i);
  // band 3: up to 5 tens and a ones digit of 6–9 (more loose cubes left to keep track of)
  const n =
    b === 1
      ? twoDigit(i.rng, 1, Math.min(2, maxTens))
      : b === 3
        ? (() => {
            for (;;) {
              const x = twoDigit(i.rng, 2, Math.max(maxTens, 5));
              if (onesOf(x) >= 6) return x;
            }
          })()
        : twoDigit(i.rng, 1, maxTens);
  const t = tensOf(n);
  const o = onesOf(n);
  return {
    id: id(i, "bundle_count"),
    unit: i.unit,
    kind: "bundle_count",
    rep: "base-10",
    prompt: "Make tens. Then say how many tens and ones.",
    say: "Tap ten cubes to make a ten. Keep going! Then tell me how many tens and how many ones.",
    widget: { type: "bundle-tens", count: n, ask: true },
    answer: { tens: t, ones: o },
    answerText: tensOnesPhrase(t, o),
    explain: `We can make ${t} tens, and ${o} ones are left over. ${tensOnesPhrase(t, o)}.`,
    diagnose: (r) => {
      const x = asTO(r);
      if (!x) return undefined;
      if (x.tens === o && x.ones === t) return "swap_tens_ones";
      if (x.ones >= 10) return "unbundled";
      if (x.tens === 0 && x.ones === n) return "unbundled";
      return undefined;
    },
  };
};

/** Picture of tens and ones (blocks or chart) → type tens and ones. */
const countTensOnes: Generator = (i) => {
  const b = bandOf(i);
  const n = b === 1 ? twoDigit(i.rng, 1, 4) : b === 3 ? swapTrap(i.rng, 1, 8) : twoDigit(i.rng, 1, 9);
  const t = tensOf(n);
  const o = onesOf(n);
  const chart = i.params.visual === "chart";
  return {
    id: id(i, "count_tens_ones"),
    unit: i.unit,
    kind: "count_tens_ones",
    rep: chart ? "place-value-chart" : "base-10",
    prompt: "How many tens? How many ones?",
    say: "How many tens can you see? And how many ones?",
    widget: {
      type: "tens-ones",
      show: chart ? { kind: "chart", tens: t, ones: o, digits: false } : { kind: "blocks", tens: t, ones: o },
    },
    answer: { tens: t, ones: o },
    answerText: tensOnesPhrase(t, o),
    explain: `Count the ten-sticks: ${t}. Count the little cubes: ${o}. ${tensOnesPhrase(t, o)}.`,
    diagnose: (r) => {
      const x = asTO(r);
      if (x && x.tens === o && x.ones === t) return "swap_tens_ones";
      if (x && x.tens === t * 10) return "tens_as_ones";
      return undefined;
    },
  };
};

// ---- NPV.2-u2: tens and ones make a number --------------------------------

/** Blocks or chart → type the number. */
const readNumber: Generator = (i) => {
  const zeroOnes = i.params.zeroOnes === true;
  const b = bandOf(i);
  const n = zeroOnes
    ? i.rng.int(b === 1 ? 2 : b === 3 ? 6 : 2, b === 1 ? 5 : 9) * 10
    : b === 1
      ? twoDigit(i.rng, 1, 4)
      : b === 3
        ? swapTrap(i.rng, 1, 8)
        : twoDigit(i.rng);
  const t = tensOf(n);
  const o = onesOf(n);
  const chart = i.params.visual === "chart";
  return {
    id: id(i, "read_number"),
    unit: i.unit,
    kind: "read_number",
    rep: chart ? "place-value-chart" : "base-10",
    prompt: "What number is this?",
    say: "What number is this?",
    widget: {
      type: "number-entry",
      show: chart ? { kind: "chart", tens: t, ones: o, digits: false } : { kind: "blocks", tens: t, ones: o },
    },
    answer: n,
    answerText: `${n}`,
    explain: `${tensOnesPhrase(t, o)}. ${t} tens is ${t * 10}${o ? `, and ${o} more makes ${n}` : ""}. It's ${numberToWords(n)}.`,
    diagnose: (r) => {
      const x = asNum(r);
      if (x === undefined) return undefined;
      if (o === 0 && x === t) return "drop_zero";
      if (x === swapped(n) && o !== 0) return "swap_tens_ones";
      if (x === t + o) return "add_digits";
      return undefined;
    },
  };
};

/** Build a target number with tens and ones. */
const buildNumber: Generator = (i) => {
  const b = bandOf(i);
  const n = b === 1 ? twoDigit(i.rng, 1, 3) : b === 3 ? swapTrap(i.rng, 3, 7) : twoDigit(i.rng, 1, 7);
  const t = tensOf(n);
  const o = onesOf(n);
  return {
    id: id(i, "build_number"),
    unit: i.unit,
    kind: "build_number",
    rep: "base-10",
    prompt: `Build ${n}`,
    say: `Can you build ${numberToWords(n)}? Use tens and ones.`,
    widget: { type: "base-10-build", target: n },
    answer: n,
    answerText: tensOnesPhrase(t, o),
    explain: `${n} is ${tensOnesPhrase(t, o)}. The first digit tells us the tens.`,
    diagnose: (r) => {
      const x = asNum(r);
      if (x === swapped(n)) return "swap_tens_ones";
      return undefined;
    },
  };
};

// ---- NPV.2-u3: value of each digit ----------------------------------------

const digitValue: Generator = (i) => {
  const b = bandOf(i);
  const n = b === 1 ? twoDigit(i.rng, 2, 5) : b === 3 ? swapTrap(i.rng, 2, 8) : twoDigit(i.rng, 2, 9);
  const t = tensOf(n);
  const o = onesOf(n);
  // band 1 asks about the tens digit; band 3 about the ones digit half the time (the ones-as-tens trap)
  const focus: "tens" | "ones" =
    i.params.focus === "ones" ? "ones" : i.rng.next() < (b === 1 ? 1 : b === 3 ? 0.5 : 0.7) ? "tens" : "ones";
  const digit = focus === "tens" ? t : o;
  const value = focus === "tens" ? t * 10 : o;
  const blocks = i.params.visual === "blocks";
  const opts = focus === "tens" ? [t, t * 10, o, n] : [o, o * 10, t, n];
  const uniq = [...new Set(opts)];
  return {
    id: id(i, "digit_value"),
    unit: i.unit,
    kind: "digit_value",
    rep: blocks ? "base-10" : "place-value-chart",
    prompt: `In ${n}, what is the ${digit} worth?`,
    say: `In ${numberToWords(n)}, what is the ${digit} worth?`,
    widget: {
      type: "single-choice",
      show: blocks
        ? { kind: "blocks", tens: t, ones: o }
        : { kind: "chart", tens: t, ones: o, digits: true, highlight: focus },
      options: i.rng.shuffle(uniq).map((v) => ({ label: String(v), value: String(v) })),
    },
    answer: String(value),
    answerText: `${value}`,
    explain:
      focus === "tens"
        ? `The ${t} is in the tens place, so it's ${t} tens. That's worth ${t * 10}.`
        : `The ${o} is in the ones place, so it's worth just ${o}.`,
    diagnose: (r) => {
      const x = asNum(r);
      if (focus === "tens" && x === t) return "face_value";
      if (focus === "ones" && x === o * 10) return "ones_as_tens";
      if (x === n) return "whole_number";
      return undefined;
    },
  };
};

// ---- NPV.2-u4: partition into tens and ones --------------------------------

const partition: Generator = (i) => {
  const b = bandOf(i);
  const n = b === 1 ? twoDigit(i.rng, 2, 5) : b === 3 ? swapTrap(i.rng, 2, 8) : twoDigit(i.rng, 2, 9);
  const t = tensOf(n);
  const o = onesOf(n);
  // band 1: a missing part; band 3: the missing whole (where digits get added or run together)
  const blank =
    (i.params.blank as "tens" | "ones" | "whole" | undefined) ??
    (b === 1 ? i.rng.pick(["tens", "ones"] as const) : b === 3 ? "whole" : i.rng.pick(["tens", "ones", "whole"] as const));
  const asEquation = i.params.visual === "equation";
  const answer = blank === "tens" ? t * 10 : blank === "ones" ? o : n;
  const parts: [number | null, number | null] = [blank === "tens" ? null : t * 10, blank === "ones" ? null : o];
  const whole = blank === "whole" ? null : n;
  return {
    id: id(i, "partition"),
    unit: i.unit,
    kind: "partition",
    rep: asEquation ? "symbols" : "part-whole",
    prompt: asEquation ? "What's missing?" : "Fill in the missing part.",
    say:
      blank === "whole"
        ? `${t * 10} and ${o} make what number?`
        : `${numberToWords(n)} splits into tens and ones. What's missing?`,
    widget: {
      type: "number-entry",
      show: asEquation
        ? { kind: "equation", parts: [whole, "=", parts[0], "+", parts[1]] }
        : { kind: "part_whole", whole, parts },
    },
    answer,
    answerText: `${answer}`,
    explain: `${n} is ${t} tens and ${o} ones. ${t} tens is ${t * 10}. So ${n} = ${t * 10} + ${o}.`,
    diagnose: (r) => {
      const x = asNum(r);
      if (blank === "tens" && x === t) return "face_value";
      if (blank === "whole" && x === t + o) return "add_digits";
      if (blank === "whole" && x === t * 10 * 10 + o) return "concatenate";
      return undefined;
    },
  };
};

// ---- NPV.2-u5: flexible partition -------------------------------------------

const flexiblePartition: Generator = (i) => {
  const b = bandOf(i);
  const n = b === 1 ? twoDigit(i.rng, 3, 5) : b === 3 ? twoDigit(i.rng, 5, 9) : twoDigit(i.rng, 3, 9);
  const t = tensOf(n);
  const o = onesOf(n);
  // how many tens to break: 1 in band 1, up to 2 normally, 2–3 in band 3
  const k = b === 1 ? 1 : b === 3 ? i.rng.int(2, Math.min(3, t - 1)) : i.rng.int(1, Math.min(2, t - 1));
  const first = (t - k) * 10;
  const answer = n - first;
  const asEquation = i.params.visual === "equation";
  return {
    id: id(i, "flexible_partition"),
    unit: i.unit,
    kind: "flexible_partition",
    rep: asEquation ? "symbols" : "part-whole",
    prompt: "What's the missing part?",
    say: `${numberToWords(n)} is ${numberToWords(first)} and what?`,
    widget: {
      type: "number-entry",
      show: asEquation
        ? { kind: "equation", parts: [n, "=", first, "+", null] }
        : { kind: "part_whole", whole: n, parts: [first, null] },
    },
    answer,
    answerText: `${answer}`,
    explain: `${n} is ${t} tens and ${o} ones. If ${first} uses only ${t - k} tens, ${k} ten${k > 1 ? "s are" : " is"} left, plus ${o} ones. That's ${answer}.`,
    diagnose: (r) => {
      const x = asNum(r);
      if (x === o) return "rigid_partition";
      if (x === k + o) return "tens_as_ones";
      return undefined;
    },
  };
};

/** Tens and ones that aren't in standard form: 3 tens and 17 ones → 47. */
const exchangeCount: Generator = (i) => {
  const b = bandOf(i);
  const n = b === 1 ? twoDigit(i.rng, 3, 5) : b === 3 ? twoDigit(i.rng, 6, 9) : twoDigit(i.rng, 3, 9);
  const t = tensOf(n);
  const o = onesOf(n);
  const tens = t - 1;
  const ones = o + 10;
  return {
    id: id(i, "exchange_count"),
    unit: i.unit,
    kind: "exchange_count",
    rep: "base-10",
    prompt: "What number is this?",
    say: `${tensOnesPhrase(tens, ones)}. What number is that?`,
    widget: { type: "number-entry", show: { kind: "blocks", tens, ones } },
    answer: n,
    answerText: `${n}`,
    explain: `${ones} ones make 1 more ten and ${o} ones. So that's ${t} tens and ${o} ones: ${n}.`,
    diagnose: (r) => {
      const x = asNum(r);
      if (x === tens * 10 + onesOf(ones)) return "ignore_extra_ten";
      if (x === tens * 100 + ones) return "concatenate";
      return undefined;
    },
  };
};

// ---- NPV.2-u6: zero as a placeholder ---------------------------------------

const zeroChoice: Generator = (i) => {
  const b = bandOf(i);
  // band 3: 6–9, where -teen and -ty sound most alike (sixteen / sixty)
  const t = b === 1 ? i.rng.int(2, 5) : b === 3 ? i.rng.int(6, 9) : i.rng.int(2, 9);
  const target = i.params.target === "teen" ? 10 + t : t * 10;
  const options = i.rng.shuffle([t, t * 10, 10 + t]);
  const words = numberToWords(target);
  return {
    id: id(i, "zero_choice"),
    unit: i.unit,
    kind: "zero_choice",
    rep: "symbols",
    prompt: `Which number is ${words}?`,
    say: `Which number is ${words}?`,
    widget: {
      type: "single-choice",
      show: { kind: "words", text: words },
      options: options.map((v) => ({ label: String(v), value: String(v) })),
    },
    answer: String(target),
    answerText: `${target}`,
    explain:
      target % 10 === 0
        ? `${words} is ${t} tens and no ones. We write ${t} for the tens and a zero to hold the ones place: ${target}.`
        : `${words} is 1 ten and ${t} ones: ${target}.`,
    diagnose: (r) => {
      const x = asNum(r);
      if (target % 10 === 0 && x === t) return "drop_zero";
      if (target % 10 === 0 && x === 10 + t) return "teen_ty";
      if (target % 10 !== 0 && x === t * 10) return "teen_ty";
      return undefined;
    },
  };
};

const visual2 = (a: string, b: string) => s.opt(s.str([a, b]));

export const generators: GeneratorDef[] = [
  {
    name: "bundle_count",
    band3Trap: "5 tens with 6–9 loose ones",
    generate: bundleCount,
    params: s.obj({ maxTens: s.opt(s.int(1, 5)) }),
    emits: () => ["swap_tens_ones", "unbundled"],
    reps: () => ["base-10"],
  },
  {
    name: "count_tens_ones",
    band3Trap: "ones greater than tens (a swap looks plausible)",
    generate: countTensOnes,
    params: s.obj({ visual: visual2("blocks", "chart") }),
    emits: () => ["swap_tens_ones", "tens_as_ones"],
    reps: (p) => [p.visual === "chart" ? "place-value-chart" : "base-10"],
  },
  {
    name: "read_number",
    band3Trap: "ones greater than tens; -ty numbers 60–90",
    generate: readNumber,
    params: s.obj({ visual: visual2("blocks", "chart"), zeroOnes: s.opt(s.bool()) }),
    // With zeroOnes every number is a multiple of ten, so only drop_zero can come up (and vice versa).
    emits: (p) => (p.zeroOnes ? ["drop_zero"] : ["swap_tens_ones", "add_digits"]),
    reps: (p) => [p.visual === "chart" ? "place-value-chart" : "base-10"],
  },
  {
    name: "build_number",
    band3Trap: "ones greater than tens",
    generate: buildNumber,
    params: s.obj({}),
    emits: () => ["swap_tens_ones"],
    reps: () => ["base-10"],
  },
  {
    name: "digit_value",
    band3Trap: "asks about the ones digit half the time (ones-as-tens)",
    generate: digitValue,
    params: s.obj({ visual: visual2("chart", "blocks"), focus: visual2("tens", "ones") }),
    emits: () => ["face_value", "ones_as_tens", "whole_number"],
    reps: (p) => [p.visual === "blocks" ? "base-10" : "place-value-chart"],
  },
  {
    name: "partition",
    band3Trap: "the whole is the blank (digits added or run together)",
    generate: partition,
    params: s.obj({ visual: visual2("part_whole", "equation"), blank: s.opt(s.str(["tens", "ones", "whole"])) }),
    emits: () => ["face_value", "add_digits", "concatenate"],
    reps: (p) => [p.visual === "equation" ? "symbols" : "part-whole"],
  },
  {
    name: "flexible_partition",
    band3Trap: "breaks 2–3 tens of a bigger number",
    generate: flexiblePartition,
    params: s.obj({ visual: visual2("part_whole", "equation") }),
    emits: () => ["rigid_partition", "tens_as_ones"],
    reps: (p) => [p.visual === "equation" ? "symbols" : "part-whole"],
  },
  {
    name: "exchange_count",
    band3Trap: "bigger numbers to exchange",
    generate: exchangeCount,
    params: s.obj({}),
    emits: () => ["ignore_extra_ten", "concatenate"],
    reps: () => ["base-10"],
  },
  {
    name: "zero_choice",
    band3Trap: "6–9: sixteen / sixty sound alike",
    generate: zeroChoice,
    params: s.obj({ target: s.opt(s.str(["ty", "teen"])) }),
    emits: () => ["drop_zero", "teen_ty"],
    reps: () => ["symbols"],
  },
];
