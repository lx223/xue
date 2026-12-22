// Dress up Pip: change colour, put on what the child has collected, and choose something new when they have earned it.
// The rules for earning are in src/core/pip/wardrobe.ts.
import { Button } from "@ui-sdk/react/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { type CSSProperties, type PointerEvent, useLayoutEffect, useRef, useState } from "react";
import { COLOURS, colourOf, type DecorationId, DECORATIONS, type Slot } from "../../core/pip/decorations";
import { onlyOwned, toggle, type Wardrobe, wardrobe } from "../../core/pip/wardrobe";
import type { PipView, Stage } from "../../pip3d/stage";
import { Buddy } from "../Buddy";
import { setLook, useLook, useStage } from "../pip-look";
import { services } from "../services";
import { Bubble, useSpoken } from "../SpeechBubble";

type Item = (typeof DECORATIONS)[number];

/** `picture` stands for the whole shelf on its tab. */
const SHELVES: { slot: Slot; label: string; picture: DecorationId }[] = [
  { slot: "hat", label: "Hats", picture: "party-hat" },
  { slot: "face", label: "Face", picture: "star-glasses" },
  { slot: "neck", label: "Neck", picture: "bow-tie" },
  { slot: "back", label: "Back", picture: "butterfly-wings" },
  { slot: "hand", label: "Hand", picture: "balloon" },
];

const TURN_PER_PX = 0.012;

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
  const [said, setSaid] = useState<string | null>(null);
  const [happy, setHappy] = useState(false);
  const pip = useRef<PipView | null>(null);

  const line = trying ? tryingLine(trying, closet.choices) : (said ?? hello(closet, earned));
  const { talking, say } = useSpoken(line);

  const puton = (item: Item) => {
    pip.current?.hop();
    if (item.slot === "back") pip.current?.spin(2 * Math.PI); // or the child would hardly see it
  };
  const tap = (item: Item) => {
    setHappy(false);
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
  const keep = (item: Item) => {
    services.log.append({ type: "decoration_chosen", decoration: item.id }, services.clock.now());
    const now = wardrobe(services.log.all());
    setCloset(now);
    setLook(onlyOwned(toggle(look, item), now.owned));
    setTrying(null);
    setSaid(`Thank you! I love my ${item.name.toLowerCase()}!`);
    setHappy(true);
    puton(item);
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
  return (
    <div className="dr-page">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>Dress up Pip</h1>
      <div className="dr-columns">
        <div className="dr-pip">
          <Spinner pip={pip} light={colourOf(look.colour).light}>
            <Buddy mood={happy ? "wow" : "happy"} talking={talking} size={260} look={trying ? toggle(look, trying) : look} viewRef={pip} />
          </Spinner>
          <Button className="dr-turn" aria-label="Turn Pip round" onClick={() => pip.current?.spin(Math.PI)}>
            ↻
          </Button>
          <div className="dr-says">
            <Bubble line={line} onSay={say} />
            {trying && closet.choices > 0 && (
              <Button className="btn btn-go" onClick={() => keep(trying)}>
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

        <Tabs defaultValue="hat" className="dr-shelves">
          <TabsList aria-label="What to change" className="dr-tabs">
            {SHELVES.map((s) => (
              <TabsTab key={s.slot} value={s.slot} className="dr-tab">
                <Picture stage={stage} id={s.picture} />
                {s.label}
              </TabsTab>
            ))}
            <TabsTab value="colour" className="dr-tab">
              <span className="dr-paint" aria-hidden />
              Colour
            </TabsTab>
          </TabsList>
          {SHELVES.map((s) => (
            <TabsPanel key={s.slot} value={s.slot} className="dr-grid">
              {DECORATIONS.filter((d) => d.slot === s.slot).map((d) => {
                const owned = closet.owned.has(d.id);
                const on = trying?.id === d.id || (!(trying?.slot === d.slot) && look.worn[d.slot] === d.id);
                return (
                  <Button key={d.id} className="dr-item" data-owned={owned || undefined} aria-pressed={on} aria-label={owned ? d.name : `${d.name}, not collected yet`} onClick={() => tap(d)}>
                    <Picture stage={stage} id={d.id} />
                    <span>{d.name}</span>
                  </Button>
                );
              })}
            </TabsPanel>
          ))}
          <TabsPanel value="colour" className="dr-grid">
            {COLOURS.map((c) => (
              <Button
                key={c.id}
                className="dr-item"
                data-owned
                aria-pressed={look.colour === c.id}
                onClick={() => {
                  setLook({ ...look, colour: c.id });
                  setTrying(null);
                  setHappy(false);
                  setSaid(`${c.name}!`);
                  pip.current?.hop();
                }}
              >
                <span className="dr-swatch" style={{ background: c.body }} aria-hidden />
                <span>{c.name}</span>
              </Button>
            ))}
          </TabsPanel>
        </Tabs>
      </div>
    </div>
  );
}

function hello({ choices, owned }: Wardrobe, earned: boolean): string {
  const things = choices === 1 ? "a new thing" : `${choices} new things`;
  if (choices > 0) return earned ? `You learnt something new! Choose ${things} for me to keep.` : `You can choose ${things} for me to keep!`;
  if (owned.size === DECORATIONS.length) return "You've collected everything! What shall I wear today?";
  return "What shall I wear today?";
}

const tryingLine = (d: Item, choices: number) =>
  choices > 0 ? `${d.name}! Shall I keep it?` : `${d.name}! Learn something new, then you can choose it for me to keep.`;

/** Drag sideways to turn Pip. Up and down still scrolls the page. */
function Spinner({ pip, light, children }: { pip: React.RefObject<PipView | null>; light: string; children: React.ReactNode }) {
  const from = useRef<number | null>(null);
  const move = (e: PointerEvent) => {
    if (from.current === null) return;
    pip.current?.turnBy((e.clientX - from.current) * TURN_PER_PX);
    from.current = e.clientX;
  };
  const stop = () => (from.current = null);
  return (
    <div
      className="dr-spinner"
      style={{ "--light": light } as CSSProperties}
      onPointerDown={(e) => {
        from.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      {children}
    </div>
  );
}

function Picture({ stage, id }: { stage: Stage; id: DecorationId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const picture = stage.picture(id);
    const to = canvas.current!;
    to.width = picture.width;
    to.height = picture.height;
    to.getContext("2d")!.drawImage(picture, 0, 0);
  }, [stage, id]);
  return <canvas ref={canvas} className="dr-picture" aria-hidden />;
}
