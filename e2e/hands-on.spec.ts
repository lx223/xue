// Lessons where the child does the thing: Pip and the child make a poster in the text editor, one step at a time.
import type { Page } from "@playwright/test";
import { expect, expectFits, history, openAs, play, SAM, skipDressUp, test } from "./pip";

async function openPosterLesson(page: Page) {
  await openAs(page, SAM, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Computing/ }).click();
  await page.getByRole("button", { name: /^Making things on a computer/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Change how your writing looks" }).click();
  await expect(page.locator(".session")).toBeVisible();
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const word = (page: Page, text: string) => page.locator(".te-word").getByText(text, { exact: true });
const bubble = (page: Page) => page.locator(".episode .bubble");

test("Pip and the child make a poster together", async ({ page }) => {
  await openPosterLesson(page);
  await play(page, { knows: () => false }, (s) => s.kind === "episode"); // knowing it all already would skip the teaching
  await expectFits(page, "the first step");

  await button(page, "bigger").click();
  await expect(page.getByText("Tap a word first. Then press a button.")).toBeVisible();

  // slide across both words
  const [from, to] = [(await word(page, "Cake").boundingBox())!, (await word(page, "sale").boundingBox())!];
  await page.mouse.move(from.x + 8, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
  await page.mouse.up();
  await button(page, "bigger").click();
  await expect(bubble(page)).toContainText("The same words, but much bigger."); // without pressing Check
  await button(page, "Next ▶").click();

  // the wrong word: a hint, and the work stays
  await word(page, "at").click();
  await button(page, "bold").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Tap the word Today.");
  await expect(button(page, "Show me")).toBeHidden();
  await button(page, "Check ✓").click();
  await expect(word(page, "at")).toHaveClass(/te-bold/);
  await button(page, "Show me").click();
  await expect(word(page, "Today")).toHaveClass(/te-bold/);
  await button(page, "Next ▶").click();

  await word(page, "Yummy").click();
  await page.keyboard.press("Control+i");
  await expect(bubble(page)).toContainText("It leans over!");
  await button(page, "Next ▶").click();
  await word(page, "3").click();
  await button(page, "underline").click();
  await button(page, "Next ▶").click();

  // deleting the words is the mistake this step is about, and undo puts it right
  await button(page, "pick line 1").click();
  await button(page, "delete").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Press undo");
  await button(page, "undo").click();
  await button(page, "pick line 1").click();
  await button(page, "red").click();
  await button(page, "Next ▶").click();

  // now it's theirs, with everything done so far still there
  await expect(word(page, "Yummy")).toHaveClass(/te-italic/);
  await word(page, "Yummy").click();
  await button(page, "type words").click();
  await page.getByLabel("type your words").fill("Yummy buns for Gran");
  await page.keyboard.press("Enter");
  await expect(word(page, "Yummy")).toHaveClass(/te-italic/);
  await button(page, "add a picture").click();
  await button(page, "add birthday cake").click();
  await expect(button(page, "picture: birthday cake")).toBeVisible();
  await expectFits(page, "the finished poster");
  await button(page, "I'm done ✓").click();
  await expect(bubble(page)).toContainText("I love your poster, Sam!");
  await button(page, "Next ▶").click();

  const turns = (await history(page)).filter((e) => e.type === "your_turn");
  expect(turns.map((t) => t.reaction)).toEqual(["correct", "other", "correct", "correct", "changes_words_not_look", "correct"]);
});

test("the questions after it are done in the editor too", async ({ page }) => {
  await openPosterLesson(page);
  const widgets = new Set<string>();
  await play(page, {
    sees: async (s) => {
      if (s.kind !== "item") return;
      widgets.add(s.item.widget.type);
      await expectFits(page, s.item.widget.type);
    },
  });
  expect(widgets).toContain("text-editor");
  await skipDressUp(page);
  await expect(page.getByRole("button", { name: /Change how your writing looks.*learnt/ })).toBeVisible();
});
