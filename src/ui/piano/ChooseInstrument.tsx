// The first question: how should Pip hear the child's piano or keyboard?
import { Button } from "@ui-sdk/react/button";
import { BuddySays } from "../SpeechBubble";
import { canListen, canPlugIn } from "./ears";
import type { Choice } from "./instrument";

export function ChooseInstrument({ onChoose, onExit }: { onChoose: (c: Choice) => void; onExit: () => void }) {
  return (
    <div className="pn-page">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>Let's play the piano!</h1>
      <BuddySays line="You need a piano or a keyboard. How can I hear it? Ask a grown-up to help you choose." size={110} />
      <div className="pn-choices">
        {canListen() && (
          <Option icon="🎤" title="Let Pip listen" text="For any piano. Pip asks for the microphone when you start to play. The sound is never recorded or sent." onPick={() => onChoose({ heard: "mic" })} />
        )}
        {canPlugIn() && <Option icon="🔌" title="Plug it in" text="For a keyboard joined to this device with a USB cable, or by Bluetooth." onPick={() => onChoose({ heard: "midi" })} />}
        <Option icon="👍" title="I'll tell Pip" text="No cable and no microphone. Tap when you've played." onPick={() => onChoose({ heard: "child" })} />
      </div>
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
