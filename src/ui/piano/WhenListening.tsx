// Stands in front of anything the child plays on their own piano. This is where Pip asks for the microphone: just before it is needed, never earlier.
import { Button } from "@ui-sdk/react/button";
import { type ReactNode, useEffect, useState } from "react";
import { deviceOf, openedAsApp } from "../install/device";
import { BuddySays } from "../SpeechBubble";
import type { Instrument } from "./instrument";
import { micHelp, type MicProblem } from "./mic-help";

/** Shows `children` once Pip can hear, or at once if the child plays on something else. */
export function WhenListening({ instrument, children }: { instrument: Instrument; children: ReactNode }) {
  const { heard, state, ask } = instrument;
  const deaf = heard === "mic" && state !== "ready";
  useEffect(() => {
    if (deaf) ask(); // also after a "no" last time: a grown-up may have allowed it since
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return deaf ? <Asking instrument={instrument} /> : children;
}

/** A browser that has already been told yes answers in less than this, so there is nothing to show. */
const SOON_MS = 700;

const LINES: Record<MicProblem, string> = {
  dismissed: "I can't hear your piano yet. Try again, and ask a grown-up to press Allow.",
  blocked: "I'm not allowed to hear your piano yet. Can a grown-up help?",
  system: "This computer won't let me hear your piano yet. Can a grown-up help?",
  missing: "I can't find a microphone. Can a grown-up plug one in?",
  busy: "I can't use the microphone. Is something else using it? Close that and try again.",
};

function Asking({ instrument: { state, problem, ask, choose } }: { instrument: Instrument }) {
  const [soon, setSoon] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setSoon(false), SOON_MS);
    return () => clearTimeout(timer);
  }, []);
  if (soon) return <div className="pn-step" />;
  const refused = state === "refused" ? problem : undefined;
  const settings = refused === "blocked" || refused === "system";
  return (
    <div className="pn-asking">
      <BuddySays key={refused} line={refused ? LINES[refused] : "I'd like to hear your piano! Ask a grown-up to press Allow."} size={110} />
      {settings ? <Help problem={refused} /> : refused !== "missing" && refused !== "busy" && <NoQuestion />}
      <div className="pn-actions">
        {refused && (
          <Button className="btn btn-go" onClick={ask}>
            🎤 Try again
          </Button>
        )}
        <Button className="btn btn-soft" onClick={() => choose({ heard: "child" })}>
          Play without it
        </Button>
      </div>
      <p className="pn-source">Pip listens only during a piano lesson or song. The sound is never recorded or sent.</p>
    </div>
  );
}

/** Some browsers hide the question behind an icon, or don't ask at all. */
function NoQuestion() {
  const [open, setOpen] = useState(false);
  if (open) return <Help />;
  return (
    <Button className="btn btn-soft" onClick={() => setOpen(true)}>
      I can't see a question
    </Button>
  );
}

function Help({ problem }: { problem?: MicProblem }) {
  const { steps, system, link } = micHelp(deviceOf(navigator), navigator.userAgent, openedAsApp());
  return (
    <section className="pn-help" aria-label="How to allow the microphone">
      <h2>For a grown-up: allow the microphone</h2>
      {problem === "system" && system ? (
        <p>{system}</p>
      ) : (
        <>
          <ol>
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {system && <p>Already allowed? {system}</p>}
        </>
      )}
      {link && (
        <a href={link} target="_blank" rel="noreferrer">
          More help from the browser's maker
        </a>
      )}
    </section>
  );
}
