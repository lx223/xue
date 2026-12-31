// Dress up Pip: change colour, put on what the child has collected, see the dances and greetings Pip knows, and choose something new when they have earned it.
// The rules for earning are in src/core/pip/wardrobe.ts.
import { Button } from "@ui-sdk/react/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { useEffect, useRef, useState } from "react";
import { type DecorationId, DECORATIONS, findDecoration, type Look, type Outfit, OUTFITS, type Slot, wearing } from "../../core/pip/decorations";
import { type Move, MOVES } from "../../core/pip/moves";
import { onlyOwned, toggle, type Wardrobe, wardrobe } from "../../core/pip/wardrobe";
import type { PipView } from "../../pip3d/stage";
import { Buddy } from "../Buddy";
import { setLook, useLook, useStage } from "../pip-look";
import { services } from "../services";
import { Bubble, useSpoken } from "../SpeechBubble";
import { BodyButtons, ColourButtons, Picture, Spinner } from "./parts";

type Item = NonNullable<ReturnType<typeof findDecoration>>;

/** How long Pip holds out a hand before showing what happens when a child joins in. */
const MEET_MS = 900;

const hasAll = ({ owned }: Wardrobe, o: Outfit) => o.pieces.every((id) => owned.has(id));

/** `picture` stands for the whole shelf on its tab. */
const SHELVES: { id: string; label: string; slots: Slot[]; picture: DecorationId }[] = [
  { id: "head", label: "Head", slots: ["hat", "face"], picture: "party-hat" },
  { id: "clothes", label: "Clothes", slots: ["suit", "neck", "feet"], picture: "bow-tie" },
  { id: "extras", label: "Extras", slots: ["back", "hand"], picture: "balloon" },
];

interface DressProps {
  /** Straight after learning something: Pip says so. */
  earned: boolean;
  onExit: () => void;
}

