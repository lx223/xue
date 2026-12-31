import { Button } from "@ui-sdk/react/button";
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { configureSharing, reportProblem, reportSetup, watchForCrashes } from "../analytics";
import type { SessionEnd } from "../core/session/session";
import { isStoryId } from "../core/journeys/types";
import { wardrobe } from "../core/pip/wardrobe";
import { Home } from "./Home";
import { Loading } from "./Loading";
import { MuteButton } from "./MuteButton";
import { useNavigation } from "./navigation";
import { pianoOffered } from "./offered";
import { HOME, type Route } from "./route";
import { chooseVoice, sayNameLike } from "./speech";
import { DEFAULT_VOICE } from "./voice/voices";
import { Welcome } from "./Welcome";
import { canDressUp, loadStage } from "./pip-look";
import { isTimeUp } from "./time/learning-time";
import { lessonsKey, loadProfile, loadServices, type Profile, saveProfile, scopeFor, services, subjectsFor } from "./services";

// Downloaded after the home screen is showing, so a phone gets something to look at first.
const importSession = () => import("./SessionScreen");
const importParent = () => import("./pin/GrownUps");
const importChoose = () => import("./choose/ChooseScreen");
const importCanDo = () => import("./outcomes/CanDo");
const importDress = () => import("./dress/DressScreen");
const importTables = () => import("./tables/TablesScreen");
const importPiano = () => import("./piano/PianoScreen");
const SessionScreen = lazy(() => importSession().then((m) => ({ default: m.SessionScreen })));
const GrownUps = lazy(() => importParent().then((m) => ({ default: m.GrownUps })));
const ChooseScreen = lazy(() => importChoose().then((m) => ({ default: m.ChooseScreen })));
const CanDo = lazy(() => importCanDo().then((m) => ({ default: m.CanDo })));
const DressScreen = lazy(() => importDress().then((m) => ({ default: m.DressScreen })));
const TablesScreen = lazy(() => importTables().then((m) => ({ default: m.TablesScreen })));
const PianoScreen = lazy(() => importPiano().then((m) => ({ default: m.PianoScreen })));

const shareAs = (p: Profile | null) => configureSharing(p && { sharing: p.sharing ?? true, year: scopeFor(p).year });

type Screen = Route["at"];
const importScreen: Record<Screen, () => Promise<unknown>> = {
  home: () => Promise.resolve(),
  choose: importChoose,
  session: importSession,
  tables: importTables,
  piano: importPiano,
  dress: importDress,
  "can-do": importCanDo,
  parent: importParent,
};

/** Screens a child can learn from. They aren't opened once today's time is up: Pip says so at home instead. */
const LEARNING: Screen[] = ["choose", "session", "tables", "piano"];

/** Where a child who asks for a screen may go. */
function allowed(profile: Profile | null, to: Route): Route {
  if (!profile) return to; // not set up yet: it opens after that
  if (LEARNING.includes(to.at) && isTimeUp(profile)) return HOME;
  if (to.at === "piano" && !pianoOffered()) return HOME;
  if (to.at === "choose" && !isStoryId(to.place) && !subjectsFor(profile).includes(to.place.split(".")[0])) return HOME;
  if (to.at === "can-do" && !subjectsFor(profile).includes(to.subject)) return HOME;
  return to;
}

const choicesNow = () => wardrobe(services.log.all()).choices;

