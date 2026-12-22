// The voice itself needs a 70 MB download from Hugging Face, so these tests stop at its door.
import { expect, test } from "@playwright/test";
import { expectFits } from "./pip";

test("the voice trial fits the width, and says so when the voice can't be downloaded", async ({ page }) => {
  await page.route("https://huggingface.co/**", (r) => r.abort());
  await page.goto("./voice-trial.html");
  await expect(page.getByRole("heading", { name: "Pip's voice trial" })).toBeVisible();
  await expectFits(page, "voice trial");
  await page.getByRole("button", { name: "Load the voice" }).click();
  await expect(page.getByRole("alert")).toContainText("The voice didn't load");
  await expect(page.getByRole("button", { name: "Load the voice" })).toBeEnabled();
  await expectFits(page, "voice trial with an error");
});
