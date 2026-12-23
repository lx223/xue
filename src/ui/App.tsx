import { Button } from "@ui-sdk/react/button";
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";
import { lazy, Suspense, useEffect, useState } from "react";
import { configureSharing, reportGrownUps, reportProblem, reportSetup, watchForCrashes } from "../analytics";
import type { SessionEnd } from "../core/session/session";
import { Buddy } from "./Buddy";
import { Home } from "./Home";
import { Setup } from "./Setup";
import type { Activity } from "./session-deps";
import { lessonsKey, loadProfile, loadServices, type Profile, saveProfile, scopeFor, services } from "./services";

// Downloaded after the home screen is showing, so a phone gets something to look at first.
const importSession = () => import("./SessionScreen");
const importParent = () => import("./ParentPage");
const importChoose = () => import("./choose/ChooseScreen");
const importTables = () => import("./tables/TablesScreen");
const importPiano = () => import("./piano/PianoScreen");
const SessionScreen = lazy(() => importSession().then((m) => ({ default: m.SessionScreen })));
const ParentPage = lazy(() => importParent().then((m) => ({ default: m.ParentPage })));
const ChooseScreen = lazy(() => importChoose().then((m) => ({ default: m.ChooseScreen })));
const TablesScreen = lazy(() => importTables().then((m) => ({ default: m.TablesScreen })));
const PianoScreen = lazy(() => importPiano().then((m) => ({ default: m.PianoScreen })));

const shareAs = (p: Profile | null) => configureSharing(p && { sharing: p.sharing, year: scopeFor(p).year });

type Screen = "home" | "choose" | "session" | "tables" | "piano" | "parent";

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
  const [profile, setProfile] = useState<Profile | null>(() => {
    const p = loadProfile();
    shareAs(p);
    return p;
  });
  useEffect(watchForCrashes, []);
  const [screen, setScreen] = useState<Screen>("home");

  const [place, setPlace] = useState<string | null>(null); // open in the chooser: a subject ("EN") or a topic ("EN.WR")
  const [activity, setActivity] = useState<Activity | undefined>(); // chosen there; none = Pip picks

  const [loaded, setLoaded] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const lessons = lessonsKey(profile);

  // Curriculum + packs load behind the setup and home screens; load again when the child's year or subjects change.
  // Reloading or closing the page also fails its downloads, and Safari says so just before the page goes. Nothing is wrong
  // then, so wait a moment: if the page is going, this never runs.
  const failed = (e: unknown) =>
    void setTimeout(() => {
      console.error("Could not load lessons", e);
      setLoadFailed(true);
      reportProblem("lessons_not_loaded");
    }, 500);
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
    shareAs(p);
    setProfile(p);
  };

  if (!profile)
    return (
      <Setup
        onDone={(p) => {
          updateProfile(p);
          reportSetup({ year: scopeFor(p).year, reward: p.reward });
        }}
      />
    );
  if (loadFailed) return <LoadFailed />;
  if (screen === "home")
    return (
      <Home
        name={profile.name}
        onStart={() => {
          setActivity(undefined);
          setScreen("session");
        }}
        onChoose={() => {
          setPlace(null);
          void importChoose().then(() => setScreen("choose"), failed);
        }}
        onGrownUps={() => void importParent().then(() => {
          setScreen("parent");
          reportGrownUps();
        }, failed)}
      />
    );
  if (screen === "choose")
    return (
      <ChooseScreen
        profile={profile}
        ready={loaded === lessons}
        place={place}
        onPlace={setPlace}
        onStart={(a) => {
          setActivity(a);
          setScreen("session");
        }}
        onTables={() => void importTables().then(() => setScreen("tables"), failed)}
        onPiano={() => void importPiano().then(() => setScreen("piano"), failed)}
        onExit={() => setScreen("home")}
      />
    );
  if (screen === "tables") return <TablesScreen profile={profile} onExit={() => setScreen("choose")} />; // needs no lessons
  if (screen === "piano") return <PianoScreen profile={profile} onExit={() => setScreen("choose")} />;
  if (loaded !== lessons) return <Loading />;

  if (screen === "session")
    return (
      <SessionScreen
        key={activity?.kind} // practising straight after a topic check is a new session
        profile={profile}
        activity={activity}
        onExit={(end?: SessionEnd) => {
          if (!end) services.log.append({ type: "session_ended", stopped: true }, services.clock.now());
          if (end?.practiseNext) setActivity({ kind: "practice", unit: end.practiseNext });
          else setScreen(activity ? "choose" : "home");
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
