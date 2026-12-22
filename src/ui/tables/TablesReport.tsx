// Grown-ups → Progress: which times-table facts are learnt, which last, and which to help with.
import { factText } from "../../core/tables/facts";
import { computeFacts, factReport } from "../../core/tables/memory";
import type { TutorEvent } from "../../core/events/types";
import { NumberSquare, SquareKey } from "./NumberSquare";

const TRICKY_SHOWN = 5;

export function TablesReport({ events }: { events: TutorEvent[] }) {
  const facts = computeFacts(events);
  const { total, learnt, strong, tricky } = factReport(facts);
  return (
    <section className="gu-card">
      <h2>Times tables (1 × 1 to 9 × 9)</h2>
      {facts.size === 0 ? (
        <p className="gu-fine">Not started yet.</p>
      ) : (
        <>
          <p className="gu-note">
            {learnt} of {total} facts learnt.
            {strong > 0 && ` ${strong} super strong: still known 2 days and then 7 days later.`}
          </p>
          {tricky.length > 0 && <p className="gu-note">Worth practising together: {tricky.slice(0, TRICKY_SHOWN).map(factText).join(", ")}.</p>}
          <NumberSquare facts={facts} />
          <SquareKey />
          <p className="gu-fine">3 × 4 and 4 × 3 count as one fact. Pip brings each fact back after 2, 7, 21 and then 60 days.</p>
        </>
      )}
    </section>
  );
}
