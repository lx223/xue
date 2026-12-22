import type { Page } from "@playwright/test";
import { expect, openAs, openGrownUps, openPip, SAM, test } from "./pip";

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

test("the grown-ups screens fit the width", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  for (const name of ["Progress", "Content", "Settings"]) {
    await page.getByRole("tab", { name }).click();
    await expectFits(page, name);
  }
});
