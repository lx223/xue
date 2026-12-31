import { readFileSync } from "node:fs";
import type { TutorEventBody } from "../src/core/events/types";
import type { Storyline } from "../src/core/journeys/types";
import type { Step } from "../src/core/stages/types";
import { expect, expectFits, goHome, history, openAs, play, SAM, skipDressUp, test } from "./pip";

test.use({ everything: true }); // hidden from children for now, with computing

const storyOf = (year: string) => (JSON.parse(readFileSync(new URL(`../src/content/storylines/${year}.json`, import.meta.url), "utf8")) as Storyline[])[0];
const PERCY = storyOf("Y2");
const placed = (year: string): TutorEventBody => ({ type: "placement_done", year, subjects: ["MA", "EN", "SC", "CO"], probed: 0, gaps: [] });
const before = (story: Storyline, year: string, chapters: number): TutorEventBody[] => [
  placed(year),
  { type: "journey_started", journey: story.id },
  ...story.lessons.slice(0, chapters).flatMap(({ unit }): TutorEventBody[] => [
    { type: "lesson_started", unit, flow: "learn", storyline: story.id },
    { type: "stage_result", unit, stage: "check", outcome: "known" },
    { type: "lesson_ended", unit, result: "known" },
  ]),
];

test("a child starts a story, wins its first piece, and Pip carries on with it", async ({ page }) => {
  await openAs(page, SAM, [placed("Y2")]);
  await expectFits(page, "chooser");
  await page.getByRole("button", { name: /^The penguin in the post, New story/ }).click();
  await expect(page).toHaveURL(/#\/choose\/ST\.Y2\.penguin-in-the-post$/);
  await expect(page.getByRole("list", { name: "Chapters" }).getByRole("listitem")).toHaveCount(PERCY.lessons.length);
  await expectFits(page, "story");
  await page.getByRole("button", { name: "Start the story" }).click();

  await expect(page.locator(".session")).toBeVisible();
  await page.reload(); // the link leads back to the story
  await expect(page).toHaveURL(/#\/story\/ST\.Y2\.penguin-in-the-post$/);
  await expect(page.locator(".session")).toBeVisible({ timeout: 30_000 });
  const pictures: Step[] = [];
  await play(page, {
    sees: async (s) => {
      if (s.kind !== "journey") return;
      pictures.push(s);
      await expect(page.getByRole("heading", { name: PERCY.question })).toBeVisible();
      await expect(page.locator(".st-piece")).toHaveCount(PERCY.lessons.length);
      await expect(page.locator(".st-piece[data-state=learnt]")).toHaveCount(s.view.learnt);
      await expectFits(page, "story picture");
    },
  });
  expect(pictures.map((s) => s.kind === "journey" && s.won)).toEqual([undefined, undefined, PERCY.lessons[0].unit]);

  await skipDressUp(page);
  await expect(page.getByRole("button", { name: "Carry on" })).toBeVisible(); // back on the story's page
  await page.goto("./?mute=1&seed=1");
  await page.getByRole("button", { name: /^The penguin in the post, Story: 1 of/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.locator(".session")).toBeVisible();
  const step = await play(page, {}, (s) => s.kind === "journey");
  expect(step?.kind === "journey" && step.line).toBe(PERCY.lessons[1].link);
});

for (const year of ["R", "Y1", "Y2", "Y3", "Y4", "Y5", "Y6"])
  test(`the ${year} story's finale can be played, and lights up its picture`, async ({ page }) => {
    const story = storyOf(year);
    await openAs(page, { ...SAM, year }, before(story, year, story.lessons.length));
    await page.getByRole("button", { name: new RegExp(`^${story.title}, Story: 6 of 6`) }).click({ timeout: 30_000 });
    await page.getByRole("button", { name: story.finale.title }).click();
    await expect(page.locator(".session")).toBeVisible();
    let slips = 1;
    await play(page, {
      knows: () => slips-- <= 0, // one slip: a second try, and the story goes on
      sees: async (s) => {
        if (s.kind !== "finale") return;
        await expect(page.locator(".st-piece[data-state=learnt]")).toHaveCount(story.lessons.length);
        await expectFits(page, "finale");
      },
    });
    const steps = story.finale.steps.length;
    expect((await history(page)).find((e) => e.type === "journey_finished")).toMatchObject({ journey: story.id, correct: steps - 1, total: steps });

      await goHome(page);
    await page.getByRole("button", { name: `${story.title}, Story 🏆` }).click();
    await expect(page.getByRole("button", { name: story.finale.title })).toBeVisible();
  });
