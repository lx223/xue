import { chooseYourPip, expect, openAs, openGrownUps, openPip, play, SAM, sent, startSession, test } from "./pip";

const SWITCH = { name: "Help make Pip better" }; // at setup
const ANALYTICS = { name: "Usage analytics" }; // the same one in Settings

test("a new family is told about sharing, and a session sends only the listed notes", async ({ page }) => {
  await openPip(page);
  await chooseYourPip(page);
  await expect(page.getByRole("switch", SWITCH)).toBeChecked();
  await expect(page.getByRole("link", { name: "What we share, and why" })).toHaveAttribute("href", "privacy.html");
  await page.getByLabel("Child's first name").fill("Zebedee");
  await page.getByRole("button", { name: "Start" }).click();
  await startSession(page);
  await play(page, {}, (s) => s.kind === "item");
  await page.getByRole("button", { name: "stop" }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();

  await expect.poll(() => sent(page).map((e) => e.event), { timeout: 15_000 }).toEqual(["setup_finished", "session_started", "session_ended"]);
  expect(sent(page)[1].properties).toMatchObject({ year: "Y2", picked_by: "pip", visit: "1", app: "pip", $cookieless_mode: true, distinct_id: "$posthog_cookieless" });
  const all = JSON.stringify(sent(page));
  for (const secret of ["Zebedee", "dinosaurs", "$current_url", "$referrer", "$device_id", "$session_id", "$timezone"]) expect(all).not.toContain(secret);
  const stored = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage), document.cookie].join());
  expect(stored).not.toMatch(/ph_|posthog/i);
});

test("nothing is sent when a grown-up switches sharing off at setup", async ({ page }) => {
  await openPip(page);
  await chooseYourPip(page);
  await page.getByRole("switch", SWITCH).click();
  await page.getByLabel("Child's first name").fill("Zebedee");
  await page.getByRole("button", { name: "Start" }).click();
  await startSession(page);
  await page.waitForTimeout(4000); // PostHog sends in batches, up to 3 seconds apart
  expect(sent(page)).toEqual([]);
});

test("a family from before sharing shares too, is told about it, and can switch it off", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await expect.poll(() => sent(page).map((e) => e.event), { timeout: 15_000 }).toEqual(["grown_ups_opened"]);
  const notice = page.getByRole("heading", { name: "New in Pip: sharing" });
  await expect(notice).toBeVisible();

  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("switch", ANALYTICS)).toBeChecked();
  await page.getByRole("switch", ANALYTICS).click();
  await expect(page.getByRole("switch", ANALYTICS)).not.toBeChecked();
  await expect(notice).toBeHidden();
  await page.getByRole("button", { name: "Back to Pip" }).click();
  await openGrownUps(page);
  await page.waitForTimeout(4000); // PostHog sends in batches, up to 3 seconds apart
  expect(sent(page)).toHaveLength(1);
});

test("pressing OK hides the notice about sharing and leaves it on", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(page.getByRole("heading", { name: "New in Pip: sharing" })).toBeHidden();
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("switch", ANALYTICS)).toBeChecked();
});
