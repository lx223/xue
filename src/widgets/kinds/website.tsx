// A website in a browser window, with a map of its pages. Links really go somewhere, so a child can visit the site, get
// stuck on a page with no way back, and mend it.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { addRow, follow, giveCredit, linksFrom, open, reachable, removeRow, type SiteWork } from "../../core/making/website";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const MOST_ROWS = 7;

export const widget = defineWidget("website", ({ spec, onAnswer, onWork }) => {
  const { words = [], pictures = [], address } = spec;
  const [work, setWork] = useState<SiteWork>(spec.start);
  const [before, setBefore] = useState<SiteWork[]>([]); // for Undo
  const [asking, setAsking] = useState<"words" | "picture" | { words: string }>();
  const change = (next: SiteWork) => {
    if (next.pages !== work.pages) setBefore([...before, work]);
    setWork(next);
    setAsking(undefined);
    onWork?.(next);
  };
  const { pages, at } = work;
  const here = pages.find((p) => p.title === at)!;
  const editing = words.length > 0 || pictures.length > 0;
  const full = here.rows.length >= MOST_ROWS;

  const choose = (what: string, options: { label: string; on: () => void; icon?: string; note?: string }[]) => (
    <div className="fd-ask" role="group" aria-label={what}>
      <b>{what}</b>
      <div className="db-choices">
        {options.map(({ label, on, icon, note }) => (
          <button key={label} type="button" onClick={on}>
            {icon && <img src={icon} alt="" />}
            <span>
              {label}
              {note && <small>{note}</small>}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="widget-choice ws">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="ws-window" role="group" aria-label={`web page: ${at}`}>
        <div className="ws-bar">
          <span>
            {address}
            {at === pages[0].title ? "" : `/${at.toLowerCase().replaceAll(" ", "-")}`}
          </span>
        </div>
        <div className="ws-page">
          <h3>{here.title}</h3>
          {here.rows.map((r, i) => (
            <div key={i} className="ws-row">
              {"text" in r ? (
                <p>{r.text}</p>
              ) : "link" in r ? (
                <button type="button" className="ws-link" role="link" onClick={() => change(follow(work, r.to))}>
                  {r.link}
                </button>
              ) : (
                <figure>
                  <img src={iconUrl(r.picture)} alt={r.picture.replaceAll("-", " ")} />
                  {r.credit ? (
                    <figcaption>
                      Picture by {pictures.find((p) => p.icon === r.picture)?.by}, {pictures.find((p) => p.icon === r.picture)?.licence}
                    </figcaption>
                  ) : (
                    <button type="button" className="ws-credit" onClick={() => change(giveCredit(work, i))}>
                      Say who made it
                    </button>
                  )}
                </figure>
              )}
              {editing && !("text" in r) && (
                <button type="button" className="ws-remove" aria-label={`take out ${"link" in r ? `the link ${r.link}` : `the ${r.picture.replaceAll("-", " ")}`}`} onClick={() => change(removeRow(work, i))}>
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      <SiteMap work={work} onOpen={editing ? (title) => change(open(work, title)) : undefined} />
      {asking === "words" && choose("What should the link say?", words.map((w) => ({ label: w, on: () => setAsking({ words: w }) })))}
      {typeof asking === "object" && choose(`Where does “${asking.words}” go?`, pages.filter((p) => p.title !== at).map((p) => ({ label: p.title, on: () => change(addRow(work, { link: asking.words, to: p.title })) })))}
      {asking === "picture" && choose("Which picture?", pictures.map((p) => ({ label: p.icon.replaceAll("-", " "), icon: iconUrl(p.icon), note: `by ${p.by}, ${p.licence}`, on: () => change(addRow(work, { picture: p.icon })) })))}
      <div className="sm-tools">
        {words.length > 0 && (
          <button type="button" disabled={full} aria-expanded={asking === "words"} onClick={() => setAsking(asking ? undefined : "words")}>
            Add a link
          </button>
        )}
        {pictures.length > 0 && (
          <button type="button" disabled={full} aria-expanded={asking === "picture"} onClick={() => setAsking(asking ? undefined : "picture")}>
            Add a picture
          </button>
        )}
        {editing && (
          <button
            type="button"
            disabled={!before.length}
            onClick={() => {
              const last = before.at(-1)!;
              setBefore(before.slice(0, -1));
              setWork(last);
              setAsking(undefined);
              onWork?.(last);
            }}
          >
            Undo
          </button>
        )}
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** The size of the map's own grid. */
const [WIDE, TALL] = [420, 140];

/** Every page, and an arrow for each link. A page that nobody can get to is drawn with a dashed edge. */
function SiteMap({ work, onOpen }: { work: SiteWork; onOpen?: (title: string) => void }) {
  const [home, ...rest] = work.pages.map((p) => p.title);
  const found = reachable(work, home);
  const spots = new Map([[home, { x: WIDE / 2, y: 26 }], ...rest.map((t, i) => [t, { x: ((i + 0.5) / rest.length) * WIDE, y: TALL - 26 }] as const)]);
  const arrows = work.pages.flatMap((p) => [...new Set(linksFrom(work, p.title))].map((to) => ({ from: p.title, to })));
  return (
    <div className="ws-map" role="group" aria-label={`map of the site. ${arrows.map((a) => `${a.from} links to ${a.to}`).join(". ")}`}>
      <svg viewBox={`0 0 ${WIDE} ${TALL}`} aria-hidden>
        {arrows.map(({ from, to }) => {
          const [a, b] = [spots.get(from)!, spots.get(to)!];
          const [dx, dy, long] = [b.x - a.x, b.y - a.y, Math.hypot(b.x - a.x, b.y - a.y)];
          const beside = arrows.some((x) => x.from === to && x.to === from) ? 8 : 0; // there and back, side by side
          const short = dy ? 27 / Math.abs(dy) : 50 / Math.abs(dx); // stop at the edge of the box
          const tip = { x: b.x - dx * short - (dy / long) * beside, y: b.y - dy * short + (dx / long) * beside };
          return (
            <g key={`${from}>${to}`}>
              <line x1={a.x - (dy / long) * beside} y1={a.y + (dx / long) * beside} x2={tip.x - (dx / long) * 8} y2={tip.y - (dy / long) * 8} />
              <path d="M0 0 L-13 -7 V7Z" transform={`translate(${tip.x} ${tip.y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`} />
            </g>
          );
        })}
      </svg>
      {[...spots].map(([title, { x, y }]) => (
        <button key={title} type="button" disabled={!onOpen} aria-current={work.at === title || undefined} data-lost={!found.includes(title) || undefined} aria-label={`open the page ${title}${found.includes(title) ? "" : ", which nobody can get to"}`} style={{ left: `${(x / WIDE) * 100}%`, top: `${(y / TALL) * 100}%` }} onClick={() => onOpen?.(title)}>
          {title}
        </button>
      ))}
    </div>
  );
}
