import { expect, expectFits, openAs, play, SAM, skipDressUp, test } from "./pip";

test("a Reception child learns to spell short words", async ({ page }) => {
  await openAs(page, { ...SAM, year: "R" }, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^English/ }).click();
  await page.getByRole("button", { name: /^Spelling/ }).click({ timeout: 30_000 }); // the lessons may still be downloading
  await page.getByRole("button", { name: "Stretch the word" }).click();
  await expect(page.locator(".session")).toBeVisible();

  const widgets = new Set<string>();
  const stages = new Set<string>();
  await play(page, {
    knows: (s) => s.stage !== "check",
    sees: async (s) => {
      if (s.kind !== "item") return;
      stages.add(s.stage);
      widgets.add(s.item.widget.type);
      await expectFits(page, s.item.prompt);
    },
  });
  expect([...stages]).toEqual(["check", "practise", "quiz"]);
  expect([...widgets]).toContain("word-build");
  await skipDressUp(page);
  await expect(page.getByRole("button", { name: /Stretch the word.*learnt/ })).toBeVisible();
});
