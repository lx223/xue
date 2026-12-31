import type { Page } from "@playwright/test";
import { expect, goHome, history, openAs, openGrownUps, openTimesTables, play, SAM, startSession, test } from "./pip";

const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const press = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true }).click();
const link = (page: Page) => new URL(page.url()).hash;
/** Follow a link, as if from a bookmark. */
const follow = (page: Page, to: string) => page.goto(`./?mute=1&seed=1${to}`);

/** Leave a lesson part-way. */
async function stop(page: Page) {
  await press(page, "stop");
  await press(page, "Stop");
}

async function openNumbers(page: Page) {
  await press(page, /^Maths/);
  await page.getByRole("button", { name: /^Numbers, \d+ of/ }).click({ timeout: 30_000 }); // the lessons may still be downloading
  await expect(heading(page, "Numbers")).toBeVisible();
}

test("a refresh keeps the child's place, and ✕ still leads back the way they came", async ({ page }) => {
  await openAs(page, SAM);
  await openNumbers(page);
  await page.reload();
  await expect(heading(page, "Numbers")).toBeVisible({ timeout: 30_000 });

  await press(page, "Split a number into tens and ones");
  await play(page, {}, (s) => s.kind === "item");
  expect(link(page)).toBe("#/lesson/MA.Y2.NPV.2.k4");
  await page.reload();
  await expect(page.locator(".session")).toBeVisible({ timeout: 30_000 });
  const step = await play(page, {}, (s) => s.kind === "item");
  expect(step).toMatchObject({ item: { unit: "MA.Y2.NPV.2.k4" } });

  await stop(page);
  await expect(heading(page, "Numbers")).toBeVisible();
  await press(page, "back");
  await expect(heading(page, "Maths")).toBeVisible();
  await press(page, "back");
  await expect(heading(page, "Hi Sam!")).toBeVisible();
  expect(link(page)).toBe("");
});

test("a refresh brings back the lesson Pip picked, and ✕ leads to its subject", async ({ page }) => {
  await openAs(page, SAM);
  await startSession(page);
  const isItem = (s: { kind: string }) => s.kind === "item";
  const before = await play(page, {}, isItem);
  const unit = before?.kind === "item" ? before.item.unit : undefined;
  await expect.poll(() => link(page)).toBe(`#/lesson/${unit}`);
  await page.reload();
  await expect(page.locator(".session")).toBeVisible({ timeout: 30_000 });
  expect(await play(page, {}, isItem)).toMatchObject({ item: { unit } });
  await stop(page);
  await expect(heading(page, "Maths")).toBeVisible();
});

test("a refresh keeps every other screen too", async ({ page }) => {
  await openAs(page, SAM);
  await openTimesTables(page);
  await page.reload();
  await expect(heading(page, "Times tables")).toBeVisible();
  await press(page, /^9 times table/);
  await expect(page.locator(".tt-round")).toBeVisible();
  await page.reload();
  await expect(page.locator(".tt-round")).toBeVisible();
  await press(page, "stop");
  await expect(heading(page, "Times tables")).toBeVisible();
  await press(page, "back");
  await expect(heading(page, "Maths")).toBeVisible();
  await goHome(page);

  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.reload();
  await expect(page.getByRole("tab", { name: "Settings" })).toHaveAttribute("aria-selected", "true");
  await press(page, "Back to Pip");
  await expect(heading(page, "Hi Sam!")).toBeVisible();
});

test.describe("the piano, which is hidden for now", () => {
  test.use({ everything: true });

  test("keeps its screens at a refresh", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("tutor.piano.v1", JSON.stringify({ heard: "screen" })));
    await openAs(page, SAM);
    await press(page, /^Piano/);
    await press(page, /^Hot Cross Buns/);
    await page.reload();
    await expect(heading(page, "Hot Cross Buns")).toBeVisible();
    await press(page, "back");
    await expect(heading(page, "Piano")).toBeVisible();
    await goHome(page);
  });
});

test("the back button goes back a screen, and never into a lesson that was closed", async ({ page }) => {
  await openAs(page, SAM);
  await openNumbers(page);
  for (let i = 0; i < 2; i++) {
    await press(page, "Split a number into tens and ones");
    await expect(page.locator(".session")).toBeVisible();
    await stop(page);
    await expect(heading(page, "Numbers")).toBeVisible();
  }
  await page.goBack();
  await expect(heading(page, "Maths")).toBeVisible();
  await press(page, /^Numbers, \d+ of/);
  await press(page, "Split a number into tens and ones");
  await expect(page.locator(".session")).toBeVisible();
  await page.goBack(); // out of the lesson
  await expect(heading(page, "Numbers")).toBeVisible();
  expect((await history(page)).filter((e) => e.type === "session_ended" && e.stopped)).toHaveLength(3);
  await page.goBack();
  await expect(heading(page, "Maths")).toBeVisible();
  await page.goBack();
  await expect(heading(page, "Hi Sam!")).toBeVisible();
});

test("going forward again doesn't get past the hold on Grown-ups", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.goBack();
  await expect(heading(page, "Hi Sam!")).toBeVisible();
  await page.goForward();
  await expect(heading(page, "Hi Sam!")).toBeVisible();
  await expect(heading(page, "Grown-ups")).toHaveCount(0);
});

test("a link opens a lesson, and one that isn't there opens the nearest thing", async ({ page }) => {
  await openAs(page, SAM);
  await follow(page, "#/lesson/MA.Y2.NPV.2.k4");
  await expect(page.locator(".session")).toBeVisible({ timeout: 30_000 });
  await stop(page);
  await expect(heading(page, "Maths")).toBeVisible();

  await page.evaluate(() => void (location.hash = "#/lesson/EN.Y2.nothing"));
  await expect(heading(page, "English")).toBeVisible();
  await page.evaluate(() => void (location.hash = "#/topic-check/MA.NPV")); // not open until four lessons are learnt
  await expect(heading(page, "Numbers")).toBeVisible();
  await page.evaluate(() => void (location.hash = "#/times-tables/mix")); // nothing to mix yet
  await expect(heading(page, "Times tables")).toBeVisible();
  for (const hidden of ["#/piano", "#/choose/CO", "#/learn/CO", "#/choose/ST.Y2.penguin-in-the-post", "#/story/ST.Y2.penguin-in-the-post"]) {
    await page.evaluate((to) => void (location.hash = to), hidden);
    await expect(heading(page, "Hi Sam!")).toBeVisible();
    await openTimesTables(page);
  }
  await page.evaluate(() => void (location.hash = "#/nowhere"));
  await expect(heading(page, "Hi Sam!")).toBeVisible();
});

test("a link doesn't get round the daily limit", async ({ page }) => {
  await page.addInitScript(() => {
    const d = new Date();
    const today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    localStorage.setItem("tutor.time.v1", JSON.stringify({ days: { [today]: { MA: 10 * 60_000 } } }));
  });
  await page.addInitScript((sam) => localStorage.setItem("tutor.profile.v1", JSON.stringify(sam)), { ...SAM, dailyMinutes: 10 });
  await follow(page, "#/lesson/MA.Y2.NPV.2.k4");
  await expect(heading(page, "All done for today!")).toBeVisible();
  expect(link(page)).toBe("");
});
