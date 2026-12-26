import { useEffect, useRef, useState } from "react";
import { PLAIN } from "../core/pip/decorations";
import { type MoonHandle, MoonView } from "../space3d/MoonView";
import { angleOf, litPath, type Miss, missed, nightAt, type Phase, phaseAt, wrap } from "../space3d/phases";

const LOOK = { ...PLAIN, worn: { hat: "space-helmet" } } as const;
/** Seconds for one trip round when it plays by itself. */
const MONTH_S = 14;

const SEEN: Record<Phase, string> = {
  "new moon": "New moon! The bright half faces away from me, so I can't see it.",
  "waxing crescent": "A thin crescent, lit on the right. I can see just the edge of the bright half.",
  "first quarter": "First quarter. It looks like half a moon, lit on the right.",
  "waxing gibbous": "Gibbous means more than half. The bright part grows every night.",
  "full moon": "Full moon! Now I can see all of the bright half.",
  "waning gibbous": "It has started to shrink. The dark part is on the right now.",
  "last quarter": "Last quarter. Half a moon again, but lit on the left.",
  "waning crescent": "Just a thin edge left, lit on the left. Soon it will be new again.",
};

interface Round {
  target: Phase;
  ask: string;
  covered?: boolean;
  yes: string;
}
const ROUNDS: Round[] = [
  { target: "full moon", ask: "Put the Moon where I can see a full moon.", yes: "Yes! The Moon is on the far side from the Sun, so all of its bright half faces me." },
  { target: "first quarter", ask: "Now make a half moon, lit on the right.", yes: "Yes! We see the Moon from the side, so half of what we see is bright." },
  { target: "waning crescent", ask: "Can you make a thin crescent, lit on the left?", yes: "Yes! Only the edge of the bright half faces me." },
  { target: "new moon", ask: "My window has steamed up! Put the Moon where I can't see its bright half at all.", covered: true, yes: "Yes! The bright half faces the Sun, and I'm behind it." },
  { target: "last quarter", ask: "Last one, and no peeking. Make a half moon, lit on the left.", covered: true, yes: "Yes! You worked that out without looking." },
];
const HINT: Record<Miss, string> = {
  "other-side": "It's lit on the wrong side. Try the other side of the Earth.",
  "too-bright": "I need to see less of the bright half. Bring the Moon nearer the Sun's side.",
  "too-dark": "I need to see more of the bright half. Take the Moon further from the Sun's side.",
};

