// The first pages a new family sees. The child chooses what Pip is, how Pip sounds and what the stories are about, then hands
// over to a grown-up for the form. Pip stays on screen between the child's pages.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_THEME, THEMES } from "../content/themes";
import type { ThemeId } from "../core/content/types";
import type { Look } from "../core/pip/decorations";
import type { PipView } from "../pip3d/stage";
import { BodyButtons, ColourButtons, Spinner } from "./dress/parts";
import { PasteCard } from "./install/Install";
import { setLook, useLook, useStage } from "./pip-look";
import { PlayPip, usePlay } from "./PlayPip";
import type { Profile } from "./services";
import { type ChildsChoices, Setup } from "./Setup";
import { Bubble, useSpoken } from "./SpeechBubble";
import { chooseVoice } from "./speech";
import { StepDots } from "./StepDots";
import { useVoiceSample } from "./voice/sample";
import { CHARACTERS, DEFAULT_VOICE, SAMPLE_LINE, VOICES } from "./voice/voices";

type Page = "pip" | "voice" | "love" | "grown-up";

/** A build without the natural voices has only the device's own, so there is nothing to choose. */
const PAGES: Page[] = ["pip", ...(__NATURAL_VOICE__ ? (["voice"] as const) : []), "love", "grown-up"];

const CHILDS: Record<Exclude<Page, "grown-up">, { title: string; line: string; done: string }> = {
  pip: { title: "Choose your Pip", line: "Hello! I'm Pip, and we're going to learn together. What shall I look like?", done: "That's my Pip! ▶" },
  voice: { title: "Choose Pip's voice", line: "How shall I sound? Tap one to hear it!", done: "That's the one! ▶" },
  love: { title: "What do you love?", line: "What do you love? I'll put it in our stories!", done: "Let's go! ▶" },
};

const THEME_ICONS: Record<ThemeId, string> = { marbles: "🔮", dinosaurs: "🦕", football: "⚽", space: "🚀", unicorns: "🦄" };

interface Draft extends ChildsChoices {
  page: Page;
}

