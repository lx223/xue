// The 1–9 multiplication square. Numbers appear as facts are met, so it fills up as the child learns.
import { Button } from "@ui-sdk/react/button";
import { type Fact, factKey, FACTORS, factText } from "../../core/tables/facts";
import { type FactMemories, type FactState, factState } from "../../core/tables/memory";

export const STATE_LABEL: Record<FactState, string> = {
  new: "Not met yet",
  learning: "Learning",
  growing: "Learnt",
  strong: "Super strong",
};

/** With `onPick` every square is a button; without it the square is only for reading. */
export function NumberSquare({ facts, onPick }: { facts: FactMemories; onPick?: (f: Fact) => void }) {
  return (
    <table className="tt-square">
      <caption className="tt-hidden">Multiplication square</caption>
      <thead>
        <tr>
          <td className="tt-corner">×</td>
          {FACTORS.map((b) => (
            <th key={b} scope="col">
              {b}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {FACTORS.map((a) => (
          <tr key={a}>
            <th scope="row">{a}</th>
            {FACTORS.map((b) => {
              const state = factState(facts.get(factKey({ a, b })));
              const label = state === "new" ? `${a} × ${b}: ${STATE_LABEL.new}` : `${factText({ a, b })}: ${STATE_LABEL[state]}`;
              const face = state === "new" ? "" : a * b;
              return (
                <td key={b}>
                  {onPick ? (
                    <Button className="tt-cell" data-state={state} aria-label={label} onClick={() => onPick({ a, b })}>
                      {face}
                    </Button>
                  ) : (
                    <span className="tt-cell" data-state={state} role="img" aria-label={label}>
                      {face}
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function SquareKey() {
  return (
    <ul className="tt-key">
      {(["learning", "growing", "strong"] as const).map((s) => (
        <li key={s}>
          <span className="tt-cell" data-state={s} aria-hidden />
          {STATE_LABEL[s]}
        </li>
      ))}
    </ul>
  );
}
