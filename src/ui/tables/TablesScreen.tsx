// Times tables: Pip's suggestion, a choice of table, and the number square filling up. Rounds run in TableRound.
import { Button } from "@ui-sdk/react/button";
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from "@ui-sdk/react/dialog";
import { useState } from "react";
import { THEMES } from "../../content/themes";
import { ALL_FACTS, type Fact, FACTORS, factKey, factText, showText } from "../../core/tables/facts";
import { computeFacts, type FactMemories, learntInTable, MIX_MIN_MET, nextUp, type RoundPlan } from "../../core/tables/memory";
import { BuddySays } from "../SpeechBubble";
import { type Profile, services } from "../services";
import { speak } from "../speech";
import { ArrayPicture } from "./ArrayPicture";
import { NumberSquare, SquareKey } from "./NumberSquare";
import { TableRound } from "./TableRound";

interface TablesProps {
  profile: Profile;
  /** The round being played. Without one, the child chooses. */
  round?: RoundPlan;
  onRound: (plan: RoundPlan) => void;
  /** Another round, straight after one. */
  onAgain: (plan: RoundPlan) => void;
  /** The child earned a decoration for Pip and wants to choose it now. */
  onDress: () => void;
  onExit: () => void;
}

export function TablesScreen({ profile, round, onRound, onAgain, onDress, onExit }: TablesProps) {
  // A link can ask for a mixed round before there is anything to mix.
  const [playable] = useState(() => round?.kind === "table" || (round?.kind === "mix" && metIn(computeFacts(services.log.all())) >= MIX_MIN_MET));
  if (round && playable)
    return (
      <TableRound
        plan={round}
        profile={profile}
        onDress={onDress}
        onExit={onExit}
        onAgain={() => onAgain(nextUp(computeFacts(services.log.all()), services.clock.now()))}
      />
    );
  return <TablesHome profile={profile} onStart={onRound} onExit={onExit} />;
}

/** How many facts the child has met. */
const metIn = (facts: FactMemories) => ALL_FACTS.filter((f) => facts.has(factKey(f))).length;

function TablesHome({ profile, onStart, onExit }: { profile: Profile; onStart: (p: RoundPlan) => void; onExit: () => void }) {
  const [facts] = useState(() => computeFacts(services.log.all()));
  const [picked, setPicked] = useState<Fact | null>(null);
  const [showing, setShowing] = useState(false); // apart from `picked`, so the picture stays while the dialog fades out
  const [next] = useState(() => nextUp(facts, services.clock.now()));
  const met = metIn(facts);

  return (
    <div className="tt-home">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>Times tables</h1>
      <div className="tt-columns">
        <div className="tt-start">
          <BuddySays line={suggestion(next, facts, met)} size={110} />
          <Button className="btn btn-go btn-big" onClick={() => onStart(next)}>
            {next.kind === "mix" ? "Mix them up ▶" : `${next.table} times table ▶`}
          </Button>
          <h2>Or choose one</h2>
          <div className="tt-tables">
            {FACTORS.map((n) => {
              const learnt = learntInTable(n, facts);
              return (
                <Button key={n} className="tt-table" aria-label={`${n} times table, ${learnt} of ${FACTORS.length} learnt`} onClick={() => onStart({ kind: "table", table: n })}>
                  <span>×{n}</span>
                  <span className="tt-bar">
                    <span style={{ width: `${(learnt / FACTORS.length) * 100}%` }} />
                  </span>
                </Button>
              );
            })}
          </div>
          {next.kind !== "mix" && met >= MIX_MIN_MET && (
            <Button className="btn btn-soft" onClick={() => onStart({ kind: "mix" })}>
              Mix them up
            </Button>
          )}
        </div>
        <div className="tt-map">
          <NumberSquare
            facts={facts}
            onPick={(f) => {
              setPicked(f);
              setShowing(true);
            }}
          />
          <SquareKey />
        </div>
      </div>
      <FactDialog fact={picked} open={showing} onOpenChange={setShowing} profile={profile} />
    </div>
  );
}

function suggestion(next: RoundPlan, facts: FactMemories, met: number): string {
  if (met === 0) return "Let's start with the 2s! Tap a square to see it as a picture.";
  if (next.kind === "mix") return "Let's see which ones your brain kept!";
  const learnt = learntInTable(next.table, facts);
  return learnt === 0 ? `Ready for the ${next.table} times table?` : `You've learnt ${learnt === 1 ? "1 fact" : `${learnt} facts`} in the ${next.table} times table. Ready for more?`;
}

interface FactDialogProps {
  fact: Fact | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile;
}

/** Tap a square: see it as rows and hear it. */
function FactDialog({ fact, open, onOpenChange, profile }: FactDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="kid-backdrop" />
      <DialogContent className="kid-dialog tt-dialog">
        {fact && (
          <>
            <DialogTitle>{factText(fact)}</DialogTitle>
            <ArrayPicture fact={fact} shape={THEMES[profile.theme].shape} totals />
            <p>{showText(fact)}</p>
            <div className="kid-dialog-actions">
              <Button className="btn btn-soft" onClick={() => void speak(showText(fact))}>
                🔊 Say it
              </Button>
              <DialogClose className="btn btn-go">OK</DialogClose>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
