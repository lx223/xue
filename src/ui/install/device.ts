// Putting Pip on the home screen, dock or desktop: what this browser can do about it.
import { useSyncExternalStore } from "react";

/** Chrome, Edge, Samsung Internet and Opera hand the page this, to show their own "Install app?" question with. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

let question: InstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // otherwise Android shows it by itself, to a child
    question = e as InstallPromptEvent;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    installedNow = true;
    question = null;
    changed();
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Whether the browser can ask to install Pip itself. If not, a grown-up has to use its menus. */
export const useCanAsk = () => useSyncExternalStore(subscribe, () => question !== null);
/** Whether Pip has just been installed from this page. */
export const useInstalledNow = () => useSyncExternalStore(subscribe, () => installedNow);

/** Show the browser's question. It can be shown only once. */
export async function ask(): Promise<void> {
  const q = question;
  question = null;
  await q?.prompt();
  changed();
}

/** Pip was opened from its own icon, not in a browser tab. */
export const openedAsApp = () =>
  ["standalone", "fullscreen", "minimal-ui"].some((mode) => matchMedia(`(display-mode: ${mode})`).matches) ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true; // older iPhones and iPads

export type Device = "iphone" | "ipad" | "mac-safari" | "android" | "other";

export function deviceOf({ userAgent: ua, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">): Device {
  if (/iPhone|iPod/.test(ua)) return "iphone";
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1)) return "ipad"; // an iPad says it is a Mac
  if (/Android/.test(ua)) return "android";
  if (/Macintosh.*Version\/.*Safari/.test(ua)) return "mac-safari";
  return "other";
}

/** On Apple's browsers, the installed app starts with nothing saved: it can't see what Pip kept in the browser. */
export const startsEmpty = (d: Device) => d === "iphone" || d === "ipad" || d === "mac-safari";
