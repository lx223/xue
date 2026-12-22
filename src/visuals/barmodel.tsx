// Bar model (Singapore-style): bars split into parts, a bracketed total above. HTML rather than SVG so the
// bar-model widget can put answer boxes straight into the blanks (null values). Parts are sized by value.
import type { BarSpec } from "../core/content/types";

/** Blank slots in reading order: per bar, its total (if blank) then its parts left to right. */
export function barSlots(bars: BarSpec[]): { bar: number; part: number | "total" }[] {
  const out: { bar: number; part: number | "total" }[] = [];
  bars.forEach((b, bi) => {
    if (b.total === null) out.push({ bar: bi, part: "total" });
    b.parts.forEach((p, pi) => p.value === null && out.push({ bar: bi, part: pi }));
  });
  return out;
}

const sizeOf = (p: BarSpec["parts"][number]) => p.size ?? (typeof p.value === "number" && p.value > 0 ? p.value : 1);

export function BarModelView({
  bars,
  blank,
}: {
  bars: BarSpec[];
  /** Renders a blank (answer box) for slot k; default shows "?". */
  blank?: (k: number) => React.ReactNode;
}) {
  // All bars share one scale so comparison bars line up.
  const widths = bars.map((b) => b.parts.reduce((n, p) => n + sizeOf(p), 0));
  const widest = Math.max(...widths, 1);
  let k = 0;
  const slot = () => {
    const i = k++;
    return blank ? blank(i) : <span className="v-bar-q">?</span>;
  };
  return (
    <div className="visual v-bars" role={blank ? "group" : "img"} aria-label="bar model">
      {bars.map((b, bi) => {
        const totalSlot = b.total === null ? slot() : null;
        return (
          <div key={bi} className="v-bar-row">
            {bars.some((x) => x.label) && <div className="v-bar-name">{b.label ?? ""}</div>}
            <div className="v-bar-track">
              {b.total !== undefined && (
                <div className="v-bar-total" style={{ width: `${(widths[bi] / widest) * 100}%` }}>
                  <span className="v-bar-brace" aria-hidden />
                  <span className="v-bar-total-val">{b.total === null ? totalSlot : b.total}</span>
                </div>
              )}
              <div className="v-bar" style={{ width: `${(widths[bi] / widest) * 100}%` }}>
                {b.parts.map((p, pi) => (
                  <div key={pi} className={`v-bar-part tone-${pi % 4}`} style={{ flexGrow: sizeOf(p), flexBasis: 0 }}>
                    {p.value === null ? slot() : <span>{p.value}</span>}
                    {p.label && <small>{p.label}</small>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
