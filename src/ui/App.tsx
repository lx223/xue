import { Button } from "@ui-sdk/react/button";
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { UnitId } from "../core/curriculum/types";
import type { SessionSummary } from "../core/session/session";
import { wardrobe } from "../core/pip/wardrobe";
import { Buddy } from "./Buddy";
import { Home } from "./Home";
import { Setup } from "./Setup";
import { canDressUp, loadStage } from "./pip-look";
import { loadProfile, loadServices, type Profile, saveProfile, services, subjectsFor } from "./services";

// Downloaded after the home screen is showing, so a phone gets something to look at first.
const importSession = () => import("./SessionScreen");
const importParent = () => import("./ParentPage");
const importChoose = () => import("./choose/ChooseScreen");
const importDress = () => import("./dress/DressScreen");
const importTables = () => import("./tables/TablesScreen");
const SessionScreen = lazy(() => importSession().then((m) => ({ default: m.SessionScreen })));
const ParentPage = lazy(() => importParent().then((m) => ({ default: m.ParentPage })));
const ChooseScreen = lazy(() => importChoose().then((m) => ({ default: m.ChooseScreen })));
const DressScreen = lazy(() => importDress().then((m) => ({ default: m.DressScreen })));
const TablesScreen = lazy(() => importTables().then((m) => ({ default: m.TablesScreen })));

type Screen = "home" | "choose" | "session" | "tables" | "dress" | "parent";

const choicesNow = () => wardrobe(services.log.all()).choices;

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

  const [topic, setTopic] = useState<string | null>(null); // open in the chooser
  const [chosen, setChosen] = useState<UnitId | undefined>(); // the lesson picked there; none = Pip picks

  const [dressing, setDressing] = useState<{ earned: boolean; back: Screen }>({ earned: false, back: "home" });
  const choicesBefore = useRef(0); // decorations the child could already choose when the session started

  const [loaded, setLoaded] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const subjects = subjectsFor(profile).join(",");

  useEffect(() => void loadStage(), []); // Pip is flat until this is ready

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

  const startSession = (unit?: UnitId) => {
    choicesBefore.current = choicesNow();
    setChosen(unit);
    setScreen("session");
  };
  const dressUp = (earned: boolean, back: Screen) => {
    setDressing({ earned, back });
    void importDress().then(() => setScreen("dress"), failed);
  };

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
        onStart={() => startSession()}
        onDress={() => dressUp(false, "home")}
        onChoose={() => {
          setTopic(null);
          void importChoose().then(() => setScreen("choose"), failed);
        }}
        onGrownUps={() => void importParent().then(() => setScreen("parent"), failed)}
      />
    );
  if (screen === "choose")
    return (
      <ChooseScreen
        profile={profile}
        ready={loaded === subjects}
        topic={topic}
        onTopic={setTopic}
        onLesson={startSession}
        onTables={() => void importTables().then(() => setScreen("tables"), failed)}
        onExit={() => setScreen("home")}
      />
    );
  if (screen === "tables") return <TablesScreen profile={profile} onDress={() => dressUp(true, "tables")} onExit={() => setScreen("choose")} />; // needs no lessons
  if (screen === "dress") return <DressScreen earned={dressing.earned} onExit={() => setScreen(dressing.back)} />;
  if (loaded !== subjects) return <Loading />;

  if (screen === "session")
    return (
      <SessionScreen
        profile={profile}
        chosen={chosen}
        onExit={(summary?: SessionSummary) => {
          if (!summary) services.log.append({ type: "session_ended" }, services.clock.now()); // stopped early
          const back = chosen ? "choose" : "home";
          setScreen(back);
          if (summary && canDressUp() && choicesNow() > choicesBefore.current) dressUp(true, back);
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
