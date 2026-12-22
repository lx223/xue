// Phonon misreads some of the ways maths is written, so it is given words instead. Without this it says "7. 3 add 4"
// as "seven point three add four", "1/3" as "one three", and "£2.35" with "cents".

const ONES =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

/** 0 to 999 in British English: 168 is "one hundred and sixty-eight". */
function words(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${words(n % 100)}` : ""}`;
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

/**
 * `text` as Phonon should be given it. Decimals, clock times and numbers from 1,000 up stay as digits, which it reads
 * well enough (it leaves out the British "and" in 22,456).
 */
export const spoken = (text: string): string =>
  text
    .replace(/£(\d+(?:,\d{3})*)(?:\.(\d\d))?(?!\d)( (?:coin|note))?/g, (_, pounds: string, pence?: string, thing?: string) => money(pounds, pence, thing))
    .replace(/\b(\d+)p\b/g, (_, n: string) => (n === "1" ? "1 penny" : `${n} pence`))
    .replace(/(\d) (?=\d+\/\d)/g, "$1 and ")
    .replace(/\b(\d+)\/(\d+)\b/g, (_, top: string, bottom: string) => fraction(top, bottom))
    .replace(/\s*\+\s*/g, " plus ")
    .replace(/\s*−\s*/g, " minus ")
    .replace(/\s*×\s*/g, " times ")
    .replace(/\s*÷\s*/g, " divided by ")
    .replace(/\s*=\s*/g, " equals ")
    .replace(/(?<![\w.,:])\d{1,3}(?![\w:]|[.,]\d)/g, (n) => words(Number(n)));
