// The Moon's phases by doing: the child drags the Moon round the Earth, and Pip says what they made.
import type { Page } from "@playwright/test";
import { expect, expectFits, history, openAs, play, SAM, test } from "./pip";

async function openMoonLesson(page: Page) {
  await openAs(page, { ...SAM, year: "Y5" }, [{ type: "placement_done", year: "Y5", subjects: ["MA"], probed: 0, gaps: [] }]);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Science/ }).click();
  await page.getByRole("button", { name: /^Earth and space/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: /^The stargazers' club/ }).click();
  await page.getByRole("button", { name: "The changing Moon" }).click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode"); // knowing it all already would skip the teaching
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const bubble = (page: Page) => page.locator(".episode .bubble");
const moon = (page: Page) => page.getByRole("slider", { name: "move the Moon round the Earth" });
const put = (page: Page, degrees: number) => moon(page).fill(String(degrees));

test("Pip and the child find the Moon's phases together", async ({ page }) => {
  await openMoonLesson(page);
  await expectFits(page, "the first step");
  await expect(button(page, "Check ✓")).toBeInViewport();

  // a miss gets a hint, and the Moon stays where it was put
  await put(page, 90);
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("the far side of the Earth");
  await expect(moon(page)).toHaveValue("90");

  // with the keyboard, Pip sees it's right without Check
  await put(page, 155);
  await moon(page).press("ArrowRight");
  await moon(page).press("ArrowRight");
  await expect(bubble(page)).toContainText("That's a full moon!");
  await button(page, "Next ▶").click();

  await expect(moon(page)).toHaveValue("180"); // carries on from there
  for (const [degrees, says] of [[0, "new moon"], [90, "first quarter"], [135, "gibbous"], [45, "nowhere near it"]] as const) {
    await put(page, degrees);
    await button(page, "Check ✓").click();
    await expect(bubble(page)).toContainText(says);
    await button(page, "Next ▶").click();
  }

  await expect(page.getByText("Your turn!")).toBeVisible({ timeout: 30_000 });
  await button(page, "We see only the edge of its sunlit half").click();
  await button(page, "Next ▶").click();

  // Pip's window is covered until Check
  await expect(page.locator(".moon-steam")).toBeVisible();
  await put(page, 90);
  await moon(page).press("ArrowRight");
  await expect(moon(page)).not.toHaveAttribute("aria-valuetext", /quarter/);
  await button(page, "Check ✓").click();
  await expect(page.locator(".moon-steam")).toBeHidden();
  await put(page, 270);
  await expect(page.locator(".moon-steam")).toBeVisible();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("That's last quarter.");
  await button(page, "Next ▶").click();

  const turns = (await history(page)).filter((e) => e.type === "your_turn");
  expect(turns.map((t) => t.correct)).toEqual([false, true, true, true, true, true, false]);
});

test("the Moon can be dragged, and the picture turned", async ({ page }) => {
  await openMoonLesson(page);
  const picture = page.locator("canvas.moon-picture");
  test.skip(!(await picture.waitFor({ timeout: 20_000 }).then(() => true, () => false)), "this browser can't draw 3D here");
  const name = page.locator(".moon-names span").nth(2);
  await expect(name).toHaveCSS("opacity", "1");
  const box = (await picture.boundingBox())!;
  const earth = (await page.locator(".moon-names span").nth(1).boundingBox())!;

  await page.mouse.move(box.x + 12, box.y + box.height - 12); // empty space
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + box.height - 20, { steps: 3 });
  await page.mouse.up();
  await expect(moon(page)).toHaveValue("45");

  const label = (await name.boundingBox())!;
  await page.mouse.move(label.x + label.width / 2, label.y - 12);
  await page.mouse.down();
  await page.mouse.move(earth.x + earth.width / 2 + box.width * 0.2, earth.y - 20, { steps: 8 });
  await expect(moon(page)).not.toHaveValue("45");
  await page.mouse.up();

  await button(page, "stand with Pip").click();
  await expect(button(page, "go back to space")).toBeVisible();
  await expectFits(page, "standing with Pip");
});
