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
  await maths.getByRole("button", { name: /^Number and place value: Whole numbers/ }).click();
  const outcomes = maths.getByRole("listitem");
  await expect(outcomes.first()).toContainText("Learning");
  await expect(outcomes.first()).toContainText("Usually Year");
  await expect(outcomes.filter({ hasText: "Not started" })).toHaveCount(0);
  await expectFits(page, "an open strand");
});
