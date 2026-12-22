// Block coding, in the widget gallery: read a program, and build one with a loop. What is right depends on the
// numbers the demo picked, so the test reads them from the item the gallery shows as data.
import type { Page } from "@playwright/test";
import type { CodeBlock } from "../src/core/code/program";
import { expect, expectFits, test } from "./pip";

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