export function App() {
  return (
    <>
      <MuteButton />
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
  const nav = useNavigation((to) => allowed(profile, to));
  const { route, visit } = nav;
  const screen = route.at;
  const [isNew, setIsNew] = useState(false); // they have just been set up, so Pip says hello

  const choicesBefore = useRef(0); // decorations the child could already choose when the session started

  const [loaded, setLoaded] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [downloaded, setDownloaded] = useState<ReadonlySet<Screen>>(new Set<Screen>(["home"]));
  const lessons = lessonsKey(profile);

  // A new screen starts at its top, however far down the last one was.
  const isSetUp = !!profile;
  useLayoutEffect(() => void window.scrollTo(0, 0), [visit, isSetUp]);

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

  const download = (at: Screen, then?: () => void) =>
    void importScreen[at]().then(() => {
      setDownloaded((have) => new Set(have).add(at));
      then?.();
    }, failed);
  // A refresh, a link or the back button can lead to a screen that isn't downloaded yet.
  useEffect(() => {
    if (!downloaded.has(screen)) download(screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each screen
  }, [screen]);
  /** Go to a screen once it has downloaded, so that the child isn't shown a wait in between. */
  const open = (to: Route) => download(to.at, () => nav.go(to));

  useEffect(() => {
    if (screen !== "session") return;
    choicesBefore.current = choicesNow();
    importDress().catch(() => {}); // ready for the end of the session; if it fails, endSession copes
  }, [screen]);
  const endSession = (end?: SessionEnd) => {
    if (end?.practiseNext) return nav.swap({ at: "session", activity: { kind: "practice", unit: end.practiseNext } });
    if (!end || !canDressUp() || choicesNow() <= choicesBefore.current) return nav.leave();
    // Straight to the new decoration, without a glimpse of the screen in between.
    importDress().then(dressEarned, nav.leave);
  };
  const dressEarned = () => {
    setDownloaded((have) => new Set(have).add("dress"));
    nav.swap({ at: "dress" }, true);
  };

  const updateProfile = (p: Profile) => {
    saveProfile(p);
    shareAs(p);
    setProfile(p);
  };

  if (!profile)
    return (
      <Welcome
        onDone={(p) => {
          updateProfile(p);
          setIsNew(true);
          reportSetup({ year: scopeFor(p).year, reward: p.reward });
        }}
      />
    );
  if (loadFailed) return <LoadFailed />;
  if (screen === "home")
    return (
      <Home
        profile={profile}
        ready={loaded === lessons}
        hello={isNew}
        onPlace={(place) => {
          setIsNew(false);
          open({ at: "choose", place });
        }}
        onPiano={() => open({ at: "piano", place: { kind: "home" } })}
        onDress={() => open({ at: "dress" })}
        onGrownUps={() => open({ at: "parent", tab: "progress" })}
      />
    );
  if (screen !== "session" && !downloaded.has(screen)) return <Loading />; // a session waits for the lessons, below
  if (screen === "choose")
    return (
      <ChooseScreen
        profile={profile}
        ready={loaded === lessons}
        place={route.place}
        onPlace={(place) => nav.go({ at: "choose", place })}
        onStart={(activity) => nav.go({ at: "session", activity })}
        onTables={() => open({ at: "tables" })}
        onCanDo={(subject) => open({ at: "can-do", subject })}
        onExit={nav.leave}
      />
    );
  // The piano, times tables and dressing up need no lessons.
  if (screen === "piano")
    return (
      <PianoScreen
        profile={profile}
        place={route.place}
        onPlace={(place) => nav.go({ at: "piano", place })}
        onNext={(place) => nav.swap({ at: "piano", place })}
        onTimeUp={nav.goHome}
        onExit={nav.leave}
      />
    );
  if (screen === "tables")
    return (
      <TablesScreen
        key={visit} // another round of the same table is a new one
        profile={profile}
        round={route.round}
        onRound={(round) => nav.go({ at: "tables", round })}
        onAgain={(round) => nav.swap({ at: "tables", round })}
        onDress={() => void importDress().then(dressEarned, failed)}
        onExit={nav.leave}
      />
    );
  if (screen === "dress") return <DressScreen earned={!!nav.earned} onExit={nav.leave} />;
  // Grown-ups stays as it is while a change to the year or subjects loads other lessons. Going back to the start of it would ask for the PIN again.
  if (!loaded || (loaded !== lessons && screen !== "parent")) return <Loading />;

  if (screen === "can-do")
    return <CanDo key={route.subject} profile={profile} subject={route.subject} onLesson={(unit) => nav.go({ at: "session", activity: { kind: "lesson", unit } })} onExit={nav.leave} />;

  if (screen === "session")
    return (
      <SessionScreen
        key={visit} // practising straight after a topic check is a new session
        profile={profile}
        activity={route.activity}
        onPicked={(activity) => nav.rename({ at: "session", activity })}
        onExit={endSession}
      />
    );

  return <GrownUps profile={profile} onProfile={updateProfile} tab={route.tab} onTab={(tab) => nav.rename({ at: "parent", tab })} onClose={nav.leave} />;
}

/** Lessons didn't download (offline, or the site was updated while open). Browsers remember a failed import, so reload the page. `what`: what Pip couldn't do. */
export function LoadFailed({ what = "get your lessons" }: { what?: string }) {
  return (
    <div className="home" role="alert">
      <p className="prompt">Oops! Pip couldn't {what}.</p>
      <Button className="btn btn-go" onClick={() => location.reload()}>
        Try again
      </Button>
    </div>
  );
}
