// Storyboard: every beat of a pack's episode and re-teach as a still (the scene at the beat's last frame),
// with Pip's line and any your-turn widget. For reviewers (and quick "does anything render blank?" checks).
// The questions follow, by difficulty, with their answers: all of a bank's, or a few made from a template.
// Open from Grown-ups → Content → Storyboard, or directly: ?storyboard=MA.Y2.M.3.k1 (several: comma-separated).
import { useEffect, useState } from "react";
import type { ContentPack, Episode, Theme } from "../core/content/types";
import { parseId, SUBJECTS, yearRank } from "../core/curriculum/ids";
import { fill } from "../core/buddy/lines";
import { makeItem } from "../core/items/select";
import type { Item } from "../core/items/types";
import { makeRng } from "../core/util/rng";
import { playProps } from "../core/content/flash-beat";
import { SceneStill } from "../scenes/ScenePlayer";
import { FPS } from "../scenes/timeline";
import { letterClass, Widget } from "../widgets/Widget";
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
              {b.scene && <SceneStill scene={b.scene} props={{ ...playProps(b) }} shape={theme.shape} frames={frames} frame={frames} />}
              <p className="sb-say">
                <code>{b.scene ?? "together"}</code> {fill(b.say, vars)}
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

const DRAWS = 200; // enough to meet every question of a bank
const PER_TEMPLATE = 4;

/** Different questions the pack asks at one band. */
function questionsAt(pack: ContentPack, band: number): Item[] {
  const rng = makeRng(band);
  return pack.items.flatMap((spec, i) => {
    if (spec.band && spec.band !== band) return [];
    const found = new Map<string, Item>();
    const limit = spec.generator === "question-bank" ? Infinity : PER_TEMPLATE;
    for (let k = 0; k < DRAWS && found.size < limit; k++) {
      const item = makeItem(pack, i, rng, { band });
      const key = item.key ?? `${item.prompt}|${JSON.stringify(item.widget)}`;
      if (!found.has(key)) found.set(key, item);
    }
    return [...found.values()];
  });
}

function QuestionBoard({ pack }: { pack: ContentPack }) {
  return [1, 2, 3].map((band) => (
    <section key={band} className="sb-episode">
      <h2>Questions, level {band} of 3</h2>
      <ol className="sb-beats">
        {questionsAt(pack, band).map((q) => (
          <li key={q.id} className="sb-beat sb-question">
            <p className="sb-say">
              <strong>{q.prompt}</strong>
            </p>
            <Widget spec={q.widget} onAnswer={() => {}} />
            <p className="sb-say">
              {fill("Answer: {answer}.", { answer: q.answerText })} {q.explain}
            </p>
          </li>
        ))}
      </ol>
    </section>
  ));
}

export function Storyboard({ pack, theme = THEMES.dinosaurs }: { pack: ContentPack; theme?: Theme }) {
  return (
    <div className={`sb ${letterClass(pack.unit)}`} data-unit={pack.unit}>
      <h1>
        {pack.unit} {pack.meta?.title ? `— ${pack.meta.title}` : ""}
      </h1>
      <EpisodeBoard episode={pack.episode} theme={theme} label="Episode" />
      <EpisodeBoard episode={pack.reteach} theme={theme} label="Re-teach" />
      <QuestionBoard pack={pack} />
    </div>
  );
}

/** ?storyboard=<unit>[,<unit>…] */
export function StoryboardPage({ units }: { units: string[] }) {
  const [packs, setPacks] = useState<ContentPack[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // Only what these lessons need: all the subjects together take a slow computer 10 seconds.
    const ids = units.flatMap((u) => parseId(u) ?? []);
    const subjects = [...new Set(ids.map((i) => i.subject))].filter((s) => s in SUBJECTS);
    const upToYear = ids.map((i) => i.year).sort((a, b) => yearRank(b) - yearRank(a))[0];
    loadCatalog(subjects, 0, { upToYear }).then(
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
