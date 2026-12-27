// Choosing Pip's voice. Tests run muted, and a muted app never downloads the 65 MB voice: tests/voice.test.ts covers using it.
import { chooseYourPip, expect, expectFits, openAs, openGrownUps, openPip, SAM, test } from "./pip";

const savedVoice = "JSON.parse(localStorage.getItem('tutor.profile.v1')).voice";

test("a grown-up hears a voice and chooses it at setup", async ({ page }) => {
  await openPip(page);
  await chooseYourPip(page);
  await expect(page.getByRole("radio", { name: /^Pippa/ })).toBeChecked();
  const sample = page.waitForRequest("**/voice-samples/hugh.mp3");
  await page.getByRole("button", { name: "Hear Hugh" }).click();
  await sample;
  await page.getByRole("radio", { name: /^Hugh/ }).click();
  await expectFits(page, "setup with voices");
  await page.getByLabel("Child's first name").fill("Amina");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { name: "Hi Amina!" })).toBeVisible();
  expect(await page.evaluate(savedVoice)).toBe("hugh");
});

test("a grown-up can go back to the device's own voice", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("radio", { name: /^This device's voice/ }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  expect(await page.evaluate(savedVoice)).toBe("device");
});

test("a grown-up chooses a character, a slower pace and how to say the name", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("radio", { name: /^Fennick/ }).click();
  await page.getByRole("radio", { name: "Slower" }).click();
  await page.getByLabel("Say the name like this").fill("Samm");
  await page.getByRole("button", { name: "Hear the name" }).click();
  await expectFits(page, "settings with voices");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("tutor.profile.v1")!) as unknown)).toMatchObject({ voice: "fennick", pace: "slower", nameSound: "Samm" });
});
