// Plays an episode beat by beat: animation + spoken line, with "your turn" pauses that react to what the child did.
// Steps that Pip and the child do together are in Together.tsx.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { Answer, Episode, Theme } from "../core/content/types";
import { fill } from "../core/buddy/lines";
import { playProps } from "../core/content/flash-beat";
import type { Mood } from "../core/stages/types";
import { ScenePlayer } from "../scenes/ScenePlayer";
import { FPS } from "../scenes/timeline";
import { Widget } from "../widgets/Widget";
import { UI_CHECKS } from "./checks";
import { BuddySays } from "./SpeechBubble";
import { StepDots } from "./StepDots";
import { stillLearning } from "./time/learning-time";
import { reactionKey, Together, type YourTurnResult } from "./Together";

export function EpisodePlayer({
  episode,
  theme,
  childName,
  onDone,
}: {
  episode: Episode;
  theme: Theme;
  childName: string;
  onDone: (turns: YourTurnResult[]) => void;
}) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"play" | "turn" | "react">("play");
  const [reaction, setReaction] = useState<{ line: string; mood: Mood } | null>(null);
  const [replay, setReplay] = useState(0);
  const turns = useRef<YourTurnResult[]>([]);
  const made = useRef<Answer>(undefined); // what the child made in the last step done together
  const flags = useRef({ anim: false, speech: false });
  const beat = episode.beats[i];
  const vars = { name: childName, item: theme.item, items: theme.items, setting: theme.setting };
  const line = fill(beat.say, vars);
  const frames = Math.max(1, Math.round((beat.seconds ?? 5) * FPS));
  if (UI_CHECKS) Object.assign(window, { __beat: beat, __phase: beat.yourTurn?.together ? "together" : phase }); // for automated UI checks

  const next = () => {
    setReaction(null);
    setPhase("play");
    if (i + 1 < episode.beats.length) setI(i + 1);
    else onDone(turns.current);
  };

  const maybeAdvance = () => {
    if (!flags.current.anim || !flags.current.speech) return;
    if (beat.yourTurn) setPhase("turn");
    else setTimeout(next, 500);
  };

  useEffect(() => {
    flags.current = { anim: false, speech: false };
    stillLearning(); // watching counts, though nobody touches the screen
  }, [i, replay]);

  if (beat.yourTurn?.together) {
    return (
      <Together
        key={i}
        yourTurn={beat.yourTurn}
        line={line}
        vars={vars}
        from={beat.yourTurn.carry ? made.current : undefined}
        progress={<StepDots value={i} max={episode.beats.length} label="Episode progress" />}
        onDone={(turn, work) => {
          turns.current.push(turn);
          made.current = work;
          next();
        }}
      />
    );
  }

  const answer = (a: Answer) => {
    const { key, correct } = reactionKey(beat.yourTurn!, a);
    const text = fill(beat.yourTurn!.react[key], vars);
    turns.current.push({ correct, reaction: key });
    setReaction({ line: text, mood: correct ? "wow" : "oops" });
    setPhase("react");
  };

  return (
    <div className="episode">
      <div className="episode-top">
        {phase === "react" && reaction ? (
          <BuddySays key={`r${i}`} line={reaction.line} mood={reaction.mood} />
        ) : (
          <BuddySays
            key={`b${i}-${replay}`}
            line={line}
            mood={beat.yourTurn ? "thinking" : "happy"}
            onSpoken={() => {
              flags.current.speech = true;
              maybeAdvance();
            }}
          />
        )}
        <StepDots value={i} max={episode.beats.length} label="Episode progress" />
      </div>

      {phase === "turn" ? (
        <div className="your-turn">
          <div className="your-turn-label">Your turn!</div>
          <Widget key={`w${i}`} spec={beat.yourTurn!.widget} onAnswer={answer} />
        </div>
      ) : (
        <div className="episode-stage">
          <ScenePlayer
            key={`p${i}-${replay}`}
            scene={beat.scene!}
            props={{ ...playProps(beat) }}
            shape={theme.shape}
            frames={frames}
            onEnded={() => {
              if (phase !== "play") return; // it plays again behind Pip's reaction, which waits for Next
              flags.current.anim = true;
              maybeAdvance();
            }}
          />
        </div>
      )}

      <div className="episode-actions">
        {phase === "play" && (
          <Button className="btn btn-soft" onClick={() => setReplay((r) => r + 1)}>
            ↻ Again
          </Button>
        )}
        {phase === "react" && (
          <Button className="btn btn-go" onClick={next}>
            Next ▶
          </Button>
        )}
      </div>
    </div>
  );
}
