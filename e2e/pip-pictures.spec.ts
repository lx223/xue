// What Pip looks like in each costume, dressing up, after a right answer (dances and greetings too) and when today's time is up, compared with the pictures
// kept in e2e/pictures. Look at every new picture before committing it: the tests only know when something has changed.
import type { Page } from "@playwright/test";
import { BODIES, DECORATIONS, type Look, OUTFITS, PLAIN, wearing } from "../src/core/pip/decorations";
import { DANCES, GREETINGS, moveFor, MOVES } from "../src/core/pip/moves";
import type { TutorEventBody } from "../src/core/events/types";
import { expect, hasLearnt, openAs, play, SAM, startSession, test } from "./pip";

// Each browser draws 3D a little differently, so one is enough.
test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !!isMobile || process.platform !== "linux", "The pictures are from Chrome on Linux");

const COSTUMES = [
  ...OUTFITS.map(({ id, name }) => ({ id, name, tab: "Outfits", button: new RegExp(`^${name}, `) })),
  ...BODIES.filter((b) => OUTFITS.some((o) => o.id === b.id)).map(({ id, name }) => ({ id: `${id}-body`, name: `${name}'s body`, tab: "Body", button: new RegExp(`^${name}$`) })),
];

const EVERYTHING = [
  ...DECORATIONS.map((d): TutorEventBody => ({ type: "decoration_chosen", decoration: d.id })),
  ...MOVES.map((m): TutorEventBody => ({ type: "move_chosen", move: m.id })),
];

/** Without a graphics chip Pip holds still, so each picture comes out the same every time. */
const png = (data: string) => Buffer.from(data.split(",")[1], "base64");
const picture = async (page: Page, canvas: string) => {
  await expect(page.locator(canvas)).toBeVisible();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return png(await page.locator(canvas).evaluate((c: HTMLCanvasElement) => c.toDataURL()));
};
const SAME = { maxDiffPixelRatio: 0.002 }; // about 250 pixels: enough to notice one foot in the wrong place

/** Answer a question right, and give Pip's picture. With `join`, taps Pip first. */
async function cheer(page: Page, join = false) {
  // The well done is over in 2 seconds, which may be before a slow machine looks, so it's caught inside the page.
  await page.evaluate((tap) => {
    const drawn = (then: () => void) => requestAnimationFrame(() => requestAnimationFrame(then));
    const watch = new MutationObserver(() => {
      const canvas = document.querySelector<HTMLCanvasElement>(".cheer .buddy-3d canvas");
      if (!canvas) return;
      watch.disconnect();
      if (tap) document.querySelector<HTMLElement>(".cheer-offer")!.click();
      drawn(() => Object.assign(window, { __cheer: canvas.toDataURL() }));
    });
    watch.observe(document.body, { childList: true, subtree: true });
  }, join);
  await startSession(page);
  await play(page, {}, (s) => s.kind === "feedback" && s.correct);
  const picture = await page.waitForFunction(() => (window as unknown as { __cheer?: string }).__cheer);
  return png((await picture.jsonValue())!);
}

for (const { id, name, tab, button } of COSTUMES) {
  test(`${name} looks right, and so does the celebration`, async ({ page }) => {
    await openAs(page, SAM, EVERYTHING);
    await page.getByRole("button", { name: /^Dress up Pip/ }).click();
    await page.getByRole("tab", { name: tab }).click();
    await page.getByRole("button", { name: button }).click();
    expect.soft(await picture(page, ".dr-page .buddy-3d canvas")).toMatchSnapshot(`${id}.png`, SAME);

    await page.getByRole("button", { name: "back", exact: true }).click();
    expect(await cheer(page)).toMatchSnapshot(`${id}-right-answer.png`, SAME);
  });
}

const outfit = (id: string): Look => ({ ...PLAIN, worn: wearing(OUTFITS.find((o) => o.id === id)!) });
const turnFor = (look: Look, id: string) => Array.from({ length: 30 }, (_, i) => moveFor(i, look, new Set(MOVES.map((m) => m.id)))).findIndex((m) => (m.dance ?? m.greeting?.id) === id);
const SHOWS: { id: string; look?: Look; as?: string; join?: boolean }[] = [
  ...DANCES.map(({ id }) => ({ id })),
  ...GREETINGS.flatMap(({ id }) => [{ id }, { id, join: true }]),
  { id: "floss", look: outfit("wukong"), as: "wukong" }, // puts the staff down
  { id: "high-five", look: outfit("prince"), as: "prince" }, // in gloves
];
for (const { id, look = PLAIN, as = "pip", join = false } of SHOWS) {
  test(`${as} celebrates with a ${id}${join ? ", and the child joins in" : ""}`, async ({ page }) => {
    await page.addInitScript(([l, turn]) => {
      localStorage.setItem("tutor.pip.v1", l);
      localStorage.setItem("tutor.cheers.v1", turn);
    }, [JSON.stringify(look), String(turnFor(look, id))]);
    await openAs(page, SAM, EVERYTHING);
    expect(await cheer(page, join)).toMatchSnapshot(`${as}-${id}${join ? "-joined" : ""}.png`, SAME);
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
