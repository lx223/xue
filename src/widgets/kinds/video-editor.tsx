// A video editor: a screen to watch the film on, the film as a strip of clips, and the clips that were filmed. Tap a clip in the strip
// to move it, cut its ends or take it out.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import { addClip, type Clip, clipOf, dropClip, lengthOf, moveClip, type Piece, secondsOf, trimClip, type VideoWork } from "../../core/making/video";
import { speak, stopSpeaking } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { Backdrop } from "../places";
import { playMusic } from "../studio-sounds";
import { defineWidget } from "../types";

const A_SECOND = 450; // ms: the film plays at about double speed
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const seconds = (n: number) => `${n} ${n === 1 ? "second" : "seconds"}`;

export const widget = defineWidget("video-editor", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<VideoWork>(spec.start);
  const [picked, setPicked] = useState<number>();
  const [showing, setShowing] = useState<{ piece: number; oops: boolean; says?: string }>(); // while the film plays
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  const { film } = work;
  const change = (next: VideoWork, pick?: number) => {
    setWork(next);
    setPicked(pick);
    onWork?.(next);
  };
  const sound = spec.sounds?.find((x) => x.id === work.sound);
  const play = async () => {
    let on = true;
    const quiet = sound && !sound.says ? playMusic(1) : undefined;
    stop.current = () => {
      on = false;
      quiet?.();
      stopSpeaking();
      setShowing(undefined);
    };
    setPicked(undefined);
    const voice = sound?.says ? speak(sound.says) : undefined;
    for (const [piece, p] of film.entries()) {
      const hear = sound?.says ? undefined : clipOf(spec, p).hear;
      const heard = hear ? speak(hear) : undefined;
      for (const { oops } of secondsOf(spec, p)) {
        setShowing({ piece, oops, says: sound?.says ?? hear });
        await wait(A_SECOND);
        if (!on) return;
      }
      await heard;
      if (!on) return;
    }
    await voice;
    if (!on) return;
    stop.current();
    change({ ...work, played: true });
  };

  const busy = !!showing;
  const now = showing?.piece ?? picked;
  const piece = film[now ?? 0] as Piece | undefined; // until it plays, the screen shows how it starts
  const clip = piece && clipOf(spec, piece);
  const left = spec.clips.filter((c) => !film.some((p) => p.clip === c.id));
  const tool = (label: string, on: () => void, disabled = false) => (
    <button key={label} type="button" disabled={busy || disabled} onClick={on}>
      {label}
    </button>
  );

  return (
    <div className="widget-choice ve">
      {spec.show && <VisualView visual={spec.show} />}
      {spec.board && (
        <ol className="ve-board" aria-label="the storyboard">
          {spec.board.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ol>
      )}
      <div className="ve-screen" data-playing={busy || undefined}>
        {piece ? <Shot clip={clip!} oops={showing?.oops ?? secondsOf(spec, piece)[0].oops} /> : <p>Your film is empty</p>}
        {film.length > 0 && now === undefined && !work.played && <span className="ve-says">Press ▶ Play to watch it</span>}
        {work.title && !now && <b className="ve-title">{work.title}</b>}
        {showing?.says && <span className="ve-says">{showing.says}</span>}
      </div>
      <div className="ve-film" role="group" aria-label={`your film, ${seconds(lengthOf(spec, work))}`}>
        {film.map((p, i) => {
          const secs = secondsOf(spec, p);
          return (
            <button key={p.clip} type="button" data-film={p.clip} style={{ flexGrow: secs.length }} aria-label={`${i + 1}, ${clipOf(spec, p).name}, ${seconds(secs.length)}`} aria-pressed={now === i} disabled={busy} onClick={() => setPicked(picked === i ? undefined : i)}>
              <img src={iconUrl(clipOf(spec, p).icon)} alt="" />
              <small>{secs.length}s</small>
            </button>
          );
        })}
        <small className="ve-long">{seconds(lengthOf(spec, work))}</small>
      </div>
      {picked !== undefined && !busy ? (
        <div className="ve-cut">
          <div className="ve-seconds" role="img" aria-label={secondsOf(spec, film[picked]).map((x, i) => `second ${i + 1}: ${x.oops ? "the camera is on the ground" : clip!.name}`).join(", ")}>
            {secondsOf(spec, film[picked]).map((x, i) => (
              <Shot key={i} clip={clip!} oops={x.oops} />
            ))}
          </div>
          <div className="sm-tools">
            {tool("✂ Cut the start", () => change(trimClip(spec, work, picked, 0), picked), secondsOf(spec, film[picked]).length < 2)}
            {tool("✂ Cut the end", () => change(trimClip(spec, work, picked, 1), picked), secondsOf(spec, film[picked]).length < 2)}
            {tool("◀ Earlier", () => change(moveClip(work, picked, -1), picked - 1), !picked)}
            {tool("Later ▶", () => change(moveClip(work, picked, 1), picked + 1), picked === film.length - 1)}
            {tool("Take it out", () => change(dropClip(work, picked)))}
          </div>
        </div>
      ) : (
        <>
          {left.length > 0 && (
            <div className="ve-bin" role="group" aria-label="clips to put in">
              {left.map((c) => (
                <button key={c.id} type="button" data-clip={c.id} disabled={busy} onClick={() => change(addClip(work, c.id))}>
                  <Shot clip={c} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          )}
          {(spec.titles || spec.sounds) && (
            <div className="ve-extras">
              {spec.titles?.map((t) => (
                <button key={t} type="button" data-title={t} disabled={busy} aria-pressed={work.title === t} onClick={() => change({ ...work, title: work.title === t ? undefined : t, played: undefined })}>
                  “{t}”
                </button>
              ))}
              {spec.sounds?.map((x) => (
                <button key={x.id} type="button" data-sound={x.id} disabled={busy} aria-pressed={work.sound === x.id} onClick={() => change({ ...work, sound: work.sound === x.id ? undefined : x.id, played: undefined })}>
                  <img src={iconUrl(x.icon)} alt="" /> {x.text}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <div className="w-check">
        <Button className="btn btn-soft" disabled={busy || !film.length} onClick={() => void play()}>
          ▶ Play
        </Button>
        <Button className="btn btn-go" disabled={busy} onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** What the camera saw. On the ground, it saw grass, sideways. */
function Shot({ clip, oops }: { clip: Clip; oops?: boolean }) {
  const size = clip.shot === "close" ? 78 : 26;
  return (
    <svg className="ve-shot" viewBox="0 0 200 100" data-oops={oops || undefined} aria-hidden>
      {oops ? (
        <>
          <rect width="200" height="100" fill="#65a30d" />
          <path d="M0 0 L60 40 L0 60 L90 82 L20 100 M200 10 L130 30 L200 52 L120 78 L200 96" fill="none" stroke="#3f6212" strokeWidth="9" />
          <rect x="96" width="104" height="100" fill="#bae6fd" transform="skewX(-14)" />
        </>
      ) : (
        <>
          <g transform={clip.shot === "close" ? "translate(-150 -120) scale(2.4)" : undefined}>
            <Backdrop place={clip.place} />
          </g>
          <image href={iconUrl(clip.icon)} x={100 - size / 2} y={clip.shot === "close" ? 12 : 46} width={size} height={size} />
        </>
      )}
    </svg>
  );
}
