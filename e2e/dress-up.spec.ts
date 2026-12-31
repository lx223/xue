import type { Page } from "@playwright/test";
import type { TutorEventBody } from "../src/core/events/types";
import { chooseYourPip, dressUp, expect, expectFits, has3D, history, in3D, openAs, openGrownUps, openPip, openTimesTables, play, playRound, SAM, startSession, test } from "./pip";

const PLACED: TutorEventBody = { type: "placement_done", year: "Y2", subjects: ["MA"], probed: 0, gaps: [] };
const home = (page: Page) => page.getByRole("heading", { name: "Hi Sam!" });
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("tutor.pip.v1") ?? "null") as unknown);

test("a new child chooses their Pip before a grown-up sets it up", async ({ page }) => {
  await openPip(page);
  const body = (await has3D(page)) ? "unicorn" : "pip"; // a flat Pip comes in every colour, but only as Pip
  if (body === "unicorn") {
    await page.getByRole("button", { name: "Unicorn" }).click();
    await expect(page.locator(".bubble")).toContainText("I'm a unicorn!");
  }
  await page.getByRole("button", { name: "Pink" }).click();
  await chooseYourPip(page);
  await page.getByLabel("Child's first name").fill("Sam");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(home(page)).toBeVisible();
  expect(await saved(page)).toEqual({ body, colour: "pink", worn: {} });
});

test("Pip can turn into something else later, and keeps what Pip has on", async ({ page }) => {
  await openAs(page, SAM, [PLACED, { type: "decoration_chosen", decoration: "crown" }]);
  if (!(await in3D(page))) return;
  await dressUp(page).click();
  await page.getByRole("tab", { name: "Head" }).click();
  await page.getByRole("button", { name: "Crown", exact: true }).click();
  await page.getByRole("tab", { name: "Body" }).click();
  await page.getByRole("button", { name: "Dragon" }).click();
  await expect(page.locator(".bubble")).toContainText("I'm a dragon!");
  expect(await saved(page)).toEqual({ body: "dragon", colour: "teal", worn: { hat: "crown" } });
});

