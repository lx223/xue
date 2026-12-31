// Block coding: a computing lesson from the chooser, then reading a program and building a loop in the widget gallery.
// What is right in the gallery depends on the numbers the demo picked, so the tests read them from the item it shows
// as data.
import type { Page } from "@playwright/test";
import type { CodeBlock } from "../src/core/code/program";
import { expect, expectFits, openAs, play, SAM, skipDressUp, test } from "./pip";

test.use({ everything: true }); // computing is hidden from children for now

test("a Year 1 child chooses a computing lesson and drives the robot", async ({ page }) => {
  await openAs(page, { ...SAM, year: "Y1" }, []);
  await page.getByRole("button", { name: /^Computing/ }).click();
  await page.getByRole("button", { name: /^Making programs, 0 of/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Move the robot forwards and backwards" }).click();
  await expect(page.locator(".session")).toBeVisible();
  const widgets = new Set<string>();
  await play(page, {
    sees: async (s) => {
      if (s.kind !== "item") return;
      widgets.add(s.item.widget.type);
      await expectFits(page, s.item.widget.type);
    },
  });
  expect([...widgets].sort()).toEqual(["code-build", "single-choice"]);
  await skipDressUp(page);
  await expect(page.getByRole("button", { name: /Move the robot forwards and backwards.*learnt/ })).toBeVisible();
});

async function openDemo(page: Page, key: string) {
  await page.goto(`?gallery&w=${key}`);
  await expect(page.locator(".wroot")).toBeVisible();
  await expectFits(page, key);
  return JSON.parse((await page.locator(".gallery-result pre").textContent())!) as { answer: unknown };
}

const result = (page: Page) => page.locator(".gallery-result > p");

test("a child reads a program and taps where the robot stops", async ({ page }) => {
  const { x, y } = (await openDemo(page, "code-read")).answer as { x: number; y: number };
  await page.getByRole("button", { name: `column ${x + 1}, row ${y + 1}` }).click();
  await page.getByRole("button", { name: "Check ✓" }).click();
  await expect(result(page)).toContainText("✓ Correct");
});

test("a child builds a loop, runs it and hands it in", async ({ page }) => {
  const [loop] = (await openDemo(page, "code-loop")).answer as [Extract<CodeBlock, { do: "repeat" }>];
  const side = (loop.body[0] as Extract<CodeBlock, { do: "move" }>).steps as number;
  const blocks = page.getByRole("group", { name: "blocks to use" });
  const program = page.getByRole("group", { name: "your program" });

  await blocks.getByRole("button", { name: "add repeat 2 times" }).click();
  await blocks.getByRole("button", { name: "add move 1" }).click(); // goes inside the loop
  await blocks.getByRole("button", { name: "add turn right" }).click();
  await program.getByRole("button", { name: "move 1" }).click();
  for (let n = 1; n < side; n++) await page.getByRole("button", { name: "bigger number" }).click();
  await page.getByRole("button", { name: "Run" }).click();
  await page.getByRole("button", { name: "Check ✓" }).click();
  await expect(result(page), "two sides are not a square").toContainText("✗ Not right");
  await expectFits(page, "a built program");
});

test("a finished loop is marked right", async ({ page }) => {
  const [loop] = (await openDemo(page, "code-loop")).answer as [Extract<CodeBlock, { do: "repeat" }>];
  const side = (loop.body[0] as Extract<CodeBlock, { do: "move" }>).steps as number;
  const blocks = page.getByRole("group", { name: "blocks to use" });
  const program = page.getByRole("group", { name: "your program" });
  await blocks.getByRole("button", { name: "add repeat 2 times" }).click();
  for (let n = 0; n < side; n++) await blocks.getByRole("button", { name: "add move 1" }).click();
  await blocks.getByRole("button", { name: "add turn right" }).click();
  await program.getByRole("button", { name: "repeat 2 times" }).click();
  for (let n = 2; n < 4; n++) await page.getByRole("button", { name: "bigger number" }).click();
  await page.getByRole("button", { name: "Check ✓" }).click();
  await expect(result(page), "any program that draws the square is right").toContainText("✓ Correct");
});

test("each press of Run tries the program with the next number", async ({ page }) => {
  await openDemo(page, "code-if");
  const blocks = page.getByRole("group", { name: "blocks to use" });
  await blocks.getByRole("button", { name: /^add if temperature/ }).click();
  await blocks.getByRole("button", { name: "add turn the heater on" }).click(); // goes in the first path
  const run = page.getByRole("button", { name: "Run" });
  await run.click();
  await expect(page.getByText(/^Test 1 of 3: temperature is \d+$/)).toBeVisible();
  await expect(page.locator(".w-code-said")).toHaveText("turn the heater on");
  await run.click();
  await expect(page.getByText(/^Test 2 of 3: temperature is \d+$/)).toBeVisible();
  await expect(page.locator(".w-code-said")).toHaveText("Nothing happens.");
  await expectFits(page, "a tested program");
});
