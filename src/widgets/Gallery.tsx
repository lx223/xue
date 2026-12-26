// Widget gallery: try every widget with a demo item generated exactly as a pack's item would be.
// Open with ?gallery (add &w=clock-set to jump to one), or from Grown-ups → Widgets.
import { useMemo, useState } from "react";
import type { Answer } from "../core/content/types";
import { grade } from "../core/grader/grade";
import { generateFromTemplate } from "../core/items/generators/template";
import type { Item } from "../core/items/types";
import { makeRng } from "../core/util/rng";
import { ALL_DEMOS, GALLERY, type FeatureDemo } from "./gallery-demos";
import { levelForUnit, Widget, type WidgetLevel } from "./Widget";

export function demoItem(i: number, seed: number): Item {
  const d = ALL_DEMOS[i];
  return generateFromTemplate({ rng: makeRng(seed * 101 + i), unit: d.unit, params: d.params as never, seq: seed });
}

const SECTION_TITLES = { early: "Early years features", early2: "Early years: spoken ends, towers, units, unmarked lines", ks2: "Written methods and KS2 features", secondary: "Secondary maths features", computing: "Computing: block programs, a text editor and pretend screens" };
/** A heading before the first demo of each feature section. */
const sectionHead = (k: number): string | undefined => {
  const sec = (ALL_DEMOS[k] as FeatureDemo).section;
  return sec && sec !== (ALL_DEMOS[k - 1] as FeatureDemo | undefined)?.section ? SECTION_TITLES[sec] : undefined;
};

const show = (a: unknown) => (typeof a === "string" ? a : JSON.stringify(a));

export function Gallery({ onClose, embedded = false }: { onClose?: () => void; embedded?: boolean }) {
  const want = typeof location !== "undefined" ? new URLSearchParams(location.search).get("w") : null;
  const start = ALL_DEMOS.findIndex((d) => ((d as FeatureDemo).key ?? d.type) === want);
  const [i, setI] = useState(Math.max(0, start));
  const [seed, setSeed] = useState(1);
  const [levelChoice, setLevelChoice] = useState<"auto" | WidgetLevel>("auto");
  const [result, setResult] = useState<{ correct: boolean; response: Answer } | null>(null);
  const item = useMemo(() => demoItem(i, seed), [i, seed]);
  const d = ALL_DEMOS[i];
  const level = levelChoice === "auto" ? levelForUnit(d.unit) : levelChoice;
  const go = (n: number) => {
    setI((n + ALL_DEMOS.length) % ALL_DEMOS.length);
    setResult(null);
  };
  return (
    <div className={`gallery ${embedded ? "gallery-embedded" : ""}`}>
      <aside className="gallery-nav" aria-label="widgets">
        <div className="gallery-head">
          <strong>Widgets ({GALLERY.length})</strong>
          {onClose && (
            <button type="button" className="gu-button" onClick={onClose}>
              Close
            </button>
          )}
        </div>
        <ol>
          {ALL_DEMOS.map((g, k) => (
            <li key={(g as FeatureDemo).key ?? g.type} className={sectionHead(k) ? "gallery-section" : undefined}>
              {sectionHead(k) && <strong className="gallery-section-head">{sectionHead(k)}</strong>}
              <button type="button" className={k === i ? "on" : ""} aria-current={k === i} onClick={() => go(k)}>
                {g.title} <code>{g.type}</code>
              </button>
            </li>
          ))}
        </ol>
      </aside>
      <main className="gallery-main">
        <div className="gallery-bar">
          <button type="button" className="gu-button" onClick={() => go(i - 1)}>
            ← Prev
          </button>
          <span>
            <code>{d.type}</code> · {d.unit}
          </span>
          <button type="button" className="gu-button" onClick={() => go(i + 1)}>
            Next →
          </button>
          <button
            type="button"
            className="gu-button"
            onClick={() => {
              setSeed((x) => x + 1);
              setResult(null);
            }}
          >
            New numbers
          </button>
          <label className="gallery-level">
            Styling{" "}
            <select value={levelChoice} onChange={(e) => setLevelChoice(e.target.value as never)}>
              <option value="auto">auto ({levelForUnit(d.unit)})</option>
              <option value="primary">primary</option>
              <option value="secondary">secondary</option>
            </select>
          </label>
        </div>
        {d.note && <p className="gallery-note">{d.note}</p>}
        <div className="gallery-stage item-screen">
          <h2 className="prompt">{item.prompt}</h2>
          <Widget
            key={`${i}-${seed}-${level}-${result ? "r" : ""}`}
            spec={item.widget}
            level={level}
            onAnswer={(response) => setResult({ correct: grade(item, response).correct, response })}
            onSkip={() => setResult(null)}
          />
        </div>
        <div className="gallery-result" aria-live="polite">
          {result && (
            <p className={result.correct ? "good" : "bad"}>
              {result.correct ? "✓ Correct" : "✗ Not right"} — you gave <code>{show(result.response)}</code>; expected{" "}
              <code>{item.answerText}</code>. {result.correct ? "" : item.explain}
            </p>
          )}
          <details>
            <summary>Item as data</summary>
            <pre>{JSON.stringify({ widget: item.widget, answer: item.answer, check: item.check }, null, 2)}</pre>
          </details>
        </div>
      </main>
    </div>
  );
}
