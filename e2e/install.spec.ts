import { devices } from "@playwright/test";
import { chooseYourPip, expect, expectFits, history, openAs, openGrownUps, openPip, SAM, test } from "./pip";

const install = "Get the app";

test("where the browser can install Pip, the button opens its question", async ({ page }) => {
  await openAs(page, SAM);
  // Browsers under test never offer it by themselves.
  await page.evaluate(() => {
    const prompt = () => Promise.resolve(void ((window as { __asked?: boolean }).__asked = true));
    window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt }));
  });
  await page.getByRole("button", { name: install }).click();
  expect(await page.evaluate(() => (window as { __asked?: boolean }).__asked)).toBe(true);

  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("button", { name: install })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(page.getByText("Look for Pip's green face")).toBeVisible();
  await expect(page.getByRole("button", { name: install })).toHaveCount(0);
});

test.describe("on an iPhone", () => {
  test.use({ userAgent: devices["iPhone 15"].userAgent });

  test("a child's progress moves from the browser to the installed app", async ({ page, context }) => {
    // One clipboard for both pages: test browsers differ in who may read the real one.
    let clipboard = "";
    await context.exposeFunction("copyText", (text: string) => void (clipboard = text));
    await context.exposeFunction("pasteText", () => clipboard);
    await context.addInitScript(() => {
      const { copyText, pasteText } = window as unknown as { copyText: (t: string) => Promise<void>; pasteText: () => Promise<string> };
      Object.defineProperty(navigator, "clipboard", { value: { writeText: copyText, readText: pasteText } });
    });

    await openAs(page, SAM);
    await page.getByRole("button", { name: install }).click();
    await expect(page.getByText("Add to Home Screen")).toBeVisible();
    await expectFits(page, "the steps to install");
    await page.getByRole("button", { name: "Copy progress" }).click();
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    const before = await history(page);

    // The installed app: opened from its icon, with nothing saved.
    const copied = clipboard;
    clipboard = "a shopping list";
    const app = await context.newPage();
    await app.addInitScript(() => {
      Object.defineProperty(navigator, "standalone", { value: true });
      if (!sessionStorage.getItem("opened")) localStorage.clear();
      sessionStorage.setItem("opened", "yes");
    });
    await openPip(app);
    await expectFits(app, "the first page, with the button to paste");
    await app.getByRole("button", { name: "Paste progress" }).click();
    await expect(app.getByText("There's no copied progress")).toBeVisible();
    clipboard = copied;
    await app.getByRole("button", { name: "Paste progress" }).click();
    await expect(app.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
    expect(await history(app)).toEqual(before);
    await expect(app.getByRole("button", { name: install })).toHaveCount(0);
  });

  test("a new family is told to install Pip before setting it up", async ({ page }) => {
    await openPip(page);
    await chooseYourPip(page);
    await expect(page.getByText("Do this first")).toBeVisible();
    await page.getByRole("button", { name: install }).click();
    await expect(page.getByText("set it up there")).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy progress" })).toHaveCount(0);
  });
});
