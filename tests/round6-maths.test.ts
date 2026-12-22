// Round 6: the template maths library (src/core/items/maths.ts), called from template expressions.
import { evaluate, FUNCS } from "../src/core/items/expr";
import { MATHS_FUNCS } from "../src/core/items/maths";
import { generateFromTemplate } from "../src/core/items/generators/template";
import { makeRng } from "../src/core/util/rng";

const ev = (src: string, env = {}) => evaluate(src, env);

describe("maths library", () => {
  it("doesn't shadow any older function", () => {
    // the older FUNCS entries are spread after the library, so a name clash would silently change behaviour
    const older = ["floor", "ceil", "round", "abs", "min", "max", "sum", "range", "num", "str", "len"];
    for (const n of older) expect(Object.hasOwn(MATHS_FUNCS, n), n).toBe(false);
    expect(FUNCS.sqrt).toBe(MATHS_FUNCS.sqrt);
  });
  it("powers, roots, logs and pi", () => {
    expect(ev("sqrt(49) + cbrt(-27)")).toBe(4);
    expect(ev("root(32, 5)")).toBe(2);
    expect(ev("pi")).toBeCloseTo(Math.PI);
    expect(ev("pi()")).toBeCloseTo(Math.PI);
    expect(ev("pi", { pi: 3 })).toBe(3); // a template var wins
    expect(ev("log(1000)")).toBe(3);
    expect(ev("log(81, 3)")).toBe(4);
    expect(ev("isSquare(144) && !isSquare(150) && isCube(64)")).toBe(true);
  });
  it("trig in degrees, exact at special angles", () => {
    expect(ev("sin(30)")).toBe(0.5);
    expect(ev("cos(60)")).toBe(0.5);
    expect(ev("tan(45)")).toBe(1);
    expect(ev("asin(0.5)")).toBe(30);
    expect(ev("atan2(1, -1)")).toBe(135);
    expect(ev("rsin(pi / 2)")).toBe(1);
    expect(ev("hyp(5, 12)")).toBe(13);
  });
  it("number theory", () => {
    expect(ev("gcd(84, 126)")).toBe(42);
    expect(ev("hcf([12, 18, 30])")).toBe(6);
    expect(ev("lcm(4, 6, 10)")).toBe(60);
    expect(ev("primes(10, 30)")).toEqual([11, 13, 17, 19, 23, 29]);
    expect(ev("primeFactors(360)")).toEqual([2, 2, 2, 3, 3, 5]);
    expect(ev("primeFactorText(360)")).toBe("2³ × 3² × 5");
    expect(ev("factors(12)")).toEqual([1, 2, 3, 4, 6, 12]);
    expect(ev("isPrime(97) && !isPrime(91) && !isPrime(1)")).toBe(true);
  });
  it("exact fractions, mixed numbers and ratios", () => {
    expect(ev("simplest(12, -18)")).toEqual({ n: -2, d: 3 });
    expect(ev("fracAdd(frac(1, 3), frac(1, 6))")).toEqual({ n: 1, d: 2 });
    expect(ev("fracSub(frac(1, 2), frac(3, 4))")).toEqual({ n: -1, d: 4 });
    expect(ev("fracMul(frac(2, 3), 6)")).toEqual({ n: 4, d: 1 });
    expect(ev("fracDiv(frac(3, 4), frac(9, 8))")).toEqual({ n: 2, d: 3 });
    expect(ev("toFrac(0.375)")).toEqual({ n: 3, d: 8 });
    expect(ev("mixed(7, 3)")).toEqual({ w: 2, n: 1, d: 3 });
    expect(ev("mixed(-7, 2)")).toEqual({ w: -3, n: 1, d: 2 });
    expect(ev("mixedText(7, 3) + ' | ' + mixedText(-1, 2) + ' | ' + fracText(6, 3)")).toBe("2 1/3 | -1/2 | 6/3");
    expect(ev("toFrac({w: 2, n: 1, d: 3})")).toEqual({ n: 7, d: 3 });
    expect(ev("ratio(12, 18)")).toEqual([2, 3]);
    expect(ev("ratio([1.5, 2, 0.5])")).toEqual([3, 4, 1]);
    expect(ev("ratioText(ratio(12, 18))")).toBe("2 : 3");
  });
  it("rounding, standard form and surds", () => {
    expect(ev("sf(0.0034567, 2)")).toBe(0.0035);
    expect(ev("sf(45678, 3)")).toBe(45700);
    expect(ev("dp(2.345, 2)")).toBe(2.35);
    expect(ev("fixed(2.5, 2)")).toBe("2.50");
    expect(ev("stdForm(0.00034)")).toEqual({ a: 3.4, e: -4 });
    expect(ev("stdForm(240000)")).toEqual({ a: 2.4, e: 5 });
    expect(ev("stdText(240000)")).toBe("2.4 × 10⁵");
    expect(ev("surd(72)")).toEqual({ k: 6, r: 2 });
    expect(ev("surdText(72)")).toBe("6√2");
    expect(ev("surdText(1, 5)")).toBe("√5");
  });
  it("counting and statistics", () => {
    expect(ev("factorial(5)")).toBe(120);
    expect(ev("nCr(10, 3)")).toBe(120);
    expect(ev("nPr(5, 2)")).toBe(20);
    const xs = [3, 7, 8, 5, 12, 14, 19, 13, 18];
    expect(ev("mean(xs)", { xs })).toBe(11);
    expect(ev("median(xs)", { xs })).toBe(12);
    expect(ev("quartiles(xs)", { xs })).toEqual([6, 12, 16]);
    expect(ev("iqr(xs)", { xs })).toBe(10);
    expect(ev("spread(xs)", { xs })).toBe(16);
    expect(ev("modes([1, 2, 2, 3, 3])")).toEqual([2, 3]);
    expect(ev("sd([2, 4, 4, 4, 5, 5, 7, 9])")).toBe(2);
    expect(ev("variance([2, 4, 4, 4, 5, 5, 7, 9])")).toBe(4);
  });
  it("coordinates", () => {
    expect(ev("polar(2, 90)")).toEqual({ x: 0, y: 2 });
    const p = ev("polar(2, 30, pt(1, 1))") as { x: number; y: number };
    expect(p.x).toBeCloseTo(1 + Math.sqrt(3), 10);
    expect(p.y).toBe(2);
    expect(ev("dist(pt(1, 2), pt(4, 6))")).toBe(5);
    expect(ev("mid(pt(1, 2), pt(4, 6))")).toEqual({ x: 2.5, y: 4 });
    expect(ev("gradient(pt(0, 1), pt(2, 5))")).toBe(2);
    expect(ev("bearing(pt(0, 0), pt(1, 0))")).toBe(90);
    expect(ev("bearingText(bearing(pt(0, 0), pt(-1, 1)))")).toBe("315°");
    expect(ev("rotate(pt(1, 0), 90)")).toEqual({ x: 0, y: 1 });
  });
  it("powers generated secondary items (HCF from a template, no where-retries)", () => {
    const item = generateFromTemplate({
      rng: makeRng(5),
      unit: "MA.Y7.NUM.3.k5",
      seq: 0,
      params: {
        vars: { g: { int: [2, 9] }, p: { choose: [2, 3, 5] }, q: { choose: [7, 11, 13] }, a: "g * p", b: "g * q" },
        rep: "symbols",
        prompt: "HCF of {a} and {b}?",
        widget: { type: "number-entry" },
        answer: "gcd(a, b)",
        explain: "{primeFactorText(a)} and {primeFactorText(b)} share {g}.",
      },
    });
    expect(item.answer).toBe(Number(/share (\d+)/.exec(item.explain)![1]));
  });
});
