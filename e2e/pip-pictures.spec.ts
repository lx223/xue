// What Pip looks like in each costume, dressing up, after a right answer and when today's time is up, compared with the pictures
// kept in e2e/pictures. Look at every new picture before committing it: the tests only know when something has changed.
import type { Page } from "@playwright/test";
import { BODIES, DECORATIONS, type Look, OUTFITS, PLAIN, wearing } from "../src/core/pip/decorations";
import type { TutorEventBody } from "../src/core/events/types";
import { expect, hasLearnt, openAs, play, SAM, startSession, test } from "./pip";

// Each browser draws 3D a little differently, so one is enough.
test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !!isMobile || process.platform !== "linux", "The pictures are from Chrome on Linux");

const COSTUMES = [
  ...OUTFITS.map(({ id, name }) => ({ id, name, tab: "Outfits", button: new RegExp(`^${name}, `) })),
  ...BODIES.filter((b) => OUTFITS.some((o) => o.id === b.id)).map(({ id, name }) => ({ id: `${id}-body`, name: `${name}'s body`, tab: "Body", button: new RegExp(`^${name}$`) })),
];

const EVERYTHING = DECORATIONS.map((d): TutorEventBody => ({ type: "decoration_chosen", decoration: d.id }));

/** Without a graphics chip Pip holds still, so each picture comes out the same every time. */
const png = (data: string) => Buffer.from(data.split(",")[1], "base64");
const picture = async (page: Page, canvas: string) => {
  await expect(page.locator(canvas)).toBeVisible();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return png(await page.locator(canvas).evaluate((c: HTMLCanvasElement) => c.toDataURL()));
};
const SAME = { maxDiffPixelRatio: 0.002 }; // about 250 pixels: enough to notice one foot in the wrong place

for (const { id, name, tab, button } of COSTUMES) {
  test(`${name} looks right, and so does the celebration`, async ({ page }) => {
    await openAs(page, SAM, EVERYTHING);
    await page.getByRole("button", { name: /^Dress up Pip/ }).click();
    await page.getByRole("tab", { name: tab }).click();
    await page.getByRole("button", { name: button }).click();
    expect.soft(await picture(page, ".dr-page .buddy-3d canvas")).toMatchSnapshot(`${id}.png`, SAME);

    await page.getByRole("button", { name: "back", exact: true }).click();
    // The well done is over in 2 seconds, which may be before a slow machine looks, so it's caught inside the page.
    await page.evaluate(() => {
      const watch = new MutationObserver(() => {
        const canvas = document.querySelector<HTMLCanvasElement>(".cheer .buddy-3d canvas");
        if (!canvas) return;
        watch.disconnect();
        requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(window, { __cheer: canvas.toDataURL() })));
      });
      watch.observe(document.body, { childList: true, subtree: true });
    });
    await startSession(page);
    await play(page, {}, (s) => s.kind === "feedback" && s.correct);
    const cheer = await page.waitForFunction(() => (window as unknown as { __cheer?: string }).__cheer);
    expect(png((await cheer.jsonValue())!)).toMatchSnapshot(`${id}-right-answer.png`, SAME);
  });
}

const LOOKS: [string, Look][] = [
  ["pip", PLAIN],
  ...OUTFITS.map((o): [string, Look] => [o.id, { ...PLAIN, worn: wearing(o) }]),
  ["nezha-body", { ...PLAIN, body: "nezha" }],
  ["wukong-body", { ...PLAIN, body: "wukong" }],
];
for (const [id, look] of LOOKS) {
  test(`${id} dozes off when today's time is up`, async ({ page }) => {
    await hasLearnt(page, 30 * 60_000);
    await page.addInitScript((l) => localStorage.setItem("tutor.pip.v1", JSON.stringify(l)), look);
    await openAs(page, SAM, EVERYTHING); // no limit yet, so Pip says hello first
    await page.evaluate((p) => localStorage.setItem("tutor.profile.v1", JSON.stringify(p)), { ...SAM, dailyMinutes: 30 });
    await page.reload();
    await expect(page.getByRole("heading", { name: "All done for today!" })).toBeVisible();
    expect(await picture(page, ".time-up .buddy-3d canvas")).toMatchSnapshot(`${id}-time-up.png`, SAME);
  });
}
