// A history too long for localStorage moves to IndexedDB. The rules are in tests/long-history.test.ts; this is the real browser.
import type { TutorEventBody } from "../src/core/events/types";
import { expect, history, openAs, openGrownUps, openPip, SAM, test } from "./pip";

const UNIT = "MA.Y2.NPV.2.k1";
const FIRST: TutorEventBody[] = [
  { type: "placement_done", year: "Y2", subjects: ["MA"], probed: 0, gaps: [] },
  { type: "stage_result", unit: UNIT, stage: "quiz", outcome: "pass", correct: 5, total: 5 },
];
const ANSWER: TutorEventBody = { type: "item_answered", unit: UNIT, stage: "practise", itemKind: "bundle_count", rep: "base-10", correct: true, attempt: 1, hinted: false, ms: 900, response: "x".repeat(200) };

test("a long history is kept, and can be deleted", async ({ page }) => {
  await openAs(page, SAM, [...FIRST, ...Array.from({ length: 3000 }, () => ANSWER)]);
  await expect.poll(async () => (await history(page)).length, "moved out of localStorage").toBe(1);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  const known = () => page.evaluate(async () => {
    const { log } = (globalThis as unknown as { __pipServices: { log: { all(): { id: string }[] } } }).__pipServices;
    return log.all().map((e) => e.id);
  });
  expect(await known()).toEqual(Array.from({ length: 3002 }, (_, i) => `seed-${i}`));

  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete all progress" }).click();
  await page.getByRole("button", { name: "Delete progress" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  expect(await history(page)).toEqual([]);
  await openPip(page);
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  expect(await known()).toEqual([]);
});
