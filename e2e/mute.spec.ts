// The sound button: one tap for quiet, one tap to bring Pip's voice back. These tests don't use ?mute=1, which is muted from the start.
import type { Page } from "@playwright/test";
import { expect, openAs, openGrownUps, SAM, startSession, test } from "./pip";

type Listening = Window & { __said: string[] };
const said = (page: Page) => page.evaluate(() => (window as unknown as Listening).__said);

/** Stands in for the device's voice, which test machines don't have, and keeps what it was asked to say. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const lines: string[] = [];
    const voice = { name: "Test", lang: "en-GB", localService: true, default: true, voiceURI: "test" };
    const fake = {
      getVoices: () => [voice],
      cancel: () => {},
      speak: (u: { text: string; onend?: () => void }) => {
        lines.push(u.text);
        setTimeout(() => u.onend?.(), 50);
      },
    };
    class Utterance {
      constructor(public text: string) {}
    }
    Object.defineProperty(window, "speechSynthesis", { value: fake });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: Utterance });
    Object.assign(window, { __said: lines });
  });
}

test("a child turns the sound off, and on again", async ({ page }) => {
  await listen(page);
  await openAs(page, { ...SAM, voice: "device" });
  await page.goto("./?seed=1");
  await page.getByRole("button", { name: "turn sound off" }).click();
  await page.reload(); // it is remembered
  await expect(page.getByRole("button", { name: "turn sound on" })).toBeVisible();
  await startSession(page);
  await expect(page.locator(".session .bubble")).toBeVisible();
  await page.getByRole("button", { name: "say it again" }).click();
  expect(await said(page)).toEqual([]);

  await page.getByRole("button", { name: "turn sound on" }).click();
  await page.getByRole("button", { name: "say it again" }).click();
  await expect.poll(() => said(page)).toHaveLength(1);
});

test("the sound button isn't on the grown-ups' pages", async ({ page }) => {
  await openAs(page, SAM);
  await expect(page.locator(".btn-mute")).toBeVisible();
  await openGrownUps(page);
  await expect(page.locator(".btn-mute")).toBeHidden();
});
