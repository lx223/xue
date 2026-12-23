// Phonon misreads some of the ways schoolwork is written, so it is given words instead. Without this it says
// "7. 3 add 4" as "seven point three add four", "1/3" as "one three", "count in 6s" as "six seconds", and "£2.35"
// with "cents". What it already reads well is left alone: decimals, clock times, percentages and units such as 18 m².

const ONES =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const BIG: [number, string][] = [
  [1_000_000_000, "billion"],
  [1_000_000, "million"],
  [1000, "thousand"],
];

/** A whole number in British English: 1,168 is "one thousand one hundred and sixty-eight", 1,005 "one thousand and five". */
export function words(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${words(n % 100)}` : ""}`;
  const [size, name] = BIG.find(([s]) => n >= s)!;
  const rest = n % size;
  return `${words(Math.floor(n / size))} ${name}${rest ? `${rest < 100 ? " and" : ""} ${words(rest)}` : ""}`;
}

/** 1100 to 1999 as a year: "sixteen sixty-six", "nineteen oh five", "nineteen hundred". */
function year(n: number): string {
  const rest = n % 100;
  return `${words(Math.floor(n / 100))} ${rest === 0 ? "hundred" : rest < 10 ? `oh ${words(rest)}` : words(rest)}`;
}

/** 6s as in "count in 6s": sixes. */
function many(n: number): string {
  const w = words(n);
  return w.endsWith("y") ? `${w.slice(0, -1)}ies` : w.endsWith("x") ? `${w}es` : `${w}s`;
}

const PARTS: Record<number, string> = {
  2: "half", 3: "third", 4: "quarter", 5: "fifth", 6: "sixth", 7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth",
  11: "eleventh", 12: "twelfth", 15: "fifteenth", 16: "sixteenth", 20: "twentieth", 100: "hundredth", 1000: "thousandth",
};

function fraction(top: string, bottom: string): string {
  const part = PARTS[Number(bottom)];
  if (!part) return `${top} over ${bottom}`;
  if (top === "1") return `1 ${part}`;
  return `${top} ${part === "half" ? "halves" : `${part}s`}`;
}

function money(pounds: string, pence: string | undefined, thing: string | undefined): string {
  if (thing) return `${pounds} pound${thing}`; // a £2 coin
  const p = Number(pence ?? 0);
  if (pounds === "0" && p) return `${p} pence`;
  return `${pounds} pound${pounds === "1" ? "" : "s"}${p ? ` and ${p} pence` : ""}`;
}

const NUMBER = String.raw`\d{1,3}(?:,\d{3})+|\d{1,9}`;
const UNIT = String.raw`(?:mm|cm|m|km|mg|g|kg|ml|l|s|h|N|J|kJ|W|kW|V|A|Hz|mph|am|pm)\b`;
const WHOLE = new RegExp(String.raw`(?<![\w.,:])(?:${NUMBER})(?![\w:%²³]|[.,]\d| ?°| ${UNIT})`, "g");
const value = (n: string) => Number(n.replaceAll(",", ""));

/** `text` as Phonon should be given it. */
export const spoken = (text: string): string =>
  text
    .replace(/£(\d+(?:,\d{3})*)(?:\.(\d\d))?(?!\d)( (?:coin|note))?/g, (_, pounds: string, pence?: string, thing?: string) => money(pounds, pence, thing))
    .replace(/\b(\d+)p\b/g, (_, n: string) => (n === "1" ? "1 penny" : `${n} pence`))
    .replace(/(\d) (?=\d+\/\d)/g, "$1 and ")
    .replace(/(?<![\d/])(\d+)\/(\d+)(?![\d/])/g, (_, top: string, bottom: string) => fraction(top, bottom))
    .replace(/\s*\+\s*/g, " plus ")
    .replace(/\s*−\s*|(?<![\w)])-(?=\d)/g, " minus ")
    .replace(/\s*×\s*/g, " times ")
    .replace(/\s*÷\s*/g, " divided by ")
    .replace(/\s*=\s*/g, " equals ")
    .replace(/\s*≈\s*/g, " is about ")
    .replace(/(\d)\s*<\s*(?=\d)/g, "$1 is less than ")
    .replace(/(\d)\s*>\s*(?=\d)/g, "$1 is greater than ")
    .replace(/\b(\d{1,4})s\b/g, (_, n: string) => many(Number(n)))
    .replace(/\b(\d+)([abcknxyz])\b/g, "$1 $2") // 4n + 5
    // A year, not a number of things: "in 1666", but not "in 1200 boxes". From 2000 on, Phonon reads them as years itself.
    .replace(/\b(in|since|after|before|by|until|from|around|to|and) (1[1-9]\d\d)\b(?!,\d| [a-z]+s\b)/gi, (_, w: string, y: string) => `${w} ${year(Number(y))}`)
    .replace(WHOLE, (n) => (/^20\d\d$/.test(n) ? n : words(value(n))));
