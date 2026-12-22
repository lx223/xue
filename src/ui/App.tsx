import { Button } from "@ui-sdk/react/button";
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";
import { lazy, Suspense, useEffect, useState } from "react";
import type { SessionSummary } from "../core/session/session";
import { Buddy } from "./Buddy";
import { Home } from "./Home";
import { Setup } from "./Setup";
import { loadProfile, loadServices, type Profile, saveProfile, services, subjectsFor } from "./services";

// Downloaded after the home screen is showing, so a phone gets something to look at first.
const importSession = () => import("./SessionScreen");
const importParent = () => import("./ParentPage");
const SessionScreen = lazy(() => importSession().then((m) => ({ default: m.SessionScreen })));
const ParentPage = lazy(() => importParent().then((m) => ({ default: m.ParentPage })));

type Screen = "home" | "session" | "parent";

export function App() {
  return (
    <>
      <Suspense fallback={<Loading />}>
        <Screens />
      </Suspense>
      <ToastRegion className="gu-toasts">
        {() => (
          <Toast className="gu-toast">
            <ToastTitle />
            <ToastDescription />
            <ToastClose aria-label="Dismiss">✕</ToastClose>
          </Toast>
        )}
      </ToastRegion>
    </>
  );
}

function Screens() {
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [screen, setScreen] = useState<Screen>("home");

  const [loaded, setLoaded] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const subjects = subjectsFor(profile).join(",");

  // Curriculum + packs load lazily per subject, behind the setup and home screens; reload when the Grown-ups subject toggle changes.
  const failed = (e: unknown) => {
    console.error("Could not load lessons", e);
    setLoadFailed(true);
  };
  useEffect(() => {
    let live = true;
    setLoadFailed(false);
    Promise.all([loadServices(profile), importSession()]).then(
      () => live && setLoaded(subjects),
      (e: unknown) => live && failed(e),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjects]);

  const updateProfile = (p: Profile) => {
    saveProfile(p);
    setProfile(p);
  };

  if (!profile) return <Setup onDone={updateProfile} />;
  if (loadFailed) return <LoadFailed />;
  if (screen === "home")
    return (
      <Home
        name={profile.name}
        onStart={() => setScreen("session")}
        onGrownUps={() => void importParent().then(() => setScreen("parent"), failed)}
      />
    );
  if (loaded !== subjects) return <Loading />;

  if (screen === "session")
    return (
      <SessionScreen
        profile={profile}
        onExit={(summary?: SessionSummary) => {
          if (!summary) services.log.append({ type: "session_ended" }, services.clock.now()); // stopped early
          setScreen("home");
        }}
      />
    );

  return <ParentPage profile={profile} onProfile={updateProfile} onClose={() => setScreen("home")} />;
}

/** Shown when a child taps Start before the lessons have finished downloading. */
function Loading() {
  return (
    <div className="home loading" role="status">
      <Buddy mood="thinking" size={180} />
      <p className="prompt">Getting your lessons ready…</p>
    </div>
  );
}

/** Lessons didn't download (offline, or the site was updated while open). Browsers remember a failed import, so reload the page. */
function LoadFailed() {
  return (
    <div className="home" role="alert">
      <p className="prompt">Oops! Pip couldn't get your lessons.</p>
      <Button className="btn btn-go" onClick={() => location.reload()}>
        Try again
      </Button>
    </div>
  );
}
