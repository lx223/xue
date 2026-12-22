// Pick coins from a purse to make an amount. Tap a coin to move it to the tray; tap it in the tray to put it back.
// Answer: the chosen coins in pence; graded by total (and, with `fewest`, by the number of coins).
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { formatPence, totalStyle } from "../../core/grader/money";
import { MoneySVG } from "../../visuals/coins";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("coin-select", ({ spec, onAnswer }) => {
  // limited purse: track which purse slots are used; unlimited: the purse is a palette
  const [tray, setTray] = useState<{ coin: number; slot: number }[]>([]);
  const used = new Set(tray.map((t) => t.slot));
  const total = tray.reduce((n, t) => n + t.coin, 0);
  const add = (coin: number, slot: number) => setTray((t) => [...t, { coin, slot }]);
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="w-purse" role="group" aria-label="purse">
        {spec.coins.map((c, i) => (
          <Button
            key={i}
            className="w-coin"
            disabled={!spec.unlimited && used.has(i)}
            aria-label={`${formatPence(c)}${spec.unlimited ? "" : used.has(i) ? ", in the tray" : ""}`}
            onClick={() => add(c, spec.unlimited ? -1 - tray.length : i)}
          >
            <MoneySVG value={c} size={0.9} />
          </Button>
        ))}
      </div>
      <div className="w-tray" role="group" aria-label="your coins">
        {tray.length === 0 && <span className="widget-help">Tap coins to put them here.</span>}
        {tray.map((t, k) => (
          <Button key={`${t.slot}-${k}`} className="w-coin" aria-label={`${formatPence(t.coin)}, put back`} onClick={() => setTray((x) => x.filter((_, j) => j !== k))}>
            <MoneySVG value={t.coin} size={0.9} />
          </Button>
        ))}
      </div>
      {totalStyle(spec.showTotal) && <span className="pill" aria-live="polite">Total: {formatPence(total, totalStyle(spec.showTotal))}</span>}
      <Button className="btn btn-go" disabled={!tray.length} onClick={() => onAnswer(tray.map((t) => t.coin))}>
        Check ✓
      </Button>
    </div>
  );
});
