// The switch between the app and PostHog. Nothing is sent, and PostHog isn't even downloaded, unless this build has a
// key and a grown-up has been told about sharing and left it on.
import type { TutorEvent } from "../core/events/types";
import { OffsetClock } from "../core/util/clock";
import type { Details, Send } from "./events";
import { createTracker } from "./tracker";

const KEY: string | undefined = import.meta.env.VITE_POSTHOG_KEY;
const HOST: string | undefined = import.meta.env.VITE_POSTHOG_HOST;

/** Whether this build can share at all. When it can't, the app doesn't mention sharing. */
export const CAN_SHARE = !!KEY && !!HOST && !import.meta.env.DEV;

let sharing = false;
let year = "";

/** Call when the profile loads or changes. `sharing` is undefined until a grown-up has been told. */
export function configureSharing(p: { sharing?: boolean; year: string } | null) {
  sharing = p?.sharing === true;
  year = p?.year ?? "";
}

const testClock = new OffsetClock();
let posthog: Promise<{ capture: (name: string, details: object) => void }> | undefined;

const send: Send = (name, details) => {
  if (!CAN_SHARE || !sharing || testClock.offset) return; // a moved clock means a grown-up is testing
  posthog ??= import("./posthog").then((m) => m.start(KEY!, HOST!));
  posthog.then(
    (p) => sharing && p.capture(name, details),
    () => (posthog = undefined), // didn't download: lessons matter more, so try again with the next event
  );
};

const tracker = createTracker(send, () => year);
export const onLogEvent = (e: TutorEvent, before: TutorEvent[]) => tracker.onEvent(e, before);

export const reportSetup = (p: { year: string; reward?: unknown }) => send("setup_finished", { year: p.year, reward_set: !!p.reward });
export const reportGrownUps = () => send("grown_ups_opened", {});

const reported = new Set<string>();
/** Once per kind until the page is reloaded: one broken thing shouldn't count a hundred times. */
export function reportProblem(kind: Details<"app_problem">["kind"]) {
  if (reported.has(kind)) return;
  reported.add(kind);
  send("app_problem", { kind, lesson: tracker.lesson(), app_version: __APP_VERSION__ });
}

/** Counts crashes without their message, which could hold anything. */
export function watchForCrashes() {
  const crashed = () => reportProblem("crash");
  const onError = (e: ErrorEvent) => {
    if (!e.message.startsWith("ResizeObserver loop")) crashed(); // browsers report this harmless one as an error
  };
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", crashed);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", crashed);
  };
}
