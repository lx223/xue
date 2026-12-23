import type { TutorEventBody } from "../src/core/events/types";
import type { Step } from "../src/core/stages/types";
import { expect, expectFits, history, openAs, play, SAM, startSession, test } from "./pip";

const LESSONS = ["2.k1", "3.k1", "2.k2", "3.k2", "2.k6", "2.k3", "2.k4", "2.k5"].map((k) => `MA.Y2.NPV.${k}`);
const learnt = (unit: string): TutorEventBody[] => [
  { type: "lesson_started", unit, flow: "learn" },
  { type: "stage_result", unit, stage: "check", outcome: "known" },
];
const onlyMaths = { ...SAM, subjects: ["MA"] };
const before = (lessons: number): TutorEventBody[] => [
  { type: "placement_done", year: "Y2", subjects: ["MA"], probed: 0, gaps: [] },
  { type: "journey_started", journey: "MA.Y2.tens-and-ones" },
  ...LESSONS.slice(0, lessons).flatMap(learnt),
];

test("the last lesson of a journey shows the way to its finale", async ({ page }) => {
  await openAs(page, onlyMaths, before(7));
  await startSession(page);
  const maps: Step[] = [];
  await play(page, {
    sees: async (s) => {
      if (s.kind !== "journey") return;
      maps.push(s);
      await expect(page.getByRole("heading", { name: "How can you count a huge pile without getting lost?" })).toBeVisible();
      await expect(page.locator(".jn-stone")).toHaveCount(9);
      await expectFits(page, "journey map");
    },
  });
  expect(maps.map((s) => s.kind === "journey" && s.view.learnt)).toEqual([7, 8]);
});

test("a child finishes a journey, then sees it finished in the chooser", async ({ page }) => {
  await openAs(page, onlyMaths, before(8));
  await startSession(page);
  let slips = 1;
  const won: number[] = [];
  await play(page, {
    knows: (s) => s.stage !== "finale" || slips-- <= 0, // one slip: a second try, and the story goes on
    sees: async (s) => {
      if (s.kind === "item" && s.story) {
        won.push(await page.locator(".jn-piece[data-won]").count());
        if (s.attempt === 1) await expect(page.locator(".session .bubble")).toContainText(s.story.text);
      }
      if (s.kind === "finale") await expectFits(page, "finale");
    },
  });
  expect(won).toEqual([0, 0, 1, 2, 3, 4]);
  expect((await history(page)).find((e) => e.type === "journey_finished")).toMatchObject({ correct: 4, total: 5 });

  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Numbers, 8 of/ }).click();
  const card = page.getByRole("button", { name: /^Pip's pencil factory/ });
  await expect(card).toContainText("🏆");
  await card.click();
  await expect(page.getByRole("button", { name: "Open the factory shop" })).toBeVisible();
  await expectFits(page, "topic");
});

test("the subject offers to carry on with the journey", async ({ page }) => {
  await openAs(page, onlyMaths, before(2));
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Carry on: Pip's pencil factory/ }).click();
  await expect(page.locator(".session")).toBeVisible();
  const step = await play(page, {}, (s) => s.kind === "journey");
  expect(step?.kind === "journey" && step.view.lessons.find((l) => l.state === "now")?.unit).toBe(LESSONS[2]);
});
