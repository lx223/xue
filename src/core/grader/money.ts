// UK money in pence. Coins 1p–£2; notes £5–£50 where a widget offers them.
export const UK_COINS = [1, 2, 5, 10, 20, 50, 100, 200];

export const coinsTotal = (coins: number[]) => coins.reduce((a, b) => a + b, 0);

/** The fewest coins (from `available`, any number of each) that make `total`, largest first; undefined if impossible. */
export function fewestCoins(total: number, available: number[] = UK_COINS): number[] | undefined {
  if (!Number.isInteger(total) || total < 0 || total > 100000) return undefined;
  const count = new Array<number>(total + 1).fill(Infinity);
  const last = new Array<number>(total + 1).fill(0);
  count[0] = 0;
  for (let t = 1; t <= total; t++)
    for (const c of available)
      if (c <= t && count[t - c] + 1 < count[t]) {
        count[t] = count[t - c] + 1;
        last[t] = c;
      }
  if (!Number.isFinite(count[total])) return undefined;
  const out: number[] = [];
  for (let t = total; t > 0; t -= last[t]) out.push(last[t]);
  return out.sort((a, b) => b - a);
}

/** How an amount is written: "decimal" £3.45 (Y4 on), or "and" £3 and 45p (Y3: pounds and pence kept apart). */
export type MoneyStyle = "decimal" | "and";

/** "£3.45", "45p", "£2" — UK conventions (pence under £1, two decimal places otherwise). Style "and": "£3 and 45p". */
export function formatPence(p: number, style: MoneyStyle = "decimal"): string {
  if (Math.abs(p) < 100) return `${p}p`;
  const pounds = p / 100;
  if (Number.isInteger(pounds)) return `£${pounds}`;
  return style === "and" ? `£${Math.trunc(pounds)} and ${Math.abs(p) % 100}p` : `£${pounds.toFixed(2)}`;
}

/** A visual's or widget's total setting → a style, or undefined for no total. `true` = "decimal". */
export const totalStyle = (t: boolean | MoneyStyle | undefined): MoneyStyle | undefined => (t === true ? "decimal" : t || undefined);

/** Can `total` be made from this purse (each coin used at most once)? */
export function canMake(total: number, purse: number[]): boolean {
  if (!Number.isInteger(total) || total < 0 || total > 100000) return false;
  const ok = new Array<boolean>(total + 1).fill(false);
  ok[0] = true;
  for (const c of purse) for (let t = total; t >= c; t--) if (ok[t - c]) ok[t] = true;
  return ok[total];
}

/** Does the purse hold every coin of `pick` (as a multiset)? */
export function purseHas<T>(purse: T[], pick: T[]): boolean {
  const left = [...purse];
  return pick.every((c) => {
    const i = left.indexOf(c);
    if (i < 0) return false;
    left.splice(i, 1);
    return true;
  });
}
