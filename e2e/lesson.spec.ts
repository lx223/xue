import { expect, expectFits, goHome, history, in3D, openAs, openGrownUps, play, SAM, skipDressUp, startSession, test } from "./pip";

test("a child learns something new, and still knows it a week later", async ({ page }) => {
  await openAs(page, SAM);
  await startSession(page);

  // Gets one warm-up question right and the rest wrong, so Pip teaches it. Slips once in practice, then has it.
  const warmUps = new Set<string>();
  let slipped = false;
  let hinted = false;
  const stages: string[] = [];
  let unit = "";
  const end = await play(page, {
    knows: (s) => {
      if (s.stage === "check") {
        warmUps.add(s.item.id);
        return warmUps.size === 1;
      }
      if (s.stage !== "practise" || slipped) return true;
      slipped = true;
      return false;
    },
    sees: async (s) => {
      const at = s.kind === "item" ? s.stage : s.kind;
      if (at !== "say" && at !== "feedback" && stages.at(-1) !== at) stages.push(at);
      if (s.kind === "item") unit = s.item.unit;
      if (s.kind === "item" && s.attempt === 2) {
        hinted = true;
        await expect(page.locator(".pill").first()).toHaveText("Practice");
      }
    },
  });
  expect(end).toBeUndefined(); // the session ran to its end
  expect(stages).toEqual(["journey", "check", "episode", "practise", "quiz", "reflect", "celebrate", "journey"]);
  expect(hinted, "a wrong practice answer gets a second go").toBe(true);
  await skipDressUp(page);
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
  await goHome(page);

  // The grown-up sees it, and jumps a week ahead.
  await openGrownUps(page);
  await expect(page.getByText("Learnt — re-check to come")).toHaveCount(1);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Open testing tools" }).click();
  await page.getByRole("button", { name: "+7 days" }).click();
  await expect(page.getByText("Jumped 7 days ahead", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back to Pip" }).click();

  // Next session opens with a re-check of the same thing.
  await startSession(page);
  const revisited = new Set<string>();
  await play(
    page,
    { sees: (s) => void (s.kind === "item" && s.stage === "revisit" && revisited.add(s.item.unit)) },
    (s) => s.kind === "item" && s.stage === "check",
  );
  expect([...revisited]).toEqual([unit]);
  expect((await history(page)).filter((e) => e.type === "stage_result" && e.stage === "revisit")).toMatchObject([
    { unit, outcome: "pass" },
  ]);
  await page.getByRole("button", { name: "stop" }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await goHome(page);
  await openGrownUps(page);
  await expect(page.getByText("Learnt ✓ remembered")).toHaveCount(1);
});

test("a child who already knows it skips the lesson", async ({ page }) => {
  await openAs(page, SAM);
  await startSession(page);
  const kinds = new Set<string>();
  await play(page, { sees: (s) => void kinds.add(s.kind) });
  expect(kinds).toContain("celebrate");
  expect(kinds).not.toContain("episode");
  await skipDressUp(page);
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
});

for (const joins of [true, false]) {
  test(`Pip offers a high five, and moves on ${joins ? "once the child joins in" : "without one"}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("tutor.cheers.v1", "2"));
    await openAs(page, SAM);
    if (!(await in3D(page))) return; // a flat Pip has no hands to hold out
    await startSession(page);
    // Inside the page, as it can be over before a slow machine clicks.
    await page.evaluate((tap) => {
      const watch = new MutationObserver(() => {
        const pip = document.querySelector<HTMLElement>(".cheer-offer");
        if (!pip) return;
        watch.disconnect();
        const at = performance.now();
        if (tap) pip.click();
        new MutationObserver((_, me) => {
          if (document.querySelector(".cheer")) return;
          me.disconnect();
          Object.assign(window, { __offer: { name: pip.ariaLabel, lasted: performance.now() - at } });
        }).observe(document.body, { childList: true, subtree: true });
      });
      watch.observe(document.body, { childList: true, subtree: true });
    }, joins);
    await play(page, {}, (s) => s.kind === "feedback" && s.correct);
    const offer = await (await page.waitForFunction(() => (window as unknown as { __offer?: { name: string; lasted: number } }).__offer)).jsonValue();
    expect(offer!.name).toBe("Give Pip a high five");
    if (!joins) expect(offer!.lasted, "time to notice it and tap").toBeGreaterThan(3500);
    await expect(page.locator(".wroot")).toBeVisible(); // the next question, without tapping Next
    expect(await page.evaluate(() => localStorage.getItem("tutor.cheers.v1")), "next time it's something else").toBe("3");
  });
}

test("a right answer is celebrated without repeating it, then Pip moves on by itself", async ({ page }) => {
  await openAs(page, SAM);
  await startSession(page);
  // The child asks to stop as soon as the well done appears. Done inside the page, as it can be over before a slow machine clicks.
  await page.evaluate(() => {
    const watch = new MutationObserver(() => {
      if (!document.querySelector(".cheer")) return;
      watch.disconnect();
      document.querySelector<HTMLElement>(".btn-exit")!.click();
    });
    watch.observe(document.body, { childList: true, subtree: true });
  });
  await play(page, {}, (s) => s.kind === "feedback" && s.correct);
  await expect(page.getByRole("heading", { name: "Stop for today?" })).toBeVisible();
  await expect(page.locator(".cheer-line")).toHaveAttribute("aria-label", /^(Yes|Spot on|That's it|You got it|Brilliant)!$/);
  await expectFits(page, "cheer");

  await page.waitForTimeout(3000); // longer than it lasts: it waits for the child to decide
  await expect(page.locator(".cheer")).toBeVisible();
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.locator(".wroot")).toBeVisible(); // the next question, without tapping Next
});
