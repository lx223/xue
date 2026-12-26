// A small search engine to try and to run: pick the words and watch the results change, send a crawler along the links to
// fill the index, or choose what makes a page come first.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { canCrawl, type Counts, type FindWork, indexOf, results } from "../../core/making/searching";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";
import "../../visuals/code.css";

const COUNT_WORDS: Record<Counts, string> = { title: "words in its title", links: "links to it", new: "how new it is", often: "says it a lot" };
const flip = <T,>(all: T[], x: T) => (all.includes(x) ? all.filter((y) => y !== x) : [...all, x]);

export const widget = defineWidget("search-engine", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<FindWork>(spec.start);
  const change = (next: FindWork) => (setWork(next), onWork?.(next));
  const been = work.been ?? [];
  const next = spec.crawl === undefined ? [] : canCrawl(spec, been);
  const found = results(spec, work);
  const page = new Map(spec.pages.map((p) => [p.id, p]));
  const linked = (id: string) => ((n) => `${n} ${n === 1 ? "link" : "links"} to it`)(spec.pages.filter((q) => q.links?.includes(id)).length);
  const set = spec.start.words.length === spec.words.length; // the search is given, so there is nothing to pick

  return (
    <div className="widget-choice fe">
      {spec.show && <VisualView visual={spec.show} />}
      {spec.crawl !== undefined && (
        <div className="fe-web">
          <div className="fe-pages" role="group" aria-label="the web">
            {spec.pages.map((p) => {
              const seen = been.includes(p.id);
              return (
                <button key={p.id} type="button" data-page={p.id} data-state={seen ? "been" : next.includes(p.id) ? "next" : "hidden"} disabled={!next.includes(p.id)} aria-label={`${p.title}${seen ? ", been here" : next.includes(p.id) ? ", go here" : ", no link found yet"}`} onClick={() => change({ ...work, been: [...been, p.id] })}>
                  {p.icon && <img src={iconUrl(p.icon)} alt="" />}
                  <b>{p.title}</b>
                  <small>{seen ? (p.links ? `links to: ${p.links.map((x) => page.get(x)!.title).join(", ")}` : "no links") : next.includes(p.id) ? "🕷 go here" : "no link yet"}</small>
                </button>
              );
            })}
          </div>
          <table className="fe-index">
            <caption>The index</caption>
            <tbody>
              {indexOf(spec, been).map(({ word, pages }) => (
                <tr key={word}>
                  <th scope="row">{word}</th>
                  <td>{pages.map((id) => page.get(id)!.title).join(", ")}</td>
                </tr>
              ))}
              {!been.length && <tr><td>Nothing yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <div className="fe-search">
        <p className="fe-box" aria-label="your search">
          <span aria-hidden>🔍</span>
          {work.words.length ? work.words.join(" ") : <i>pick some words</i>}
        </p>
        {!set && (
          <div className="fe-words" role="group" aria-label="search words">
            {spec.words.map((w) => (
              <button key={w} type="button" aria-pressed={work.words.includes(w)} onClick={() => change({ ...work, words: flip(work.words, w) })}>
                {w}
              </button>
            ))}
          </div>
        )}
        {spec.counting && (
          <div className="fe-words fe-counts" role="group" aria-label="what counts">
            <p>What puts a page at the top?</p>
            {spec.counting.map((c) => (
              <button key={c} type="button" data-count={c} aria-pressed={!!work.counts?.includes(c)} onClick={() => change({ ...work, counts: flip(work.counts ?? [], c) })}>
                {COUNT_WORDS[c]}
              </button>
            ))}
          </div>
        )}
      </div>
      {work.words.length > 0 && (
        <div className="fe-found" aria-live="polite" role="group" aria-label="results">
          <p>{found.length === 1 ? "1 page" : `${found.length} pages`}</p>
          <ol>
            {found.map((p) => (
              <li key={p.id}>
                {p.icon && <img src={iconUrl(p.icon)} alt="" />}
                <span>
                  <b>
                    {p.ad && <span className="sr-tag">Ad</span>} {p.title}
                  </b>{" "}
                  {p.text}
                  {spec.counting && !p.ad && (
                    <small>
                      {" "}
                      {[spec.counting.includes("links") && linked(p.id), spec.counting.includes("new") && p.year && `from ${p.year}`].filter(Boolean).join(", ")}
                    </small>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
