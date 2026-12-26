// Solids by doing: turning them to count, folding nets, and filling boxes with cubes.
import type { Page } from "@playwright/test";
import { enterAnswer, expect, expectFits, history, openAs, play, SAM, test } from "./pip";

async function openLesson(page: Page, year: string, topic: RegExp, journey: RegExp, lesson: string) {
  await openAs(page, { ...SAM, year }, [{ type: "placement_done", year, subjects: ["MA"], probed: 0, gaps: [] }]);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Maths/ }).click();
  await page.getByRole("button", { name: topic }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: journey }).click();
  await page.getByRole("button", { name: lesson, exact: true }).click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const bubble = (page: Page) => page.locator(".episode .bubble");
const next = (page: Page) => button(page, "Next ▶").click();

test("nets are folded, made and mended", async ({ page }) => {
  await openLesson(page, "Y5", /^Measur/, /^The world's oddest presents/, "Fold it up");
  await expectFits(page, "the first step");
  await expect(button(page, "Check ✓")).toBeInViewport();

  const slider = page.getByRole("slider", { name: "fold the net" });
  await slider.fill("50");
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Slide it all the way");
  await slider.fill("5");
  await slider.press("ArrowLeft"); // Pip sees that it's flat without Check
  await expect(bubble(page)).toContainText("The flat shape is called a net");
  await next(page);

  await slider.fill("100");
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("A square-based pyramid!");
  await next(page);

  // the same side twice: two squares land in one place
  const square = (row: number, col: number) => page.getByRole("button", { name: `square in row ${row}, column ${col}` });
  await square(3, 3).click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("landed in the same place");
  await button(page, "Open it out").click();
  await square(3, 3).click();
  await expect(page.getByText("squares: 5")).toBeVisible();
  await square(1, 3).click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("It closes!");
  await expectFits(page, "a folded cube");
  await next(page);

  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("6 squares, but two landed");
  await button(page, "Open it out").click();
  await square(1, 3).click();
  await square(3, 3).click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Now it closes.");
  await next(page);
  await expect(page.getByText("Your turn!")).toBeVisible({ timeout: 30_000 });
  await page.locator(".w-shape-btn").first().click();
  await next(page);

  const turns = (await history(page)).filter((e) => e.type === "your_turn");
  expect(turns.map((t) => t.correct)).toEqual([false, true, false, false, true]);
});

test("a cube is turned round to find every face, edge and vertex", async ({ page }) => {
  await openLesson(page, "Y2", /^Shape|^Geometry/, /^The night at the museum/, "Faces, edges and vertices");
  await expectFits(page, "the first step");
  const badge = page.locator(".turn-badge");
  const faces = page.getByRole("button", { name: "face", exact: true });
  await expect(faces).toHaveCount(3); // from here
  for (const n of [1, 2, 3]) {
    await faces.first().click();
    await expect(badge).toHaveText(`faces: ${n}`);
  }
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("More are hiding!");

  // dragging turns it, and isn't a tap
  const box = (await page.locator(".turn-3d svg").boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 180, y - 60, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator(".turn-3d svg")).toHaveAttribute("data-view", "-71 -5"); // as far as the finger went
  await expect(faces).not.toHaveCount(0);
  await expect(badge).toHaveText("faces: 3");

  // a quick finger moves several times before the screen is drawn again
  await page.locator(".turn-3d svg").evaluate((el) => {
    const go = (type: string, clientX: number) => el.dispatchEvent(new PointerEvent(type, { pointerId: 9, clientX, clientY: 0, bubbles: true }));
    el.setPointerCapture = () => {}; // a made-up finger can't be captured
    go("pointerdown", 0);
    for (const x of [20, 40, 60, 80, 100]) go("pointermove", x);
    go("pointerup", 100);
  });
  await expect(page.locator(".turn-3d svg")).toHaveAttribute("data-view", "-126 -5");

  await enterAnswer(page, { type: "solid-count", solid: "cube", part: "faces" }, 6);
  await expect(bubble(page)).toContainText("6 faces!");
  await next(page);
  await enterAnswer(page, { type: "solid-count", solid: "cube", part: "edges" }, 12);
  await expect(bubble(page)).toContainText("12 edges!");
  await next(page);
});

test("a box is filled with cubes", async ({ page }) => {
  await openLesson(page, "Y5", /^Measur/, /^The world's oddest presents/, "Fill the box");
  await expectFits(page, "the first step");
  await button(page, "+ row").click();
  await button(page, "+ cube").click();
  await button(page, "Take out").click();
  await expect(page.getByText("cubes: 4")).toBeVisible();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("until the bottom is covered");
  await button(page, "+ row").click(); // full, so Pip says so without Check
  await expect(bubble(page)).toContainText("That's one layer.");
  await next(page);
  await button(page, "+ layer").click();
  await button(page, "+ layer").click();
  await expect(bubble(page)).toContainText("24 cm³");
  await next(page);
  await expect(page.getByText("Your turn!")).toBeVisible({ timeout: 30_000 });
  await button(page, "Lift the layers").click();
  await expect(button(page, "Put the layers back")).toBeVisible();
  await expectFits(page, "a question about a model");
});
