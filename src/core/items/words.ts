const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const TEENS = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "ten", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALES: [number, string][] = [
  [1e9, "billion"],
  [1e6, "million"],
  [1e3, "thousand"],
];

function below100(n: number): string {
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o === 0 ? TENS[t] : `${TENS[t]}-${ONES[o]}`;
}

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (!h) return below100(r);
  return r ? `${ONES[h]} hundred and ${below100(r)}` : `${ONES[h]} hundred`;
}

/**
 * British English number words: 47 → "forty-seven", 305 → "three hundred and five",
 * 2024 → "two thousand and twenty-four", -3 → "minus three". Whole numbers below a trillion.
 */
export function numberToWords(n: number): string {
  if (!Number.isInteger(n) || Math.abs(n) >= 1e12) throw new Error(`numberToWords: ${n} out of range`);
  if (n < 0) return `minus ${numberToWords(-n)}`;
  if (n < 1000) return below1000(n);
  const parts: string[] = [];
  let rest = n;
  for (const [size, name] of SCALES) {
    if (rest >= size) {
      parts.push(`${below1000(Math.floor(rest / size))} ${name}`);
      rest %= size;
    }
  }
  if (rest) parts.push(rest < 100 ? `and ${below100(rest)}` : below1000(rest));
  return parts.join(" ");
}

export const hundredsOf = (n: number) => Math.floor(n / 100) % 10;
export const tensOf = (n: number) => Math.floor(n / 10) % 10;
export const onesOf = (n: number) => n % 10;
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const tensOnesPhrase = (t: number, o: number) => `${plural(t, "ten")} and ${plural(o, "one")}`;

// ---- Time, the way English primary schools say and write it -------------------------------------------------

const clockHour = (h: number) => ((((Math.floor(h) % 12) + 12) % 12) || 12);

/**
 * Time in words, UK school phrasing: 7:00 "seven o'clock", 7:15 "quarter past seven", 7:30 "half past seven",
 * 7:45 "quarter to eight", 7:35 "twenty-five to eight", 7:05 "five past seven"; minutes that aren't a multiple of
 * five say "minutes": 7:13 "thirteen minutes past seven", 7:59 "one minute to eight". Hours are read on a 12-hour
 * face (19:20 → "twenty past seven"); never "35 minutes past".
 */
export function timeInWords(h: number, m: number): string {
  if (!Number.isInteger(h) || !Number.isInteger(m) || m < 0 || m > 59) throw new Error(`timeInWords: bad time ${h}:${m}`);
  const hour = numberToWords(clockHour(h));
  const next = numberToWords(clockHour(h + 1));
  if (m === 0) return `${hour} o'clock`;
  if (m === 15) return `quarter past ${hour}`;
  if (m === 30) return `half past ${hour}`;
  if (m === 45) return `quarter to ${next}`;
  const mins = m < 30 ? m : 60 - m;
  const amount = mins % 5 === 0 ? numberToWords(mins) : `${numberToWords(mins)} minute${mins === 1 ? "" : "s"}`;
  return m < 30 ? `${amount} past ${hour}` : `${amount} to ${next}`;
}

/** 12-hour digital time: 7:05, or with ampm 7:05 am / 7:05 pm (00:xx → 12:xx am, 12:xx → 12:xx pm). */
export function time12(h: number, m: number, ampm = false): string {
  const t = `${clockHour(h)}:${String(m).padStart(2, "0")}`;
  return ampm ? `${t} ${((h % 24) + 24) % 24 < 12 ? "am" : "pm"}` : t;
}

/** 24-hour digital time with leading zeros: 07:05, 19:30, 00:15. */
export const time24 = (h: number, m: number) => `${String(((h % 24) + 24) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