export function DressScreen({ earned, onExit }: DressProps) {
  const stage = useStage();
  const look = useLook();
  const [closet, setCloset] = useState<Wardrobe>(() => wardrobe(services.log.all()));
  const [trying, setTrying] = useState<Item | null>(null); // on Pip, but not the child's yet
  const [outfit, setOutfit] = useState<Outfit>(() => OUTFITS.find((o) => !hasAll(closet, o)) ?? OUTFITS[0]); // its pieces are on show
  const [modelling, setModelling] = useState(false); // Pip has all of that outfit on, but it isn't all the child's yet
  const [move, setMove] = useState<Move | null>(null); // Pip is doing it, whether or not Pip knows it yet
  const [met, setMet] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [happy, setHappy] = useState(false);
  const [tab, setTab] = useState("outfits"); // only the open shelf is drawn: every picture on it takes time
  const pip = useRef<PipView | null>(null);

  const shown: Look = modelling ? { ...look, worn: wearing(outfit) } : trying ? toggle(look, trying) : look;
  const chosenSet = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    chosenSet.current?.scrollIntoView({ block: "nearest", inline: "nearest" }); // the row can be wider than a phone
  }, [outfit, tab, stage]);

  useEffect(() => {
    setMet(false);
    if (!move) return;
    const timer = setTimeout(() => setMet(true), MEET_MS); // as if a child had tapped: a dance takes no notice
    return () => clearTimeout(timer);
  }, [move]);

  const newMove = move && !closet.moves.has(move.id) ? move : null;
  const wanted = trying ?? newMove;
  const line = wanted ? tryingLine(wanted, closet.choices) : (said ?? hello(closet, earned));
  const { talking, say } = useSpoken(line);

  const puton = (item: Item) => {
    pip.current?.hop();
    if (item.slot === "back") pip.current?.spin(2 * Math.PI); // or the child would hardly see it
  };
  const tapOutfit = (next: Outfit) => {
    const on = modelling && next === outfit;
    setHappy(false);
    setMove(null);
    setTrying(null);
    setOutfit(next);
    setModelling(!on && !hasAll(closet, next));
    if (hasAll(closet, next)) setLook({ ...look, worn: wearing(next) });
    setSaid(on ? null : hasAll(closet, next) ? next.iAm : `${next.iAm} ${closet.choices > 0 ? "Choose a piece to keep." : "Learn new things to collect it all."}`);
    if (on) return;
    pip.current?.hop();
    pip.current?.spin(2 * Math.PI);
  };
  const tap = (item: Item) => {
    setHappy(false);
    setMove(null);
    setModelling(false);
    const on = trying?.id === item.id || look.worn[item.slot] === item.id;
    if (!on) puton(item);
    if (closet.owned.has(item.id)) {
      setTrying(null);
      setSaid(on ? null : `${item.name}!`);
      setLook(toggle(look, item));
    } else {
      setSaid(null);
      setTrying(on ? null : item);
    }
  };
  const tapMove = (next: Move) => {
    const on = move === next;
    setHappy(false);
    setTrying(null);
    setModelling(false);
    setMove(on ? null : next);
    setSaid(on ? null : `${next.name}!`);
  };
  const pick = (next: Look, line: string) => {
    setLook(next);
    setMove(null);
    setTrying(null);
    setModelling(false);
    setHappy(false);
    setSaid(line);
  };
  const keep = (item: Item) => {
    services.log.append({ type: "decoration_chosen", decoration: item.id }, services.clock.now());
    const now = wardrobe(services.log.all());
    setCloset(now);
    const finished = OUTFITS.find((o) => o.pieces.includes(item.id) && hasAll(now, o));
    setLook(finished ? { ...look, worn: wearing(finished) } : onlyOwned(toggle(look, item), now.owned));
    setTrying(null);
    setSaid(finished ? `That's everything! ${finished.iAm}` : `Thank you! I love my ${item.name.toLowerCase()}!`);
    setHappy(true);
    puton(item);
  };

  const keepMove = (kept: Move) => {
    services.log.append({ type: "move_chosen", move: kept.id }, services.clock.now());
    setCloset(wardrobe(services.log.all()));
    setSaid("Thanks! Get one right to see it!");
    setHappy(true);
  };

  if (!stage)
    return (
      <div className="home loading" role="status">
        <Buddy mood="thinking" size={180} />
        <p className="prompt">{stage === null ? "Pip can't dress up on this device." : "Opening the dressing-up box…"}</p>
        {stage === null && (
          <Button className="btn btn-go" onClick={onExit}>
            Go back
          </Button>
        )}
      </div>
    );
  const tile = (d: Item) => {
    const owned = closet.owned.has(d.id);
    return (
      <Button key={d.id} className="dr-item" data-owned={owned || undefined} aria-pressed={shown.worn[d.slot] === d.id} aria-label={owned ? d.name : `${d.name}, not collected yet`} onClick={() => tap(d)}>
        <Picture of={stage.picture(d.id)} />
        <span>{d.name}</span>
      </Button>
    );
  };
  return (
    <div className="dr-page">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>Dress up Pip</h1>
      <div className="dr-columns">
        <div className="dr-pip">
          <Spinner pip={pip} colour={look.colour}>
            <Buddy mood={happy || move ? "wow" : "happy"} talking={talking} size={260} look={shown} move={move?.id} met={met} viewRef={pip} />
          </Spinner>
          <div className="dr-says">
            <Bubble line={line} onSay={say} />
            {wanted && closet.choices > 0 && (
              <Button className="btn btn-go" onClick={() => (trying ? keep(trying) : keepMove(newMove!))}>
                Keep it ✓
              </Button>
            )}
            {happy && (
              <Button className="btn btn-go" onClick={onExit}>
                All done ✓
              </Button>
            )}
          </div>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="dr-shelves">
          <TabsList aria-label="What to change" className="dr-tabs">
            <TabsTab value="outfits" className="dr-tab">
              <Picture of={stage.outfitPicture(OUTFITS[0], look.body, look.colour)} />
              Outfits
            </TabsTab>
            {SHELVES.map((s) => (
              <TabsTab key={s.id} value={s.id} className="dr-tab">
                <Picture of={stage.picture(s.picture)} />
                {s.label}
              </TabsTab>
            ))}
            <TabsTab value="moves" className="dr-tab">
              <Picture of={stage.movePicture("disco", look.body, look.colour)} />
              Moves
            </TabsTab>
            <TabsTab value="body" className="dr-tab">
              <Picture of={stage.bodyPicture(look.body === "pip" ? "unicorn" : look.body, look.colour)} />
              Body
            </TabsTab>
            <TabsTab value="colour" className="dr-tab">
              <span className="dr-paint" aria-hidden />
              Colour
            </TabsTab>
          </TabsList>
          <TabsPanel value="outfits" className="dr-outfits">
            <div className="dr-sets" role="group" aria-label="Outfits">
              {OUTFITS.map((o) => {
                const got = o.pieces.filter((id) => closet.owned.has(id)).length;
                return (
                  <Button key={o.id} ref={o === outfit ? chosenSet : undefined} className="dr-set" aria-pressed={o === outfit} aria-label={`${o.name}, ${got} of ${o.pieces.length} collected`} onClick={() => tapOutfit(o)}>
                    <Picture of={stage.outfitPicture(o, look.body, look.colour)} />
                    <span>{o.name}</span>
                    <span className="dr-count" data-all={got === o.pieces.length || undefined}>
                      {got === o.pieces.length ? "✓" : `${got} of ${o.pieces.length}`}
                    </span>
                  </Button>
                );
              })}
            </div>
            <div className="dr-grid">{tab === "outfits" && outfit.pieces.map((id) => tile(findDecoration(id)!))}</div>
          </TabsPanel>
          {SHELVES.map((s) => (
            <TabsPanel key={s.id} value={s.id} className="dr-grid">
              {tab === s.id && s.slots.flatMap((slot) => DECORATIONS.filter((d) => d.slot === slot)).map(tile)}
            </TabsPanel>
          ))}
          <TabsPanel value="moves" className="dr-grid">
            {tab === "moves" &&
              MOVES.map((m) => {
                const owned = closet.moves.has(m.id);
                return (
                  <Button key={m.id} className="dr-item" data-owned={owned || undefined} aria-pressed={move === m} aria-label={owned ? m.name : `${m.name}, not collected yet`} onClick={() => tapMove(m)}>
                    <Picture of={stage.movePicture(m.id, look.body, look.colour)} />
                    <span>{m.name}</span>
                  </Button>
                );
              })}
          </TabsPanel>
          <TabsPanel value="body" className="dr-grid">
            {tab === "body" && <BodyButtons stage={stage} look={look} pip={pip} onPick={pick} />}
          </TabsPanel>
          <TabsPanel value="colour" className="dr-grid">
            <ColourButtons look={look} pip={pip} onPick={pick} />
          </TabsPanel>
        </Tabs>
      </div>
    </div>
  );
}

function hello({ choices, owned, moves }: Wardrobe, earned: boolean): string {
  const things = choices === 1 ? "a new thing" : `${choices} new things`;
  if (choices > 0) return earned ? `You learnt something new! Choose ${things} for me to keep.` : `You can choose ${things} for me to keep!`;
  if (owned.size === DECORATIONS.length && moves.size === MOVES.length) return "You've collected everything! What shall I wear today?";
  return "What shall I wear today?";
}

const tryingLine = (d: Item | Move, choices: number) =>
  choices > 0 ? `${d.name}! Shall I keep it?` : `${d.name}! Learn something new, then you can choose it for me to keep.`;
