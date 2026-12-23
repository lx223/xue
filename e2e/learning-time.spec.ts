import type { Page } from "@playwright/test";
import { expect, expectFits, openAs, openGrownUps, openTimesTables, play, playRound, SAM, startSession, test } from "./pip";

const MINUTE = 60_000;

/** Start with this much maths already done today. */
async function hasLearnt(page: Page, ms: number) {
  await page.addInitScript((spent) => {
    if (localStorage.getItem("tutor.time.v1")) return; // keep what the test has added, e.g. after a reload
    const d = new Date();
    const today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    localStorage.setItem("tutor.time.v1", JSON.stringify({ days: { [today]: { MA: spent } } }));
  }, ms);
}

/** What has been counted, by subject, over every day. */
const counted = (page: Page) =>
  page.evaluate(() => {
    const { days } = JSON.parse(localStorage.getItem("tutor.time.v1") ?? '{"days":{}}') as { days: Record<string, Record<string, number>> };
    return Object.values(days)[0] ?? {};
  });

test("a child finishes what they are on when the time is up, and a grown-up can allow more", async ({ page }) => {
  await hasLearnt(page, 10 * MINUTE - 1000);
  await openAs(page, { ...SAM, dailyMinutes: 10 });
  await expect(page.getByText("1 minute left today")).toBeVisible();
  await openTimesTables(page);
  await page.getByRole("button", { name: /^9 times table/ }).click();
  await page.waitForTimeout(1500); // now past the limit
  await playRound(page);
  await page.getByRole("button", { name: "One more round" }).click();

  await expect(page.getByRole("heading", { name: "All done for today!" })).toBeVisible();
  await expect(page.locator(".bubble")).toContainText("You learnt for 10 minutes today, Sam.");
  await expect(page.getByRole("button", { name: /Let's learn|Choose what to learn/ })).toHaveCount(0);
  await expectFits(page, "time up");
  await page.reload();
  await expect(page.getByRole("heading", { name: "All done for today!" })).toBeVisible();

  await openGrownUps(page);
  await expect(page.getByText("Sam's time is up until tomorrow.")).toBeVisible();
  await page.getByRole("button", { name: "Allow 15 more minutes today" }).click();
  await expect(page.getByText("Sam's time is up until tomorrow.")).toBeHidden();
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await expect(page.getByText("15 minutes left today")).toBeVisible();
  await startSession(page);
});

test("the limit starts afresh the next day", async ({ page }) => {
  await hasLearnt(page, 10 * MINUTE);
  await openAs(page, SAM);
  await openGrownUps(page);
  await expect(page.getByText("10 minutes today.")).toBeVisible();
  await page.getByRole("button", { name: "Set a daily limit" }).click();
  await page.getByLabel("Learning time each day").selectOption("10 minutes");
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await expect(page.getByRole("heading", { name: "All done for today!" })).toBeVisible();

  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "+1 day", exact: true }).click();
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  await expect(page.getByText("10 minutes left today")).toBeVisible();
});

test("lessons count towards their subject, and menus don't count", async ({ page, hasTouch }) => {
  await openAs(page, { ...SAM, subjects: ["EN"] });
  await page.waitForTimeout(1500);
  expect(await counted(page)).toEqual({});
  await startSession(page);
  await play(page, {}, (s) => s.kind === "item");
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "stop" }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  const { EN, ...others } = await counted(page);
  expect(EN).toBeGreaterThan(1500);
  expect(others).toEqual({});

  await openGrownUps(page);
  await page.mouse.move(1, 1); // off the chart: pointing at a day shows that day instead
  await expect(page.getByText(/^Last 7 days: .*\(English /)).toBeVisible();
  const today = page.locator(".time-day").last();
  await (hasTouch ? today.tap() : today.hover());
  await expect(page.locator(".time-about")).toHaveText(/^[A-Z][a-z]+day: .*\(English /);
});

test("the piano counts too, and a child finishes the song they are on", async ({ page }) => {
  await hasLearnt(page, 10 * MINUTE - 1000);
  await page.addInitScript(() => localStorage.setItem("tutor.piano.v1", JSON.stringify({ heard: "child" }))); // their own piano, which Pip can't hear
  await openAs(page, { ...SAM, dailyMinutes: 10 });
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Piano/ }).click();
  await page.getByRole("button", { name: /^Hot Cross Buns/ }).click();
  await page.getByRole("button", { name: /Play with help/ }).click();
  await page.waitForTimeout(1500); // now past the limit
  const done = page.getByRole("button", { name: "I played it all" });
  while (!(await done.isVisible())) await page.getByRole("button", { name: "Next line" }).click();
  await done.click();
  await expect(page.locator(".bubble")).toContainText("Here's your star.");
  await page.getByRole("button", { name: "All done" }).click();
  await expect(page.getByRole("heading", { name: "All done for today!" })).toBeVisible();
  expect((await counted(page)).piano).toBeGreaterThan(1500);
});

test("a family from before the limit gets 30 minutes a day, and is told about it", async ({ page }) => {
  await openAs(page, { ...SAM, dailyMinutes: undefined, sharing: false });
  await expect(page.getByText("30 minutes left today")).toBeVisible();
  await openGrownUps(page);
  await expect(page.getByRole("heading", { name: "New in Pip: a daily limit" })).toBeVisible();
  await page.getByLabel("Learning time each day").first().selectOption("No limit");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(page.getByRole("heading", { name: "New in Pip: a daily limit" })).toBeHidden();
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  await expect(page.getByText("left today")).toHaveCount(0);
});
