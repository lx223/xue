// Lessons where the child does the thing: a poster made with Pip in the text editor, circuits built and tested, a
// spreadsheet that works things out, files that are lost, saved, named and tidied, and tools to make things with.
import type { Page } from "@playwright/test";
import type { Circuit } from "../src/core/circuit/circuit";
import type { WidgetSpec } from "../src/core/content/types";
import { buildCircuit, enterAnswer, expect, expectFits, history, make, openAs, type PipWindow, play, SAM, skipDressUp, test } from "./pip";

async function openPosterLesson(page: Page) {
  await openAs(page, SAM, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Computing/ }).click();
  await page.getByRole("button", { name: /^Making things on a computer/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Change how your writing looks" }).click();
  await expect(page.locator(".session")).toBeVisible();
}
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const word = (page: Page, text: string) => page.locator(".te-word").getByText(text, { exact: true });
const bubble = (page: Page) => page.locator(".episode .bubble");

test("Pip and the child make a poster together", async ({ page }) => {
  await openPosterLesson(page);
  await play(page, { knows: () => false }, (s) => s.kind === "episode"); // knowing it all already would skip the teaching
  await expectFits(page, "the first step");

  await button(page, "bigger").click();
  await expect(page.getByText("Tap a word first. Then press a button.")).toBeVisible();

  // slide across both words
  const [from, to] = [(await word(page, "Cake").boundingBox())!, (await word(page, "sale").boundingBox())!];
  await page.mouse.move(from.x + 8, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
  await page.mouse.up();
  await button(page, "bigger").click();
  await expect(bubble(page)).toContainText("The same words, but much bigger."); // without pressing Check
  await button(page, "Next ▶").click();

  // the wrong word: a hint, and the work stays
  await word(page, "at").click();
  await button(page, "bold").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Tap the word Today.");
  await expect(button(page, "Show me")).toBeHidden();
  await button(page, "Check ✓").click();
  await expect(word(page, "at")).toHaveClass(/te-bold/);
  await button(page, "Show me").click();
  await expect(word(page, "Today")).toHaveClass(/te-bold/);
  await button(page, "Next ▶").click();

  await word(page, "Yummy").click();
  await page.keyboard.press("Control+i");
  await expect(bubble(page)).toContainText("It leans over!");
  await button(page, "Next ▶").click();
  await word(page, "3").click();
  await button(page, "underline").click();
  await button(page, "Next ▶").click();

  // deleting the words is the mistake this step is about, and undo puts it right
  await button(page, "pick line 1").click();
  await button(page, "delete").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Press undo");
  await button(page, "undo").click();
  await button(page, "pick line 1").click();
  await button(page, "red").click();
  await button(page, "Next ▶").click();

  // now it's theirs, with everything done so far still there
  await expect(word(page, "Yummy")).toHaveClass(/te-italic/);
  await word(page, "Yummy").click();
  await button(page, "type words").click();
  await page.getByLabel("type your words").fill("Yummy buns for Gran");
  await page.keyboard.press("Enter");
  await expect(word(page, "Yummy")).toHaveClass(/te-italic/);
  await button(page, "add a picture").click();
  await button(page, "add birthday cake").click();
  await expect(button(page, "picture: birthday cake")).toBeVisible();
  await expectFits(page, "the finished poster");
  await button(page, "I'm done ✓").click();
  await expect(bubble(page)).toContainText("I love your poster, Sam!");
  await button(page, "Next ▶").click();

  const turns = (await history(page)).filter((e) => e.type === "your_turn");
  expect(turns.map((t) => t.reaction)).toEqual(["correct", "other", "correct", "correct", "changes_words_not_look", "correct"]);
});

test("the questions after it are done in the editor too", async ({ page }) => {
  await openPosterLesson(page);
  const widgets = new Set<string>();
  await play(page, {
    sees: async (s) => {
      if (s.kind !== "item") return;
      widgets.add(s.item.widget.type);
      await expectFits(page, s.item.widget.type);
    },
  });
  expect(widgets).toContain("text-editor");
  await skipDressUp(page);
  await expect(page.getByRole("button", { name: /Change how your writing looks.*learnt/ })).toBeVisible();
});

async function openCircuitLesson(page: Page, title: string, year = "Y4") {
  await openAs(page, { ...SAM, year }, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Science/ }).click();
  await page.getByRole("button", { name: /^(Electricity|Circuits)/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: title }).click();
  await expect(page.locator(".session")).toBeVisible();
}

/** Do the circuit step on screen the way its answer does. */
async function doStep(page: Page) {
  const { widget, answer } = (await page.evaluate(() => (window as PipWindow).__beat!.yourTurn))!;
  await buildCircuit(page, widget as Extract<WidgetSpec, { type: "circuit-build" }>, answer as Circuit);
}

test("a child builds a circuit, breaks it and mends it", async ({ page }) => {
  await openCircuitLesson(page, "Build a loop");
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
  const place = (n: number) => page.getByRole("button", { name: new RegExp(`^place ${n}:`) });
  const part = (name: string) => page.getByRole("group", { name: "parts to use" }).getByRole("button", { name, exact: true });
  const says = page.locator(".ck-says");
  await expectFits(page, "the first step");

  // drag the bulb into a gap
  await part("bulb").scrollIntoViewIfNeeded();
  const [from, to] = [(await part("bulb").boundingBox())!, (await place(1).boundingBox())!];
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(place(1)).toHaveAccessibleName("place 1: bulb");
  await expect(says).toHaveText("The bulb is off.");
  await button(page, "Next ▶").click();

  // nothing done yet: a hint, and another go
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Tap the wire. Then tap a gap.");
  await place(2).click(); // the place first, then the part
  await part("wire").click();
  await expect(bubble(page)).toContainText("Still off!");
  await button(page, "Next ▶").click();
  await part("wire").click();
  await place(4).click();
  await expect(says).toHaveText("The bulb is lit.");
  await expect(bubble(page)).toContainText("A circuit needs one complete loop.");
  await button(page, "Next ▶").click();
  await part("take out").click();
  await place(2).click();
  await expect(says).toHaveText("The bulb is off.");
  await button(page, "Next ▶").click();

  await doStep(page);
  await expect(says).toHaveText("The bulb glows a little. The buzzer buzzes quietly.");
  await button(page, "Next ▶").click();
  const turns = (await history(page)).filter((e) => e.type === "your_turn");
  expect(turns.map((t) => t.reaction)).toEqual(["correct", "other", "correct", "correct", "correct"]);
});

test("things tested in a circuit are written down", async ({ page }) => {
  await openCircuitLesson(page, "Let it flow or stop it");
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
  await doStep(page);
  await button(page, "Next ▶").click();
  await doStep(page);
  const results = page.getByRole("group", { name: "your results" });
  await expect(results.locator("[data-lit=true] li")).toHaveText(["steel key", "copper coin", "steel paper clip"]);
  await expect(results.locator("[data-lit=false] li")).toHaveText(["plastic spoon", "wooden log", "rubber glove"]);
  await expect(bubble(page)).toContainText("Everything that works is made of metal.");
  await expectFits(page, "the results");
});

test("circuit diagrams are built from symbols, in the lesson and in the questions after it", async ({ page }) => {
  await openCircuitLesson(page, "Draw it like an engineer", "Y6");
  let warmUps = 0;
  await play(page, { knows: () => warmUps++ > 1, sees: (s) => (s.kind === "item" ? expectFits(page, s.item.widget.type) : undefined) }); // two misses first, so that it is taught
  await skipDressUp(page);
  await expect(page.getByRole("button", { name: /Draw it like an engineer.*learnt/ })).toBeVisible();
});

test("a magnet pulls steel across the table, and two magnets push apart", async ({ page }) => {
  await openAs(page, { ...SAM, year: "Y3" }, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Science/ }).click();
  await page.getByRole("button", { name: /^Forces and magnets/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: /^Mission magnet/ }).click();
  await page.getByRole("button", { name: "Meet the magnets" }).click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
  const thing = (name: string) => page.locator(".mg").getByRole("button", { name });
  await expectFits(page, "the table");

  // drag the magnet towards the clip: it jumps on before they touch
  const magnet = page.getByRole("button", { name: /^your magnet/ });
  const [from, to] = [(await magnet.boundingBox())!, (await thing("steel paper clip").boundingBox())!];
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2 + from.width * 0.6, to.y + to.height * 0.8, { steps: 8 });
  await page.mouse.up();
  await expect(thing("steel paper clip, on the magnet")).toBeVisible();
  for (const t of ["wooden log", "rubber glove"]) await thing(t).click();
  if (await thing("steel key, on the magnet").isHidden()) await thing("steel key").click(); // it may have jumped on as the magnet went by
  await expect(bubble(page)).toContainText("It pulls some things towards it.");
  await button(page, "Next ▶").click();

  await button(page, "Push together").click();
  await expect(bubble(page)).toContainText("Snap!");
  await button(page, "Next ▶").click();
  await magnet.focus();
  await button(page, "Turn mine").click();
  await magnet.focus();
  for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowRight");
  await expect(page.getByText("They push apart. They repel!")).toBeVisible();
  await expect(bubble(page)).toContainText("Magnets can do both.");
  await expectFits(page, "the track");
});

async function openLightLesson(page: Page, year: string, title: string) {
  await openAs(page, { ...SAM, year }, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Science/ }).click();
  await page.getByRole("button", { name: /^Light/ }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: title }).click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
}

