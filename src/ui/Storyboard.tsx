// Storyboard: every beat of a pack's episode and re-teach as a still (the scene at the beat's last frame),
// with Pip's line and any your-turn widget. For reviewers (and quick "does anything render blank?" checks).
// Open from Grown-ups → Content → Storyboard, or directly: ?storyboard=MA.Y2.M.3.k1 (several: comma-separated).
import { useEffect, useState } from "react";
import type { ContentPack, Episode, Theme } from "../core/content/types";
import { SUBJECTS } from "../core/curriculum/ids";
import { fill } from "../core/buddy/lines";
import { playProps } from "../core/content/flash-beat";
import { SceneStill } from "../scenes/ScenePlayer";
import { FPS } from "../scenes/timeline";
import { Widget } from "../widgets/Widget";
import { THEMES } from "../content/themes";
import { loadCatalog } from "../catalog";

function EpisodeBoard({ episode, theme, label }: { episode: Episode; theme: Theme; label: string }) {
  const vars = { name: "Sam", item: theme.item, items: theme.items, setting: theme.setting };
  return (
    <section className="sb-episode">
      <h2>
        {label}: {episode.title}
      </h2>
      <ol className="sb-beats">
        {episode.beats.map((b, i) => {
          const frames = Math.max(1, Math.round((b.seconds ?? 5) * FPS));
          return (
            <li key={i} className="sb-beat" data-scene={b.scene}>
              <SceneStill scene={b.scene} props={{ ...playProps(b) }} shape={theme.shape} frames={frames} frame={frames} />
              <p className="sb-say">
                <code>{b.scene}</code> {fill(b.say, vars)}
              </p>
              {b.yourTurn && (
                <div className="sb-turn">
                  <strong>Your turn</strong>
                  <Widget spec={b.yourTurn.widget} onAnswer={() => {}} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Storyboard({ pack, theme = THEMES.dinosaurs }: { pack: ContentPack; theme?: Theme }) {
  return (
    <div className="sb" data-unit={pack.unit}>
      <h1>
        {pack.unit} {pack.meta?.title ? `— ${pack.meta.title}` : ""}
      </h1>
      <EpisodeBoard episode={pack.episode} theme={theme} label="Episode" />
      <EpisodeBoard episode={pack.reteach} theme={theme} label="Re-teach" />
    </div>
  );
}

/** ?storyboard=<unit>[,<unit>…] */
export function StoryboardPage({ units }: { units: string[] }) {
  const [packs, setPacks] = useState<ContentPack[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadCatalog(Object.keys(SUBJECTS)).then(
      (c) => setPacks(units.map((u) => c.packs[u]).filter(Boolean)),
      (e: unknown) => setError(String(e)),
    );
  }, [units]);
  if (error) return <p role="alert">Could not load the packs: {error}</p>;
  if (!packs) return <p>Loading…</p>;
  if (!packs.length) return <p>No pack for {units.join(", ")}.</p>;
  return (
    <div className="gu-page sb-page">
      {packs.map((p) => (
        <Storyboard key={p.unit} pack={p} />
      ))}
    </div>
  );
}
