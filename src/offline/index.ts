// Keeping Pip on the device, for when there is no internet, and changing to new versions. The service worker, sw.ts, does the
// downloading.
import { useEffect, useSyncExternalStore } from "react";
import { YEARS, yearRank } from "../core/curriculum/ids";

const CHECK_EVERY = 15 * 60_000;

/** Keep the app and these subjects' lessons, up to and including a year, and bring them up to date. Never fails. */
export async function keepOffline(subjects: string[], upToYear: string): Promise<void> {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const years = YEARS.filter((y) => yearRank(y) <= yearRank(upToYear));
  try {
    const registration = await navigator.serviceWorker.register("sw.js");
    watch(registration);
    const { active } = await navigator.serviceWorker.ready;
    active?.postMessage({ type: "keep-lessons", lessons: subjects.flatMap((s) => years.map((y) => `${s}.${y}`)) });
  } catch (e) {
    console.warn("Pip can't be kept on this device", e); // storage is blocked or full, or the connection went
  }
}

// ---------- new versions ----------
// A page opened online is always the newest. An app left open, as they are on phones and tablets, isn't: so look for a new
// release now and then. Once all of it has been downloaded, the home screen changes to it when nobody is using it, and
// Grown-ups offers a button.

let update: (() => void) | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Changes to the new version (the page reloads), or null when there isn't one. */
export const useUpdate = () => useSyncExternalStore(subscribe, () => update);

const QUIET = 30_000;
const IN_USE = ["pointerdown", "pointermove", "keydown", "wheel", "scroll"] as const;

/**
 * For the home screen, where there is nothing to lose: changes to a new version without asking, as soon as Pip is out of
 * sight, or once nobody has touched him for a while. Not while a window, such as the steps for installing, is open.
 */
export function useSelfUpdate() {
  const change = useUpdate();
  useEffect(() => {
    if (!change) return;
    let timer = 0;
    const tryNow = () => {
      if (document.querySelector('[role="dialog"], [role="alertdialog"]') || !firstInAWhile()) wait();
      else change();
    };
    const wait = () => {
      clearTimeout(timer);
      timer = window.setTimeout(tryNow, QUIET);
    };
    const look = () => (document.visibilityState === "hidden" ? tryNow() : wait());
    look();
    document.addEventListener("visibilitychange", look);
    IN_USE.forEach((e) => window.addEventListener(e, wait, { capture: true, passive: true }));
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", look);
      IN_USE.forEach((e) => window.removeEventListener(e, wait, { capture: true }));
    };
  }, [change]);
}

/**
 * Whether this window hasn't changed version by itself lately. For some minutes after a release, the website's servers can
 * disagree on which one is newest, and Pip would go back and forth.
 */
function firstInAWhile(): boolean {
  const KEY = "pip-changed-version";
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < CHECK_EVERY) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
    return true;
  } catch {
    return false; // storage is blocked
  }
}

let watching = false;
function watch(registration: ServiceWorkerRegistration) {
  if (watching) return;
  watching = true;
  const { serviceWorker } = navigator;
  const thisRelease = document.querySelector<HTMLMetaElement>('meta[name="release"]')?.content;

  const offer = (change: () => void) => {
    update = change;
    listeners.forEach((l) => l());
  };
  const lookAt = async (worker: ServiceWorker | null) => {
    if (!worker) return;
    const isNew = (await releaseOf(worker)) !== thisRelease;
    if (worker !== registration.waiting) {
      if (isNew) offer(() => location.reload()); // changed to from another tab
    } else if (isNew)
      offer(() => {
        serviceWorker.addEventListener("controllerchange", () => location.reload());
        worker.postMessage({ type: "take-over" });
      });
    else worker.postMessage({ type: "take-over" }); // this page came from the network and is already the new version
  };

  void lookAt(registration.waiting);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed") void lookAt(registration.waiting);
    });
  });
  serviceWorker.addEventListener("controllerchange", () => void lookAt(serviceWorker.controller));

  let checked = Date.now();
  const check = () => {
    if (document.visibilityState !== "visible" || Date.now() - checked < CHECK_EVERY) return;
    checked = Date.now();
    registration.update().catch(() => {}); // no internet: next time
  };
  document.addEventListener("visibilitychange", check);
  setInterval(check, CHECK_EVERY);
}

function releaseOf(worker: ServiceWorker): Promise<string> {
  return new Promise((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e: MessageEvent<string>) => done(e.data);
    worker.postMessage({ type: "which-release" }, [port2]);
  });
}
