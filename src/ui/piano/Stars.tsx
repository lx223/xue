import { WAYS } from "../../core/piano/progress";

export function Stars({ won }: { won: number }) {
  return (
    <span className="pn-stars" aria-hidden>
      {WAYS.map((w, i) => (
        <span key={w} data-won={i < won || undefined}>
          ★
        </span>
      ))}
    </span>
  );
}