test("a child looks into a dark box, and only the torch can be seen", async ({ page }) => {
  await openLightLesson(page, "Y3", "No light, no sight");
  await expectFits(page, "the box");
  await button(page, "Shut").click();
  await expect(bubble(page)).toContainText("It's gone black!");
  await button(page, "Next ▶").click();
  await button(page, "A crack").click();
  await expect(bubble(page)).toContainText("a faint shape");
  await button(page, "Next ▶").click();
  await button(page, "gold crown").click(); // with the lid open it doesn't count
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("keep the lid shut");
  await button(page, "Shut").click();
  for (const t of ["apple", "torch"]) await button(page, t).click();
  await expect(bubble(page)).toContainText("Only the torch!");
  await expect(page.getByRole("group", { name: "your results" })).toContainText(/Seen in the dark\s*torch\s*Not seen\s*gold crown\s*apple/);
});

test("a shadow grows as the dragon is dragged to the torch", async ({ page }) => {
  await openLightLesson(page, "Y3", "Growing and shrinking shadows");
  await expectFits(page, "the shadow theatre");
  const dragon = page.getByRole("slider", { name: /^card dragon/ });
  const shadow = page.getByTestId("shadow");
  await expect(shadow).toHaveAttribute("data-size", "16");
  const box = (await dragon.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - box.width * 4, box.y + box.height / 2, { steps: 6 });
  await expect(shadow).toHaveAttribute("data-size", "48"); // it grows on the way, before letting go
  await page.mouse.up();
  await expect(bubble(page)).toContainText("It's a giant!");
  await button(page, "Next ▶").click();
  await dragon.focus();
  for (const key of ["ArrowLeft", "ArrowLeft", "ArrowRight", "ArrowRight", "ArrowRight"]) await page.keyboard.press(key);
  await expect(bubble(page)).toContainText("48, 24, 16, 12.");
  await expect(page.getByRole("table", { name: "your measurements" })).not.toContainText("?");
});

test("mirrors and cards send a beam of light to its target", async ({ page }) => {
  await openLightLesson(page, "Y6", "Straight as an arrow");
  await expectFits(page, "the cards");
  await page.getByRole("button", { name: /^card 2,/ }).click();
  await expect(page.getByText("No light reaches your eye.")).toBeVisible();
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: /^card 3,/ }).click();
  await expect(bubble(page)).toContainText("light travels in straight lines");
  await button(page, "Next ▶").click();
  await page.getByRole("button", { name: "hit the card and stop" }).click({ timeout: 20_000 });
  await button(page, "Next ▶").click();
  for (const m of ["3,0", "3,3", "1,3", "1,1"]) await page.getByRole("button", { name: `mirror ${m}: turn it` }).click(); // the last ones lie under the beam
  await expect(page.getByText("The light reaches the gem!")).toBeVisible();
  await expect(bubble(page)).toContainText("At each mirror it reflected.");
  await expectFits(page, "the mirrors");
});

async function openComputingLesson(page: Page, year: string, topic: RegExp, title: string) {
  await openAs(page, { ...SAM, year }, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Computing/ }).click();
  await page.getByRole("button", { name: topic }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: title }).click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
}

test("a picture is lost, then one is saved, closed and found again", async ({ page }) => {
  await openComputingLesson(page, "Y1", /^Making things on a computer/, "Save your work and find it again");
  await button(page, "cat").click();
  await expect(page.getByRole("img", { name: "a picture with cat" })).toBeVisible();
  await expect(button(page, "💾 Save")).toHaveCount(0);
  await expectFits(page, "the page");
  await button(page, "Close ✕").click();
  await expect(bubble(page)).toContainText("It's gone!");
  await button(page, "Next ▶").click();

  await button(page, "sun").click();
  await button(page, "Close ✕").click(); // not saved, again
  await expect(page.getByText("There's nothing here.")).toBeVisible();
  await button(page, "New page").click();
  await button(page, "rainbow").click();
  await button(page, "💾 Save").click();
  await button(page, "my picture").click();
  await expect(button(page, "Saved ✓")).toBeVisible();
  await button(page, "Close ✕").click();
  await expect(bubble(page)).toContainText("Save keeps your work.");
  await button(page, "Next ▶").click();
  await button(page, "open my picture").click();
  await expect(page.getByRole("img", { name: "a picture with rainbow" })).toBeVisible();
  await expect(bubble(page)).toContainText("just as you left it");
});

test("files are opened, named and tidied into folders, in the lesson and in the questions after it", async ({ page }) => {
  await openComputingLesson(page, "Y2", /^Making things on a computer/, "Name files and use folders");
  await button(page, "open work").click();
  await expect(page.getByRole("img", { name: "a picture with honeybee" })).toBeVisible();
  await expectFits(page, "an open file");
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("No rocket? Close it, and try another.");
  await button(page, "Close ✕").click();
  await button(page, "open work 3").click();
  await expect(bubble(page)).toContainText("There it is!");
  await page.reload(); // and from the start, all the way
  await expect(page.locator(".session")).toBeVisible({ timeout: 30_000 });
  let asked = 0;
  await play(page, { sees: (s) => void (s.kind === "item" && s.item.widget.type === "file-desk" && asked++) });
  expect(asked).toBeGreaterThan(0);
});

test("a formula works itself out again when a price goes up", async ({ page }) => {
  await openComputingLesson(page, "Y6", /^Information/, "Cells and formulas in a spreadsheet");
  const cell = (name: string) => page.locator(".sh-grid").getByRole("button", { name: new RegExp(`^${name}:`) });
  const key = (name: string) => page.locator(".sh-keys").getByRole("button", { name, exact: true }).click();
  await expectFits(page, "the spreadsheet");
  await cell("B3").click();
  await key("6");
  await key("put it in the cell");
  await expect(bubble(page)).toContainText("its name is B3!");
  await button(page, "Next ▶").click();
  await cell("B4").click();
  await key("8"); // typed in, not worked out
  await key("put it in the cell");
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("just a number you typed!");
  await cell("B4").click();
  await key("equals");
  await cell("B2").click();
  await key("plus");
  await cell("B3").click();
  await key("put it in the cell");
  await expect(cell("B4")).toHaveAccessibleName("B4: 8");
  await button(page, "Next ▶").click();
  await cell("B3").click();
  await key("9");
  await key("put it in the cell");
  await expect(cell("B4")).toHaveAccessibleName("B4: 11");
  await expect(bubble(page)).toContainText("changed all by itself!");
});

test("a pet is added to a database, and the questions after it use it too", async ({ page }) => {
  await openComputingLesson(page, "Y5", /^Information/, "Records and fields in a database");
  await expectFits(page, "the database");
  let asked = 0;
  await play(page, { sees: (s) => void (s.kind === "item" && s.item.widget.type === "database" && asked++) });
  expect(asked).toBeGreaterThan(0);
});

test("a real keyboard types on Pip's sign, and shift makes one capital", async ({ page }) => {
  await openComputingLesson(page, "Y1", /^Making things on a computer/, "Use the keys on a keyboard");
  await expectFits(page, "the keyboard");
  await page.keyboard.type("pip");
  await expect(bubble(page)).toContainText("That's my name!");
  await button(page, "Next ▶").click();
  for (let i = 0; i < 3; i++) await button(page, "delete").click();
  await button(page, "shift").click();
  for (const k of ["p", "i", "p"]) await button(page, k).click();
  await expect(page.getByRole("img", { name: "the sign says: Pip" })).toBeVisible();
  await expect(bubble(page)).toContainText("Shift makes a capital!");
});

test("a thumb is cropped out of a photo, but not the dog", async ({ page }) => {
  await openComputingLesson(page, "Y2", /^Making things on a computer/, "Take a clear photo and improve it");
  await button(page, "📷 Take the photo").click();
  await expect(bubble(page)).toContainText("It's wobbly, dark and far away.");
  await button(page, "Next ▶").click();
  await button(page, "Get close").click();
  await button(page, "Light on").click();
  await button(page, "📷 Take the photo").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("It's still wobbly.");
  await button(page, "Take it again").click();
  await button(page, "Hold still").click();
  await button(page, "📷 Take the photo").click();
  await button(page, "Next ▶").click();
  await button(page, "Smaller").click();
  await expect(bubble(page)).toContainText("it's still there!");
  await button(page, "Next ▶").click();
  await button(page, "Crop").click();
  await expectFits(page, "the photo");
  const snip = button(page, "cut a strip off the left");
  await snip.click();
  await expect(page.getByRole("img", { name: /with a thumb in the top left corner/ })).toBeVisible();
  await snip.click();
  await expect(bubble(page)).toContainText("Crop cuts off the edges.");
});

