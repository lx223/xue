// TEMPORARY: finds out why a screen sometimes never opens in Firefox. Removed before merging.
import { chooseYourPip, expect, openAs, openPip, play, SAM, test } from "./pip";

test.beforeEach(({ browserName }) => test.skip(browserName !== "firefox"));

for (let i = 0; i < 120; i++)
  test(`diag choose ${i}`, async ({ page }) => {
    await openAs(page, SAM);
    await page.getByRole("button", { name: "Choose what to learn" }).click();
    await expect(page.getByRole("button", { name: /^Maths/ })).toBeVisible();
  });

for (let i = 0; i < 40; i++)
  test(`diag welcome ${i}`, async ({ page }) => {
    await openPip(page);
    await chooseYourPip(page);
    await expect(page.getByRole("heading", { name: "Set up Pip" })).toBeVisible();
  });

for (let i = 0; i < 14; i++)
  test(`diag english ${i}`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __clicks: string[] };
      w.__clicks = [];
      for (const type of ["mousedown", "mouseup", "click"]) addEventListener(type, (e) => w.__clicks.push(`${Math.round(performance.now())} ${type} ${(e.target as Element).tagName}.${(e.target as Element).className} ${((e.target as Element).textContent ?? "").slice(0, 20)}`), true);
    });
    await openAs(page, { ...SAM, year: "R" }, []);
    await page.getByRole("button", { name: "Choose what to learn" }).click();
    await page.getByRole("button", { name: /^English/ }).click();
    await page.getByRole("button", { name: /^Spelling/ }).click({ timeout: 30_000 });
    await page.getByRole("button", { name: "Stretch the word" }).click();
    await expect(page.locator(".session")).toBeVisible();
    try {
      await play(page, { knows: (s) => s.stage !== "check" }, (s) => s.kind === "item" && s.stage === "practise");
    } catch (e) {
      const state = await page.evaluate(() => {
        const w = window as unknown as { __clicks: string[]; __phase: string; __beat: { say: string } };
        return { now: performance.now(), phase: w.__phase, beat: w.__beat?.say, clicks: w.__clicks.slice(-9), text: document.body.innerText.slice(0, 300) };
      });
      throw new Error(`DIAG ${JSON.stringify(state, null, 1)}\n${String(e)}`);
    }
  });
