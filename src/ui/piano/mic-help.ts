// Why Pip can't use the microphone, and what a grown-up can do about it in this browser.
import type { Device } from "../install/device";

/** "dismissed": the browser can ask again. "blocked": it won't, until someone changes its settings. "system": the computer's own settings block the browser. */
export type MicProblem = "dismissed" | "blocked" | "system" | "missing" | "busy";

/** `permission`: what the browser says about this website now, if it says. */
export function micProblem(e: unknown, permission?: PermissionState): MicProblem {
  const { name, message } = e instanceof Error || e instanceof DOMException ? e : { name: "", message: "" };
  if (name === "NotFoundError") return "missing";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  if (/by system/i.test(message)) return "system"; // only Chrome and Edge tell the two apart
  return permission === "prompt" ? "dismissed" : "blocked";
}

export interface MicHelp {
  steps: string[];
  /** The computer's own switch, which can be off even when the website is allowed. */
  system?: string;
  /** The browser maker's own instructions. */
  link?: string;
}

/** `asApp`: Pip was opened from its own icon, so there is no address bar. */
export function micHelp(device: Device, userAgent: string, asApp: boolean): MicHelp {
  const chrome = "https://support.google.com/chrome/answer/2693767";
  if (device === "iphone" || device === "ipad") {
    if (asApp) return { steps: ["Close Pip, then open it again.", "Start a song, and press Allow when you're asked."] };
    if (/CriOS|EdgiOS|FxiOS/.test(userAgent)) return { steps: ["Open the Settings app, then Apps.", "Choose this browser and switch on Microphone."] };
    return { steps: ["Tap the small button at the left of the web address.", "Find Website Settings (it may be under •••).", "Set Microphone to Allow."] };
  }
  if (device === "android")
    return {
      steps: asApp
        ? ["Hold down Pip's icon, then tap App info or Site settings.", "Open Permissions and allow the microphone."]
        : ["Tap the icon at the left of the web address.", "Tap Permissions and switch on Microphone."],
      system: "Still not working? In the device's Settings, allow this browser to use the microphone.",
      link: chrome,
    };
  const system = /Macintosh/.test(userAgent)
    ? "On a Mac, open the Apple menu, then System Settings, Privacy & Security, Microphone. Switch on this browser, then close it and open it again."
    : /Windows/.test(userAgent)
      ? "In Windows, open Settings, Privacy & security, Microphone. Let desktop apps use the microphone."
      : undefined;
  if (device === "mac-safari") {
    if (asApp) return { steps: ["Close Pip, then open it again.", "Start a song, and press Allow when you're asked."], system };
    return {
      steps: ["In the menu bar, choose Safari, then Settings.", "Click Websites, then Microphone.", "Next to this website, choose Allow."],
      system,
      link: "https://support.apple.com/en-gb/guide/safari/ibrwe2159f50/mac",
    };
  }
  if (/Firefox/.test(userAgent))
    return {
      steps: ["Click the microphone icon at the left of the web address.", "Click the ✕ next to Blocked."],
      system,
      link: "https://support.mozilla.org/kb/how-manage-your-camera-and-microphone-permissions",
    };
  return {
    steps: asApp
      ? ["Open the ⋮ menu at the top of this window, then App info.", "Find Microphone (it may be under Settings) and allow it."]
      : ["Click the icon at the left of the web address.", "Find Microphone (it may be under Site settings) and allow it."],
    system,
    link: chrome,
  };
}
