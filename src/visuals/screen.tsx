// A pretend screen (computing): a web page, search results, a chat or a message box, drawn from data. Nothing on it
// can be tapped. An advert always carries the word "Ad", as real ones must.
import type { ScreenRow, Visual } from "../core/content/types";
import "./code.css";

function Row({ r }: { r: ScreenRow }) {
  switch (r.as ?? "text") {
    case "me":
    case "them":
      return (
        <p className={`sr-bubble sr-${r.as}`}>
          <span className="sr-from">{r.as === "me" ? "Me" : (r.from ?? "Them")}</span>
          {r.t}
        </p>
      );
    case "result":
    case "ad":
      return (
        <p className="sr-result">
          <b>
            {r.as === "ad" && <span className="sr-tag">Ad</span>}
            {r.t}
          </b>
          {r.sub && <span>{r.sub}</span>}
        </p>
      );
    default:
      return <p className={`sr-${r.as ?? "text"}`}>{r.t}</p>;
  }
}

export function ScreenView({ v }: { v: Extract<Visual, { kind: "screen" }> }) {
  const app = v.app ?? "web";
  return (
    <div className={`visual v-screen v-screen-${app}`} role="group" aria-label={`a pretend ${{ web: "web page", chat: "chat", popup: "message box", plain: "screen" }[app]}${v.title ? `: ${v.title}` : ""}`}>
      {(app === "web" || app === "popup" || v.title) && (
        <div className="v-screen-bar">
          <i aria-hidden />
          {app === "web" && v.address ? <span className="v-screen-address">{v.address}</span> : <span>{v.title ?? "Message"}</span>}
        </div>
      )}
      <div className="v-screen-body">
        {v.rows.map((r, i) => (
          <Row key={i} r={r} />
        ))}
      </div>
    </div>
  );
}
