// The PIN that keeps children out of the grown-ups area. Pure: it is stored by src/ui/pin/lock.ts.
// It stops a child, not a determined adult: everything Pip knows is on the device, for anyone who can open its storage.
import { DAY } from "../util/clock";

export const PIN_LENGTH = 4;
export const TRIES = 5;
export const PAUSE_MS = 5 * 60_000; // after TRIES wrong PINs in a row

/** A forgotten PIN stops working this long after someone says so. Long enough that a child can't just tap past it. */
export const FORGOT_MS = DAY;

export interface PinLock {
  pin: string;
  /** Wrong tries since the last right one or pause. */
  wrong: number;
  pausedAt?: number;
  forgotAt?: number;
}

export const isPin = (s: string) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(s);
export const newLock = (pin: string): PinLock => ({ pin, wrong: 0 });

/** Time until a PIN can be tried again. Never longer than one pause, even if the device's clock was put back. */
export const pauseLeft = (l: PinLock, now: number) =>
  l.pausedAt === undefined ? 0 : Math.max(0, Math.min(PAUSE_MS, l.pausedAt + PAUSE_MS - now));

/** The lock after this try. The right PIN also calls off a reset that a child may have asked for. */
export function tryPin(l: PinLock, typed: string, now: number): { opened: boolean; lock: PinLock } {
  if (pauseLeft(l, now) > 0) return { opened: false, lock: l };
  if (typed === l.pin) return { opened: true, lock: newLock(l.pin) };
  const wrong = l.wrong + 1;
  return { opened: false, lock: { ...l, wrong: wrong % TRIES, pausedAt: wrong === TRIES ? now : undefined } };
}

/** Say the PIN is forgotten. Saying it again doesn't start the wait again. */
export const forgot = (l: PinLock, now: number): PinLock => ({ ...l, forgotAt: l.forgotAt ?? now });

export const resetAt = (l: PinLock) => (l.forgotAt === undefined ? undefined : l.forgotAt + FORGOT_MS);
export const isReset = (l: PinLock, now: number) => l.forgotAt !== undefined && now >= l.forgotAt + FORGOT_MS;
