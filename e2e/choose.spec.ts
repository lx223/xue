import type { TutorEventBody } from "../src/core/events/types";
import { expect, expectFits, history, openAs, openGrownUps, play, SAM, skipDressUp, test } from "./pip";

test("a child picks a topic and a lesson, with no quick check first", async ({ page }) => {
  await openAs(page, SAM, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await expect(page.getByRole("heading", { name: "What shall we learn?" })).toBeVisible();
  await expectFits(page, "subjects");
  await page.getByRole("button", { name: /^Maths/ }).click();
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
  const numbers = page.getByRole("button", { name: /^Numbers, 0 of/ });
  await expect(numbers).toBeVisible({ timeout: 30_000 }); // the lessons may still be downloading
  await expectFits(page, "topics");

  await numbers.click();
  await expect(page.getByRole("heading", { name: "Numbers" })).toBeVisible();
  await expectFits(page, "lessons");
  await page.getByRole("button", { name: "Split a number into tens and ones" }).click();
  await expect(page.locator(".session")).toBeVisible();

  const units = new Set<string>();
  const stages = new Set<string>();
  await play(page, {
    sees: (s) => {
      if (s.kind !== "item") return;
      units.add(s.item.unit);
      stages.add(s.stage);
    },
  });
  expect([...units]).toEqual(["MA.Y2.NPV.2.k4"]);
  expect([...stages]).toEqual(["check"]); // no placement

  await skipDressUp(page);
  // Back where they were, with that lesson marked.
  await expect(page.getByRole("heading", { name: "Numbers" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Split a number into tens and ones.*learnt/ })).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Numbers, 1 of/ })).toBeVisible();
  expect((await history(page)).some((e) => e.type === "placement_done")).toBe(false);
});

test("times tables is under maths, and leads back there", async ({ page }) => {
  await openAs(page, SAM);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Maths/ }).click();
  await page.getByRole("button", { name: /^Times tables/ }).click();
  await expect(page.getByRole("heading", { name: "Times tables", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "What shall we learn?" })).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
});

/** Sam, who has learnt these Year 2 number lessons. */
const learnt = (...lessons: string[]): TutorEventBody[] => lessons.map((k) => ({ type: "stage_result", unit: `MA.Y2.NPV.${k}`, stage: "check", outcome: "known" }));

test("a lesson already learnt can be practised without the teaching", async ({ page }) => {
  await openAs(page, SAM, learnt("2.k4"));
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Maths/ }).click();
  await page.getByRole("button", { name: /^Numbers, 1 of/ }).click({ timeout: 30_000 });
  await expect(page.getByText("Learn 3 more lessons to open the topic check.")).toBeVisible();
  await page.getByRole("button", { name: /Split a number into tens and ones/ }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Watch the lesson again" })).toBeVisible();
  await expectFits(page, "practise or watch again");
  await page.getByRole("button", { name: "Just practise" }).click();
  await expect(page.locator(".session")).toBeVisible();

  const seen = new Set<string>();
  await play(page, { sees: (s) => void seen.add(s.kind === "item" ? s.stage : s.kind) });
  expect([...seen].sort()).toEqual(["feedback", "practise", "say"]);
  await expect(page.getByRole("heading", { name: "Numbers" })).toBeVisible();
});

test("a topic check gives a score and leads on to practice", async ({ page }) => {
  await openAs(page, SAM, learnt("3.k1", "3.k2", "4.k1", "4.k2"));
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Maths/ }).click();
  await page.getByRole("button", { name: /^Numbers, 4 of/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Topic check" }).click();
  await expect(page.locator(".session")).toBeVisible();

  let asked = 0;
  await play(page, { knows: () => asked++ > 0 }, (s) => s.kind === "results"); // the first one wrong
  await expect(page.getByText("9 out of 10")).toBeVisible();
  await expectFits(page, "topic check results");
  await page.getByRole("listitem").getByRole("button").click();
  await expect(page.locator(".session .bubble")).toContainText("Let's practise");
  const practice = await play(page, {}, (s) => s.kind === "item");
  expect(practice).toMatchObject({ stage: "practise" });

  await page.getByRole("button", { name: "stop", exact: true }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByText("Last topic check: 9 out of 10")).toBeVisible();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await openGrownUps(page);
  await expect(page.getByText("Numbers: 9 out of 10")).toBeVisible();
});