// Kept for this tab until Pip is set up, so that a refresh doesn't start again. What Pip looks like is kept by pip-look.ts.
const DRAFT_KEY = "tutor.welcome.v1";
const NEW: Draft = { page: PAGES[0], voice: DEFAULT_VOICE, theme: DEFAULT_THEME };
function loadDraft(): Draft {
  try {
    const d = { ...NEW, ...(JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}") as Partial<Draft>) };
    return PAGES.includes(d.page) && THEMES[d.theme] ? d : NEW;
  } catch {
    return NEW;
  }
}
function saveDraft(d: Draft | null) {
  try {
    if (d) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* storage is blocked: a refresh starts again */
  }
}

export function Welcome({ onDone }: { onDone: (p: Profile) => void }) {
  const [draft, setDraft] = useState(loadDraft);
  const change = (d: Partial<Draft>) => {
    const next = { ...draft, ...d };
    setDraft(next);
    saveDraft(next);
  };
  const { page, voice, theme } = draft;
  const turn = (by: 1 | -1) => change({ page: PAGES[PAGES.indexOf(page) + by] });

  // The voice is a big download. Starting it while the grown-up is busy gives it a head start.
  useEffect(() => {
    if (page === "grown-up" && voice) chooseVoice(voice);
  }, [page, voice]);

  if (page === "grown-up")
    return (
      <Setup
        chosen={{ theme, voice }}
        onBack={() => turn(-1)}
        onDone={(p) => {
          saveDraft(null);
          onDone(p);
        }}
      />
    );
  return <ChildsPage page={page} draft={draft} onChange={change} onBack={page === PAGES[0] ? undefined : () => turn(-1)} onNext={() => turn(1)} />;
}

interface ChildsPageProps {
  page: Exclude<Page, "grown-up">;
  draft: Draft;
  onChange: (d: Partial<Draft>) => void;
  onBack?: () => void;
  onNext: () => void;
}

function ChildsPage({ page, draft, onChange, onBack, onNext }: ChildsPageProps) {
  const { title, line, done } = CHILDS[page];
  const stage = useStage();
  const look = useLook();
  const pip = useRef<PipView | null>(null);
  // Browsers stay silent until the first tap, so the first line is only shown.
  const [said, setSaid] = useState({ line, quietly: true });
  const { talking, say } = useSpoken(said.line, undefined, said.quietly);
  const sample = useVoiceSample();
  // Only shown while choosing a voice, or it could be taken for the voice they just tapped.
  const play = usePlay(pip, (line) => setSaid({ line, quietly: page === "voice" }));

  const shownPage = useRef(page);
  useEffect(() => {
    if (shownPage.current === page) return;
    shownPage.current = page;
    sample.stop();
    play.stop();
    setSaid({ line, quietly: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each page
  }, [page]);

  const pickLook = (next: Look, about: string) => {
    play.stop();
    setLook(next);
    setSaid({ line: about, quietly: false });
  };
  const pickVoice = (id: string) => {
    play.stop();
    onChange({ voice: id });
    pip.current?.hop();
    sample.play(id);
    setSaid({ line: SAMPLE_LINE, quietly: true }); // the recording says it
  };
  const pickTheme = (id: ThemeId) => {
    play.stop();
    onChange({ theme: id });
    pip.current?.hop();
    setSaid({ line: `${THEMES[id].label}! I love ${THEMES[id].label.toLowerCase()} too!`, quietly: false });
  };
  const again = () => (said.line === SAMPLE_LINE && draft.voice ? sample.play(draft.voice) : say());

  return (
    <div className="dr-page wl-page">
      {page === "pip" && <PasteCard small />}
      <h1>{title}</h1>
      <div className="dr-columns">
        <div className="dr-pip">
          <Spinner pip={pip} colour={look.colour} label={play.label} onTap={play.tap}>
            <PlayPip now={play.now} mood={page === "pip" && said.quietly ? "wave" : "happy"} talking={talking || !!sample.playing} size={260} pip={pip} />
          </Spinner>
          <div className="dr-says">
            <Bubble line={said.line} onSay={again} />
          </div>
        </div>
        {/* Nothing to tap until it is known what fits here, or a button could move away from the finger. */}
        <div className="wl-choices" style={stage === undefined ? { visibility: "hidden" } : undefined}>
          {page === "pip" && (
            <>
              {stage && (
                <div className="dr-grid" role="group" aria-label="What Pip is">
                  <BodyButtons stage={stage} look={look} pip={pip} onPick={pickLook} />
                </div>
              )}
              <div className="wl-colours" role="group" aria-label="Colour">
                <ColourButtons look={look} pip={pip} onPick={pickLook} />
              </div>
            </>
          )}
          {page === "voice" && (
            <div className="dr-grid wl-voices" role="group" aria-label="Pip's voice">
              {[...VOICES, ...CHARACTERS].map((v) => (
                <Choice key={v.id} icon={v.icon} name={v.name} picked={draft.voice === v.id} onPick={() => pickVoice(v.id)} />
              ))}
            </div>
          )}
          {page === "love" && (
            <div className="dr-grid wl-loves" role="group" aria-label="What you love">
              {Object.values(THEMES).map((t) => (
                <Choice key={t.id} icon={THEME_ICONS[t.id]} name={t.label} picked={draft.theme === t.id} onPick={() => pickTheme(t.id)} />
              ))}
            </div>
          )}
          <div className="wl-on">
            {onBack && (
              <Button className="btn btn-soft" onClick={onBack}>
                ◀ Back
              </Button>
            )}
            <Button className="btn btn-go" onClick={onNext}>
              {done}
            </Button>
          </div>
          <StepDots value={PAGES.indexOf(page)} max={PAGES.length} label="Getting ready" />
        </div>
      </div>
    </div>
  );
}

function Choice({ icon, name, picked, onPick }: { icon: string; name: string; picked: boolean; onPick: () => void }) {
  return (
    <Button className="dr-item" data-owned aria-pressed={picked} onClick={onPick}>
      <span className="wl-icon" aria-hidden>
        {icon}
      </span>
      <span>{name}</span>
    </Button>
  );
}
