import { Buddy } from "./Buddy";

/** Shown when a child goes somewhere before the lessons have finished downloading. */
export function Loading() {
  return (
    <div className="home loading" role="status">
      <Buddy mood="thinking" size={180} />
      <p className="prompt">Getting your lessons ready…</p>
    </div>
  );
}
