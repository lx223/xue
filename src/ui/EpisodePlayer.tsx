// Plays an episode beat by beat: animation + spoken line, with "your turn" pauses that react to what the child did.
import { Player, type PlayerRef } from "@remotion/player";
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { Answer, Beat, Episode, Theme } from "../core/content/types";
import { answersEqual } from "../core/grader/grade";
import { defaultCheck } from "../core/content/schemas";
import { expectedAnswer } from "../core/content/your-turn";
import { fill } from "../core/buddy/lines";
import { playProps } from "../core/content/flash-beat";
import type { Mood } from "../core/stages/types";
import { FPS, sceneComponent, SCENE_H, SCENE_W } from "../scenes/registry";
import { Widget } from "../widgets/Widget";
import { UI_CHECKS } from "./checks";
import { BuddySays } from "./SpeechBubble";
import { StepDots } from "./StepDots";

export interface YourTurnResult {
  correct: boolean;
  reaction: string;
}

function reactionKey(beat: Beat, response: Answer): { key: string; correct: boolean } {
  const yt = beat.yourTurn!;
  const check = yt.check ?? defaultCheck(yt.widget);
  if (answersEqual(expectedAnswer(yt), response, check)) return { key: "correct", correct: true };
  const d = yt.diagnose?.find((x) => answersEqual(x.response, response, check));
  return { key: d && yt.react[d.key] ? d.key : "other", correct: false };
}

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
  const flags = useRef({ anim: false, speech: false });
  const playerRef = useRef<PlayerRef>(null);
  const beat = episode.beats[i];
  const vars = { name: childName, item: theme.item, items: theme.items, setting: theme.setting };
  const line = fill(beat.say, vars);
  const frames = Math.max(1, Math.round((beat.seconds ?? 5) * FPS));
  if (UI_CHECKS) Object.assign(window, { __beat: beat, __phase: phase }); // for automated UI checks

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
    const p = playerRef.current;
    if (!p) return;
    const onEnded = () => {
      flags.current.anim = true;
      maybeAdvance();
    };
    p.addEventListener("ended", onEnded);
    p.seekTo(0);
    p.play();
    return () => p.removeEventListener("ended", onEnded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, replay]);

  const answer = (a: Answer) => {
    const { key, correct } = reactionKey(beat, a);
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
          <Player
            key={`p${i}-${replay}`}
            ref={playerRef}
            component={sceneComponent(beat.scene)}
            inputProps={{ props: { ...playProps(beat) }, shape: theme.shape }}
            durationInFrames={frames}
            fps={FPS}
            compositionWidth={SCENE_W}
            compositionHeight={SCENE_H}
            moveToBeginningWhenEnded={false}
            style={{ width: "100%", aspectRatio: `${SCENE_W} / ${SCENE_H}` }}
            autoPlay
            // Scenes have no sound (Pip's voice is separate). Unmuted, the player waits for the browser's audio to
            // start before it moves, and never moves if that fails.
            initiallyMuted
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
