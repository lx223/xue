import type { Page } from "@playwright/test";
import { expect, openAs, openGrownUps, openPip, play, SAM, startSession, test } from "./pip";

/** Nothing on this screen may spill off the side: a child won't think to scroll sideways. */
async function expectFits(page: Page, screen: string) {
  const { content, width } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    width: document.documentElement.clientWidth,
  }));
  expect(content, `${screen}: content width`).toBeLessThanOrEqual(width);
}

test("the setup screen fits the width", async ({ page }) => {
  await openPip(page);
  await expect(page.getByRole("heading", { name: "Set up Pip" })).toBeVisible();
  await expectFits(page, "setup");
});

test("the child's screens fit the width", async ({ page }) => {
  await openAs(page, SAM, []);
  await expectFits(page, "home");
  await startSession(page);
  await play(page, { sees: (s) => expectFits(page, s.kind === "item" ? s.item.widget.type : s.kind) }, (s) => s.kind === "item" && s.stage === "check");
});

test("the times tables screens fit the width", async ({ page }) => {
  await openAs(page, SAM);
  await page.getByRole("button", { name: "Times tables" }).click();
  await expect(page.getByRole("heading", { name: "Times tables" })).toBeVisible();
  await expectFits(page, "times tables");
  await page.getByRole("button", { name: /^9 times table/ }).click();
  for (const button of ["Let's go!", "I'm ready"]) {
    await expectFits(page, `before "${button}"`);
    await page.getByRole("button", { name: button }).click();
  }
  await expect(page.locator(".tt-question")).toBeVisible();
  await expectFits(page, "a times tables question");
});

test("the grown-ups screens fit the width", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  for (const name of ["Progress", "Content", "Settings"]) {
    await page.getByRole("tab", { name }).click();
    await expectFits(page, name);
  }
});
