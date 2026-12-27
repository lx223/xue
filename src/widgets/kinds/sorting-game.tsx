// Sorting games: look closely at things, then put them in boxes or hoops, split them up with yes or no questions, find out what a
// machine's secret rule is, or work out who is hiding.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { canSort, groupAt, sortNow, type SortNow, type SortProps, type SortWork, the } from "../../core/making/sorting";
import { SOLIDS } from "../../core/making/shapes";
import { ASKS, finds, LOOKS, THINGS } from "../../core/making/things";
import { VisualView } from "../../visuals/views";
import { useSayTile } from "../CardFace";
import { ThingPic } from "../things-pics";
import { defineWidget } from "../types";

const MOST = 40;
/** What to do first, for each game. */
const HOW: Record<SortProps["game"], string> = {
  boxes: "Tap one. Then tap where it goes.",
  hoops: "Tap one. Then tap where it goes.",
  tree: "Tap a group. Then tap a question.",
  key: "Tap one. Then answer the question.",
  rule: "Tap things to put them in the machine.",
  who: "Tap a question.",
};

export const widget = defineWidget("sorting-game", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<SortWork>(spec.start);
  const now = sortNow(spec, work);
  const { game, things, asks, looks } = spec;
  const loose = (n: SortNow) => things.filter((t) => (game === "key" ? n.at[t] in n.tree : !n.at[t]));
  // a thing that Pip has put somewhere already is the one to look at first
  const [held, setHeld] = useState<string | undefined>(() => (looks || game === "key" ? (spec.start.did.at(-1)?.split(">")[0] ?? loose(now)[0]) : undefined));
  const [group, setGroup] = useState("");
  const say = useSayTile();
  const change = (did: string[]) => {
    const next = { did };
    setWork(next);
    onWork?.(next);
    return sortNow(spec, next);
  };
  const can = (did: string) => work.did.length < MOST && canSort(spec, now, did);
  const act = (did: string) => {
    if (!can(did)) return;
    const next = change([...work.did, did]);
    say(next.note);
    // on to the next one, once this one is where it's going
    if (did.includes(">")) setHeld(loose(next)[0]);
    if (game === "key" && !(next.at[held!] in next.tree)) setHeld(loose(next)[0]);
    if (game === "tree") setGroup(bigGroup(next, things));
  };
  const hold = (id: string) => {
    // with something from the shelf in hand, a tap anywhere in a box puts it there, even on top of what is in it
    if (held && !now.at[held] && now.at[id] && game !== "key") return act(`${held}>${now.at[id]}`);
    setHeld(held === id && !now.at[id] && game !== "key" ? undefined : id);
    if (!spec.ends) say(THINGS[id].name);
  };
  const thing = (id: string, small?: boolean) => (
    <button key={id} type="button" className="so-thing" data-thing={id} data-small={small || undefined} aria-pressed={held === id} aria-label={spec.ends ? `find ${things.indexOf(id) + 1}` : THINGS[id].name} onClick={() => (game === "rule" ? act(id) : hold(id))}>
      <ThingPic id={id} />
      {!spec.ends && <span>{THINGS[id].name}</span>}
    </button>
  );
  /** A place to put things: a box or a hoop. */
  const place = (to: string, label: string) => (
    <div key={to} className="so-place" data-place={to} data-ready={held ? true : undefined}>
      <button type="button" className="so-put" data-to={to} aria-label={`put ${held ? the(held) : "it"} here: ${label}`} onClick={() => held && act(`${held}>${to}`)} />
      <b>{label}</b>
      <div>{things.filter((t) => now.at[t] === to).map((t) => thing(t, true))}</div>
    </div>
  );
  const shelf = loose(now);
  const hoop = (q: string) => (q === asks[0] ? "a" : "b");
  const path = game === "tree" ? (group === "" || group.slice(0, -1) in now.tree ? group : "") : "";
  const question = game === "key" && held ? now.tree[now.at[held]] : undefined;

  return (
    <div className="widget-choice so" data-game={game}>
      {spec.show && <VisualView visual={spec.show} />}
      <div className="so-stage">
        {(game === "boxes" || game === "hoops" || game === "rule") && (
          <div className="so-shelf" role="group" aria-label="things to sort" data-empty={shelf.length === 0 || undefined}>
            {shelf.map((t) => thing(t))}
          </div>
        )}
        {game === "boxes" && <div className="so-boxes" data-many={asks.length > 3 || undefined}>{asks.map((q) => place(q, ASKS[q].box ?? ASKS[q].yes))}</div>}
        {game === "hoops" && (
          <div className="so-hoops" data-two={asks.length > 1 || undefined}>
            {asks.map((q) => (
              <i key={q} data-hoop={hoop(q)} />
            ))}
            {place("a", ASKS[asks[0]].yes)}
            {asks.length > 1 && place("ab", "both")}
            {asks.length > 1 && place("b", ASKS[asks[1]].yes)}
            {place("out", asks.length > 1 ? "neither" : ASKS[asks[0]].no)}
          </div>
        )}
        {(game === "tree" || game === "key") && <Branch path="" now={now} spec={spec} group={game === "tree" ? path : undefined} onGroup={setGroup} thing={thing} />}
        {game === "rule" && (
          <div className="so-machine" data-solved={now.solved ? true : undefined}>
            <p>{now.solved ? ASKS[spec.secret!].ask : "Secret rule: ?"}</p>
            {(["in", "out"] as const).map((way) => (
              <div key={way} role="group" aria-label={way === "in" ? "goes in" : "stays out"} data-way={way}>
                <b>{way === "in" ? "✓ Goes in" : "✗ Stays out"}</b>
                <div>{things.filter((t) => now.at[t] === way).map((t) => <Shown key={t} id={t} />)}</div>
              </div>
            ))}
          </div>
        )}
        {game === "who" && (
          <div className="so-who">
            <div className="so-crate" role="img" aria-label={now.solved ? `it was ${the(now.solved)}` : "somebody is hiding"}>
              {now.solved ? <ThingPic id={now.solved} /> : <b>?</b>}
            </div>
            <ul aria-label="who it could be">
              {things.map((t) => (
                <li key={t} data-out={now.left.includes(t) ? undefined : true}>
                  <ThingPic id={t} />
                  <span>{THINGS[t].name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {looks && held && (
        <div className="so-look">
          <ThingPic id={held} />
          <ul aria-live="polite" aria-label="what I found out">
            {(now.found[held] ?? []).map((l) => (
              <li key={l}>{finds(held, l)}</li>
            ))}
            {!now.found[held] && <li data-hint>What can you find out?</li>}
          </ul>
          {now.found[held]?.includes("print") && SOLIDS[THINGS[held].facts.solid]?.prints.map((p) => <VisualView key={p} visual={{ kind: "shape", shape: p, tone: "b" }} />)}
        </div>
      )}
      {!(looks && held) && (
        <p className="so-note" aria-live="polite" data-hint={now.note ? undefined : true}>
          {now.note || HOW[game]}
        </p>
      )}
      <div className="so-tools" role="group" aria-label="things to do">
        {held &&
          looks?.map((l) => (
            <button key={l} type="button" data-look={l} disabled={!!now.found[held]?.includes(l) || !can(`${held}?${l}`)} onClick={() => act(`${held}?${l}`)}>
              {LOOKS[l].label}
            </button>
          ))}
        {question && (
          <div className="so-ask">
            <b>{ASKS[question].ask}</b>
            {(["y", "n"] as const).map((way) => (
              <button key={way} type="button" data-to={way} onClick={() => act(`${held}:${way}`)}>
                {way === "y" ? "Yes" : "No"}
              </button>
            ))}
          </div>
        )}
        {(game === "tree" || game === "rule" || game === "who") &&
          asks.map((q) => {
            const did = game === "tree" ? `${path}:${q}` : `=${q}`;
            return (
              <button key={q} type="button" data-ask={q} data-asked={now.asked.includes(q) || undefined} disabled={!can(did)} onClick={() => act(did)}>
                {ASKS[q].ask}
              </button>
            );
          })}
      </div>
      <div className="w-check">
        <Button
          className="btn btn-soft"
          disabled={work.did.length <= spec.start.did.length}
          onClick={() => {
            const next = change(work.did.slice(0, -1));
            if (game === "tree") setGroup(bigGroup(next, things));
            else if (looks || game === "key") setHeld(loose(next)[0]);
          }}
        >
          Undo
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** The biggest group that still has to be split. */
function bigGroup(now: SortNow, things: string[]): string {
  const sizes = new Map<string, number>();
  for (const t of things) sizes.set(now.at[t], (sizes.get(now.at[t]) ?? 0) + 1);
  return [...sizes].sort((a, b) => b[1] - a[1])[0][0];
}

function Shown({ id }: { id: string }) {
  return (
    <span className="so-thing" data-small>
      <ThingPic id={id} />
      <span>{THINGS[id].name}</span>
    </span>
  );
}

interface BranchProps {
  path: string;
  now: SortNow;
  spec: SortProps;
  /** The group that the next question is for. */
  group?: string;
  onGroup: (path: string) => void;
  thing: (id: string, small?: boolean) => React.ReactNode;
}
/** The number of ends below a place in the tree. */
const ends = (now: SortNow, path: string): number => (path in now.tree ? ends(now, `${path}y`) + ends(now, `${path}n`) : 1);
function Branch(props: BranchProps) {
  const { path, now, spec, group, onGroup, thing } = props;
  const q = now.tree[path];
  const here = spec.things.filter((t) => now.at[t] === path);
  if (!q) {
    const name = spec.ends?.[path];
    if (spec.game === "key")
      return (
        <div className="so-group" data-end>
          {name && <b>{name}</b>}
          {here.map((t) => thing(t, true))}
        </div>
      );
    const all = groupAt(now, spec.things, path);
    return (
      <button type="button" className="so-group" data-group={path} data-alone={all.length === 1 || undefined} aria-pressed={group === path} aria-label={`group: ${all.map((t) => THINGS[t].name).join(", ")}`} disabled={all.length < 2} onClick={() => onGroup(path)}>
        {all.map((t) => (
          <Shown key={t} id={t} />
        ))}
      </button>
    );
  }
  return (
    <div className="so-branch">
      <p>{ASKS[q].ask}</p>
      {here.length > 0 && spec.game === "key" && <div className="so-here">{here.map((t) => thing(t, true))}</div>}
      <div>
        {(["y", "n"] as const).map((way) => (
          <div key={way} data-way={way} style={{ flexGrow: ends(now, path + way) }}>
            <em>{way === "y" ? "Yes" : "No"}</em>
            <Branch {...props} path={path + way} />
          </div>
        ))}
      </div>
    </div>
  );
}
