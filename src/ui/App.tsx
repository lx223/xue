import { Button } from "@ui-sdk/react/button";
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { configureSharing, reportGrownUps, reportProblem, reportSetup, watchForCrashes } from "../analytics";
import type { SessionEnd } from "../core/session/session";
import { wardrobe } from "../core/pip/wardrobe";
import { Buddy } from "./Buddy";
import { Home } from "./Home";
import { Setup } from "./Setup";
import { chooseVoice, sayNameLike } from "./speech";
import { DEFAULT_VOICE } from "./voice/voices";
import { Welcome } from "./Welcome";
import { canDressUp, loadStage } from "./pip-look";
import type { Activity } from "./session-deps";
import { isTimeUp } from "./time/learning-time";
import { lessonsKey, loadProfile, loadServices, type Profile, saveProfile, scopeFor, services } from "./services";

// Downloaded after the home screen is showing, so a phone gets something to look at first.
const importSession = () => import("./SessionScreen");
const importParent = () => import("./ParentPage");
const importChoose = () => import("./choose/ChooseScreen");
const importDress = () => import("./dress/DressScreen");
const importTables = () => import("./tables/TablesScreen");
const importPiano = () => import("./piano/PianoScreen");
const SessionScreen = lazy(() => importSession().then((m) => ({ default: m.SessionScreen })));
const ParentPage = lazy(() => importParent().then((m) => ({ default: m.ParentPage })));
const ChooseScreen = lazy(() => importChoose().then((m) => ({ default: m.ChooseScreen })));
const DressScreen = lazy(() => importDress().then((m) => ({ default: m.DressScreen })));
const TablesScreen = lazy(() => importTables().then((m) => ({ default: m.TablesScreen })));
const PianoScreen = lazy(() => importPiano().then((m) => ({ default: m.PianoScreen })));

const shareAs = (p: Profile | null) => configureSharing(p && { sharing: p.sharing, year: scopeFor(p).year });

type Screen = "home" | "choose" | "session" | "tables" | "piano" | "dress" | "parent";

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
  const [profile, setProfile] = useState<Profile | null>(() => {
    const p = loadProfile();
    shareAs(p);
    return p;
  });
  useEffect(watchForCrashes, []);
  const [screen, setScreen] = useState<Screen>("home");
  const [welcomed, setWelcomed] = useState(false); // a new child has chosen their Pip

  const [place, setPlace] = useState<string | null>(null); // open in the chooser: a subject ("EN") or a topic ("EN.WR")
  const [activity, setActivity] = useState<Activity | undefined>(); // chosen there; none = Pip picks

  const [dressing, setDressing] = useState<{ earned: boolean; back: Screen }>({ earned: false, back: "home" });
  const choicesBefore = useRef(0); // decorations the child could already choose when the session started

  const [loaded, setLoaded] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const lessons = lessonsKey(profile);

  useEffect(() => void loadStage(), []); // Pip is flat until this is ready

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

  // Pip's voice is a big download, so it waits until the lessons are in.
  const voice = profile && loaded ? (profile.voice ?? DEFAULT_VOICE) : null;
  const pace = profile?.pace;
  useEffect(() => {
    if (voice) chooseVoice(voice, pace);
  }, [voice, pace]);
  const name = profile?.name;
  const nameSound = profile?.nameSound;
  useLayoutEffect(() => {
    if (name) sayNameLike(name, nameSound); // before any screen says the name
  }, [name, nameSound]);

  /** Open a screen the child can learn from, unless today's time is up: then go home, where Pip says so. */
  const open = (to: Screen) => setScreen(profile && isTimeUp(profile) ? "home" : to);
  const startSession = (chosen?: Activity) => {
    choicesBefore.current = choicesNow();
    importDress().catch(() => {}); // ready for the end of the session; if it fails, endSession copes
    setActivity(chosen);
    open("session");
  };
  const endSession = (end?: SessionEnd) => {
    if (!end) services.log.append({ type: "session_ended", stopped: true }, services.clock.now());
    if (end?.practiseNext) {
      setActivity({ kind: "practice", unit: end.practiseNext });
      return open("session");
    }
    const back = activity ? "choose" : "home";
    if (!end || !canDressUp() || choicesNow() <= choicesBefore.current) return open(back);
    // Straight to the new decoration, without a glimpse of the screen in between.
    setDressing({ earned: true, back });
    importDress().then(() => setScreen("dress"), () => open(back));
  };
  const dressUp = (earned: boolean, back: Screen) => {
    setDressing({ earned, back });
    void importDress().then(() => setScreen("dress"), failed);
  };

  const updateProfile = (p: Profile) => {
    saveProfile(p);
    shareAs(p);
    setProfile(p);
  };

  if (!profile && !welcomed) return <Welcome onDone={() => setWelcomed(true)} />;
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
        profile={profile}
        onStart={() => startSession()}
        onDress={() => dressUp(false, "home")}
        onChoose={() => {
          setPlace(null);
          void importChoose().then(() => open("choose"), failed);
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
        onStart={startSession}
        onTables={() => void importTables().then(() => open("tables"), failed)}
        onPiano={() => void importPiano().then(() => open("piano"), failed)}
        onExit={() => setScreen("home")}
      />
    );
  if (screen === "piano") return <PianoScreen profile={profile} onTimeUp={() => setScreen("home")} onExit={() => setScreen("choose")} />;
  if (screen === "tables") return <TablesScreen profile={profile} onDress={() => dressUp(true, "tables")} onTimeUp={() => setScreen("home")} onExit={() => setScreen("choose")} />; // needs no lessons
  if (screen === "dress") return <DressScreen earned={dressing.earned} onExit={() => open(dressing.back)} />;
  if (loaded !== lessons) return <Loading />;

  if (screen === "session")
    return (
      <SessionScreen
        key={activity?.kind} // practising straight after a topic check is a new session
        profile={profile}
        activity={activity}
        onExit={endSession}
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