test("a child chooses a decoration, and Pip still has it on after a reload", async ({ page }) => {
  await openAs(page, SAM);
  if (!(await in3D(page))) return;
  await page.getByRole("button", { name: "Dress up Pip, 1 to choose" }).click();
  await expect(page.locator(".bubble")).toContainText("You can choose a new thing");
  await expectFits(page, "dress up");

  // Trying on is free; only what is kept is saved.
  await page.getByRole("tab", { name: "Head" }).click();
  await page.getByRole("button", { name: /^Wizard hat/ }).click();
  await expect(page.locator(".bubble")).toContainText("Wizard hat! Shall I keep it?");
  expect(await saved(page)).toBeNull();
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.locator(".bubble")).toContainText("I love my wizard hat!");

  // That was the only choice, so the next one can be tried on but not kept.
  await page.getByRole("tab", { name: "Clothes" }).click();
  await page.getByRole("button", { name: /^Stripy scarf/ }).click();
  await expect(page.locator(".bubble")).toContainText("Learn something new");
  await expect(page.getByRole("button", { name: "Keep it" })).toHaveCount(0);

  await page.getByRole("tab", { name: "Colour" }).click();
  await page.getByRole("button", { name: "Purple" }).click();
  await page.getByRole("button", { name: "Turn Pip round" }).click();
  await page.getByRole("button", { name: "back", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Dress up Pip", exact: true })).toBeVisible();
  expect(await saved(page)).toEqual({ body: "pip", colour: "purple", worn: { hat: "wizard-hat" } });
});

test("a child tries on an outfit, collects its last piece and wears it all", async ({ page }) => {
  const kept = ["pirate-hat", "eye-patch", "pirate-coat", "pirate-boots", "parrot"];
  const lesson = (i: number): TutorEventBody => ({ type: "stage_result", unit: `MA.Y2.NPV.3.k${i}`, stage: "check", outcome: "known" });
  await openAs(page, SAM, [PLACED, ...kept.map((_, i) => lesson(i)), ...kept.map((decoration): TutorEventBody => ({ type: "decoration_chosen", decoration }))]);
  if (!(await in3D(page))) return;
  await dressUp(page).click();

  // An outfit that isn't finished can be tried on, but isn't kept.
  await page.getByRole("button", { name: "Astronaut, 0 of 5 collected" }).click();
  await expect(page.locator(".bubble")).toContainText("I'm an astronaut!");
  await expect(page.getByRole("button", { name: /^Space suit/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Pirate, 5 of 6 collected" }).click();
  await expect(page.locator(".bubble")).toContainText("I'm a pirate!");
  expect(await saved(page)).toBeNull();
  await expectFits(page, "outfits");
  const last = page.getByRole("button", { name: "Dinosaur, 0 of 5 collected" }); // out of sight on a phone until the row scrolls
  await last.click();
  await expect(last).toBeInViewport({ ratio: 0.99 });
  await page.getByRole("button", { name: "Pirate, 5 of 6 collected" }).click();

  await page.getByRole("button", { name: /^Telescope/ }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.locator(".bubble")).toContainText("That's everything! I'm a pirate!");
  await expect(page.getByRole("button", { name: "Pirate, 6 of 6 collected" })).toBeVisible();
  const worn = { hat: "pirate-hat", face: "eye-patch", suit: "pirate-coat", feet: "pirate-boots", back: "parrot", hand: "telescope" };
  expect(await saved(page)).toEqual({ body: "pip", colour: "teal", worn });
});

test("a child chooses a dance, and Pip does it after a right answer", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("tutor.cheers.v1", "1")); // the turn of the first dance
  await openAs(page, SAM);
  if (!(await in3D(page))) return;
  await dressUp(page).click();
  await page.getByRole("tab", { name: "Moves" }).click();
  await expectFits(page, "moves");
  await page.getByRole("button", { name: "High five", exact: true }).click(); // everyone has this one
  await expect(page.locator(".bubble")).toContainText("High five!");
  await expect(page.getByRole("button", { name: "Keep it" })).toHaveCount(0);

  await page.getByRole("button", { name: "Floss dance, not collected yet" }).click();
  await expect(page.locator(".bubble")).toContainText("Floss dance! Shall I keep it?");
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.locator(".bubble")).toContainText("Get one right to see it!");
  await page.getByRole("button", { name: "Twist, not collected yet" }).click();
  await expect(page.locator(".bubble")).toContainText("Learn something new");
  await page.getByRole("button", { name: "Floss dance", exact: true }).click();
  await page.getByRole("button", { name: "back", exact: true }).click();

  await startSession(page);
  // Inside the page, as it can be over before a slow machine looks.
  await page.evaluate(() => {
    const watch = new MutationObserver(() => {
      const move = document.querySelector<HTMLElement>(".cheer .buddy-3d")?.dataset.move;
      if (move) Object.assign(window, { __move: move });
    });
    watch.observe(document.body, { childList: true, subtree: true });
  });
  await play(page, {}, (s) => s.kind === "feedback" && s.correct);
  await page.waitForFunction(() => (window as unknown as { __move?: string }).__move === "floss");
});

test("learning a lesson earns a choice straight away", async ({ page }) => {
  await openAs(page, SAM, [PLACED, { type: "decoration_chosen", decoration: "crown" }]);
  if (!(await in3D(page))) return;
  await startSession(page);
  await play(page);
  await expect(page.locator(".bubble")).toContainText("You learnt something new!");
  await page.getByRole("tab", { name: "Head" }).click();
  await page.getByRole("button", { name: /^Party hat/ }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  await page.getByRole("button", { name: "All done" }).click();
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
  expect((await history(page)).filter((e) => e.type === "decoration_chosen").map((e) => e.decoration)).toEqual(["crown", "party-hat"]);
});

test("times tables earn a choice for every five facts", async ({ page }) => {
  const learnt = (b: number): TutorEventBody => ({ type: "fact_answered", a: 2, b, form: "product", attempt: 1, correct: true, ms: 1, response: 2 * b });
  await openAs(page, SAM, [PLACED, { type: "decoration_chosen", decoration: "crown" }, learnt(2), learnt(2), learnt(3), learnt(3)]);
  if (!(await in3D(page))) return;
  await openTimesTables(page);
  await page.getByRole("button", { name: /^9 times table/ }).click();
  await playRound(page); // three more
  await page.getByRole("button", { name: "Choose something for Pip" }).click();
  await expect(page.locator(".bubble")).toContainText("You learnt something new!");
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Times tables", exact: true })).toBeVisible();
});

test("Pip goes flat if the browser takes 3D away", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    const all: WebGL2RenderingContext[] = [];
    (window as unknown as { __all3D: typeof all }).__all3D = all;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof get>) {
      const context = get.apply(this, args);
      if (context instanceof WebGL2RenderingContext) all.push(context);
      return context;
    } as typeof get;
  });
  await openAs(page, SAM);
  if (!(await in3D(page))) return;
  await dressUp(page).click();
  await expect(page.getByRole("tab", { name: "Outfits" })).toBeVisible();
  await page.evaluate(() => (window as unknown as { __all3D: WebGL2RenderingContext[] }).__all3D.forEach((gl) => gl.getExtension("WEBGL_lose_context")?.loseContext()));
  await expect(page.getByText("Pip can't dress up on this device.")).toBeVisible();
  await page.getByRole("button", { name: "Go back" }).click();
  await expect(home(page)).toBeVisible();
  await expect(dressUp(page)).toHaveCount(0);
  await expect(page.locator("svg.buddy")).toBeVisible();
});

