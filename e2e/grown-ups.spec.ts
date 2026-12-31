import { expect, expectFits, history, openAs, openGrownUps, SAM, test } from "./pip";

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
  await page.getByLabel("Child's first name").fill("Samira");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Pip will call them Samira.", { exact: true })).toBeVisible();

  expect((await history(page)).length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Reset progress" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  expect((await history(page)).length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Reset progress" }).click();
  await page.getByRole("button", { name: "Delete progress" }).click();
  // Scoped to the notice, because screen readers get a second, hidden copy of its text for a moment.
  await expect(page.getByRole("region", { name: "Notifications" }).getByText("Progress deleted")).toBeVisible();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  expect(await history(page)).toEqual([]);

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

test("the progress page shows the curriculum, with where the child is", async ({ page }) => {
  const lesson = "MA.Y2.NPV.1.k1";
  await openAs(page, SAM, [
    { type: "placement_done", year: "Y2", subjects: ["MA"], probed: 0, gaps: [] },
    { type: "stage_result", unit: lesson, stage: "teach", outcome: "done" },
  ]);
  await openGrownUps(page);
  const maths = page.getByRole("region", { name: "Maths", exact: true });
  await expect(maths.getByText(/^0 of \d+ outcomes learnt, [1-9]\d* started\.$/)).toBeVisible();
  for (const name of ["English", "Science"]) await expect(page.getByRole("region", { name, exact: true }).getByText(/^0 of \d+ outcomes learnt\.$/)).toBeVisible();

  await maths.getByLabel("Outcomes to show").selectOption("Started");
  await maths.getByRole("button", { name: /^Number and place value/ }).click();
  const outcomes = maths.getByRole("listitem");
  await expect(outcomes.first()).toContainText("Learning");
  await expect(outcomes.first()).toContainText("Usually Year");
  await expect(outcomes.filter({ hasText: "Not started" })).toHaveCount(0);
  await expectFits(page, "an open strand");
});
