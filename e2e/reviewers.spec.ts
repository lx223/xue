import { expect, test } from "./pip";

test("every widget in the gallery draws", async ({ page }) => {
  await page.goto("./?gallery&mute=1");
  const demos = page.getByLabel("widgets").getByRole("listitem").getByRole("button");
  await expect(demos.first()).toBeVisible();
  const count = await demos.count();
  expect(count).toBeGreaterThan(30);
  for (let i = 0; i < count; i++) {
    await demos.nth(i).click();
    await expect(demos.nth(i)).toHaveAttribute("aria-current", "true");
    await expect(page.locator(".gallery-stage .wroot > *").first()).toBeVisible();
  }
});

test("a storyboard shows a lesson's beats", async ({ page }) => {
  await page.goto("./?storyboard=MA.Y2.NPV.1.k1&mute=1");
  await expect(page.getByText("One more ten: now there are 3 tens.")).toBeVisible();
});
