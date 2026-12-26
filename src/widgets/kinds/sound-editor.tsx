// A sound editor: the recording is a wave to listen to, split, trim and cut, with a music track under it to turn up or down.
// Pip's own voice says the words.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import { allOf, cutOut, HUSH, isNoise, LOUDEST, setMusic, type SoundWork, split, trim } from "../../core/making/sound";
import { speak, stopSpeaking } from "../../ui/speech";
import { VisualView } from "../../visuals/views";
import { playMusic, playNoise } from "../studio-sounds";
import { defineWidget } from "../types";

const A_SOUND = 700; // ms for a noise, or a second of nothing
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export const widget = defineWidget("sound-editor", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<SoundWork>(spec.start);
  const [before, setBefore] = useState<SoundWork[]>([]); // for Undo
  const [picked, setPicked] = useState<[piece: number, sound: number]>();
  const [playing, setPlaying] = useState<number>(); // which sound is heard now
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  const { pieces, music } = work;
  const change = (next: SoundWork, undoing = false) => {
    setBefore(undoing ? before.slice(0, -1) : [...before, work]);
    setWork(next);
    setPicked(undefined);
    onWork?.(next);
  };
  const play = async () => {
    let on = true;
    const quiet = music ? playMusic(music) : undefined;
    stop.current = () => {
      on = false;
      quiet?.();
      stopSpeaking();
      setPlaying(undefined);
    };
    for (const [i, sound] of allOf(work).entries()) {
      setPlaying(i);
      if (isNoise(sound)) playNoise(sound);
      await (sound === HUSH || isNoise(sound) ? wait(A_SOUND) : speak(sound));
      if (!on) return;
    }
    stop.current();
    const next = { ...work, played: true };
    setWork(next);
    onWork?.(next);
  };

  const piece = picked?.[0] ?? (pieces.length === 1 ? 0 : undefined);
  const first = pieces.map((_, i) => pieces.slice(0, i).flat().length); // where each piece begins
  const busy = playing !== undefined;
  const drowned = music === LOUDEST;
  const tool = (label: string, on: () => void, disabled = false) => (
    <button type="button" disabled={busy || disabled} onClick={on}>
      {label}
    </button>
  );

  return (
    <div className="widget-choice se">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="se-desk">
        <div className="se-track" role="group" aria-label="voice track">
          {pieces.map((sounds, i) => (
            <div key={i} className="se-piece" data-picked={picked?.[0] === i || undefined} style={{ flexGrow: sounds.length }}>
              {sounds.map((sound, j) => (
                <button key={j} type="button" disabled={busy} data-on={playing === first[i] + j || undefined} aria-pressed={picked?.[0] === i && picked[1] === j} aria-label={`${sound === HUSH ? "silence" : sound}, piece ${i + 1}`} onClick={() => setPicked([i, j])}>
                  <Wave sound={sound} />
                  <small>{sound === HUSH ? "silence" : sound}</small>
                </button>
              ))}
            </div>
          ))}
        </div>
        {music !== undefined && (
          <div className="se-music" role="group" aria-label={`music track, ${["off", "quiet", "middling", "very loud"][music]}`}>
            <b>🎵 Music</b>
            <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden>
              {Array.from({ length: 50 }, (_, i) => {
                const h = [1, 5, 10, 20][music] * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7)));
                return <rect key={i} x={i * 4 + 0.7} y={10 - h / 2} width="2.6" height={h} rx="1" />;
              })}
            </svg>
            {tool("Quieter", () => change(setMusic(work, music - 1)), music === 0)}
            {tool("Louder", () => change(setMusic(work, music + 1)), music === LOUDEST)}
          </div>
        )}
        <p className="se-caption" aria-live="polite">
          {busy ? (drowned ? "♫ ♪ ♫ ♪ ♫" : allOf(work)[playing]) : picked ? "Now choose a tool." : "Tap the wave to pick a place."}
        </p>
      </div>
      <div className="sm-tools">
        {tool("Split here", () => change(split(work, ...picked!)), !picked?.[1])}
        {tool("Delete piece", () => change(cutOut(work, piece!)), !picked || pieces.length === 1)}
        {tool("Trim start", () => change(trim(work, piece!, "start")), piece === undefined || allOf(work).length === 1)}
        {tool("Trim end", () => change(trim(work, piece!, "end")), piece === undefined || allOf(work).length === 1)}
        {tool("Undo", () => change(before.at(-1)!, true), !before.length)}
      </div>
      <div className="w-check">
        <Button className="btn btn-soft" onClick={() => (busy ? stop.current?.() : void play())}>
          {busy ? "■ Stop" : "▶ Listen"}
        </Button>
        <Button className="btn btn-go" disabled={busy} onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** What a sound looks like: a flat line for nothing, tall spikes for a noise, hills for words. */
function Wave({ sound }: { sound: string }) {
  const seed = [...sound].reduce((n, c) => n + c.charCodeAt(0), 0);
  const tall = (i: number) => (sound === HUSH ? 2 : isNoise(sound) ? (i > 2 && i < 8 ? 40 - Math.abs(i - 5) * 9 : 3) : 8 + 20 * Math.abs(Math.sin(seed + i * 0.9)));
  return (
    <svg viewBox="0 0 44 44" preserveAspectRatio="none" aria-hidden data-noise={isNoise(sound) || undefined}>
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={i * 4 + 0.6} y={22 - tall(i) / 2} width="2.8" height={tall(i)} rx="1.2" />
      ))}
    </svg>
  );
}