test("deleting progress also undresses Pip", async ({ page }) => {
  await openAs(page, SAM, [PLACED, { type: "decoration_chosen", decoration: "crown" }]);
  if (!(await in3D(page))) return;
  await dressUp(page).click();
  await page.getByRole("tab", { name: "Head" }).click();
  await page.getByRole("button", { name: "Crown", exact: true }).click();
  await page.getByRole("button", { name: "back", exact: true }).click();
  expect(await saved(page)).toEqual({ body: "pip", colour: "teal", worn: { hat: "crown" } });
  await openGrownUps(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete all progress" }).click();
  await page.getByRole("button", { name: "Delete progress" }).click();
  expect(await saved(page)).toEqual({ body: "pip", colour: "teal", worn: {} });
});

test("nothing moves under a child's finger when the browser turns out not to draw 3D", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof get>) {
      return args[0].startsWith("webgl") ? null : get.apply(this, args);
    } as typeof get;
  });
  let arrive = () => {};
  const held = new Promise<void>((r) => (arrive = r));
  await page.route(/\/stage-[^/]+\.js$/, (route) => held.then(() => route.continue()));
  await openAs(page, SAM, undefined, 1, "domcontentloaded");
  const choose = page.getByRole("button", { name: /^Maths/ });
  await expect(dressUp(page)).toBeVisible();
  const before = await choose.boundingBox();
  arrive();
  await expect(dressUp(page)).toHaveCount(0);
  expect(await choose.boundingBox()).toEqual(before);
});

test("a child plays with Pip on the opening page: a high five, a turn, then a move they have collected", async ({ page }) => {
  await openAs(page, SAM, [PLACED, { type: "move_chosen", move: "floss" }]);
  const threeD = await in3D(page);
  const pip = page.locator(".home-pip");
  const move = page.locator(".home-pip .buddy-3d");
  const ask = page.locator(".home-ask");
  const maths = page.getByRole("button", { name: /^Maths/ });
  const before = await maths.boundingBox();
  await expect(pip).toHaveAccessibleName("Play with Pip");
  await pip.click();
  if (!threeD) {
    await expect(ask).toContainText("That tickles!");
    return;
  }
  await expect(move).toHaveAttribute("data-move", "high-five");
  await expect(ask).toContainText("High five!");
  expect(await maths.boundingBox(), "nothing moves under a child's finger").toEqual(before);
  await expect(pip).toHaveAccessibleName("Give Pip a high five");
  await pip.click();
  await expect(page.locator(".pip-play[data-met]")).toBeVisible();
  await expect(move).not.toHaveAttribute("data-move"); // Pip goes back to waving

  // Turning Pip is not a tap.
  const box = (await pip.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 4 });
  await page.mouse.up();
  await expect(pip).toHaveAccessibleName("Play with Pip");
  await expect(ask).toHaveText("What shall we learn?");

  await pip.click();
  await expect(ask).toContainText(/tickles/);
  await pip.press("Enter"); // the only greeting is the high five
  await expect(move).toHaveAttribute("data-move", "high-five");
  await pip.click();
  await expect(page.locator(".pip-play[data-met]")).toBeVisible();
  await pip.click();
  await expect(move).toHaveAttribute("data-move", "floss");
  await expect(ask).toContainText("Floss dance!");
});

test("a new child can play with Pip before anything is set up", async ({ page }) => {
  await openPip(page);
  const threeD = await has3D(page);
  const pip = page.locator(".dr-spinner");
  await pip.click();
  await expect(page.locator(".bubble")).toContainText(threeD ? "High five!" : "That tickles!");
  if (threeD) {
    await expect(pip).toHaveAccessibleName("Give Pip a high five");
    await page.getByRole("button", { name: "Pink" }).click(); // choosing goes first
    await expect(pip).toHaveAccessibleName("Play with Pip");
  }
  await chooseYourPip(page);
  await expect(page.getByLabel("Child's first name")).toBeVisible();
});
