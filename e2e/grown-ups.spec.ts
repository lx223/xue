import { expect, history, openAs, openGrownUps, SAM, test } from "./pip";

test("a quick tap doesn't open the grown-ups area", async ({ page }) => {
  await openAs(page, SAM);
  await page.getByRole("button", { name: "Grown-ups" }).click();
  await page.waitForTimeout(2500); // longer than the hold
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  await openGrownUps(page);
});

test("settings are saved and progress can be reset", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  const name = page.getByLabel("Child's first name");
  await name.fill("");
  await name.blur();
  await expect(name).toHaveValue("Sam"); // Pip needs something to call them
  await name.fill("Samira");
  await expect(page.getByText("✓ Saved")).toBeVisible();
  await expect(page.getByText("Hi Samira! Shall we go to the dino museum?")).toBeVisible();
  await page.getByRole("switch", { name: "Real-world reward" }).click();
  await page.getByRole("button", { name: "More" }).click();
  await page.getByLabel("The reward").fill("a swim"); // straight on to the next thing, before the pause that saves it

  expect((await history(page)).length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Delete all progress" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  expect((await history(page)).length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Delete all progress" }).click();
  await page.getByRole("button", { name: "Delete progress" }).click();
  // Scoped to the notice, because screen readers get a second, hidden copy of its text for a moment.
  await expect(page.getByRole("region", { name: "Notifications" }).getByText("Progress deleted")).toBeVisible();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  expect(await history(page)).toEqual([]);

  await page.getByRole("button", { name: "Back to Pip" }).click();
  await expect(page.getByRole("heading", { name: "Hi Samira!" })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("tutor.profile.v1")!) as unknown)).toEqual({ ...SAM, name: "Samira", reward: { goal: 4, text: "a swim" } });
});

test("what is being typed is saved when the grown-up leaves", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByLabel("Child's first name").fill("Samira");
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await expect(page.getByRole("heading", { name: "Hi Samira!" })).toBeVisible();
});

test("every lesson pack loads in the browser", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("tab", { name: "Content" }).click();
  await expect(page.getByText(/Taught: [1-9]\d*\./)).toBeVisible();
  await expect(page.getByText("Pack not loaded")).toHaveCount(0);
});
