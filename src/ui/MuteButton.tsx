// One tap turns all of Pip's sound off, or back on. In the corner opposite ✕, on every screen a child uses.
import { Button } from "@ui-sdk/react/button";
import { useSyncExternalStore } from "react";
import { isMuted, onMuteChange, setMuted } from "./speech";

export function MuteButton() {
  const muted = useSyncExternalStore(onMuteChange, isMuted);
  return (
    <Button className="btn-mute" data-muted={muted || undefined} aria-label={muted ? "turn sound on" : "turn sound off"} onClick={() => setMuted(!muted)}>
      {/* Drawn, not 🔊: that is the button that says a line again. */}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor" />
        {muted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6" />}
      </svg>
    </Button>
  );
}
