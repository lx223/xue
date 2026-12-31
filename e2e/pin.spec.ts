import type { Page } from "@playwright/test";
import { expect, expectFits, history, openAs, openGrownUps, SAM, test } from "./pip";

const DAY = 24 * 60 * 60 * 1000;

const enter = async (page: Page, pin: string) => {
  for (const d of pin) await page.locator(".pin-ask .key", { hasText: d }).click();
};
const progress = (page: Page) => page.getByRole("tab", { name: "Progress" });

/** Start with a PIN of 4826, reported forgotten this long ago if given. */
async function hasPin(page: Page, forgottenFor?: number) {
  await page.addInitScript((ago) => {
    if (localStorage.getItem("tutor.profile.v1")) return; // only the first time the page opens
    localStorage.setItem("tutor.pin.v1", JSON.stringify({ pin: "4826", wrong: 0, forgotAt: ago === undefined ? undefined : Date.now() - ago }));
  }, forgottenFor);
}

test("a PIN set in Settings is needed to open the grown-ups area", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Set a PIN" }).click();
  await page.getByLabel("Your PIN").fill("4826");
  await page.getByRole("button", { name: "Save PIN" }).click();
  // A change that loads other lessons doesn't ask for the PIN in the middle of Settings.
  await page.getByLabel("School year").selectOption({ label: "Year 3" });
  await page.getByRole("switch", { name: "Science" }).click();
  await expect(page.getByRole("switch", { name: "Science" })).not.toBeChecked();
  await expect(page.getByLabel("School year")).toHaveValue("Y3");
  await page.getByRole("button", { name: "Back to Pip" }).click();

  await openGrownUps(page);
  await expect(page.getByRole("heading", { name: "Enter your PIN" })).toBeVisible();
  await expect(progress(page)).toHaveCount(0);
  await expectFits(page, "PIN");
  await enter(page, "1234");
  await expect(page.getByText("That's not the PIN.")).toBeVisible();
  await enter(page, "4826");
  await expect(progress(page)).toBeVisible();

  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Remove PIN" }).click();
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await openGrownUps(page);
  await expect(progress(page)).toBeVisible();
});

test("guessing is slowed down, even after a reload", async ({ page }) => {
  await hasPin(page);
  await openAs(page, SAM);
  await openGrownUps(page);
  for (const guess of ["0000", "1111", "2222", "3333", "4444"]) await enter(page, guess);
  await expect(page.getByText("Too many tries. Try again in 5 minutes.")).toBeVisible();
  await page.reload(); // it asks again
  await enter(page, "4826");
  await expect(progress(page)).toHaveCount(0);
});

test("a forgotten PIN is removed after a day, and progress is kept", async ({ page }) => {
  await hasPin(page, DAY + 1000);
  await openAs(page, SAM);
  const before = await history(page);
  await openGrownUps(page);
  await expect(progress(page)).toBeVisible();
  await expect(page.getByRole("region", { name: "Notifications" }).getByText("The old PIN is gone")).toBeVisible();
  expect(await history(page)).toEqual(before);
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await openGrownUps(page);
  await expect(progress(page)).toBeVisible();
});

test("asking for a reset doesn't let a child straight in, and the grown-up hears about it", async ({ page }) => {
  await hasPin(page);
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("button", { name: "Forgot your PIN?" }).click();
  await page.getByRole("button", { name: "Remove the PIN in 24 hours" }).click();
  await expect(page.getByText("The PIN is being reset.")).toBeVisible();
  await expectFits(page, "PIN reset");
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await openGrownUps(page);
  await expect(page.getByText("The PIN is being reset.")).toBeVisible();
  await enter(page, "4826");
  await expect(progress(page)).toBeVisible();
  await expect(page.getByRole("region", { name: "Notifications" }).getByText("PIN reset called off")).toBeVisible();
});
