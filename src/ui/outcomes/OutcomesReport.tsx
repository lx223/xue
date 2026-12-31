// Grown-ups → Progress: the curriculum of one subject, strand by strand, with where the child is on each outcome.
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@ui-sdk/react/accordion";
import { useEffect, useMemo, useState } from "react";
import type { Curriculum } from "../../core/curriculum/types";
import type { TutorEvent } from "../../core/events/types";
import { type OutcomeGroup, outcomeReport, type OutcomeReport, type OutcomeState, STARTED, type Tally, tallyOf } from "../../core/outcomes/outcomes";
import { YEARS } from "../../core/curriculum/ids";
import { loadOutcomes } from "../../curriculum/outcomes";
import { yearLabel } from "../Setup";
import "./outcomes.css";

const STATE: Record<OutcomeState, { label: string; tone: string }> = {
  none: { label: "No lesson yet", tone: "none" },
  unknown: { label: "Not started", tone: "muted" },
  learning: { label: "Learning", tone: "amber" },
  needs_review: { label: "Got wobbly", tone: "red" },
  part: { label: "Learnt in part", tone: "blue" },
  learnt: { label: "Learnt", tone: "green" },
};

/** What a grown-up can choose to see. */
const SHOW: Record<string, { label: string; states: OutcomeState[] }> = {
  all: { label: "All outcomes", states: ["none", "unknown", "learning", "needs_review", "part", "learnt"] },
  learnt: { label: "Learnt", states: ["learnt"] },
  started: { label: "Started", states: STARTED },
  unknown: { label: "Not started", states: ["unknown"] },
  none: { label: "No lesson yet", states: ["none"] },
};

type Loaded = Awaited<ReturnType<typeof loadOutcomes>>;

/** `curriculum`: what is loaded now. It changes when a grown-up changes the year or subjects. */
export function OutcomesReport({ subject, events, curriculum }: { subject: string; events: TutorEvent[]; curriculum: Curriculum }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [show, setShow] = useState("all");
  useEffect(() => {
    let live = true;
    loadOutcomes(subject).then(
      (l) => live && setLoaded(l),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [subject]);
  const groups = useMemo(() => loaded && outcomeReport(loaded.outcomes, loaded.lessons, events, curriculum), [loaded, events, curriculum]);

  if (failed) return <p role="alert">Could not load the curriculum. Check the connection and try again.</p>;
  if (!groups) return <p className="gu-fine">Loading…</p>;
  const all = tallyOf(groups.flatMap((g) => g.outcomes));
  const shown = groups.map((g) => ({ ...g, outcomes: g.outcomes.filter((o) => SHOW[show].states.includes(o.state)) })).filter((g) => g.outcomes.length);
  return (
    <div className="oc">
      <p className="gu-note">
        <strong>
          {all.learnt} of {all.total}
        </strong>{" "}
        outcomes learnt
        {all.started > 0 && `, ${all.started} started`}.
      </p>
      <Bar tally={all} />
      <select className="gu-select" value={show} onChange={(e) => setShow(e.target.value)} aria-label="Outcomes to show">
        {Object.entries(SHOW).map(([id, { label }]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      {!shown.length && <p className="gu-fine">None yet.</p>}
      {byStrand(shown).map(({ strand, groups: inside }) => (
        <div key={strand}>
          <h3>{strand}</h3>
          <Accordion multiple className="oc-groups">
            {inside.map((g) => (
              <Group key={g.code} group={g} />
            ))}
          </Accordion>
        </div>
      ))}
    </div>
  );
}

/** Groups under the first title above them: a strand, or a sub-subject of science. */
function byStrand(groups: OutcomeGroup[]) {
  const out: { strand: string; groups: OutcomeGroup[] }[] = [];
  for (const g of groups) {
    const last = out.at(-1);
    if (last?.strand === g.path[0]) last.groups.push(g);
    else out.push({ strand: g.path[0], groups: [g] });
  }
  return out;
}

function Group({ group: { code, path, outcomes, tally } }: { group: OutcomeGroup }) {
  return (
    <AccordionItem value={code}>
      <AccordionHeader>
        <AccordionTrigger>
          <span className="oc-title">{path.slice(1).join(": ") || path[0]}</span>
          <span className="oc-count">
            {tally.learnt} of {tally.total} learnt{tally.started > 0 && `, ${tally.started} started`}
          </span>
          <Bar tally={tally} />
        </AccordionTrigger>
      </AccordionHeader>
      <AccordionPanel>
        <ul className="oc-list">
          {outcomes.map((o) => (
            <li key={o.id}>
              <div>
                {o.text}
                <div className="gu-fine">{about(o)}</div>
                {o.revisits.length > 0 && <div className="gu-fine">Goes over earlier work again: {o.revisits.map((r) => `“${r}”`).join(" and ")}.</div>}
                {o.partly && <div className="gu-fine">Pip teaches part of this. {o.partly}.</div>}
              </div>
              <span className="gu-badge" data-tone={STATE[o.state].tone}>
                {STATE[o.state].label}
              </span>
            </li>
          ))}
        </ul>
      </AccordionPanel>
    </AccordionItem>
  );
}

/** The counts as a picture. They are always next to it in words. */
function Bar({ tally: { total, learnt, started } }: { tally: Tally }) {
  return (
    <span className="oc-bar" aria-hidden>
      <span data-part="learnt" style={{ width: `${(100 * learnt) / total}%` }} />
      <span data-part="started" style={{ width: `${(100 * started) / total}%` }} />
    </span>
  );
}

function about({ years, lessons, toLearn, only }: OutcomeReport): string {
  const lessonsLearnt = lessons - toLearn.length;
  const parts = [`Usually ${yearsInWords(years)}`];
  if (lessons) parts.push(lessonsLearnt ? `${lessonsLearnt} of ${lessons} lessons learnt` : `${lessons} lesson${lessons === 1 ? "" : "s"}`);
  if (only === "draft") parts.push("new in the 2028 draft curriculum");
  if (only === "current") parts.push("not in the 2028 draft curriculum");
  return parts.join(" · ");
}

/** "Year 2", "Years 3 to 6", "Reception and Year 1", "Years 2 and 4". */
function yearsInWords(years: string[]): string {
  const at = years.map((y) => (YEARS as readonly string[]).indexOf(y));
  const inARow = years.length > 2 && at.every((n, i) => !i || n === at[i - 1] + 1);
  const shown = inARow ? [years[0], years[years.length - 1]] : years;
  const names = shown[0] !== "R" && shown.length > 1 ? shown.map((y) => y.slice(1)) : shown.map(yearLabel);
  const text = inARow ? names.join(" to ") : new Intl.ListFormat("en-GB").format(names);
  return names[0] === yearLabel(shown[0]) ? text : `Years ${text}`;
}

/** Where the curriculum comes from: its licence asks for this wherever it is shown. */
export function OutcomesSource({ childName }: { childName: string }) {
  return (
    <section className="gu-card">
      <h2>About the curriculum</h2>
      <p className="gu-fine">
        It joins today's national curriculum, the 2028 draft and the early years framework, from Reception to Year 6, in Pip's own words. School years are only a
        guide. Pip counts what {childName} has shown in lessons here, so things {childName} already knew can say "Not started".
      </p>
      <p className="gu-fine">
        Contains public sector information licensed under the{" "}
        <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noreferrer">
          Open Government Licence v3.0
        </a>
        .
      </p>
    </section>
  );
}
