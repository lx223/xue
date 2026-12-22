import { Button } from "@ui-sdk/react/button";
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";
import { lazy, Suspense, useEffect, useState } from "react";
import type { UnitId } from "../core/curriculum/types";
import type { SessionSummary } from "../core/session/session";
import { Buddy } from "./Buddy";
import { Home } from "./Home";
import { Setup } from "./Setup";
import { lessonsKey, loadProfile, loadServices, type Profile, saveProfile, services } from "./services";

// Downloaded after the home screen is showing, so a phone gets something to look at first.
const importSession = () => import("./SessionScreen");
const importParent = () => import("./ParentPage");
const importChoose = () => import("./choose/ChooseScreen");
const importTables = () => import("./tables/TablesScreen");
const SessionScreen = lazy(() => importSession().then((m) => ({ default: m.SessionScreen })));
const ParentPage = lazy(() => importParent().then((m) => ({ default: m.ParentPage })));
const ChooseScreen = lazy(() => importChoose().then((m) => ({ default: m.ChooseScreen })));
const TablesScreen = lazy(() => importTables().then((m) => ({ default: m.TablesScreen })));

type Screen = "home" | "choose" | "session" | "tables" | "parent";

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

  const [place, setPlace] = useState<string | null>(null); // open in the chooser: a subject ("EN") or a topic ("EN.WR")
  const [chosen, setChosen] = useState<UnitId | undefined>(); // the lesson picked there; none = Pip picks

  const [loaded, setLoaded] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const lessons = lessonsKey(profile);

  // Curriculum + packs load behind the setup and home screens; load again when the child's year or subjects change.
  const failed = (e: unknown) => {
    console.error("Could not load lessons", e);
    setLoadFailed(true);
  };
  useEffect(() => {
    let live = true;
    setLoadFailed(false);
    Promise.all([loadServices(profile), importSession()]).then(
      () => live && setLoaded(lessons),
      (e: unknown) => live && failed(e),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons]);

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
        onStart={() => {
          setChosen(undefined);
          setScreen("session");
        }}
        onChoose={() => {
          setPlace(null);
          void importChoose().then(() => setScreen("choose"), failed);
        }}
        onGrownUps={() => void importParent().then(() => setScreen("parent"), failed)}
      />
    );
  if (screen === "choose")
    return (
      <ChooseScreen
        profile={profile}
        ready={loaded === lessons}
        place={place}
        onPlace={setPlace}
        onLesson={(unit) => {
          setChosen(unit);
          setScreen("session");
        }}
        onTables={() => void importTables().then(() => setScreen("tables"), failed)}
        onExit={() => setScreen("home")}
      />
    );
  if (screen === "tables") return <TablesScreen profile={profile} onExit={() => setScreen("choose")} />; // needs no lessons
  if (loaded !== lessons) return <Loading />;

  if (screen === "session")
    return (
      <SessionScreen
        profile={profile}
        chosen={chosen}
        onExit={(summary?: SessionSummary) => {
          if (!summary) services.log.append({ type: "session_ended" }, services.clock.now()); // stopped early
          setScreen(chosen ? "choose" : "home");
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
