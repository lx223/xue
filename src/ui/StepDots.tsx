// "How far through" as friendly dots, with Progress semantics for assistive tech.
import { Progress } from "@ui-sdk/react/progress";

export function StepDots({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <Progress value={value} max={max} aria-label={label} className="dots">
      {Array.from({ length: max }, (_, k) => (
        <span key={k} aria-hidden className={`dot ${k < value ? "done" : k === value ? "now" : ""}`} />
      ))}
    </Progress>
  );
}