test("a film is made with tiny moves, by dragging too", async ({ page }) => {
  await openComputingLesson(page, "Y3", /^Making things on a computer/, "Make a stop-motion animation");
  await expectFits(page, "the film studio");
  const shoot = button(page, "📷 Take a photo");
  await shoot.click();
  const car = page.locator(".sm-drag");
  const box = (await car.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 2, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await shoot.click();
  for (let i = 0; i < 2; i++) {
    await button(page, "Tiny move").click();
    await shoot.click();
  }
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Press Play!");
  await button(page, "▶ Play").click();
  await expect(bubble(page)).toContainText("It moves!");
});

test("a cough is cut out of a recording", async ({ page }) => {
  await openComputingLesson(page, "Y4", /^Making things on a computer/, "Record and edit sound");
  await button(page, "▶ Listen").click();
  await expect(bubble(page)).toContainText("I coughed!", { timeout: 20_000 });
  await button(page, "Next ▶").click();
  for (let i = 0; i < 2; i++) await button(page, "Trim start").click();
  await button(page, "Next ▶").click();
  await expectFits(page, "the recording");
  await button(page, "cough, piece 1").click();
  await button(page, "Split here").click();
  await button(page, "I'm Pip., piece 2").click();
  await button(page, "Split here").click();
  await button(page, "I'm Pip., piece 3").click();
  await button(page, "Delete piece").click(); // the wrong one
  await button(page, "Undo").click();
  await button(page, "cough, piece 2").click();
  await button(page, "Delete piece").click();
  await expect(bubble(page)).toContainText("No more cough!");
});

test("a robot is drawn with shapes that stay shapes", async ({ page }) => {
  await openComputingLesson(page, "Y5", /^Making things on a computer/, "Draw with shapes");
  await expectFits(page, "the drawing");
  const drawing = page.getByRole("group", { name: "your drawing" });
  await drawing.getByRole("button", { name: "head" }).click({ position: { x: 10, y: 10 } });
  await button(page, "To back").click();
  await expect(bubble(page)).toContainText("There's my face!");
  await button(page, "Next ▶").click();
  await drawing.getByRole("button", { name: "right eye" }).focus();
  for (let i = 0; i < 22; i++) await page.keyboard.press("ArrowUp");
  for (let i = 0; i < 16; i++) await page.keyboard.press("ArrowLeft");
  await expect(bubble(page)).toContainText("every shape can still move");
});

test("a website gets a way in and a way out of every page", async ({ page }) => {
  await openComputingLesson(page, "Y6", /^Making things on a computer/, "Make web pages with links");
  await page.getByRole("link", { name: "Take the owl quiz" }).click();
  await expect(page.getByText("owls.example/quiz")).toBeVisible();
  await expect(bubble(page)).toContainText("We're stuck!");
  await button(page, "Next ▶").click();
  await button(page, "Add a link").click();
  await button(page, "Click here").click();
  await button(page, "Home").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Click here to go where?");
  await button(page, "take out the link Click here").click();
  await button(page, "Add a link").click();
  await button(page, "Back to Home").click();
  await button(page, "Home").click();
  await expect(bubble(page)).toContainText("Now nobody gets stuck");
  await button(page, "Next ▶").click();
  await expect(page.getByRole("button", { name: "open the page Nests, which nobody can get to" })).toBeVisible();
  await expectFits(page, "the website");
});

/** From home to an English lesson's first step. */
async function openChosenLesson(page: Page, year: string, title: string, topic = /^Sentences and punctuation/, subject = /^English/) {
  await openAs(page, { ...SAM, year }, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: subject }).click();
  await page.getByRole("button", { name: topic }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: title }).click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
}

test("one comma saves Grandma", async ({ page }) => {
  await openChosenLesson(page, "Y4", "Commas for openers and names");
  await expect(page.getByText("Grandma is the dinner!")).toBeVisible();
  await expect(button(page, "comma")).toBeDisabled(); // no word is picked yet
  await button(page, "Let's").click();
  await button(page, "comma").click();
  await expect(page.getByText("What does it mean now?")).toBeVisible();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Put the comma just before her name");
  await button(page, "Undo").click();
  await button(page, "eat").click();
  await button(page, "comma").click();
  await expect(page.getByText("Grandma is coming to dinner")).toBeVisible();
  await expect(bubble(page)).toContainText("Saved!");
  await expectFits(page, "the sentence");
});

test("two words stuck together are pulled apart, between the right letters", async ({ page }) => {
  await openChosenLesson(page, "Y1", "Where one word stops");
  await button(page, "Mycat").click();
  await button(page, "put in a gap").click();
  await button(page, "between c and a, place 3").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Where does");
  await button(page, "Undo").click();
  await button(page, "Mycat").click();
  await button(page, "put in a gap").click();
  await expectFits(page, "the letters");
  await button(page, "between y and c, place 2").click();
  await expect(bubble(page)).toContainText("Now I can read it");
});

test("a tired verb is swapped, and the cat stays asleep", async ({ page }) => {
  await openChosenLesson(page, "Y3", "Swap in a stronger verb", /^Writing/);
  const writing = page.getByRole("group", { name: "the writing" });
  const words = page.getByRole("group", { name: "words to swap in" });
  await writing.getByRole("button", { name: "went" }).click();
  await words.getByRole("button", { name: "stomped" }).click();
  await expect(page.getByText("The cat is awake.")).toBeVisible();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Which one keeps it asleep?");
  await words.getByRole("button", { name: "tiptoed" }).click();
  await expect(bubble(page)).toContainText("I can almost hear the hush");
  await expectFits(page, "the writing");
});

test("words are cut, and the count goes down", async ({ page }) => {
  await openChosenLesson(page, "Y6", "Cut it!", /^Writing/);
  const writing = page.getByRole("group", { name: "the writing" });
  const cut = async (words: string) => {
    await writing.getByRole("button", { name: words }).click();
    await button(page, "✂ Take it out").click();
  };
  await cut("I had pizza for tea.");
  await cut("It was exciting.");
  await button(page, "Next ▶").click();
  await cut("Windows are made of glass.");
  await cut(", not open");
  await button(page, "Next ▶").click();
  await expect(page.getByText("25 words. Aim for 18 or fewer.")).toBeVisible();
  await cut("Basically,");
  await expect(page.getByText("24 words.")).toBeVisible();
  await expect(writing.getByRole("button", { name: "put words back here" })).toBeVisible();
});

async function openMathsLesson(page: Page, year: string, title: string, topic = /^Shapes/, story?: string) {
  await openAs(page, { ...SAM, year }, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Maths/ }).click();
  await page.getByRole("button", { name: topic }).click({ timeout: 30_000 });
  if (story) await page.getByRole("button", { name: story }).click();
  await page.getByRole("button", { name: title }).click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
}

test("a triangle's name changes as its corner is pulled", async ({ page }) => {
  await openMathsLesson(page, "Y4", "Triangles by their angles");
  const says = page.locator(".pg-says");
  await expect(says).toHaveText("Acute-angled");
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Pull C until it's straight above A");
  const beat = await page.evaluate(() => (window as PipWindow).__beat!.yourTurn!);
  await make(page, beat.widget as never, beat.answer as never); // pulled along with the mouse
  await expect(says).toHaveText("Right-angled");
  await expect(bubble(page)).toContainText("One square corner gives it the name");
  await expectFits(page, "the pegboard");
});

test("an angle is opened with the arrow keys, and undone", async ({ page }) => {
  await openMathsLesson(page, "Y5", "Meet reflex angles");
  const says = page.locator(".pg-says");
  await expect(says).toHaveText("Acute, 45°");
  await page.getByRole("button", { name: "corner A, column 6, row 1" }).focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
  await expect(says).toHaveText("Right angle, 90°");
  await button(page, "Undo").click();
  await expect(says).toHaveText("Acute, about 63°");
  await page.getByRole("button", { name: "corner A, column 5, row 1" }).focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
  await expect(says).toHaveText("Obtuse, about 117°");
  await expect(bubble(page)).toContainText("Obtuse: between 90 and 180 degrees."); // no need to check it
});

test("a bag is dipped into until the unlikely ball comes out", async ({ page }) => {
  await openMathsLesson(page, "Y3", "Certain, likely, unlikely, impossible", /^Charts and tables/, "The weather watchers");
  const line = page.locator(".ld-line");
  await expect(line).toHaveAttribute("aria-label", "blue is an even chance");
  await button(page, "take out a red").click();
  await expect(line).toHaveAttribute("aria-label", "blue is likely");
  await button(page, "Dip 10 times").click();
  const came = async (c: string) => Number((await page.locator(`.ld-got[aria-label^="${c} "]`).getAttribute("aria-label"))!.replace(/\D/g, ""));
  expect((await came("red")) + (await came("blue"))).toBe(10);
  await button(page, "take out a red").click();
  await expect(bubble(page)).toContainText("That's certain!");
  await button(page, "Next ▶").click();
  await button(page, "take out a blue").click();
  await button(page, "take out a blue").click();
  await expect(bubble(page)).toContainText("That's impossible!");
  await button(page, "Next ▶").click();
  await expect(button(page, "take out a red")).toHaveCount(0); // this bag can't be changed
  const beat = await page.evaluate(() => (window as PipWindow).__beat!.yourTurn!);
  await make(page, beat.widget as never, beat.answer as never);
  await expect(bubble(page)).toContainText("There it is!");
  await expect(page.locator(".ld-came")).toHaveText("Blue!");
  await expectFits(page, "the bag");
});

test("a sticker is slid by finger, turned and flipped", async ({ page }) => {
  await openMathsLesson(page, "Y2", "Slide, turn or flip?", /^Position/, "The robot mouse");
  const shape = page.locator(".st-shape");
  const [from, board] = [(await shape.boundingBox())!, (await page.locator(".st-board").boundingBox())!];
  const square = (board.width / 86) * 10; // 8 squares and the edges
  const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 5.2 * square, y - 1.9 * square, { steps: 5 }); // it snaps to the squares
  await page.mouse.up();
  await expect(page.locator(".st-said")).toHaveText("5 right, 2 up");
  await expect(bubble(page)).toContainText("That's a slide!");
  await button(page, "Next ▶").click();
  for (let i = 0; i < 4; i++) await button(page, "slide right").click();
  await button(page, "turn anticlockwise").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("It isn't pointing the right way yet");
  await button(page, "Undo").click();
  await button(page, "turn clockwise").click();
  await expect(bubble(page)).toContainText("That's a turn!");
  await expectFits(page, "the grid");
});

