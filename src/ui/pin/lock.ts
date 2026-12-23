// Where the grown-ups' PIN is kept: on this device only, apart from the profile.
import { newLock, type PinLock } from "../../core/pin/pin";

const KEY = "tutor.pin.v1";

export function loadLock(): PinLock | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PinLock) : null;
  } catch {
    return null;
  }
}

export function saveLock(l: PinLock | null) {
  try {
    if (l) localStorage.setItem(KEY, JSON.stringify(l));
    else localStorage.removeItem(KEY);
  } catch {
    // storage full or blocked: no PIN, and the press and hold still stands
  }
}

export const setPin = (pin: string) => saveLock(newLock(pin));
