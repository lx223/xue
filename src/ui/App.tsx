import { Button } from "@ui-sdk/react/button";
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";
import { useEffect, useState } from "react";
import type { SessionSummary } from "../core/session/session";
import { Home } from "./Home";
import { ParentPage } from "./ParentPage";
import { SessionScreen } from "./SessionScreen";
import { Setup } from "./Setup";
import { TablesScreen } from "./tables/TablesScreen";
import { loadProfile, loadServices, type Profile, saveProfile, services, subjectsFor } from "./services";

type Screen = "home" | "session" | "tables" | "parent";

export function App() {
  return (
    <>
      <Screens />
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

  // Curriculum + packs load lazily per subject; reload when the Grown-ups subject toggle changes.
  useEffect(() => {
    let live = true;
    setLoadFailed(false);
    loadServices(profile).then(
      () => live && setLoaded(subjects),
      (e: unknown) => {
        console.error("Could not load lessons", e);
        if (live) setLoadFailed(true);
      },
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
  if (loaded !== subjects) return <div className="screen-center loading">Loading…</div>;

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

  if (screen === "tables") return <TablesScreen profile={profile} onExit={() => setScreen("home")} />;

  if (screen === "parent") return <ParentPage profile={profile} onProfile={updateProfile} onClose={() => setScreen("home")} />;

  return (
    <Home
      name={profile.name}
      onStart={() => setScreen("session")}
      onTables={() => setScreen("tables")}
      onGrownUps={() => setScreen("parent")}
    />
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