test("a scale is loaded by finger and by tapping, until it is level", async ({ page }) => {
  await openMathsLesson(page, "Y1", "Heavier or lighter?", /^Measuring/, "The three bears move house");
  const scale = page.locator(".bs-scale");
  const drag = async (name: string, side: "left" | "right") => {
    const [thing, box] = [(await button(page, name).boundingBox())!, (await scale.boundingBox())!];
    await page.mouse.move(thing.x + thing.width / 2, thing.y + thing.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * (side === "left" ? 0.2 : 0.8), box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
  };
  await drag("hammer", "right");
  await expect(scale).toHaveAttribute("data-down", "right");
  await button(page, "take hammer off the right side").click();
  await expect(scale).not.toHaveAttribute("data-down");
  await drag("hammer", "left");
  await button(page, "fallen leaf").click();
  await button(page, "put it on the right side").click();
  await expect(bubble(page)).toContainText("The hammer went down.");
  await page.mouse.move(5, 5);
  await expect(page.locator(".bs-drag")).toHaveCount(0);
  await expectFits(page, "the scale");
});

test("an equation is solved by keeping the scale level", async ({ page }) => {
  await openMathsLesson(page, "Y6", "Keep the balance level", /^Algebra/, "Don't wake the ogre");
  const says = page.locator(".bs-says");
  await expect(says).toHaveText("n + 5 = 12");
  for (let i = 1; i < 5; i++) await button(page, "more").click();
  await button(page, "Left").click();
  await expect(says).toHaveText("n < 12");
  await expect(page.locator(".bs-scale")).toHaveAttribute("data-down", "right");
  await button(page, "Undo").click();
  await button(page, "Both sides").click();
  await expect(says).toHaveText("n = 7");
  await expect(bubble(page)).toContainText("it stayed level");
});

test("the mouse chases the cat when the trucks change places", async ({ page }) => {
  await openChosenLesson(page, "Y3", "Who's it about? What about them?");
  const train = page.locator(".tr-track");
  await expect(train).toHaveText("The cat chased the mouse.");
  const [mouse, cat] = [(await button(page, "the mouse.").boundingBox())!, (await button(page, "The cat").boundingBox())!];
  await page.mouse.move(mouse.x + mouse.width / 2, mouse.y + mouse.height / 2);
  await page.mouse.down();
  await page.mouse.move(cat.x + 4, cat.y + cat.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(train).toHaveText("The mouse the cat chased."); // the capital and the full stop have moved too
  await button(page, "the cat").click();
  await button(page, "move it right").click();
  await expect(train).toHaveText("The mouse chased the cat.");
  await expect(page.getByText("Run, cat!")).toBeVisible();
  await expect(bubble(page)).toContainText("Now it's about the mouse.");
  await expectFits(page, "the train");
});

test("a joining word is swapped, and trucks are taken off", async ({ page }) => {
  await openChosenLesson(page, "Y4", "And, but, or, so, yet, nor");
  const train = page.locator(".tr-track");
  await expect(train).toContainText("raining,");
  await button(page, "or").click(); // it takes the place of but
  await expect(train.locator("[data-truck]")).toHaveCount(3);
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Which word shows a result?");
  await button(page, "or").click();
  await button(page, "Take off").click();
  await expect(train.locator("[data-truck]")).toHaveCount(2);
  await button(page, "so").click();
  await expect(bubble(page)).toContainText("So shows what it led to.");
});

test("being mean back makes it worse, and the child can go back and get help", async ({ page }) => {
  await openChosenLesson(page, "Y3", "Behave well online and get help", /^Staying safe online/, /^Computing/);
  const screen = page.getByRole("group", { name: "a pretend chat: Star Racers" });
  await expect(button(page, "↩ Go back")).toBeDisabled();
  await button(page, "Be mean back").click();
  await expect(screen).toContainText("You're rubbish too!");
  await expect(page.getByText("Now it's a fight, and I look mean too.")).toBeVisible();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("That made it bigger.");
  await button(page, "↩ Go back").click();
  await expect(screen).not.toContainText("You're rubbish too!");
  await button(page, "Save it").click();
  await button(page, "Block ZapZap").click();
  await expect(screen).not.toContainText("You're rubbish!"); // blocked, but there is a picture of it
  await button(page, "Report it").click();
  await button(page, "Tell a grown-up").click();
  await expect(bubble(page)).toContainText("Save, block, report, tell.");
});

test("private things are covered up before they are shared", async ({ page }) => {
  await openChosenLesson(page, "Y1", "Keep private information private", /^Staying safe online/, /^Computing/);
  const row = (name: string) => page.locator(".ps").getByRole("button", { name });
  await row("I like: pizza").click();
  await row("Home: 4 Hill Road").click();
  await row("Phone: 555 0142").click();
  await button(page, "Check ✓").click(); // pizza isn't private
  await expect(bubble(page)).toContainText("Which ones tell people where I am");
  await row("I like: pizza").click();
  await expect(bubble(page)).toContainText("Now nobody can find our home");
  await expectFits(page, "the player card");
});

test("a message finds another way when a cable under the sea is broken", async ({ page }) => {
  await openChosenLesson(page, "Y4", "The internet joins networks", /^Computers and networks/, /^Computing/);
  await button(page, /^My router/).click();
  await button(page, /^Mei's router/).click();
  await button(page, "Say hello to Mei").click();
  await expect(bubble(page)).toContainText("that's the internet!", { timeout: 15_000 });
  await button(page, "Next ▶").click();
  await button(page, "Send my message").click();
  await expect(page.getByText("There's no way through.")).toBeVisible();
  await button(page, /^UK/).click();
  await button(page, /^America/).click();
  await expect(page.getByText("That cable is broken.")).toBeVisible();
  for (const [a, b] of [[/^UK/, /^Iceland/], [/^Iceland/, /^America/]]) {
    await button(page, a).click();
    await button(page, b).click();
  }
  await expectFits(page, "the network");
  await button(page, "Send my message").click();
  await expect(bubble(page)).toContainText("it went another way!", { timeout: 15_000 });
});

test("a page that nobody links to can't be found", async ({ page }) => {
  await openChosenLesson(page, "Y5", "How search engines find pages", /^Computers and networks/, /^Computing/);
  await expect(button(page, "My secret page, no link found yet")).toBeDisabled();
  for (const name of ["River life", "Otters", "Fish", "Otter games"]) await button(page, `${name}, go here`).click();
  await expect(bubble(page)).toContainText("It follows links");
  await button(page, "Next ▶").click();
  await button(page, "River life, go here").click();
  await button(page, "Otters, go here").click();
  await button(page, "otter").click();
  await expect(page.getByRole("group", { name: "results" })).toContainText("1 page");
  await button(page, "Otter games, go here").click();
  await expect(page.getByRole("group", { name: "results" })).not.toContainText("My secret page");
  await expect(bubble(page)).toContainText("It isn't in the index!");
});

test("a film is cut, gets a title and a voice-over, and plays", async ({ page }) => {
  await openChosenLesson(page, "Y5", "Plan and edit a video", /^Making things on a computer/, /^Computing/);
  for (const name of ["the whole park", "a duck", "me, waving"]) await button(page, name).click();
  await expect(page.getByRole("group", { name: "your film, 9 seconds" })).toBeVisible();
  await button(page, "▶ Play").click();
  await expect(bubble(page)).toContainText("Now it tells a story!", { timeout: 15_000 });
  await button(page, "Next ▶").click();
  await button(page, /ladybird, far away/).click();
  await button(page, "Take it out").click();
  await button(page, "ladybird, close up").click();
  await button(page, "▶ Play").click();
  await expect(bubble(page)).toContainText("A close-up shows the detail!", { timeout: 15_000 });
  await button(page, "Next ▶").click();
  await button(page, /^2, my kite/).click();
  await expect(page.getByRole("img", { name: /second 5: the camera is on the ground/ })).toBeVisible();
  await expectFits(page, "the clip that is being cut");
  for (let i = 0; i < 2; i++) await button(page, "✂ Cut the end").click();
  await expect(page.getByRole("img", { name: /the camera is on the ground/ })).toBeHidden();
  await button(page, /^2, my kite/).click();
  await button(page, "“The day my kite flew”").click();
  await button(page, "Voice-over").click();
  await button(page, "▶ Play").click();
  await expect(page.getByText("Up, up, up went my kite!")).toBeVisible();
  await expect(bubble(page)).toContainText("Editing is choosing what to keep.", { timeout: 15_000 });
});

test("cropping a photo changes what people think", async ({ page }) => {
  await openChosenLesson(page, "Y4", "Edited photos can change the story", /^Making things on a computer/, /^Computing/);
  await expect(page.getByText("Yuck, ants!")).toBeVisible();
  for (let i = 0; i < 6; i++) await button(page, "cut a strip off the left").click();
  await expect(page.getByText("Is this a photo of grass?")).toBeVisible();
  await button(page, "Start again").click();
  for (let i = 0; i < 4; i++) await button(page, "cut a strip off the right").click();
  await expect(page.getByText("What a perfect picnic!")).toBeVisible();
  await expect(bubble(page)).toContainText("The ants are still there.");
});

/** Open a science lesson that is inside one of its topic's stories, and go to its first step. */
async function openStory(page: Page, topic: RegExp, title: string, year: (typeof SAM)["year"], subject = /^Science/) {
  await openAs(page, { ...SAM, year }, []);
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: subject }).click();
  await page.getByRole("button", { name: topic }).click({ timeout: 30_000 });
  const lesson = button(page, title);
  await lesson.or(page.locator("button[aria-expanded]")).first().waitFor(); // computing has no stories to open
  for (const story of await page.locator("button[aria-expanded]").all()) if (!(await lesson.isVisible()) && (await story.getAttribute("aria-expanded")) === "false") await story.click();
  await lesson.click();
  await expect(page.locator(".session")).toBeVisible();
  await play(page, { knows: () => false }, (s) => s.kind === "episode");
}
const openScienceStory = (page: Page, topic: RegExp, title: string, year: (typeof SAM)["year"] = "Y5") => openStory(page, topic, title, year);

test("salt goes through the filter, and stays behind when the water has gone", async ({ page }) => {
  await openScienceStory(page, /^Materials/, "Get the salt back");
  await button(page, "Filter it").click();
  await expect(page.getByText("The filter catches nothing! The water and salt go through.")).toBeVisible();
  await button(page, "⏳ Wait a day").click();
  await button(page, "⏳ Wait a day").click();
  await expect(page.getByRole("img", { name: "in the dish: salt" })).toBeVisible();
  await expect(bubble(page)).toContainText("it stayed behind!");
  await button(page, "Next ▶").click();
  for (let i = 0; i < 2; i++) await button(page, "🔥 Hotter").click();
  await expect(page.getByRole("img", { name: "100 degrees Celsius" })).toBeVisible();
  await expect(bubble(page)).toContainText("white crystals");
});

test("a feather falls as fast as a bowling ball when there is no air", async ({ page }) => {
  await openScienceStory(page, /^Forces and magnets/, "What goes up...");
  const results = page.getByRole("list", { name: "Time to land" });
  await button(page, "▶ Go").click();
  await expect(page.getByText("They land at about the same time!")).toBeVisible();
  await expect(bubble(page)).toContainText("They landed together!");
  await button(page, "Next ▶").click();
  await button(page, "a feather").click();
  await button(page, "▶ Go").click();
  await expect(page.getByText("A flat sheet of paper lands first.")).toBeVisible();
  await button(page, "a ball of paper").click();
  await button(page, "▶ Go").click();
  await expect(bubble(page)).toContainText("Same paper, same weight!");
  await button(page, "Next ▶").click();
  await button(page, "▶ Go").click();
  await expect(results.getByRole("listitem").filter({ hasText: "a feather" })).toContainText("4 s");
  await button(page, "with no air").click();
  await button(page, "▶ Go").click();
  await expect(results.getByRole("listitem").filter({ hasText: "a feather, no air" })).toContainText("1 s");
  await expect(bubble(page)).toContainText("With no air, they land together!");
});

test("a cactus rots with lots of water, and a fern likes the shade", async ({ page }) => {
  await openScienceStory(page, /^Plants/, "Not all plants want the same", "Y3");
  const health = page.getByRole("list", { name: "How healthy it is, out of 10" }).getByRole("listitem");
  await button(page, "▶ Go").click();
  await expect(page.getByText("Its roots have gone rotten!")).toBeVisible();
  await expect(health.filter({ hasText: "lots" })).toContainText("1");
  await button(page, "a little").click();
  await button(page, "▶ Go").click();
  await expect(health.filter({ hasText: "a little" })).toContainText("10");
  await expect(bubble(page)).toContainText("A cactus comes from dry places.");
  await button(page, "Next ▶").click();
  await button(page, "▶ Go").click();
  await expect(page.getByText("Its leaves are brown and dry.")).toBeVisible();
  await button(page, "in the shade").click();
  await button(page, "▶ Go").click();
  await expect(bubble(page)).toContainText("So they like the shade!");
});

test("a whale has lungs, so it goes with the mammals", async ({ page }) => {
  await openScienceStory(page, /^Living things/, "Five families with backbones", "Y4");
  const box = (name: string) => page.locator(".so-place").filter({ hasText: name });
  await expect(box("Fish").getByRole("button", { name: "whale", exact: true })).toBeVisible();
  await button(page, "See how it breathes").click();
  await expect(page.getByText("It comes up for air. It has lungs!")).toBeVisible();
  await button(page, "put the whale here: Mammals").click();
  await expect(box("Mammals").getByRole("button", { name: "whale", exact: true })).toBeVisible();
  // the next one is picked up by itself
  await button(page, "put the trout here: Fish").click();
  await button(page, "Undo").click();
  await expect(box("Fish").getByRole("button")).toHaveCount(1);
  await button(page, "put the trout here: Fish").click();
  await box("Fish").getByRole("button", { name: "trout", exact: true }).click(); // a tap on what is there already will do too
  await expect(bubble(page)).toContainText("A whale is a mammal!");
});

test("a key is made by asking questions, and a question that all say yes to is no use", async ({ page }) => {
  await openScienceStory(page, /^Living things/, "Build your own key", "Y4");
  await button(page, "Is it alive?").click();
  await expect(page.getByText("They all say yes! So that doesn't sort them.")).toBeVisible();
  await button(page, "Has it got wings?").click();
  await expect(page.locator('[data-group="y"]')).toHaveText(/duck.*bee/);
  await expect(bubble(page)).toContainText("Wings splits them two and two.");
});

test("the biggest animal can't be the producer: only a plant gets food from the sun", async ({ page }) => {
  await openScienceStory(page, /^Living things/, "Who makes the food?", "Y4");
  await button(page, "☀️ Let the sun shine").click();
  await expect(page.getByText("The hawk got nothing.")).toBeVisible();
  await expect(page.locator('.fw-place[data-fed="true"]')).toHaveText(/oak tree/);
  await expect(bubble(page)).toContainText("the oak is the producer");
});

test("cutting down the trees sends the owls away, and then there are more mice", async ({ page }) => {
  await openScienceStory(page, /^Living things/, "When a habitat changes", "Y4");
  await button(page, "Take out the oak trees").click();
  await button(page, "⏳ Let a year go by").click();
  await expect(page.getByText("No owls left!")).toBeVisible();
  await button(page, "⏳ Let a year go by").click();
  await expect(page.locator('[data-herd="mouse"] [data-up]')).toBeVisible();
  await expect(bubble(page)).toContainText("the mice grew in number");
});

test("a bird eats the beetles that it can see, and the group changes colour", async ({ page }) => {
  await openScienceStory(page, /^Evolution/, "Survival of the best suited", "Y6");
  const beetles = page.locator(".ev-herd");
  for (let i = 0; i < 6; i++) await beetles.getByRole("button", { name: "green, catch it" }).first().click();
  await expect(page.getByText("That's enough! 6 got away: 2 green and 4 brown.")).toBeVisible();
  await expect(button(page, "🐦 Let the birds hunt")).toBeDisabled();
  await button(page, "🐣 Have young").click();
  await expect(page.getByText("Now there are 4 green and 8 brown.")).toBeVisible();
  await expect(bubble(page)).toContainText("young that look like them");
});

test("a polar bear is too hot in the desert", async ({ page }) => {
  await openScienceStory(page, /^Living things/, "Animals and their habitats", "Y2");
  await button(page, "a hot desert").click();
  await button(page, "▶ Go").click();
  await expect(page.getByText("Phew! Its thick fur makes it much too hot.")).toBeVisible();
  await expect(bubble(page)).toContainText("He suits the icy Arctic!");
});

test("a sandwich can't go down until it's chewed, and comes out at the other end", async ({ page }) => {
  await openScienceStory(page, /^Animals and us/, "The long journey of a sandwich", "Y4");
  await button(page, "Mouth").click();
  await button(page, "Stomach").click();
  await expect(page.getByText("Not so fast! There's a tube between the mouth and the stomach.")).toBeVisible();
  await expect(bubble(page)).toContainText("a tube called the oesophagus");
  await button(page, "Next ▶").click();
  for (const step of ["Mouth", "🦷 Chew it", "Oesophagus", "Stomach", "🌀 Churn it", "Small intestine", "🩸 Soak up goodness", "Large intestine", "💧 Take back water", "Toilet"]) await button(page, step).click();
  await expect(bubble(page)).toContainText("That journey is called digestion.");
});

test("blood needs oxygen from the lungs before the heart sends it to the muscles", async ({ page }) => {
  await openScienceStory(page, /^Animals and us/, "The circulation team", "Y6");
  await button(page, "Leg muscles").click();
  await expect(page.getByText("The blood needs oxygen first!")).toBeVisible();
  await button(page, "Lungs").click();
  await button(page, "Heart").click();
  await expect(bubble(page)).toContainText("The heart is a pump!");
  await button(page, "Next ▶").click();
  await button(page, "Leg muscles").click();
  await expect(bubble(page)).toContainText("the circulatory system");
});

test("a muscle can only pull, so an arm needs two of them", async ({ page }) => {
  await openScienceStory(page, /^Animals and us/, "Muscles pull!", "Y3");
  await page.getByRole("group", { name: /^The muscle on top/ }).getByRole("button", { name: "pulls" }).click();
  await button(page, "▶ Go").click();
  await expect(bubble(page)).toContainText("It pulled!");
});

test("a caterpillar can't just grow wings: it makes a chrysalis first", async ({ page }) => {
  await openScienceStory(page, /^Animals and us/, "Life cycles", "Y2");
  await button(page, "🐣 Hatch").click();
  await button(page, "🪽 Grow wings").click();
  await expect(page.getByText("It tries and tries. No wings!")).toBeVisible();
  await button(page, "Next ▶").click();
  for (const step of ["🍃 Eat leaves", "🌿 Make a chrysalis", "🪽 Grow wings"]) await button(page, step).click();
  await expect(page.locator("[data-stage][data-seen]")).toHaveCount(4);
  await expect(bubble(page)).toContainText("Egg, caterpillar, chrysalis, butterfly!");
});

test("a frost keeps the bees away, so there are no apples", async ({ page }) => {
  await openScienceStory(page, /^Plants/, "From flower to fruit", "Y3");
  await button(page, "❄️ Send a frost").click();
  await button(page, "🐝 Fly to a flower").click();
  await expect(page.getByText("The bee flies past. No petals, and no nectar!")).toBeVisible();
  await button(page, "🍎 Swell into a fruit").click();
  await expect(bubble(page)).toContainText("No pollen, so no apples!");
});

test("a flower without its carpel still has pollen, and without its stamens it has none", async ({ page }) => {
  await openScienceStory(page, /^Plants/, "Inside a flower", "Y5");
  await button(page, "the carpel").click();
  await button(page, "▶ Go").click();
  await expect(page.getByText("There's still lots of pollen!")).toBeVisible();
  await button(page, "the stamens").click();
  await button(page, "▶ Go").click();
  await expect(bubble(page)).toContainText("The stamens make the pollen!");
});

test("a fish that nothing covers is eaten, and one in the mud turns to stone", async ({ page }) => {
  await openScienceStory(page, /^Rocks and fossils/, "Turned to stone", "Y3");
  await button(page, "🐟 It dies and sinks").click();
  await button(page, "📅 Wait a week").click();
  await expect(page.getByText("Crabs eat it, and the waves scatter its bones.")).toBeVisible();
  await button(page, "Next ▶").click();
  await button(page, "🟤 Cover it in mud").click();
  await button(page, "Next ▶").click();
  await button(page, "🌧️ Wear the rock away").click();
  await expect(page.getByText("There's no rock here to wear away.")).toBeVisible();
  await button(page, "⌛ Millions of years").click();
  await button(page, "🌧️ Wear the rock away").click();
  await expect(bubble(page)).toContainText("slowly they turned to stone");
});

test("two red flowers can have a white one, if both had a white parent", async ({ page }) => {
  await openScienceStory(page, /^Evolution/, "Family tree detective", "Y6");
  await page.getByRole("group", { name: "The other" }).getByRole("button", { name: "red, with an all-red family" }).click();
  await button(page, "▶ Go").click();
  await expect(page.getByText("All red! There's no white in this family.")).toBeVisible();
  await button(page, "Next ▶").click();
  for (const parent of ["One parent", "The other"]) await page.getByRole("group", { name: parent }).getByRole("button", { name: "red, with one white parent" }).click();
  await button(page, "▶ Go").click();
  await expect(bubble(page)).toContainText("There's Hal!");
});

test("letters roll into the word machine until it says something new", async ({ page }) => {
  await openChosenLesson(page, "Y1", "All five vowels", /^Reading words/);
  await page.getByRole("button", { name: "e", exact: true }).click();
  await expect(page.locator(".wm-screen")).toHaveText("beg");
  await button(page, "i").click();
  await button(page, "o").click();
  await expect(page.locator(".wm-made li")).toHaveText(["beg", "big", "bog"]);
  await button(page, "t").click();
  await expect(bubble(page)).toContainText("The middle letter matters a lot!");
  await expectFits(page, "the word machine");
});

test("the scissors follow a finger to the gap it is nearest to", async ({ page }) => {
  await openChosenLesson(page, "Y1", "Double letters at the end", /^Reading words/);
  const word = page.getByRole("group", { name: "duck" });
  const gap = async (n: number) => {
    const box = (await word.locator(`[data-gap="${n}"]`).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const cut = async (from: number, to: number) => {
    await page.mouse.move(...(await gap(from)));
    await page.mouse.down();
    await page.mouse.move(...(await gap(to)), { steps: 5 });
    await expect(word.locator("[data-aim]")).toHaveAttribute("data-gap", String(to));
    await page.mouse.up();
  };
  await cut(3, 3);
  await expect(page.getByText("2 sounds.")).toBeVisible();
  await cut(3, 3); // glued again
  await cut(3, 1); // let go somewhere else
  await cut(2, 2);
  await expect(word.locator(".wc-piece")).toHaveText(["d", "u", "ck"]);
  await expect(bubble(page)).toContainText("C and k work as a team");
});

test("letters pop out, and an apostrophe brings them back", async ({ page }) => {
  await openChosenLesson(page, "Y1", "Squashed words", /^Reading words/);
  const words = page.getByRole("group", { name: "the words" });
  await words.getByRole("button", { name: "m", exact: true }).click();
  await expect(words).toHaveText("Ia’");
  await button(page, "put the letters back").click();
  await words.getByRole("button", { name: "a", exact: true }).click();
  await expect(words).toHaveText("I’m");
  await expect(bubble(page)).toContainText("It sits where the a was.");
});

test("clues in a story get stickers, and rule out what Pip thought", async ({ page }) => {
  await openChosenLesson(page, "Y4", "A longer real-life story", /^Stories and reading/);
  const story = page.getByRole("group", { name: "Table Nine" });
  const clue = (words: string) => story.getByRole("checkbox", { name: words });
  const idea = (words: string) => page.getByRole("group", { name: "ideas" }).getByRole("button", { name: words });
  await expect(idea("He can't choose his lunch.")).toBeDisabled();
  await clue("Every seat").click();
  await expect(page.locator(".hu-note")).toContainText("I don't think that helps us.");
  await clue("His ears burned.").click();
  await clue("His ears burned.").press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(story.locator(".hu-sticker")).toHaveCount(2);
  await idea("He can't choose his lunch.").click();
  await expect(page.locator(".hu-note")).toContainText("He's already got it!");
  await expectFits(page, "the reading detective");
  await idea("He's hiding how awkward he feels.").click();
  await expect(bubble(page)).toContainText("He's hiding it!");
  await button(page, "Next ▶").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("two pens mark two sorts of thing in a text", async ({ page }) => {
  await openChosenLesson(page, "Y3", "Because of this, that", /^Stories and reading/);
  const rain = page.getByRole("checkbox", { name: "It rained all night long." });
  await button(page, "effect").click();
  await rain.click();
  await expect(page.locator(".hu-note")).toContainText("a job for another pen");
  await button(page, "cause").click();
  await rain.click();
  await button(page, "effect").click();
  await page.getByRole("checkbox", { name: /huge puddle/ }).click();
  await expect(bubble(page)).toContainText("Rain, then puddle.");
});

test("the listeners react to how a line is said, and a line that works opens the next", async ({ page }) => {
  await openChosenLesson(page, "Y4", "Play it like an actor", /^Stories and reading/);
  const dial = (name: string) => page.getByRole("group", { name, exact: true });
  const choose = (name: string, choice: string) => dial(name).getByRole("button", { name: choice, exact: true }).click();
  const note = page.locator(".os-note");
  await expect(note).toContainText("GRIM (booming)");
  await expect(button(page, "Line 2")).toBeDisabled();
  await choose("How loud?", "whisper");
  await choose("What mood?", "cross");
  await expect(note).toContainText("Nobody at the back heard that.");
  await choose("How loud?", "loud");
  await expect(note).toContainText("They shiver.");
  await expectFits(page, "the stage");
  await button(page, "Next line ▶").click();
  await choose("How loud?", "normal");
  await choose("What mood?", "happy");
  await button(page, "Next line ▶").click();
  await expect(note).toContainText("Give them a second!"); // this is how Pip did it
  await choose("Before it?", "stop first");
  await choose("How loud?", "whisper");
  await expect(bubble(page)).toContainText("The joke needed him to go quiet.");
});

test("in a conversation, a reply that falls flat is answered too, and one that fits keeps it going", async ({ page }) => {
  await openChosenLesson(page, "Y2", "Stay with the topic", /^Listening and talking/);
  const log = page.getByRole("log");
  await expect(log).toContainText("I fed a lamb at the farm!");
  await button(page, "My shoes are new!").click();
  await expect(log).toContainText("Oh. Bye, then.");
  await expect(page.locator(".cv-ball")).toContainText("Oops!");
  await button(page, "Was the lamb soft?").click();
  await expect(log).not.toContainText("My shoes are new!");
  await expect(log).toContainText("It drank a whole bottle!");
  await expect(page.locator(".cv-ball")).toContainText("1 in a row");
  await expectFits(page, "a conversation");
  await button(page, "Did it pull hard?").click();
  await button(page, "Yes, a goose chased me!").click();
  await button(page, "It bit my bag! Did you see any?").click();
  await expect(bubble(page)).toContainText("Four in a row!");
});

test("words climb a ladder, and the bars show when the order is wrong", async ({ page }) => {
  await openChosenLesson(page, "Y3", "Weak, strong, strongest", /^Stories and reading/);
  const rung = (n: number) => page.locator(`.ho-slot[data-home="${n}"]`);
  const put = async (word: string, n: number) => {
    await button(page, word).click();
    await rung(n).click();
  };
  await put("devastated", 0);
  await put("upset", 1);
  await put("miserable", 2);
  await put("annoyed", 3);
  await expect(page.locator(".ho-note")).toContainText("The bars go up and down!");
  await expectFits(page, "a ladder");
  await rung(3).click(); // annoyed, which changes places with devastated
  await rung(0).click();
  await expect(rung(3)).toContainText("devastated");
  await expect(bubble(page)).toContainText("Devastated is right at the top.");
});

test("a word put next to the wrong partner says why, and comes back", async ({ page }) => {
  await openChosenLesson(page, "Y1", "Same or opposite?", /^Stories and reading/);
  await button(page, "cold").click();
  await page.getByRole("button", { name: "next to big" }).click();
  await expect(page.locator(".ho-note")).toContainText("Is that the opposite?");
  await expect(page.locator(".ho-tray")).toContainText("cold");
  await button(page, "cold").click();
  await page.getByRole("button", { name: "next to hot" }).click();
  await expect(page.locator(".ho-note")).toContainText("Cold is the opposite of hot.");
  await button(page, "small").click();
  await page.getByRole("button", { name: "next to big" }).click();
  await button(page, "sad").click();
  await page.getByRole("button", { name: "next to happy" }).click();
  await expect(bubble(page)).toContainText("Opposites are as different as can be!");
});

test("a cut-up story is read out, and stops where it makes no sense", async ({ page }) => {
  await openChosenLesson(page, "Y1", "Tell a story in order", /^Writing/);
  const note = page.locator(".sk-note");
  await button(page, "It grew and grew.").click();
  await button(page, "Sam planted a seed.").click();
  await button(page, "Then it had a big yellow flower.").click();
  await expect(note).toContainText("What grew? I don't know yet!");
  await button(page, "Sam planted a seed.").click();
  await expectFits(page, "a cut-up story");
  await button(page, "move it up").click();
  await expect(bubble(page)).toContainText("Now it's a story!");
  await expect(page.locator(".sk-strip")).toHaveText(["Sam planted a seed.", "It grew and grew.", "Then it had a big yellow flower."]);
});

test("a word on the wrong dictionary page is sent back with the reason", async ({ page }) => {
  await openChosenLesson(page, "Y3", "Is it on this page?", /^Spelling/);
  const put = async (word: string, sheet: string) => {
    await button(page, word).click();
    await button(page, `stick on: ${sheet}`).click();
  };
  await put("hill", "hand ... hero");
  await expect(page.locator(".sk-note")).toHaveAttribute("data-bad", "true");
  await expect(page.locator(".sk-note")).toContainText("hill");
  await expect(page.locator(".sk-table")).toContainText("hill");
  await expectFits(page, "dictionary pages");
  await put("hill", "hide ... hut");
  await put("hop", "hide ... hut");
  await put("hat", "hand ... hero");
  await put("heat", "hand ... hero");
  await expect(bubble(page)).toContainText("Hill and hop come later!");
});

/** Writes a word with the letter tiles. */
const spell = async (page: Page, ...tiles: string[]) => {
  for (const tile of tiles) await page.locator(".sp-keys").getByRole("button", { name: tile, exact: true }).click();
};

test("the spelling shop sends exactly what was written", async ({ page }) => {
  await openChosenLesson(page, "Y1", "Spell short words", /^Spelling/);
  const note = page.locator(".sp-note");
  await expect(page.locator(".sp-label")).toHaveAttribute("aria-label", "you wrote: cap");
  await button(page, "Send it 🚚").click();
  await expect(note).toContainText("That's a cap! I can't drink from that!");
  await expect(note.locator("img")).toHaveCount(1);
  await expectFits(page, "the spelling shop");
  await button(page, "change a").click(); // only the middle has to change
  await spell(page, "u");
  await button(page, "Send it 🚚").click();
  await expect(note).toContainText("A cup! Now I can have my tea.");
  await expect(bubble(page)).toContainText("One letter in the middle");
});

test("look, cover, write, check: a word can't be written while it can be seen", async ({ page }) => {
  await openChosenLesson(page, "Y3", "Rebel words", /^Spelling/);
  const word = page.locator(".sp-word");
  await expect(word).toHaveText("friend");
  await expect(page.locator(".sp-keys button").first()).toBeDisabled();
  await button(page, "🙈 Cover it").click();
  await expect(word).toHaveCount(0);
  await spell(page, "f", "r", "ei", "n", "d");
  await button(page, "Send it 🚚").click();
  await expect(page.locator(".sp-note")).toContainText("They're the wrong way round!");
  await expect(word).toHaveText("friend"); // to look at again
  await button(page, "🙈 Cover it").click();
  await button(page, "change ei").click();
  await spell(page, "ie");
  await button(page, "Send it 🚚").click();
  await expect(bubble(page)).toContainText("There's an end in friend!");
});

test("the little theatre plays the sentence as its words are swapped", async ({ page }) => {
  await openChosenLesson(page, "Y2", "In, under, between", /^Sentences and punctuation/);
  const stage = page.locator(".lt-stage");
  await expect(stage).toHaveAttribute("data-where", "on");
  await button(page, "on").click();
  await button(page, "above").click();
  await expect(stage).toHaveAttribute("data-where", "above");
  await expect(page.locator(".lt")).toContainText("A flying cat?");
  await expectFits(page, "the little theatre");
  await button(page, "under").click();
  await expect(stage).toHaveAttribute("data-where", "under");
  await expect(bubble(page)).toContainText("It's a preposition.");
});

test("a table is filled in, and Pip shows how after two misses", async ({ page }) => {
  await openScienceStory(page, /^Being a scientist/, "Make a results table", "Y3");
  const cells = page.locator(".w-cell-input");
  for (const wrong of ["25", "6"]) {
    await cells.nth(0).fill(wrong);
    await cells.nth(1).fill("60");
    await button(page, "Check ✓").click();
    await expect(bubble(page)).toContainText("Find the row for tiles.");
  }
  await button(page, "Show me").click();
  await expect(cells.nth(0)).toHaveValue("60");
  await expect(cells.nth(1)).toHaveValue("25");
  await expect(button(page, "Check ✓")).toBeHidden();
  await button(page, "Next ▶").click();
  await expect(bubble(page)).toContainText("85 what?");
});

test("a thermometer's small steps are worth two", async ({ page }) => {
  await openScienceStory(page, /^Being a scientist/, "Read a thermometer", "Y3");
  for (let i = 0; i < 2; i++) {
    await page.keyboard.type("33");
    await button(page, "Check ✓").click();
    await expect(bubble(page)).toContainText("How many steps are there from 30 to 40?");
    for (let n = 0; n < 2; n++) await page.keyboard.press("Backspace");
  }
  await button(page, "Show me").click();
  await expect(bubble(page)).toContainText("Like this! 36!"); // the number pad can't be filled in for the child, so Pip says it
  await expect(button(page, "Next ▶")).toBeVisible();
});

test("a line graph is drawn point by point, and Pip shows how after two misses", async ({ page }) => {
  await openScienceStory(page, /^Materials/, "Draw the line", "Y5");
  const points = page.locator(".w-grid-input polyline");
  const step = await page.evaluate(() => (window as PipWindow).__beat!.yourTurn!);
  const [first, ...rest] = step.answer as { x: number; y: number }[];
  for (let i = 0; i < 2; i++) {
    await enterAnswer(page, step.widget, [{ ...first, y: first.y - 10 }, ...rest]);
    await expect(bubble(page)).toContainText("Go along to the minutes first.");
    for (let n = 0; n < 4; n++) await button(page, "Undo").click();
    await expect(points).toHaveCount(0);
  }
  await button(page, "Show me").click();
  await expect(points).toHaveCount(1);
  await expect(button(page, "Check ✓")).toBeHidden();
  await button(page, "Next ▶").click();
  await expect(bubble(page)).toContainText("My bean next!");
});

test("on a small phone, a long table of results is all in view, and the points go where they are tapped", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openScienceStory(page, /^Being a scientist/, "Plot the pulse", "Y6");
  expect(await page.locator(".v-table-wrap").evaluate((x) => x.scrollWidth - x.clientWidth)).toBeLessThanOrEqual(1);
  const step = await page.evaluate(() => (window as PipWindow).__beat!.yourTurn!);
  const [svg, dots] = [page.locator(".w-grid-input svg"), page.locator(".w-grid-input circle")];
  const { grid } = step.widget as Extract<WidgetSpec, { type: "graph-draw" }>;
  // From the lines' own numbers, not their boxes: Firefox gives a line with no stroke an empty box in the corner.
  const place = await svg.evaluate((el) => {
    const toScreen = (el as unknown as SVGSVGElement).getScreenCTM()!;
    const starts = [...el.querySelectorAll("line")].map((l) => new DOMPoint(l.x1.baseVal.value, l.y1.baseVal.value).matrixTransform(toScreen));
    const [xs, ys] = [starts.map((p) => p.x), starts.map((p) => p.y)];
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  });
  const answer = step.answer as { x: number; y: number }[];
  for (const [i, { x, y }] of answer.entries()) {
    const at = { x: place.left + ((place.right - place.left) * x) / grid.x[1], y: place.bottom - ((place.bottom - place.top) * y) / grid.y[1] };
    await page.mouse.click(at.x, at.y);
    await expect(dots).toHaveCount(i + 1);
    await expect(page.locator("div.w-grid-input")).toHaveAttribute("aria-label", new RegExp(`\\(${x}, ${y}\\)\\. Arrow`));
  }
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("One look tells you the whole story.");
});

test("two ribbons are pulled to the same line before one can be called longer", async ({ page }) => {
  await openChosenLesson(page, "Y1", "Longer, shorter, wider", /^Measuring/, /^Maths/);
  await expect(page.locator(".sb-move")).toBeVisible();
  await expectFits(page, "side by side");
  await button(page, "Carl is longer").click();
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("start at the same place"); // right, but only a guess
  const cleo = page.locator(".sb-pull").nth(1);
  const box = (await cleo.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(0, box.y + box.height / 2, { steps: 5 }); // past the line: it stops there
  await page.mouse.up();
  await expect(page.locator(".sb-move svg")).toHaveAttribute("aria-label", "Carl starts at 0, Cleo starts at 0");
  await expect(bubble(page)).toContainText("Carl goes further");
});

test("Pip's unfair cut is undone, and the pizza is cut into two equal parts by pulling the knife", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openChosenLesson(page, "Y2", "Equal parts first", /^Fractions/, /^Maths/);
  const note = page.locator(".fc-note");
  await expect(note).toHaveText("2 parts. They're not equal!");
  await expectFits(page, "fold and cut");
  await button(page, "Check ✓").click();
  await expect(bubble(page)).toContainText("Undo my cut");
  await button(page, "Undo").click();
  const pizza = (await page.locator(".fc-table").boundingBox())!;
  const y = pizza.y + pizza.height / 2;
  await page.mouse.move(pizza.x + pizza.width / 4, y);
  await page.mouse.down();
  await page.mouse.move(pizza.x + pizza.width / 2, y, { steps: 5 });
  await page.mouse.up();
  await button(page, "Cut it").click();
  await expect(note).toHaveText("2 equal parts: halves!");
  await expect(bubble(page)).toContainText("a half!");
});

test("Pip looks where the child says, then the child hides the cat", async ({ page }) => {
  await openStory(page, /^Position/, "In front, behind, inside, outside", "Y1", /^Maths/);
  const [note, where] = [page.locator(".hs-note"), page.getByRole("group", { name: "where?" })];
  await where.getByRole("button", { name: "in front of the box" }).click(); // a wrong word: Pip looks there, and finds nobody
  await expect(note).not.toHaveAttribute("data-ok");
  for (const words of ["inside the box", "behind the box", "in front of the box"]) await where.getByRole("button", { name: words }).click();
  await expect(note).toHaveText("Yes! In front of the box.");
  await button(page, "Next ▶").click();
  for (const words of ["in front of the box", "inside the box", "behind the box"]) {
    await expect(page.locator(".clue-sign")).toContainText(`Put Mittens ${words}`);
    await page.locator(".hs-stage").getByRole("button", { name: words, exact: true }).click();
  }
  await expect(page.locator(".clue-sign")).toHaveText("All done!");
  await expect(bubble(page)).toContainText("good hiding places");
});

test("the time machine goes back to an earlier time, by button and by lever", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, /^Measuring/, "Earlier time, later time", "Y1", /^Maths/);
  const [note, stop] = [page.locator(".tm-note"), button(page, "Stop here!")];
  await expectFits(page, "time machine");
  await stop.click(); // still at midday
  await expect(note).toHaveText("Oh! It's 12 o'clock. It's lunch time.");
  for (let n = 0; n < 3; n++) await button(page, "1 hour on").click();
  await stop.click();
  await expect(page.locator(".clue-sign")).toContainText("Go to the later time: 5 o'clock.");
  await page.getByRole("slider", { name: "the lever" }).fill(String(17 * 60));
  await stop.click();
  await expect(note).toHaveText("Yes! It's 5 o'clock. That's later than 3 o'clock.");
  await expect(bubble(page)).toContainText("The later time comes after");
});

test("a stamp that doesn't fit says why, and the smallest one that fits is the pattern", async ({ page }) => {
  await openStory(page, /^Position/, "Find the repeating bit", "Y4", /^Maths/);
  await expect(page.locator(".pm-print [data-gap]")).toHaveCount(9);
  await button(page, "one more").click();
  await button(page, "Stamp it!").click();
  await expect(page.locator(".pm-note")).toHaveText("It doesn't fit! The stamp says circle, but there's a square.");
  await expect(page.locator(".pm-print [data-wrong]").first()).toBeVisible();
  await button(page, "one more").click();
  await button(page, "Stamp it!").click();
  await expect(bubble(page)).toContainText("the repeating unit");
});

test("a ladybird of 7 metres is as long as 2 cars, until its size is mended", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, /^Measuring/, "Pick a unit for length", "Y3", /^Maths/);
  const note = page.locator(".ts-note");
  await expect(note).toHaveText("7 m: as long as 2 cars.");
  await expectFits(page, "true size");
  await button(page, "Check ✓").click(); // 7 m is not right
  await button(page, "7 centimetres").click();
  await expect(note).toHaveText("7 cm: as long as 7 finger ends.");
  await button(page, "7 millimetres").click();
  await expect(note).toHaveText("7 mm: as long as 7 grains of sand.");
  await expect(bubble(page)).toContainText("Phew!");
});