export function MoonLab() {
  const [mode, setMode] = useState<"explore" | "hunt">("explore");
  const [angle, setAngle] = useState(50);
  const [place, setPlace] = useState<"space" | "earth">("space");
  const [touched, setTouched] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [shadow, setShadow] = useState(false);
  const [round, setRound] = useState(0);
  const [reply, setReply] = useState<{ line: string; right: boolean } | null>(null);
  const pip = useRef<MoonHandle>(null);

  const phase = phaseAt(angle);
  const hunt = mode === "hunt" ? ROUNDS[round] : undefined;
  const finished = mode === "hunt" && !hunt;

  const turn = (to: number) => {
    setTouched(true);
    setPlaying(false);
    if (reply?.right) return; // stay on the answer until Next
    if (reply) {
      setReply(null);
      pip.current?.feel("happy");
    }
    setAngle(to);
  };

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const by = ((now - last) / 1000 / MONTH_S) * 360;
      last = now;
      setAngle((a) => wrap(a + Math.min(by, 10)));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const start = (next: "explore" | "hunt") => {
    setMode(next);
    setRound(0);
    setReply(null);
    setPlaying(false);
    setPlace("space");
    setShadow(false);
    if (next === "hunt") setAngle(50);
    pip.current?.feel("happy");
  };

  const check = () => {
    const miss = missed(angle, hunt!.target);
    if (!miss) setAngle(angleOf(hunt!.target)); // settle on the exact spot
    setReply(miss ? { line: `I see a ${phase}. ${HINT[miss]}`, right: false } : { line: hunt!.yes, right: true });
    pip.current?.feel(miss ? "thinking" : "wow");
  };

  const next = () => {
    setRound(round + 1);
    setReply(null);
    pip.current?.feel(round + 1 < ROUNDS.length ? "happy" : "wow");
  };

  const line = finished ? "You found all five! Now look for the real Moon tonight." : (reply?.line ?? hunt?.ask ?? (touched ? SEEN[phase] + (place === "earth" && phase === "new moon" ? " Never look at the real Sun!" : "") : "Drag the Moon round the Earth. Watch my window!"));

  return (
    <main className="lab">
      <MoonView
        angle={angle}
        onAngle={turn}
        place={place}
        onPlace={(p) => {
          if (!hunt?.covered) setPlace(p);
        }}
        shadow={shadow}
        covered={!!hunt?.covered && !reply?.right}
        hint={!touched}
        look={LOOK}
        phase={phase}
        handle={pip}
      />
      <section className="panel">
        <div className="tabs" role="group" aria-label="What to do">
          <button type="button" aria-pressed={mode === "explore"} onClick={() => start("explore")}>
            Explore
          </button>
          <button type="button" aria-pressed={mode === "hunt"} onClick={() => start("hunt")}>
            Moon hunt
          </button>
        </div>

        {hunt && (
          <div className="target">
            <MoonIcon phase={hunt.target} />
            <h1>{hunt.target}</h1>
            <span className="count">
              {round + 1} of {ROUNDS.length}
            </span>
          </div>
        )}
        {finished && <h1>Moon expert!</h1>}
        {mode === "explore" && (
          <div className="target">
            <MoonIcon phase={phase} angle={angle} />
            <h1>{phase}</h1>
            <span className="count">Night {nightAt(angle)}</span>
          </div>
        )}

        <p className="line" aria-live="polite" data-tone={reply ? (reply.right ? "yes" : "no") : undefined}>
          {line}
        </p>

        {!finished && (
          <label className="slider">
            <span className="hidden">Move the Moon round the Earth</span>
            <input id="moon-angle" type="range" min={0} max={359} value={Math.round(angle) % 360} onChange={(e) => turn(Number(e.target.value))} aria-valuetext={hunt?.covered && !reply ? `Night ${nightAt(angle)}` : `Night ${nightAt(angle)}, ${phase}`} />
          </label>
        )}

        <div className="actions">
          {mode === "explore" && (
            <>
              <button
                type="button"
                className="go"
                aria-label={playing ? "Stop" : "Play a whole month"}
                onClick={() => {
                  setTouched(true);
                  setPlaying(!playing);
                }}
              >
                {playing ? "Stop" : "Play"}
              </button>
              <button type="button" onClick={() => setPlace(place === "space" ? "earth" : "space")}>
                {place === "space" ? "Stand with Pip" : "Back to space"}
              </button>
              <button type="button" aria-label="Earth's shadow" aria-pressed={shadow} disabled={place === "earth"} onClick={() => setShadow(!shadow)}>
                Shadow
              </button>
            </>
          )}
          {hunt && !reply?.right && (
            <button type="button" className="go" onClick={check}>
              Is this it?
            </button>
          )}
          {hunt && reply?.right && (
            <button type="button" className="go" onClick={next}>
              {round + 1 < ROUNDS.length ? "Next" : "Finish"}
            </button>
          )}
          {finished && (
            <button type="button" className="go" onClick={() => start("hunt")}>
              Play again
            </button>
          )}
        </div>
        {shadow && place === "space" && <p className="note">The Moon's path is tilted, so it nearly always misses the Earth's shadow. The shadow doesn't make the phases.</p>}
        <p className="note not-to-scale">Not to scale. The real Moon is much further away, and its path is tilted less.</p>
      </section>
    </main>
  );
}

function MoonIcon({ phase, angle = angleOf(phase) }: { phase: Phase; angle?: number }) {
  return (
    <svg className="moon-icon" viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true">
      <circle r="1.1" fill="#120d33" />
      <circle r="1" fill="#3d3866" />
      <path d={litPath(angle)} fill="#fff3cf" />
    </svg>
  );
}
