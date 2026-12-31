import { chooseYourPip, expect, expectFits, history, openAs, openGrownUps, openPip, openSubject, play, SAM, startSession, test } from "./pip";

test("a grown-up sets up Pip, and it is remembered next time", async ({ page }) => {
  await openPip(page);
  await chooseYourPip(page);
  await expect(page.getByRole("heading", { name: "Set up Pip" })).toBeVisible();
  const start = page.getByRole("button", { name: "Start" });
  await expect(start).toBeDisabled(); // no name yet

  await page.getByLabel("Child's first name").fill("Amina");
  await page.getByLabel("School year").selectOption({ label: "Year 3" });
  await expect(page.getByLabel("Learning time each day")).toHaveValue("30");
  await page.getByLabel("PIN for grown-ups").fill("48");
  await expect(start).toBeDisabled(); // half a PIN
  await page.getByLabel("PIN for grown-ups").fill("4826");
  await start.click();
  await expect(page.getByRole("heading", { name: "Hi Amina!" })).toBeVisible();
  await expect(page.getByText("30 minutes left today")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Hi Amina!" })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("tutor.profile.v1")!));
  expect(saved).toMatchObject({ name: "Amina", year: "Y3", theme: "dinosaurs", voice: "pippa", dailyMinutes: 30 });
});

test("a child chooses how Pip sounds and what they love, and a refresh keeps it", async ({ page }) => {
  await openPip(page);
  await page.getByRole("button", { name: "That's my Pip!" }).click();
  await expect(page.getByRole("heading", { name: "Choose Pip's voice" })).toBeVisible();
  await expectFits(page, "voices");
  const sample = page.waitForRequest("**/voice-samples/silas.mp3");
  await page.getByRole("button", { name: "Captain Silas" }).click();
  await sample;
  await page.getByRole("button", { name: "That's the one!" }).click();

  await expect(page.getByRole("heading", { name: "What do you love?" })).toBeVisible();
  await expectFits(page, "what they love");
  await page.getByRole("button", { name: "Space" }).click();
  await expect(page.locator(".bubble")).toContainText("I love space too!");
  await page.reload();
  await expect(page.getByRole("button", { name: "Space" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Captain Silas" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "That's the one!" }).click();
  await page.getByRole("button", { name: "Let's go!" }).click();

  await expect(page.getByText("Your child chose Captain Silas as Pip's voice.")).toBeVisible();
  await page.getByLabel("Child's first name").fill("Amina");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { name: "Hi Amina!" })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("tutor.profile.v1")!) as unknown)).toMatchObject({ theme: "space", voice: "silas" });
  expect(await page.evaluate(() => sessionStorage.getItem("tutor.welcome.v1"))).toBeNull();
});

test("a grown-up can turn subjects off, but not all of them", async ({ page }) => {
  await openAs(page, SAM);
  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  const subject = (name: string) => page.getByRole("switch", { name });
  await expect(subject("English")).toBeChecked();
  for (const name of ["Maths", "Science"]) await subject(name).click();
  await expect(subject("English")).toBeDisabled();
  await subject("Maths").click();
  await subject("English").click();
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Back to Pip" }).click();

  await expect(page.getByRole("group", { name: "Subjects" }).getByRole("button")).toHaveCount(1);
  await openSubject(page, "Maths");
});

test("the first session starts with a quick check of what the child knows", async ({ page }) => {
  await openAs(page, SAM, []);
  await startSession(page);
  let asked = 0;
  await play(page, { sees: (s) => void (asked += s.kind === "item" ? 1 : 0) }, (s) => s.kind === "say" && s.line.startsWith("Thanks, Sam!"));
  expect(asked).toBeGreaterThan(0);
  expect(asked).toBeLessThanOrEqual(10);
  const done = (await history(page)).find((e) => e.type === "placement_done");
  expect(done).toMatchObject({ year: "Y2", probed: asked, gaps: [] });
});

test("the quick check can be skipped part-way, and isn't offered again", async ({ page }) => {
  await openAs(page, SAM, []);
  await startSession(page);
  await play(page, {}, (s) => s.kind === "item" && s.stage === "placement");
  await page.getByRole("button", { name: "Skip warm-up" }).click();
  await expect(page.getByText("No problem, Sam!")).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip warm-up" })).toHaveCount(0);
  expect((await history(page)).find((e) => e.type === "placement_done")).toMatchObject({ probed: 0, skipped: true });

  await page.reload();
  await expect(page.locator(".session")).toBeVisible({ timeout: 30_000 });
  const lesson = await play(page, {}, (s) => s.kind === "item");
  expect(lesson).toMatchObject({ stage: "check" });
});

test("a child can stop part-way, but not by accident", async ({ page }) => {
  await openAs(page, SAM);
  await startSession(page);
  await page.getByRole("button", { name: "stop" }).click();
  await expect(page.getByText("Stop for today?")).toBeVisible();
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByText("Stop for today?")).toBeHidden();
  await expect(page.locator(".session")).toBeVisible();

  await page.getByRole("button", { name: "stop" }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
  expect((await history(page)).at(-1)?.type).toBe("session_ended");
});
