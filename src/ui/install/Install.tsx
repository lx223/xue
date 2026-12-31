// "Get the app": puts Pip on the home screen, dock or desktop. The browser does it where it can; elsewhere, these are the steps.
import { Button } from "@ui-sdk/react/button";
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@ui-sdk/react/dialog";
import { type ReactNode, useState } from "react";
import { ask, type Device, deviceOf, openedAsApp, startsEmpty, useCanAsk, useInstalledNow } from "./device";
import { archiveIfLong, EVENTS_KEY } from "../../core/events/store";
import { archive, services } from "../services";
import { Row } from "../settings/rows";
import { pack, putBack, unpack } from "./move";
import "./install.css";

/** Opens the browser's own question, or the steps. `childName`: whose progress there is to bring along, if anyone's. */
export function InstallButton({ className, childName }: { className: string; childName?: string }) {
  const canAsk = useCanAsk();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className={className} onClick={() => (canAsk ? void ask() : setOpen(true))}>
        Get the app
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogBackdrop className="gu-backdrop" />
        <DialogContent className="gu-dialog in-dialog">
          <DialogTitle>Get the Pip app</DialogTitle>
          <DialogDescription>For a grown-up. It's free, and there is no app store to go through.</DialogDescription>
          <Steps device={deviceOf(navigator)} childName={childName} />
          <DialogClose className="gu-button">Close</DialogClose>
        </DialogContent>
      </Dialog>
    </>
  );
}

const ShareIcon = () => (
  <svg className="in-share" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 15V3m-4 4 4-4 4 4M8 10H5v11h14V10h-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Steps({ device, childName }: { device: Device; childName?: string }) {
  const steps: ReactNode[] = [];
  if (startsEmpty(device) && childName) steps.push(<CopyProgress name={childName} />);
  if (device === "iphone" || device === "ipad")
    steps.push(
      <>
        Tap <strong>Share</strong> <ShareIcon />. If you can't see it, tap <strong>•••</strong> first.
      </>,
      <>
        Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>. Leave <strong>Open as Web App</strong> on.
      </>,
    );
  else if (device === "mac-safari")
    steps.push(
      <>
        In the menu bar, choose <strong>File</strong>, then <strong>Add to Dock…</strong>
      </>,
    );
  else if (device === "android")
    steps.push(
      <>
        Open the browser's menu, <strong>⋮</strong>
      </>,
      <>
        Tap <strong>Install</strong> or <strong>Add to Home screen</strong>.
      </>,
    );
  else
    steps.push(
      <>
        Open this page in <strong>Chrome</strong> or <strong>Edge</strong>.
      </>,
      <>
        Open the browser's menu, find <strong>Install Pip</strong> (it may be under <strong>Apps</strong> or <strong>Cast, save and share</strong>) and click it.
      </>,
    );
  if (startsEmpty(device))
    steps.push(
      childName ? (
        <>
          Open Pip from its new icon and press <strong>Paste progress</strong>. Use that icon from then on.
        </>
      ) : (
        <>Open Pip from its new icon and set it up there.</>
      ),
    );
  return (
    <ol className="in-steps">
      {steps.map((s, i) => (
        <li key={i}>{s}</li>
      ))}
    </ol>
  );
}

function CopyProgress({ name }: { name: string }) {
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");
  return (
    <>
      Copy {name}'s progress, because the app can't see what is saved in this browser.
      <span className="in-action">
        <Button
          className="gu-button"
          onClick={() => void navigator.clipboard.writeText(pack({ ...(localStorage as Record<string, string>), [EVENTS_KEY]: JSON.stringify(services.log.all()) })).then(() => setState("copied"), () => setState("failed"))}
        >
          {state === "copied" ? "Copied ✓" : "Copy progress"}
        </Button>
        {state === "failed" && <span role="alert">This browser didn't allow it. Try opening Pip in Safari.</span>}
      </span>
    </>
  );
}

const WHY = "Pip gets its own icon, fills the screen, and works without the internet.";
const DONE = "Done. Look for Pip's green face among your apps.";

/** For Settings. Nothing once Pip is open as an app. */
export function InstallRow({ childName }: { childName: string }) {
  const installed = useInstalledNow();
  if (openedAsApp()) return null;
  return (
    <Row label="Keep Pip on this device" about={installed ? DONE : WHY}>
      {!installed && <InstallButton className="gu-button" childName={childName} />}
    </Row>
  );
}

/** For setting Pip up: what the app is, and the button. Nothing once Pip is open as an app. */
export function InstallCard() {
  const installed = useInstalledNow();
  if (openedAsApp()) return null;
  return (
    <section className="gu-card in-card">
      <div>
        <h2>Keep Pip on this device</h2>
        <p className="gu-fine">
          {installed ? DONE : WHY}
          {!installed && startsEmpty(deviceOf(navigator)) && " Do this first, then set Pip up in the app."}
        </p>
      </div>
      {!installed && <InstallButton className="gu-button" />}
    </section>
  );
}

/** For the child's home screen, only where it leads straight to installing. */
export function HomeInstall({ childName }: { childName: string }) {
  const canAsk = useCanAsk();
  if (openedAsApp() || !(canAsk || startsEmpty(deviceOf(navigator)))) return null;
  return <InstallButton className="btn-install" childName={childName} />;
}

/** On the first pages of a newly installed app on Apple's devices: bring the progress over from the browser. `small`: for the child's page. */
export function PasteCard({ small = false }: { small?: boolean }) {
  const [problem, setProblem] = useState<string | null>(null);
  if (!openedAsApp() || !startsEmpty(deviceOf(navigator))) return null;
  const paste = async () => {
    const text = await navigator.clipboard.readText().catch(() => "");
    const saved = unpack(text);
    if (!saved) return setProblem("There's no copied progress. In the browser, open Pip, press Get the app and then Copy progress.");
    if (saved[EVENTS_KEY]) saved[EVENTS_KEY] = await archiveIfLong(saved[EVENTS_KEY], archive);
    if (!putBack(saved, localStorage)) return setProblem("There isn't enough room to save it on this device.");
    location.reload(); // everything reads what is saved when it starts
  };
  if (small)
    return (
      <div className="in-paste">
        <Button className="btn-paste" onClick={() => void paste()}>
          Already use Pip? <strong>Paste progress</strong>
        </Button>
        {problem && <p role="alert">{problem}</p>}
      </div>
    );
  return (
    <section className="gu-card in-card">
      <div>
        <h2>Already use Pip in the browser?</h2>
        <p className="gu-fine">Copy the progress there (press Get the app), then paste it here. Otherwise, carry on below.</p>
        {problem && <p role="alert">{problem}</p>}
      </div>
      <Button className="gu-button" onClick={() => void paste()}>
        Paste progress
      </Button>
    </section>
  );
}