test("two purses can be compared once every coin is counted", async ({ page }) => {
  await openStory(page, /^Measuring/, "Which is worth more?", "Y1", /^Maths/);
  await page.locator(".sb-picks").getByRole("button", { name: "Purse A" }).click(); // a guess isn't enough
  await expect(page.locator(".together[data-done]")).toHaveCount(0);
  for (const i of [0, 1]) for (const coin of await page.locator(".sb-purse").nth(i).locator(".sb-money button").all()) await coin.click();
  await expect(page.locator(".sb-purse p span")).toHaveText(["20p", "11p"]);
  await expect(bubble(page)).toContainText("2 coins can beat 5 coins!");
});

test("the wrong sign lands in the wrong place, and hopping again with the right one mends the sum", async ({ page }) => {
  await openStory(page, /^Algebra/, "Missing signs, true or false", "Y6", /^Maths/);
  const sum = page.getByRole("group", { name: "6 ? 4 + 2" });
  const signs = page.getByRole("group", { name: "the missing sign" });
  await expect(sum).toContainText("Choose a sign");
  await signs.getByRole("button", { name: "plus" }).click();
  for (const hop of ["6", "+ 4", "+ 2"]) await button(page, `hop ${hop}`).click();
  await expect(sum).toContainText("= 12");
  await signs.getByRole("button", { name: "times" }).click(); // back to the start
  for (const hop of ["6 × 4", "+ 2", "26"]) await button(page, `hop ${hop}`).click();
  await expect(sum).toContainText("= 26");
  await expect(bubble(page)).toContainText("Multiply first, then add!");
});

