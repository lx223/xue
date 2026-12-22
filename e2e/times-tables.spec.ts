import { expect, history, openAs, openGrownUps, openTimesTables, playRound, SAM, test } from "./pip";

test("a child learns times tables facts, and they are remembered", async ({ page }) => {
  await openAs(page, SAM);
  await openTimesTables(page);
  await page.getByRole("button", { name: "9 times table, 0 of 9 learnt" }).click();
  await playRound(page, "3 × 9");
  await expect(page.locator(".tt-won li")).toHaveText(["1 × 9 = 9", "2 × 9 = 18", "3 × 9 = 27"]);
  await page.getByRole("button", { name: "All done" }).click();

  // Learnt either way round, and still there after a reload.
  await page.reload();
  await openTimesTables(page);
  await expect(page.getByRole("button", { name: "9 times table, 3 of 9 learnt" })).toBeVisible();
  await expect(page.getByRole("button", { name: "9 × 3 = 27: Learnt" })).toBeVisible();
  expect((await history(page)).filter((e) => e.type === "fact_answered" && !e.correct)).toMatchObject([{ a: 3, b: 9, response: 12 }]);

  await page.getByRole("button", { name: "back" }).click();
  await expect(page.getByRole("button", { name: "Times tables, 3 of 45 learnt" })).toBeVisible();
  await page.getByRole("button", { name: "back" }).click();
  await page.getByRole("button", { name: "back" }).click();
  await openGrownUps(page);
  await expect(page.getByText("3 of 45 facts learnt.")).toBeVisible();
});

test("tapping a square shows it as rows", async ({ page }) => {
  await openAs(page, SAM);
  await openTimesTables(page);
  await page.getByRole("button", { name: /^7 × 8:/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "7 × 8 = 56" })).toBeVisible();
  await expect(dialog.getByRole("img", { name: "7 rows of 8" })).toBeVisible();
  await dialog.getByRole("button", { name: "OK" }).click();
  await expect(dialog).toBeHidden();
});
