// What Pip looks like in each costume, dressing up and on the well done after a right answer, compared with the pictures
// kept in e2e/pictures. Look at every new picture before committing it: the tests only know when something has changed.
import { BODIES, DECORATIONS, OUTFITS } from "../src/core/pip/decorations";
import { expect, openAs, play, SAM, startSession, test } from "./pip";

// Each browser draws 3D a little differently, so one is enough.
test.skip(({ browserName, isMobile }) => browserName !== "chromium" || !!isMobile || process.platform !== "linux", "The pictures are from Chrome on Linux");

const COSTUMES = [
  ...OUTFITS.map(({ id, name }) => ({ id, name, tab: "Outfits", button: new RegExp(`^${name}, `) })),
  ...BODIES.filter((b) => OUTFITS.some((o) => o.id === b.id)).map(({ id, name }) => ({ id: `${id}-body`, name: `${name}'s body`, tab: "Body", button: new RegExp(`^${name}$`) })),
];

/** Without a graphics chip Pip holds still, so each picture comes out the same every time. */
const png = (data: string) => Buffer.from(data.split(",")[1], "base64");
const SAME = { maxDiffPixelRatio: 0.002 }; // about 250 pixels: enough to notice one foot in the wrong place

for (const { id, name, tab, button } of COSTUMES) {
  test(`${name} looks right, and so does the celebration`, async ({ page }) => {
    await openAs(page, SAM, DECORATIONS.map((d) => ({ type: "decoration_chosen", decoration: d.id })));
    await page.getByRole("button", { name: /^Dress up Pip/ }).click();
    await page.getByRole("tab", { name: tab }).click();
    await page.getByRole("button", { name: button }).click();
    const pip = page.locator(".dr-page .buddy-3d canvas");
    await expect(pip).toBeVisible();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    expect.soft(png(await pip.evaluate((c: HTMLCanvasElement) => c.toDataURL()))).toMatchSnapshot(`${id}.png`, SAME);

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
