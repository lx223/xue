import { expect, expectFits, history, openAs, play, SAM, skipDressUp, test } from "./pip";

test("a child picks a topic and a lesson, with no quick check first", async ({ page }) => {
  await openAs(page, SAM, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await expect(page.getByRole("heading", { name: "What shall we learn?" })).toBeVisible();
  await expectFits(page, "subjects");
  await page.getByRole("button", { name: /^Maths/ }).click();
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
  const numbers = page.getByRole("button", { name: /^Numbers, 0 of/ });
  await expect(numbers).toBeVisible({ timeout: 30_000 }); // the lessons may still be downloading
  await expectFits(page, "topics");

  await numbers.click();
  await expect(page.getByRole("heading", { name: "Numbers" })).toBeVisible();
  await expectFits(page, "lessons");
  await page.getByRole("button", { name: "Split a number into tens and ones" }).click();
  await expect(page.locator(".session")).toBeVisible();

  const units = new Set<string>();
  const stages = new Set<string>();
  await play(page, {
    sees: (s) => {
      if (s.kind !== "item") return;
      units.add(s.item.unit);
      stages.add(s.stage);
    },
  });
  expect([...units]).toEqual(["MA.Y2.NPV.2.k4"]);
  expect([...stages]).toEqual(["check"]); // no placement

  await skipDressUp(page);
  // Back where they were, with that lesson marked.
  await expect(page.getByRole("heading", { name: "Numbers" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Split a number into tens and ones.*learnt/ })).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Numbers, 1 of/ })).toBeVisible();
  expect((await history(page)).some((e) => e.type === "placement_done")).toBe(false);
});

test("times tables is under maths, and leads back there", async ({ page }) => {
  await openAs(page, SAM);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Maths/ }).click();
  await page.getByRole("button", { name: /^Times tables/ }).click();
  await expect(page.getByRole("heading", { name: "Times tables", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "What shall we learn?" })).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
});