test("7 always has one left over, so it is prime", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, /^Multiplying/, "Prime or composite?", "Y5", /^Maths/);
  const says = page.locator(".pk-show p");
  await button(page, "Pack it!").click();
  await expect(says).toHaveText("3 rows of 2, and 1 left over.");
  await expectFits(page, "packing");
  await button(page, "one more in a row").click();
  await button(page, "Pack it!").click();
  await expect(says).toHaveText("2 rows of 3, and 1 left over.");
  await button(page, "prime").click();
  await expect(bubble(page)).toContainText("It won't split!");
});

test("without its zero, 408 is only 48", async ({ page }) => {
  await openStory(page, /^Number/, "Why our numbers need zero", "Y4", /^Maths/);
  const made = page.locator(".nm-note");
  const make = async (n: string) => {
    for (const d of n) await page.locator(".nm-pad").getByRole("button", { name: d, exact: true }).click();
    await button(page, "Make it!").click();
  };
  await make("48"); // Pip asked for 408
  await expect(made).toContainText("48");
  await expect(page.locator(".nm-cols > div")).toHaveCount(2);
  await make("408");
  await expect(page.locator(".nm-cols > div")).toHaveCount(3);
  await expect(bubble(page)).toContainText("The 0 keeps the tens place empty!");
});

