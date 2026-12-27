// The sky and space by doing: the child spins the Earth, flies to a cousin in Australia, and joins up the stars.
import type { Page } from "@playwright/test";
import { expect, expectFits, history, openAs, play, SAM, test } from "./pip";

async function openLesson(page: Page, topic: RegExp, journey: RegExp | undefined, lesson: string) {
  await openAs(page, { ...SAM, year: "Y5" }, [{ type: "placement_done", year: "Y5", subjects: ["MA"], probed: 0, gaps: [] }]);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Science/ }).click();
  await page.getByRole("button", { name: topic }).click({ timeout: 30_000 });
  if (journey) await page.getByRole("button", { name: journey }).click();
  await page.getByRole("button", { name: lesson }).click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode"); // knowing it all already would skip the teaching
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const bubble = (page: Page) => page.locator(".episode .bubble");
const dial = (page: Page) => page.getByRole("slider");
const says = (page: Page) => page.locator(".space-dial output");

test("the child spins the Earth, and finds out why it gets dark", async ({ page }) => {
  await openLesson(page, /^Earth and space/, undefined /* the first story is open already */, "Spin into the night");
  await expectFits(page, "the first step");
  await expect(says(page)).toHaveText("midday");

  // a drag across the picture turns the Earth, and Pip waits until it is let go
  const box = (await page.locator(".space-view").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.8, { steps: 6 });
  await expect(says(page)).toHaveText("7 in the evening");
  await page.mouse.up();
  await expect(page.locator(".space-note")).toContainText("night");

  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Turn me to the dark side");
  await dial(page).fill("23");
  await button(page, "later ▶").click();
  await expect(bubble(page)).toContainText("The Sun is still shining!"); // without pressing Check
  await expectFits(page, "the first step, done");
  await button(page, "Next ▶").click();

  // swap the two pictures, and back
  await page.locator(".moon-lens").click();
  await expect(page.locator(".moon-lens")).toContainText("From space");
  await page.locator(".moon-lens").click();
  await button(page, "Australia").click();
  await expect(bubble(page)).toContainText("it's 10 at night there!");
  await button(page, "Next ▶").click();

  await button(page, "Check ✓").click();
  await button(page, "Check ✓").click();
  await button(page, "Show me").click();
  await expect(says(page)).toBeHidden();
  await button(page, "Next ▶").click();
  const turns = (await history(page)).filter((e) => e.type === "your_turn");
  expect(turns.map((t) => t.correct)).toEqual([false, true, false]);
});

test("the child joins up Orion, then sees it from the side", async ({ page }) => {
  await openLesson(page, /^Earth and space/, /^The stargazers' club/, "Pictures in the sky");
  const star = (n: number) => page.locator(`[data-do="to:${n}"]`);
  await star(7).click(); // out of turn: nothing is joined
  await expect(page.locator(".space-spot[data-made]")).toHaveCount(0);
  for (let n = 1; n <= 7; n++) await star(n).click();
  await expect(bubble(page)).toContainText("That's Orion!");
  await button(page, "Next ▶").click();
  await button(page, "far out in space").click();
  await expect(bubble(page)).toContainText("Some are much further away");
  await button(page, "Next ▶").click();
  await button(page, "midday").click();
  await button(page, "✨ dimmed").click();
  await expect(bubble(page)).toContainText("There's Orion, up in the daytime!");
});
