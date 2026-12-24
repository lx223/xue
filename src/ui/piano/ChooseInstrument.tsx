// The first question: what will you play on? And for a real piano: how should Pip hear it?
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { BuddySays } from "../SpeechBubble";
import { canListen, canPlugIn } from "./ears";
import type { Choice } from "./instrument";

export function ChooseInstrument({ onChoose, onExit }: { onChoose: (c: Choice) => void; onExit: () => void }) {
  const [own, setOwn] = useState(false);
  return (
    <div className="pn-page">
      <Button className="btn-exit" aria-label="back" onClick={own ? () => setOwn(false) : onExit}>
        ✕
      </Button>
      <h1>{own ? "How can Pip hear you?" : "Let's play the piano!"}</h1>
      <BuddySays line={own ? "Ask a grown-up to help choose one of these." : "What will you play on?"} size={110} />
      {own ? (
        <div className="pn-choices">
          {canPlugIn() && (
            <Option icon="🔌" title="Plug it in" text="For a keyboard joined to this device with a USB cable, or by Bluetooth." onPick={() => onChoose({ heard: "midi" })} />
          )}
          {canListen() && (
            <Option
              icon="🎤"
              title="Let Pip listen"
              text="For any piano. Pip asks for the microphone when you start to play. The sound is never recorded or sent."
              onPick={() => onChoose({ heard: "mic" })}
            />
          )}
          <Option icon="👍" title="I'll tell Pip" text="No cable and no microphone. Tap when you've played." onPick={() => onChoose({ heard: "child" })} />
        </div>
      ) : (
        <div className="pn-choices">
          <Option icon="📱" title="Keys on the screen" text="No piano needed. Tap the keys here." onPick={() => onChoose({ heard: "screen" })} />
          <Option icon="🎹" title="My own piano or keyboard" text="Pip can listen to it. The screen shows only the music." onPick={() => setOwn(true)} />
        </div>
      )}
    </div>
  );
}

function Option({ icon, title, text, onPick }: { icon: string; title: string; text: string; onPick: () => void }) {
  return (
    <Button className="pn-option" onClick={onPick}>
      <span className="pn-option-icon">{icon}</span>
      <span className="pn-option-title">{title}</span>
      <span className="pn-option-text">{text}</span>
    </Button>
  );
}
