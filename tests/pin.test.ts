import { expect, it } from "vitest";
import { FORGOT_MS, forgot, isPin, isReset, newLock, PAUSE_MS, pauseLeft, type PinLock, TRIES, tryPin } from "../src/core/pin/pin";

const wrongTries = (l: PinLock, n: number, now: number) => Array.from({ length: n }).reduce<PinLock>((lock) => tryPin(lock, "0000", now).lock, l);

it("takes four numbers", () => {
  expect(["1234", "0000", "123", "12345", "12a4", ""].map(isPin)).toEqual([true, true, false, false, false, false]);
});

it("pauses after a run of wrong PINs, and then even the right one waits", () => {
  const nearly = wrongTries(newLock("4826"), TRIES - 1, 0);
  expect(pauseLeft(nearly, 0)).toBe(0);
  expect(tryPin(nearly, "4826", 0)).toEqual({ opened: true, lock: newLock("4826") });

  const paused = wrongTries(nearly, 1, 0);
  expect(pauseLeft(paused, 0)).toBe(PAUSE_MS);
  expect(tryPin(paused, "4826", PAUSE_MS - 1).opened).toBe(false);
  expect(tryPin(paused, "4826", PAUSE_MS).opened).toBe(true);
  expect(pauseLeft(wrongTries(paused, 1, PAUSE_MS), PAUSE_MS)).toBe(0); // a fresh set of tries
});

it("never pauses for longer when the device's clock is put back", () => {
  expect(pauseLeft(wrongTries(newLock("4826"), TRIES, 1e9), 0)).toBe(PAUSE_MS);
});

it("stops asking for a forgotten PIN a day after it was reported, however often that is said", () => {
  const lock = forgot(forgot(newLock("4826"), 0), FORGOT_MS / 2);
  expect(isReset(newLock("4826"), 1e12)).toBe(false);
  expect(isReset(lock, FORGOT_MS - 1)).toBe(false);
  expect(isReset(lock, FORGOT_MS)).toBe(true);
  expect(isReset(tryPin(lock, "0000", 1).lock, FORGOT_MS)).toBe(true); // a wrong try doesn't call it off
  expect(tryPin(lock, "4826", 1).lock.forgotAt).toBeUndefined(); // the right PIN does
});