test("a calculator adds, but it can't sing", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, /^Computers and networks/, "Input, process, output", "Y3", /^Computing/);
  const boxes = page.locator(".td-box > b");
  await page.getByRole("group", { name: "what goes in" }).getByRole("button", { name: "singing" }).click();
  await page.getByRole("group", { name: "what to try" }).getByRole("button", { name: "calculator" }).click();
  await expect(boxes.nth(2)).toBeEmpty(); // nothing comes out
  await expectFits(page, "trying a device");
  await page.getByRole("group", { name: "what goes in" }).getByRole("button", { name: "2 + 3" }).click();
  await page.getByRole("group", { name: "what to try" }).getByRole("button", { name: "calculator" }).click();
  await expect(boxes.nth(1)).toHaveText("adds");
  await expect(bubble(page)).toContainText("output comes out!");
});

test("guessing the middle leaves half the numbers", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openStory(page, /^Making programs/, "Compare two ways to solve it", "Y6", /^Computing/);
  const guess = async (n: string) => {
    for (const d of n) await page.locator(".nm-pad").getByRole("button", { name: d, exact: true }).click();
    await button(page, "Guess!").click();
  };
  await guess("50"); // the number is 37
  await expect(page.locator(".gn-line")).toContainText("49 left");
  await expectFits(page, "guessing");
  await guess("25");
  await expect(page.locator(".gn-line")).toContainText("24 left");
  await guess("37");
  await expect(bubble(page)).toContainText("Found it!");
});
