// A pretend phone, tablet or computer: a chat, a game or a web page to practise on. The child does something, sees what
// happens, and can always go back and choose again. Rows can be marked too: ring the clues, or cover up what is private.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { actsNow, doAct, goBack, markRow, type PretendAct, pretendIs, type PretendRow, type PretendWork, rowsNow } from "../../core/making/pretend";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { Row } from "../../visuals/screen";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const KIND = { web: "web page", chat: "chat", popup: "message box", plain: "screen" };

export const widget = defineWidget("pretend-screen", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<PretendWork>(spec.start);
  const rows = rowsNow(spec, work);
  const acts = actsNow(spec, work);
  const last = spec.acts?.find((a) => a.id === work.did.at(-1));
  const { marks = [] } = work;
  const change = (next: PretendWork) => {
    setWork(next);
    onWork?.(next);
  };
  const act = (a: PretendAct) => {
    const next = doAct(work, a.id);
    change(next);
    if (!spec.goals.every((g) => pretendIs(next, g))) void speak(a.says); // once it is right, Pip has something to say
  };
  const read = () => {
    const said = rows.filter((r) => !(spec.mark === "cover" && r.id && marks.includes(r.id))).map((r) => [r.as === "them" && r.from, r.as === "ad" && "Ad", r.t, r.sub].filter(Boolean).join(". "));
    void speak([...said, last?.says, ...acts.map((a) => a.text)].filter(Boolean).join(". "));
  };
  const look = (r: PretendRow, as: "p" | "span") => (
    <>
      {r.icon && <img className="ps-icon" data-as={r.as} src={iconUrl(r.icon)} alt="" />}
      <Row r={r} as={as} />
    </>
  );

  return (
    <div className="widget-choice ps">
      {spec.show && <VisualView visual={spec.show} />}
      <div className={`ps-device v-screen v-screen-${spec.app}`} role="group" aria-label={`a pretend ${KIND[spec.app]}${spec.title ? `: ${spec.title}` : ""}`}>
        <div className="v-screen-bar">
          <i aria-hidden />
          {spec.address ? <span className="v-screen-address">{spec.address}</span> : <span>{spec.title ?? "Message"}</span>}
          <small>just pretend</small>
        </div>
        <div className="v-screen-body" aria-live="polite">
          {rows.map((r, i) =>
            spec.mark && r.id ? (
              <button key={r.id} type="button" className="ps-row" data-as={r.as} data-mark={spec.mark} aria-pressed={marks.includes(r.id)} aria-label={spec.mark === "cover" && marks.includes(r.id) ? `covered up: ${r.t}` : undefined} data-row={r.id} onClick={() => change(markRow(work, r.id!))}>
                {look(r, "span")}
              </button>
            ) : (
              <div key={r.id ?? i} className="ps-row" data-as={r.as}>
                {look(r, "p")}
              </div>
            ),
          )}
        </div>
      </div>
      <div className="ps-after" aria-live="polite">
        {last ? (
          <>
            {last.pictures && <span>{last.pictures.map((p, i) => <img key={i} src={iconUrl(p)} alt="" />)}</span>}
            <p>{last.says}</p>
          </>
        ) : (
          <p className="ps-hint">{spec.mark ? `Tap to ${spec.mark === "ring" ? "put a ring round it" : "cover it up"}.` : "What would you do?"}</p>
        )}
      </div>
      {spec.acts && (
        <div className="ps-acts" role="group" aria-label="what you can do">
          {acts.map((a) => (
            <button key={a.id} type="button" data-act={a.id} onClick={() => act(a)}>
              {a.icon && <img src={iconUrl(a.icon)} alt="" />}
              {a.text}
            </button>
          ))}
        </div>
      )}
      <div className="w-check">
        {spec.acts && (
          <Button className="btn btn-soft" disabled={work.did.length <= spec.start.did.length} onClick={() => change(goBack(work))}>
            ↩ Go back
          </Button>
        )}
        <Button className="btn btn-soft" aria-label="Read it" onClick={read}>
          🔊
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
