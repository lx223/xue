// Shared by every spec: a page that fails the test on any browser error, and helpers that use Pip by tapping
// what a child would tap. The expected answer comes from the app (window.__step, see src/ui/checks.ts); it is
// always entered through the real widget and marked by the app.
import { gunzipSync } from "node:zlib";
import { expect, type Locator, type Page, type Request, test as base } from "@playwright/test";
import type { Circuit } from "../src/core/circuit/circuit";
import { type CodeBlock, codeRows } from "../src/core/code/program";
import type { Answer, WidgetSpec } from "../src/core/content/types";
import type { DataWork } from "../src/core/database/database";
import { type DeskWork, MINE } from "../src/core/files/files";
import { BIG, type FilmWork, TINY } from "../src/core/making/film";
import { type Made, MAKERS, type MakerSpec } from "../src/core/making/making";
import { type DrawWork, withGroup } from "../src/core/making/drawing";
import { allOf, type SoundWork } from "../src/core/making/sound";
import type { NetWork } from "../src/core/making/network";
import type { FindWork } from "../src/core/making/searching";
import type { TestWork } from "../src/core/making/experiment";
import type { LiveWork } from "../src/core/making/evolving";
import type { StepWork } from "../src/core/making/living";
import type { SpaceWork } from "../src/core/space/lab";
import type { FeedWork } from "../src/core/making/feeding";
import type { SortWork } from "../src/core/making/sorting";
import type { LabWork } from "../src/core/making/materials";
import type { TrickWork } from "../src/core/making/tricks";
import type { VideoWork } from "../src/core/making/video";
import type { PretendWork } from "../src/core/making/pretend";
import type { TrainWork } from "../src/core/making/train";
import { cutsOf, type CutWork, inWindow, type MachineWork, type SquashWork } from "../src/core/making/words";
import { dialsOf, type StageWork } from "../src/core/making/acting";
import type { TalkWork } from "../src/core/making/talking";
import { type HuntWork, huntPieces } from "../src/core/making/hunting";
import { act, type BalanceProps, type BalanceWork, type Move as Doing, type Side, SIDES as PANS, tips } from "../src/core/making/balance";
import { type ChanceWork, type Colour, sum } from "../src/core/making/chance";
import type { Move, MoveWork } from "../src/core/making/moving";
import { COLS, type Peg, type PegWork } from "../src/core/making/pegboard";
import { mark, type Pen, PEN_NAMES, putInside, type SentenceWork, takeApostrophe, wordsOf } from "../src/core/making/punctuation";
import { columnsOf, type CompareWork, namesOf } from "../src/core/making/comparing";
import type { FoldWork } from "../src/core/making/folding";
import type { PatternWork } from "../src/core/making/patterns";
import { hopsOf } from "../src/core/making/hops";
import { type NumberWork } from "../src/core/making/number-machine";
import { DEVICES, type DeviceWork, STUFF } from "../src/core/making/devices";
import { type GuessWork } from "../src/core/making/guessing";
import { type PackWork } from "../src/core/making/packing";
import { saySize, type SizeWork } from "../src/core/making/true-size";
import { go, type TimeWork, TRIPS } from "../src/core/making/time-travel";
import type { HideWork } from "../src/core/making/hiding";
import type { SpellWork } from "../src/core/making/spelling";
import { stick, type StripsWork } from "../src/core/making/strips";
import { type HomesWork, putHome } from "../src/core/making/homes";
import type { SwapWork } from "../src/core/making/swapping";
import type { SiteWork } from "../src/core/making/website";
import { type PhotoWork, SIDES } from "../src/core/making/photo";
import type { TypeWork } from "../src/core/making/typing";
import { nameOf, type SheetWork } from "../src/core/sheet/sheet";
import { SCOOPS } from "../src/core/solids/cubes";
import { foldsInto } from "../src/core/solids/nets";
import { type Phase, PHASES } from "../src/core/space/phases";
import type { TutorEvent, TutorEventBody } from "../src/core/events/types";
import { isThing } from "../src/core/things";
import { type LightWork, startOf, TORCHES, turnAt } from "../src/core/light/light";
import { facing, type MagnetWork, reaction, turned, turnedOther } from "../src/core/magnets/magnets";
import type { Step } from "../src/core/stages/types";
import type { Profile } from "../src/ui/services";

export { expect };

export type PipWindow = Window & {
  __step?: Step | null;
  __seen?: Step | null;
  __beat?: { yourTurn?: { widget: WidgetSpec; answer: Answer } };
  __phase?: "play" | "turn" | "react" | "together";
};

export const SAM: Profile = { name: "Sam", theme: "dinosaurs", year: "Y2", dailyMinutes: 0 };

/** What each page has sent to PostHog. The e2e build sends it to /posthog on the test server (.env.e2e), answered here. */
const requests = new WeakMap<Page, Request[]>();

export interface Sent {
  event: string;
  properties: Record<string, unknown>;
}
export const sent = (page: Page): Sent[] =>
  requests.get(page)!.flatMap((r) => {
    const body = r.postDataBuffer()!;
    return (JSON.parse((body[0] === 0x1f ? gunzipSync(body) : body).toString()) as { batch: Sent[] }).batch;
  });

interface Options {
  /** Also offer what is hidden from children for now, such as computing and the piano (src/ui/offered.ts), to test that it still works. */
  everything: boolean;
}

export const test = base.extend<{ page: Page } & Options>({
  everything: [false, { option: true }],
  page: async ({ page, everything }, runTest) => {
    if (everything) await page.addInitScript(() => Object.assign(globalThis, { __offerEverything: true }));
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
    page.on("console", (m) => {
      const { url } = m.location();
      const expected =
        // Safari's own note that it took 3D away, as it does on test machines without a graphics chip. The app copes by
        // drawing Pip flat, and dress-up.spec.ts tests that.
        m.text() === "WebGL: context lost." ||
        // Offline, Safari asks for the manifest again. Only installing needs it. (Missing online, it would be a 404, below.)
        url.endsWith("/manifest.webmanifest") ||
        // Offline, PostHog can't be reached either. The app carries on, and PostHog tries again later. An answer with an
        // error status would still count.
        (url.includes("/posthog/") && !m.text().includes("status of"));
      if (m.type() === "error" && !expected) problems.push(`console error: ${m.text()} ${url}`);
    });
    page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
    requests.set(page, []);
    await page.route("**/posthog/**", (route) => {
      requests.get(page)!.push(route.request());
      return route.fulfill({ json: { status: 1 } });
    });
    await runTest(page);
    expect(problems, "browser errors during the test").toEqual([]);
  },
});

/** Open Pip silently, with the same questions every run. `until`: a page isn't "load"ed while a test holds back one of its files. */
export async function openPip(page: Page, seed = 1, until: "load" | "domcontentloaded" = "load") {
  await page.goto(`./?mute=1&seed=${seed}`, { waitUntil: until });
}

/** The child's first pages: keep Pip as Pip, with the first voice and stories about dinosaurs, and go on to the grown-up's form. */
export async function chooseYourPip(page: Page) {
  await expect(page.getByRole("heading", { name: "Choose your Pip" })).toBeVisible();
  await page.getByRole("button", { name: "That's my Pip!" }).click();
  await page.getByRole("button", { name: "That's the one!" }).click();
  await page.getByRole("button", { name: "Let's go!" }).click();
}

/** Open Pip as a child who is already set up, with this history. The quick check counts as done unless `events` is given. */
export async function openAs(page: Page, profile: Profile, events?: TutorEventBody[], seed = 1, until?: "load" | "domcontentloaded") {
  const history = events ?? [{ type: "placement_done", year: profile.year!, subjects: ["MA"], probed: 0, gaps: [] }];
  const log = history.map((e, i) => ({ ...e, id: `seed-${i}`, at: Date.now() - 60_000 + i }));
  await page.addInitScript(
    ([p, l]) => {
      if (localStorage.getItem("tutor.profile.v1")) return; // keep what the test has done since, e.g. after a reload
      localStorage.setItem("tutor.profile.v1", p);
      localStorage.setItem("tutor.events.v2", l);
    },
    [JSON.stringify(profile), JSON.stringify(log)],
  );
  await openPip(page, seed, until);
  await expect(page.getByRole("heading", { name: `Hi ${profile.name}!` })).toBeVisible();
}

/** Start with this much maths already done today. */
export async function hasLearnt(page: Page, ms: number) {
  await page.addInitScript((spent) => {
    if (localStorage.getItem("tutor.time.v1")) return; // keep what the test has added, e.g. after a reload
    const d = new Date();
    const today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    localStorage.setItem("tutor.time.v1", JSON.stringify({ days: { [today]: { MA: spent } } }));
  }, ms);
}

export const dressUp = (page: Page) => page.getByRole("button", { name: /^Dress up Pip/ });

export const has3D = (page: Page) =>
  page.evaluate(async () => {
    const gl = document.createElement("canvas").getContext("webgl2");
    await new Promise((r) => setTimeout(r, 500)); // Safari on a machine without a graphics chip gives 3D, then takes it back
    return !!gl && !gl.isContextLost();
  });

/** From the home screen. Pip stays flat, with nothing to dress up, in a browser that can't draw 3D. True if this one can. */
export async function in3D(page: Page) {
  const can = await has3D(page);
  if (can) await expect(page.locator(".buddy-3d")).toBeVisible();
  else await expect(dressUp(page)).toHaveCount(0);
  return can;
}

/** After learning something, Pip offers a new decoration (unless this browser can't draw 3D). Leave it for later. */
export async function skipDressUp(page: Page) {
  const dressUp = page.getByRole("heading", { name: "Dress up Pip" });
  await expect(dressUp.or(page.locator(".home:not(.loading), .ch-page"))).toBeVisible();
  if (await dressUp.isVisible()) await page.getByRole("button", { name: "back", exact: true }).click();
}

/** Nothing on this screen may spill off the side: a child won't think to scroll sideways. */
export async function expectFits(page: Page, screen: string) {
  const { content, width } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    width: document.documentElement.clientWidth,
  }));
  expect(content, `${screen}: content width`).toBeLessThanOrEqual(width);
}

/** Everything the app has recorded about the child. */
export const history = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("tutor.events.v2") ?? "[]") as TutorEvent[]);

/** From the home screen: open a subject, and let Pip pick the lesson. */
export async function startSession(page: Page, subject = "Maths") {
  await openSubject(page, subject);
  await page.getByRole("button", { name: "Let's learn!" }).click();
  await expect(page.locator(".session")).toBeVisible({ timeout: 30_000 }); // the lessons may still be downloading
}

export async function openSubject(page: Page, subject: string) {
  await page.getByRole("button", { name: new RegExp(`^${subject}`) }).click();
  await expect(page.getByRole("heading", { name: subject, exact: true })).toBeVisible();
}

/** Back from a subject's page, where its lessons end too. */
export async function goHome(page: Page) {
  await page.getByRole("button", { name: "back", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Hi / })).toBeVisible();
}

export async function openTimesTables(page: Page) {
  await openSubject(page, "Maths");
  await page.getByRole("button", { name: /^Times tables/ }).click();
  await expect(page.getByRole("heading", { name: "Times tables", exact: true })).toBeVisible();
}

/** Answer times-table questions from what is on screen until the round ends. `slipOn` gets one "added instead" answer. */
export async function playRound(page: Page, slipOn?: string) {
  const done = page.getByRole("button", { name: "All done" });
  const sum = page.locator(".tt-question .tt-equation");
  const next = page.locator(".tt-round .btn-go");
  let slipped = false;
  for (;;) {
    await expect(sum.or(next)).toBeVisible();
    await skipCheer(page);
    if (await done.isVisible()) return;
    if (!(await sum.isVisible())) {
      await next.click();
      continue;
    }
    const [a, b] = (await sum.innerText()).match(/\d+/g)!.map(Number);
    const slip = !slipped && slipOn === `${a} × ${b}`;
    for (const d of String(slip ? a + b : a * b)) await page.locator(".tt-question .key", { hasText: d }).click();
    await page.getByRole("button", { name: "check", exact: true }).click();
    if (slip) {
      slipped = true;
      await expect(page.locator(".bubble")).toContainText(`That's ${a} add ${b}.`);
      await expect(page.getByRole("img", { name: `${a} rows of ${b}` })).toBeVisible();
    }
  }
}

export async function openGrownUps(page: Page) {
  const button = page.getByRole("button", { name: /Grown-ups|Keep holding/ });
  await expect(page.locator(".gu-toast")).toHaveCount(0); // a notice can cover the button for its 5 seconds
  await button.hover();
  await page.mouse.down();
  await expect(page.getByRole("heading", { name: "Grown-ups" })).toBeVisible();
  await page.mouse.up();
}

/** Give an answer through the widget on screen. Throws for a widget no test has needed yet: add it here. */
export async function enterAnswer(page: Page, widget: WidgetSpec, answer: Answer) {
  const root = page.locator(".wroot");
  const check = root.getByRole("button", { name: /^Check( ✓)?$/ }); // a lesson's own words can say check too
  const type = async (n: number) => {
    for (const d of String(n).replace("-", "−")) await root.locator(".key", { hasText: d }).click(); // the key is a true minus sign
  };
  switch (widget.type) {
    case "number-entry":
    case "measure-read": // read off an instrument, then typed
      await type(answer as number);
      return check.click();
    case "coin-select": {
      let left = answer as number;
      for (const coin of [...widget.coins].sort((a, b) => b - a)) {
        if (coin > left) continue;
        await root.getByRole("group", { name: "purse" }).getByRole("button", { name: coin < 100 ? `${coin}p` : `£${coin / 100}`, exact: true }).first().click();
        left -= coin;
      }
      return check.click();
    }
    case "table-fill":
      for (const [i, v] of (answer as (string | number)[]).entries()) await root.locator(".w-cell-input").nth(i).fill(String(v));
      return check.click();
    case "exact-entry": // fractions and mixed numbers
      for (const [k, name] of [["w", "whole number"], ["n", "numerator"], ["d", "denominator"]])
        if (k in (answer as object)) await root.getByRole("textbox", { name }).fill(String((answer as unknown as Record<string, number>)[k]));
      return check.click();
    case "algebra-entry":
      await root.locator(".w-math-input").fill(answer as string);
      return check.click();
    case "place-objects":
      for (const [i, v] of [answer as number | number[]].flat().entries()) {
        const extra = v - (widget.zones[i].start ?? 0);
        const zone = root.locator(".w-zone-body").nth(i);
        for (let n = 0; n < Math.abs(extra); n++) await zone.press(extra > 0 ? "+" : "-");
      }
      return check.click();
    case "chart-build":
      for (const [i, v] of (answer as number[]).entries()) {
        const taps = Math.round((v - (widget.start?.[i] ?? 0)) / (widget.step ?? 1));
        const press = root.locator(".w-chart-stepper").nth(i).getByRole("button", { name: taps > 0 ? /^more/ : /^less/ });
        for (let n = 0; n < Math.abs(taps); n++) await press.click();
      }
      return check.click();
    case "label-diagram":
      for (const [spot, label] of answer as [string, string][]) {
        await root.getByRole("group", { name: "labels" }).getByRole("button", { name: widget.labels.find((l) => l.value === label)!.label, exact: true }).click();
        await root.locator(".w-spot").nth(widget.targets.findIndex((t) => t.value === spot)).click();
      }
      return check.click();
    case "fill-blanks":
      for (const [i, v] of (answer as (string | number)[]).entries()) await root.getByLabel(`blank ${i + 1}`).fill(String(v));
      return check.click();
    case "equation-entry":
    case "text-entry":
      await root.getByLabel("your answer").fill(answer as string);
      return check.click();
    case "highlight-text":
      for (const unit of [answer as string | string[]].flat()) await root.getByRole("checkbox").nth(Number(unit)).click();
      return check.click();
    case "tens-ones": {
      const { tens, ones } = answer as { tens: number; ones: number };
      await root.locator(".answer-box.tens").click();
      await type(tens);
      await root.locator(".answer-box.ones").click();
      await type(ones);
      return check.click();
    }
    case "single-choice":
    case "audio-choice": {
      const chosen = widget.options!.findIndex((o) => o.value === answer);
      await root.locator(".btn-choice").nth(chosen).click();
      if (await check.isVisible()) await check.click(); // options that are read aloud: a tap picks, Check answers
      return;
    }
    case "multi-choice":
      for (const v of answer as string[]) await root.locator(".btn-choice").nth(widget.options.findIndex((o) => o.value === v)).click();
      return check.click();
    case "true-false":
      return root.locator(answer === "true" ? ".tf-true" : ".tf-false").click();
    case "drag-sort": {
      const name = (list: { label?: string; alt?: string; value: string }[], value: string) => {
        const c = list.find((x) => x.value === value)!;
        return c.label ?? c.alt ?? c.value;
      };
      for (const [item, bucket] of answer as [string, string][]) {
        await root.locator(".sort-loose").getByRole("button", { name: name(widget.items, item), exact: true }).click();
        await root.getByRole("button", { name: `put in ${name(widget.buckets, bucket)}`, exact: true }).click({ position: { x: 8, y: 8 } });
      }
      return check.click();
    }
    case "bundle-tens": {
      const cubes = root.locator(".bundle-svg g[style]");
      const { tens, ones } = answer as { tens: number; ones: number };
      for (let n = 0; n < tens * 10; n++) await cubes.nth(n % 10).dispatchEvent("pointerdown"); // ten picked cubes become a stick, and the rest move up
      await root.getByRole("button", { name: /^Done/ }).click();
      if (!widget.ask) return;
      await root.locator(".answer-box.tens").click();
      await type(tens);
      await root.locator(".answer-box.ones").click();
      await type(ones);
      return check.click();
    }
    case "word-build":
    case "sentence-build":
      for (const tile of answer as string[]) await root.locator(".w-tile-pool .w-tile:enabled").getByText(tile, { exact: true }).first().click();
      return check.click();
    case "code-read": {
      const at = answer as { x: number; y: number };
      if (widget.tap === "cell") await root.locator(`[data-cell="${at.x},${at.y}"]`).click();
      else if (widget.tap === "block") await root.locator(".cb-list > li").nth(codeRows(widget.code).findIndex((r) => r.path === answer)).getByRole("button").click();
      else if (widget.options) return root.locator(".btn-choice").nth(widget.options.findIndex((o) => o.value === answer)).click();
      else await (widget.input === "text" ? root.getByRole("textbox").fill(String(answer)) : type(answer as number));
      return check.click();
    }
    case "code-build": {
      const blocks = root.getByRole("group", { name: "blocks to use" }).getByRole("button");
      const script = root.getByRole("group", { name: "your program" });
      const bare = (b: CodeBlock) => JSON.stringify({ ...b, ...("body" in b ? { body: [] } : {}), ...("then" in b ? { then: [] } : {}), ...("else" in b ? { else: [] } : {}) });
      for (let n = widget.start?.length ?? 0; n > 0; n--) { // start again from nothing: each block goes with what is inside it
        await script.locator(".w-block").first().locator(".cb").first().click();
        await root.getByRole("button", { name: "remove block" }).click();
      }
      const put = async (list: CodeBlock[], at: string) => {
        let i = 0;
        for (const b of list) {
          const slot = script.locator(`[data-slot="${at}#${i}"]`);
          if ((await slot.getAttribute("aria-pressed")) !== "true") await slot.click();
          const same = widget.palette.findIndex((p) => bare(p) === bare(b));
          const pick = same < 0 ? widget.palette.findIndex((p) => p.do === b.do) : same;
          // a palette whose blocks only move one step: "move 3" is three taps
          const taps = same < 0 && "steps" in b ? Number(b.steps ?? 1) : 1;
          for (let n = 0; n < taps; n++) await blocks.nth(pick).click();
          const from = widget.palette[pick];
          if (same < 0 && b.do === "repeat" && from.do === "repeat") { // a loop whose number has to be changed
            await script.locator(".w-block > .cb").filter({ hasText: "repeat" }).last().click();
            for (let n = 0; n < Math.abs(Number(b.times) - Number(from.times)); n++) await root.getByRole("button", { name: Number(b.times) > Number(from.times) ? "bigger number" : "smaller number" }).click();
          }
          if ("body" in b) await put(b.body, `${at}${i}.`);
          if ("then" in b) await put(b.then, `${at}${i}.`);
          if ("else" in b && b.else) await put(b.else, `${at}${i}.e`);
          i += taps;
        }
      };
      await put(answer as CodeBlock[], "");
      return check.click();
    }
    case "match-pairs":
      for (const [l, r] of answer as [string, string][]) {
        await root.locator(".match-col").first().getByRole("button").nth(widget.left.findIndex((c) => c.value === l)).click();
        await root.locator(".match-col").last().getByRole("button").nth(widget.right.findIndex((c) => c.value === r)).click();
      }
      return check.click();
    case "label-diagram":
      for (const [spot, label] of answer as [string, string][]) {
        await root.getByRole("group", { name: "labels" }).getByRole("button", { name: widget.labels.find((l) => l.value === label)!.label, exact: true }).click();
        await root.locator(".w-spot").nth(widget.targets.findIndex((x) => x.value === spot)).click();
      }
      return check.click();
    case "drag-order":
      for (const [i, v] of (answer as string[]).entries()) {
        const one = widget.items.find((c) => c.value === v)!;
        const label = one.label ?? one.alt ?? v;
        const at = (n: number) => root.getByRole("button", { name: new RegExp(`, position ${n}$`) });
        const card = root.getByRole("button", { name: `${label}, position ` });
        if (((await card.getAttribute("aria-label")) ?? "").endsWith(` ${i + 1}`)) continue;
        await card.click();
        await at(i + 1).click();
      }
      return check.click();
    case "moon-orbit": {
      await root.getByRole("slider").fill(String(PHASES.indexOf(answer as Phase) * 45));
      return check.click();
    }
    case "number-line-place": {
      const { min, max } = widget as { min: number; max: number };
      const line = root.locator(".visual-line svg");
      // The drawing is 1000 wide, and the line goes from 50 to 950. After a wrong try a new line comes in, so it may take two taps.
      await expect(async () => {
        const { width, height } = (await line.boundingBox())!;
        await line.click({ position: { x: (width * (50 + ((Number(answer) - min) / (max - min)) * 900)) / 1000, y: height * 0.55 } });
        await expect(check).toBeEnabled({ timeout: 500 });
      }).toPass({ timeout: 10_000 });
      return check.click();
    }
    case "clock-set": {
      const [to, from] = [answer as { h: number; m: number }, widget.start ?? { h: 12, m: 0 }];
      const step = widget.step ?? 5;
      const by = ((to.h - from.h) * 60 + to.m - from.m + 1440) % 720;
      for (let n = 0; n < Math.floor(by / 60); n++) await root.getByRole("button", { name: "hour on", exact: true }).click();
      for (let n = 0; n < (by % 60) / step; n++) await root.getByRole("button", { name: `${step} minutes on`, exact: true }).click();
      return check.click();
    }
    case "shape-pick":
      for (const v of [answer].flat()) await root.locator(".w-shape-btn").nth(widget.shapes.findIndex((x) => x.value === v)).click();
      if (await check.isVisible()) await check.click(); // more than one can be picked, or the shapes are read aloud
      return;
    case "solid-count": {
      // Tap everything in sight, then look from lower down and go all the way round, until enough are marked.
      const unmarked = root.locator(".turn-3d .tap[aria-pressed='false']");
      const count = root.locator(".turn-badge");
      const n = Number(answer);
      for (let turns = 0; !(await count.innerText()).endsWith(` ${n}`); turns++) {
        while ((await unmarked.count()) && !(await count.innerText()).endsWith(` ${n}`)) await unmarked.first().dispatchEvent("click");
        if ((await count.innerText()).endsWith(` ${n}`)) break;
        const up = await root.locator(".turn-3d svg").getAttribute("data-view");
        await root.getByRole("button", { name: turns % 8 ? "turn it right" : "look from lower down" }).click();
        await expect(root.locator(".turn-3d svg")).not.toHaveAttribute("data-view", up!);
        await expect(root.locator(".turn-3d")).not.toHaveAttribute("data-moving");
      }
      return check.click();
    }
    case "net-fold":
      if (widget.opposite) await root.getByRole("button", { name: `square ${answer as string}` }).dispatchEvent("click");
      else await root.getByRole("slider").fill(answer === "folded" ? "100" : "0");
      return check.click();
    case "net-build":
      if (answer === "cube") for (const { row, col } of netMoves(widget.squares)) await root.getByRole("button", { name: `square in row ${row + 1}, column ${col + 1}` }).dispatchEvent("click");
      return check.click();
    case "cube-fill": {
      const each = { layer: widget.box[0] * widget.box[1], row: widget.box[0], cube: 1 };
      let n = widget.start ?? 0;
      while (n < (answer as number)) {
        const scoop = (["layer", "row", "cube"] as const).find((s) => (widget.scoops ?? SCOOPS).includes(s) && n % each[s] === 0 && n + each[s] <= (answer as number))!;
        await root.getByRole("button", { name: `+ ${scoop}` }).click();
        n += each[scoop];
      }
      if (await check.isVisible()) await check.click(); // a full box needs no Check in a step done together
      return;
    }
    case "text-editor":
      if (answer !== widget.start) await meetGoals(page, widget); // handed in as it was: wrongAnswer
      return root.getByRole("button", { name: /Check|I'm done/ }).click();
    case "circuit-build":
      if (answer !== widget.start) await buildCircuit(page, widget, answer as Circuit);
      return check.click();
    case "magnet-lab":
      if (answer !== widget.start) await workMagnet(page, widget, answer as MagnetWork);
      return check.click();
    case "light-lab":
      if (answer !== widget.start) await playWithLight(page, widget, answer as LightWork);
      return check.click();
    case "spreadsheet":
      if (answer !== widget.start) await fillSheet(page, widget, answer as SheetWork);
      return check.click();
    case "database":
      if (answer !== widget.start) await askDatabase(page, widget, answer as DataWork);
      return check.click();
    case "file-desk":
      if (answer !== widget.start) await workFiles(page, widget, answer as DeskWork);
      return check.click();
    case "photo-editor":
      if (answer !== widget.start) await make(page, widget, answer as Made);
      else if (!widget.start.taken) await root.getByRole("button", { name: "📷 Take the photo" }).click(); // there must be a photo to check
      return check.click();
    case "shape-draw":
    case "plot-point":
    case "graph-draw":
      await placePoints(page, widget, (Array.isArray(answer) ? answer : [answer]) as Pt[]);
      return check.click();
    case "typing":
    case "stop-motion":
    case "sound-editor":
    case "shape-drawing":
    case "website":
    case "punctuate":
    case "word-swap":
    case "pegboard":
    case "lucky-dip":
    case "balance-scale":
    case "sentence-train":
    case "pretend-screen":
    case "network-build":
    case "search-engine":
    case "video-editor":
    case "photo-tricks":
    case "material-lab":
    case "test-bench":
    case "sorting-game":
    case "food-web":
    case "who-survives":
    case "living-lab":
    case "space-lab":
    case "word-machine":
    case "word-cut":
    case "word-squash":
    case "clue-hunt":
    case "on-stage":
    case "conversation":
    case "word-homes":
    case "cut-stick":
    case "spell-shop":
    case "side-by-side":
    case "fold-and-cut":
    case "hide-and-seek":
    case "pattern-maker":
    case "time-machine":
    case "true-size":
    case "number-machine":
    case "pack-it":
    case "try-device":
    case "guess-number":
    case "shape-moves":
      if (answer !== widget.start) await make(page, widget, answer as Made);
      return check.click();
    default:
      throw new Error(`e2e/pip.ts can't answer a "${widget.type}" widget yet: add it to enterAnswer`);
  }
}

/** The squares to tap to make these into a net of a cube: the fewest that will do. */
export function netMoves(squares: string[]): { row: number; col: number }[] {
  const flip = (rows: string[], row: number, col: number) => rows.map((r, i) => (i === row ? [...r].map((c, k) => (k === col ? (c === "." ? "#" : ".") : c)).join("") : r));
  let tries = [{ rows: squares, moves: [] as { row: number; col: number }[] }];
  for (;;) {
    const done = tries.find((t) => foldsInto(t.rows) === "cube");
    if (done) return done.moves;
    tries = tries.flatMap(({ rows, moves }) => rows.flatMap((line, row) => [...line].map((_, col) => ({ rows: flip(rows, row, col), moves: [...moves, { row, col }] }))));
  }
}

/** Do in the text editor what its goals ask: pick the words, then press the buttons. Leaves the page unmarked. */
export async function meetGoals(page: Page, { goals }: Extract<WidgetSpec, { type: "text-editor" }>) {
  const editor = page.getByRole("group", { name: "your page" });
  const press = (name: string) => page.locator(".te-bar").getByRole("button", { name, exact: true }).click();
  /** Let go of what was picked, tap the first of the words, then the last with shift held. */
  const pick = async (words: string) => {
    await editor.click({ position: { x: 3, y: 3 } });
    const [first, ...rest] = words.split(" ");
    await editor.locator(".te-word").getByText(first, { exact: true }).first().click();
    if (rest.length) await editor.locator(".te-word").getByText(rest.at(-1)!, { exact: true }).first().click({ modifiers: ["Shift"] });
  };
  const top = () => editor.locator(".te-line").first().innerText();
  for (const g of goals) {
    if (g.top) {
      await pick(g.top);
      while (!(await top()).replace(/\s+/g, " ").includes(g.top)) await press("move up");
    }
    if (typeof g.picture === "string") {
      await press("add a picture");
      await page.getByRole("button", { name: `add ${g.picture.replaceAll("-", " ")}` }).click();
    }
    if (!g.words || !g.look) continue;
    await pick(g.words);
    const { size, colour, ...marks } = g.look;
    if (size === "big") await press("bigger");
    if (colour) await press(colour);
    for (const m of Object.keys(marks)) await press(m);
  }
}

/** Change the circuit on screen into this one, trying out everything it says was tested. Leaves it unmarked. */
export async function buildCircuit(page: Page, { tray }: Extract<WidgetSpec, { type: "circuit-build" }>, { loop, tested = [] }: Circuit) {
  const at = (i: number) => page.locator(`.ck-place[data-slot="${i}"]`);
  const put = async (piece: string, i: number) => {
    await page.getByRole("group", { name: "parts to use" }).getByRole("button", { name: piece === "gap" ? "take out" : piece, exact: true }).click();
    await at(i).click();
  };
  const gap = loop.findIndex(isThing);
  for (const t of tested) if (tray.includes(t) && t !== loop[gap]) await put(t, gap);
  for (const [i, piece] of loop.entries()) {
    const now = () => at(i).getAttribute("data-piece");
    const kind = piece.replace(/-(open|closed|back)$/, "");
    if ((await now())?.replace(/-(open|closed|back)$/, "") !== kind) await put(kind, i);
    if ((await now()) !== piece) await at(i).click(); // press the switch, or turn the cell round
  }
}

/** Do with the magnet what its goals ask. Leaves the step unmarked. */
export async function workMagnet(page: Page, widget: Extract<WidgetSpec, { type: "magnet-lab" }>, { tried = [], stuck = [], seen = [] }: MagnetWork) {
  const press = (name: string) => page.locator(".mg").getByRole("button", { name, exact: true }).click();
  for (const t of new Set([...tried, ...stuck])) {
    const thing = page.locator(".mg").getByRole("button", { name: t, exact: true });
    if (await thing.isVisible()) await thing.click(); // one that is on the magnet already is called "…, on the magnet"
  }
  let { mine = "NS", other = widget.other } = widget.start ?? {};
  for (const s of seen) {
    if (facing(mine) !== s[0]) {
      await press("Turn mine");
      mine = turned(mine);
    }
    if (!s.endsWith(reaction(mine, other!))) {
      await press("Turn the other");
      other = turnedOther(other!);
    }
    await press("Push together");
  }
}

/** Do in the light lab what the answer says was done. Leaves the step unmarked. */
export async function playWithLight(page: Page, widget: Extract<WidgetSpec, { type: "light-lab" }>, answer: LightWork) {
  const lab = page.locator(".ll");
  const press = (name: string | RegExp) => lab.getByRole("button", { name, exact: typeof name === "string" }).click();
  const tray = lab.getByRole("group", { name: "things to try" });
  const pick = async (t?: string) => void (t && (await tray.isVisible()) && (await tray.getByRole("button", { name: t, exact: true }).click()));
  const start = startOf(widget);
  if (widget.box) {
    if (answer.dark) await press("Shut");
    for (const t of [...(answer.dark ?? []), answer.thing]) await pick(t);
    await press({ open: "Open", crack: "A crack", shut: "Shut" }[answer.lid ?? "open"]);
    if (answer.torch) await press("Torch on");
  } else if (widget.shadow) {
    for (const t of answer.shadows ?? []) await pick(t);
    let at = start.cm!;
    for (const cm of [...(answer.sizes ?? []), answer.cm!])
      while (at !== cm) {
        await press(cm < at ? /To the torch/ : /To the sheet/);
        at += cm < at ? -10 : 10;
      }
  } else {
    let board = start.beam!;
    for (const [y, row] of answer.beam!.entries())
      for (let x = 0; x < row.length; x++)
        while (board[y][x] !== row[x]) {
          await press(TORCHES.includes(row[x]) ? /^torch/ : `mirror ${x},${y}: turn it`);
          board = turnAt(board, x, y);
        }
    for (const [i, hole] of (answer.holes ?? []).entries()) for (let h = start.holes![i]; h !== hole; h = (h + 1) % board.length) await press(new RegExp(`^card ${i + 1},`));
  }
}

const SHEET_KEYS: Record<string, string> = { "=": "equals", "+": "plus", "-": "minus", "*": "times", "/": "divided by", "SUM(": "SUM" };

/** Type what the answer has in each cell that must change. Cells in a formula are tapped, as a child would. Leaves the step unmarked. */
export async function fillSheet(page: Page, widget: Extract<WidgetSpec, { type: "spreadsheet" }>, { cells }: SheetWork) {
  const cell = (name: string) => page.locator(".sh-grid").getByRole("button", { name: new RegExp(`^${name}:`) }).click();
  const key = (name: string) => page.locator(".sh-keys").getByRole("button", { name, exact: true }).click();
  for (const [i, row] of cells.entries())
    for (const [j, raw] of row.entries()) {
      if (raw === widget.start.cells[i][j]) continue;
      await cell(nameOf(i, j));
      for (const t of raw.match(/SUM\(|[A-Z]\d+|[^:)]/g)!) await (/^[A-Z]\d/.test(t) ? cell(t) : key(SHEET_KEYS[t] ?? t));
      await key("put it in the cell");
    }
}

/** Point, add records, filter and sort as the answer did. Leaves the step unmarked. */
export async function askDatabase(page: Page, widget: Extract<WidgetSpec, { type: "database" }>, { record, field, added = [], filters = [], sort }: DataWork) {
  const db = page.locator(".db");
  const press = (name: string, group = db) => group.getByRole("button", { name, exact: true }).click();
  if (record) await press(`the record for ${record}`);
  if (field) await press(`the field ${field}`);
  for (const r of added) {
    await press("Add a record");
    for (const [i, v] of r.entries()) await db.locator("form input").nth(i).fill(String(v));
    await press("Save the record");
  }
  const same = (f: (typeof filters)[number]) => (g: typeof f) => f.field === g.field && f.op === g.op && f.value === g.value;
  const on = widget.start?.filters ?? [];
  for (const f of on) if (!filters.some(same(f))) await db.getByRole("button", { name: new RegExp(`^take off the filter ${f.field} .*${f.value}$`) }).click();
  for (const f of filters) {
    if (on.some(same(f))) continue;
    await press("Add a filter");
    await press(f.field, db.getByRole("group", { name: "field" }));
    if (typeof f.value === "number") await db.getByRole("group", { name: "compare" }).getByRole("button", { name: { "=": "is", "<": /less/, ">": /more/ }[f.op] }).click();
    await press(String(f.value), db.getByRole("group", { name: "value" }));
  }
  if (sort) for (let n = sort.down ? 2 : 1; n > 0; n--) await press(`sort by ${sort.field}`);
}

/** Do at the desk what the answer says was done: make and save a picture, rename files, file them away, open one. Leaves the step unmarked. */
export async function workFiles(page: Page, widget: Extract<WidgetSpec, { type: "file-desk" }>, answer: DeskWork) {
  const desk = page.locator(".fd");
  const press = (name: string) => desk.getByRole("button", { name, exact: true }).click();
  const { start } = widget;
  let open = start.open;
  const close = async () => {
    if (open) await press("Close ✕");
    open = undefined;
  };
  const show = async (id: string, folder?: string) => {
    if (open === id) return;
    await close();
    const back = desk.getByRole("button", { name: "◀ My files" });
    if (await back.isVisible()) await back.click();
    if (folder) await press(`the folder ${folder}`);
    await desk.locator(`[data-file="${id}"]`).click();
    open = id;
  };
  if (start.page) {
    const mine = answer.files.find((f) => f.id === MINE);
    for (const icon of (mine?.picture ?? [widget.stamps![0]]).slice(start.page.length)) await press(icon.replaceAll("-", " "));
    if (mine) {
      await press("💾 Save");
      await press(mine.name);
    }
    if (!answer.page || answer.open) await press("Close ✕");
  }
  for (const f of answer.files) {
    const was = start.files.find((x) => x.id === f.id);
    if (!was) continue;
    if (f.name !== was.name) {
      await show(f.id, was.folder);
      await press("Change its name");
      await press(f.name);
    }
    if (f.folder !== was.folder) {
      await show(f.id, was.folder);
      await press("Put it in a folder");
      await press(f.folder!);
      open = undefined; // it has gone into the folder
    }
  }
  if (answer.open) await show(answer.open, answer.files.find((f) => f.id === answer.open)?.folder);
}

/** Solve an equation as a child would: clear what hangs off, take numbers off both sides, then share. */
async function solve(root: Locator, widget: BalanceProps & { start: BalanceWork }, over: () => Promise<boolean>) {
  const names: Record<Doing, string> = { take: "Take off", add: "Add", share: "Share by", times: "Times by" };
  const [box, one] = [widget.things.find((t) => t.letter)!, widget.things.find((t) => !t.letter)!];
  const press = (name: string) => root.getByRole("button", { name, exact: true }).click();
  const go = async (work: BalanceWork, move: Doing, by: number | "letter", sides: readonly Side[] = PANS) => {
    if (widget.solve!.length > 1) await press(names[move]);
    const letter = root.getByRole("button", { name: box.letter!, exact: true });
    if (by === "letter") {
      if ((await letter.getAttribute("aria-pressed")) !== "true") await letter.click();
    } else {
      const shown = async () => Number(await root.locator(".bs-by b").textContent());
      if ((await letter.count()) && (await letter.getAttribute("aria-pressed")) === "true") await letter.click();
      while ((await shown()) !== by) await press((await shown()) < by ? "more" : "less");
    }
    await press(sides.length > 1 ? "Both sides" : sides[0] === "left" ? "Left" : "Right");
    return act(widget, work, move, by, sides)!;
  };
  let now = widget.start;
  for (let i = 0; i < 12 && !(await over()); i++) {
    const n = (side: Side, id: string) => now[side][id] ?? 0;
    const [less, more] = n("left", box.id) <= n("right", box.id) ? (["left", "right"] as const) : (["right", "left"] as const);
    if (n(less, box.id)) now = await go(now, n(less, box.id) < 0 ? "add" : "take", "letter");
    else if (n(more, one.id)) now = await go(now, n(more, one.id) < 0 ? "add" : "take", Math.min(12, Math.abs(n(more, one.id))));
    else if (n(more, box.id) < (widget.cut ?? 1)) now = await go(now, "times", widget.cut!);
    else if (n(more, box.id) > (widget.cut ?? 1)) now = await go(now, "share", n(more, box.id) / (widget.cut ?? 1));
    else if (tips(widget, now)) { // one side was changed on its own: do the same to the other
      const [side, by] = [tips(widget, now) > 0 ? ("left" as const) : ("right" as const), Math.abs(tips(widget, now))];
      now = await go(now, "take", by, [side]);
    } else break;
  }
}

/** Make with the tool what the answer made, one tap at a time. Leaves the step unmarked. */
export async function make(page: Page, widget: Extract<WidgetSpec, { type: MakerSpec["type"] }>, answer: Made) {
  const root = page.locator(".sb, .fc, .hs, .pm, .tm, .ts, .nm, .pk, .td, .gn, .sp-shop, .sk, .ho, .cv, .os, .hu, .wm, .wc, .wq, .lv, .ev, .fw, .so, .tb, .mt, .ve, .pt, .nb, .fe, .ps, .tr, .bs, .ty, .ph, .sm, .se, .sd, .ws, .pu, .sw, .pg, .ld, .st, .space-lab");
  const press = (name: string | RegExp) => root.getByRole("button", { name, exact: true }).click();
  if (widget.type === "typing") {
    let now = widget.start.text;
    const want = (answer as TypeWork).text;
    for (; !want.startsWith(now); now = now.slice(0, -1)) await press("delete");
    for (const c of want.slice(now.length)) {
      if (/[A-Z]/.test(c)) await press("shift");
      await press(c === " " ? "space" : c === "\n" ? "enter" : c.toLowerCase());
    }
  } else if (widget.type === "photo-editor") {
    const { start } = widget;
    const want = answer as PhotoWork;
    if (!start.taken) {
      if (want.still && !start.still) await press("Hold still");
      if (want.close && !start.close) await press("Get close");
      if ((want.light ?? 0) !== (start.light ?? 0)) await press("Light on");
      return press("📷 Take the photo");
    }
    for (let turn = start.turn ?? 0; turn !== (want.turn ?? 0); turn = (turn + 1) % 4) await press("Turn");
    for (let light = start.light ?? 0, by = Math.sign((want.light ?? 0) - light); light !== (want.light ?? 0); light += by) await press(by > 0 ? "Brighter" : "Darker");
    if (want.small && !start.small) await press("Smaller");
    if (want.cut) await press("Crop");
    for (const [edge, n] of (want.cut ?? []).entries()) for (let i = start.cut?.[edge] ?? 0; i < n; i++) await press(`cut a strip off the ${SIDES[(edge + (want.turn ?? 0)) % 4]}`);
  } else if (widget.type === "sound-editor") {
    const want = answer as SoundWork;
    const kept = allOf(want);
    const now = allOf(widget.start);
    const tap = (sound: string) => root.getByRole("button", { name: new RegExp(`^${sound === "…" ? "silence" : sound}, piece`) }).first().click();
    for (; now[0] !== kept[0]; now.shift()) await press("Trim start");
    for (; now.at(-1) !== kept.at(-1); now.pop()) await press("Trim end");
    for (const [i, sound] of now.entries()) {
      if (kept.includes(sound)) continue;
      await tap(sound);
      await press("Split here");
      await tap(now[i + 1]);
      await press("Split here");
      await tap(sound);
      await press("Delete piece");
    }
    for (let m = widget.start.music ?? 0, by = Math.sign((want.music ?? 0) - m); m !== (want.music ?? 0); m += by) await press(by > 0 ? "Louder" : "Quieter");
    if (want.played && !widget.start.played) {
      await press("▶ Listen");
      await expect(root.locator("[data-on]")).toHaveCount(0, { timeout: 30_000 });
    }
  } else if (widget.type === "shape-drawing") {
    const want = (answer as DrawWork).shapes;
    const { shapes } = structuredClone(widget.start);
    const at = (id: string) => shapes.findIndex((x) => x.id === id);
    for (const x of want) {
      if (at(x.id) >= 0) continue;
      if (widget.tools.includes("add")) await press(`add a ${x.kind}`);
      else {
        const from = shapes.find((y) => y.kind === x.kind)!;
        await root.getByRole("button", { name: from.id, exact: true }).focus();
        await page.keyboard.press("Enter");
        await press("Copy");
      }
      shapes.push({ ...x, group: undefined, x: widget.tools.includes("add") ? 50 : shapes.find((y) => y.kind === x.kind)!.x + 12, y: widget.tools.includes("add") ? 50 : shapes.find((y) => y.kind === x.kind)!.y });
    }
    const pick = async (id: string) => {
      await root.getByRole("button", { name: id, exact: true }).focus(); // it may be under another shape
      await page.keyboard.press("Enter");
    };
    for (const [i, x] of want.entries()) {
      const was = shapes[at(x.id)];
      if (was.colour === x.colour && at(x.id) === i) continue;
      if (was.colour !== x.colour) {
        await pick(x.id);
        await press(x.colour);
      }
      if (at(x.id) === i || i > 0) continue;
      await pick(x.id);
      await press("To back");
      shapes.unshift(...shapes.splice(at(x.id), 1));
    }
    if (want.some((x) => x.group && !shapes[at(x.id)].group)) {
      await press("Pick all");
      await press("Group");
      for (const x of shapes) x.group = "all";
    }
    const box = (await root.locator(".sd-page").boundingBox())!;
    for (const x of want) {
      const was = shapes[at(x.id)];
      const [dx, dy] = [x.x - was.x, x.y - was.y];
      if (!dx && !dy) continue;
      const covers = (y: (typeof shapes)[number]) => Math.abs(y.x - was.x) < y.size / 2 && Math.abs(y.y - was.y) < y.size / 2;
      if (shapes.slice(at(x.id) + 1).some(covers)) continue; // its group is moved by another of its shapes
      const px = (v: number, from: number, size: number) => from + (v / 100) * size;
      await page.mouse.move(px(was.x, box.x, box.width), px(was.y, box.y, box.height));
      await page.mouse.down();
      await page.mouse.move(px(x.x, box.x, box.width), px(x.y, box.y, box.height), { steps: 6 });
      await page.mouse.up();
      for (const id of withGroup({ shapes }, x.id)) {
        shapes[at(id)].x += dx;
        shapes[at(id)].y += dy;
      }
    }
  } else if (widget.type === "website") {
    const want = answer as SiteWork;
    const { start } = widget;
    const go = (title: string) => root.locator(".ws-map").getByRole("button", { name: new RegExp(`^open the page ${title}\\b`) }).click();
    let at = start.at;
    for (const to of (want.been ?? []).filter((p) => !start.been?.includes(p))) {
      const link = start.pages.find((p) => p.title === at)!.rows.find((r) => "to" in r && r.to === to) as { link: string };
      await root.getByRole("link", { name: link.link, exact: true }).click();
      at = to;
    }
    for (const [i, p] of want.pages.entries()) {
      const was = start.pages[i].rows;
      const has = (rows: typeof was, r: (typeof was)[number]) => rows.some((x) => JSON.stringify(x) === JSON.stringify(r));
      if (p.rows.length === was.length && p.rows.every((r) => has(was, r))) continue;
      if (at !== p.title) await go(p.title);
      at = p.title;
      for (const r of was) if (!has(p.rows, r)) await press("link" in r ? `take out the link ${r.link}` : "text" in r ? r.text : `take out the ${r.picture.replaceAll("-", " ")}`);
      for (const r of p.rows) {
        if (has(was, r) || "text" in r) continue;
        await press("link" in r ? "Add a link" : "Add a picture");
        const choices = root.locator(".fd-ask");
        if ("link" in r) {
          await choices.getByRole("button", { name: r.link, exact: true }).click();
          await choices.getByRole("button", { name: r.to, exact: true }).click();
        } else {
          await choices.getByRole("button", { name: new RegExp(`^${r.picture.replaceAll("-", " ")}`) }).click();
          if (r.credit) await press("Say who made it");
        }
      }
    }
  } else if (widget.type === "pegboard") {
    // Pull the corners one by one, to a peg that is free. When two change places, one waits on another peg.
    const at = widget.start.at.map((p) => [...p] as Peg);
    const want = (answer as PegWork).at;
    const same = (a: Peg, b: Peg) => a[0] === b[0] && a[1] === b[1];
    const pegs = root.locator(".pg-peg");
    const pull = async (i: number, to: Peg) => {
      const reach = root.getByRole("button", { name: new RegExp(`^corner ${"ABCDEF"[i]}\\b`) }).locator(".pg-reach");
      const middle = async (x: Locator) => { const b = (await x.boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
      await page.mouse.move(...(await middle(reach)));
      await page.mouse.down();
      await page.mouse.move(...(await middle(pegs.nth(to[1] * COLS + to[0]))), { steps: 4 });
      await page.mouse.up();
      at[i] = to;
    };
    while (at.some((p, i) => !same(p, want[i]))) {
      const free = at.findIndex((p, i) => !same(p, want[i]) && !at.some((q) => same(q, want[i])));
      if (free >= 0) await pull(free, want[free]);
      else await pull(at.findIndex((p, i) => !same(p, want[i])), Array.from({ length: COLS }, (_, c): Peg => [c, 0]).find((p) => ![...at, ...want].some((q) => same(p, q)))!);
    }
  } else if (widget.type === "shape-moves") {
    for (const m of (answer as MoveWork).moves.slice(widget.start.moves.length)) await root.getByRole("button", { name: MOVE_NAMES[m] }).click();
  } else if (widget.type === "balance-scale") {
    const want = answer as BalanceWork;
    const over = () => page.locator(".together[data-done]").isVisible(); // done as soon as the scale is right
    if (widget.solve) return solve(root, widget, over);
    const name = (id: string) => ((t) => (t.picture ? t.picture.replaceAll("-", " ") : t.cube ? "cube" : t.letter ? `box ${t.letter}` : String(t.weighs)))(widget.things.find((t) => t.id === id)!);
    const by = (side: Side, id: string) => (want[side][id] ?? 0) - (widget.start[side][id] ?? 0);
    const each = widget.shelf!.flatMap((id) => PANS.map((side) => [side, id] as const));
    for (const [side, id] of each) for (let i = by(side, id); i < 0 && !(await over()); i++) await press(`take ${name(id)} off the ${side} side`);
    for (const [side, id] of each)
      for (let i = by(side, id); i > 0 && !(await over()); i--) {
        const thing = root.locator(".bs-shelf").getByRole("button", { name: name(id), exact: true });
        if ((await thing.getAttribute("aria-pressed")) !== "true") await thing.click();
        if (!widget.fixed) await press(`put it on the ${side} side`);
      }
  } else if (widget.type === "lucky-dip") {
    const want = answer as ChanceWork;
    const over = () => page.locator(".together[data-done]").isVisible(); // done as soon as the bag is right
    const by = (c: Colour) => (want.in[c] ?? 0) - (widget.start.in[c] ?? 0);
    for (const c of widget.colours) for (let i = by(c); i < 0 && !(await over()); i++) await press(`take out a ${c}`); // first, or a full bag has no room
    for (const c of widget.colours) for (let i = by(c); i > 0 && !(await over()); i--) await press(`put in a ${c}`);
    // What comes up is left to chance: try it until it was tried as often, and every colour in the answer has come up.
    const came = async (c: string) => Number((await root.locator(`.ld-got[aria-label^="${c} "]`).getAttribute("aria-label"))!.replace(/\D/g, ""));
    for (let n = 0; sum(want.got) && n < 200 && !(await over()); n++) {
      const got = await Promise.all(widget.colours.map(came));
      if (got.reduce((a, b) => a + b, 0) >= sum(want.got) && widget.colours.every((c, i) => got[i] || !want.got![c])) break;
      await root.locator(".ld-try").last().click();
    }
  } else if (widget.type === "sentence-train") {
    const want = (answer as TrainWork).trucks;
    const [track, yard] = [root.locator(".tr-track"), root.locator(".tr-yard")];
    for (let n = 0; n < 60; n++) {
      if (await page.locator(".together[data-done]").isVisible()) break; // done as soon as the sentence is right
      const now = await track.locator("[data-truck]").evaluateAll((els) => els.map((el) => el.getAttribute("data-truck")!));
      const truck = (id: string) => track.locator(`[data-truck="${id}"]`);
      const pick = async (id: string) => (await truck(id).getAttribute("aria-pressed")) === "true" || (await truck(id).click());
      const spare = now.find((id) => !want.includes(id));
      const i = want.findIndex((id, k) => now[k] !== id);
      if (spare) {
        await pick(spare);
        await press("Take off");
      } else if (i < 0) break;
      else if (now.includes(want[i])) {
        await pick(want[i]);
        await press("move it left");
      } else await yard.locator(`[data-truck="${want[i]}"]`).click();
    }
  } else if (widget.type === "pretend-screen") {
    const { did, marks = [] } = answer as PretendWork;
    const mark = async () => {
      for (const id of marks) {
        const row = root.locator(`[data-row="${id}"]`);
        if ((await row.count()) && (await row.getAttribute("aria-pressed")) === "false") await row.click();
      }
    };
    await mark();
    for (const id of did) {
      if (await page.locator(".together[data-done]").isVisible()) break; // done as soon as the goals are met
      await root.locator(`[data-act="${id}"]`).click();
      await mark(); // a row can come up later
    }
  } else if (widget.type === "network-build") {
    const want = answer as NetWork;
    const now = widget.start.links;
    for (const link of [...now.filter((x) => !want.links.includes(x)), ...want.links.filter((x) => !now.includes(x))]) {
      if (await page.locator(".together[data-done]").isVisible()) return; // done as soon as the goals are met
      for (const id of link.split("-")) await root.locator(`[data-part="${id}"]`).click();
    }
    for (const id of want.sent ?? []) {
      if (await page.locator(".together[data-done]").isVisible()) return;
      const button = root.locator(`[data-send="${id}"]`);
      await button.click();
      await expect(button.or(page.locator(".together[data-done]"))).toBeVisible();
      await expect(root.locator(".nb-moving")).toHaveCount(0, { timeout: 15_000 }); // it takes its time
    }
    for (const n of want.order ?? []) await press(new RegExp(`^packet ${n} `));
  } else if (widget.type === "video-editor") {
    const want = answer as VideoWork;
    const done = () => page.locator(".together[data-done]").isVisible();
    let ids = widget.start.film.map((p) => p.clip);
    const pick = async (id: string) => {
      const piece = root.locator(`[data-film="${id}"]`);
      if ((await piece.getAttribute("aria-pressed")) === "false") await piece.click();
    };
    const drop = async () => {
      const at = root.locator('.ve-film [aria-pressed="true"]');
      if (await at.count()) await at.click(); // let go, to see the clips again
    };
    for (const id of ids.filter((x) => !want.film.some((p) => p.clip === x))) {
      await pick(id);
      await press("Take it out");
      ids = ids.filter((x) => x !== id);
    }
    for (const [i, { clip, cut = [0, 0] }] of want.film.entries()) {
      if (!ids.includes(clip)) {
        await drop();
        await root.locator(`[data-clip="${clip}"]`).click();
        ids.push(clip);
      }
      for (; ids.indexOf(clip) > i; ids.splice(ids.indexOf(clip) - 1, 2, clip, ids[ids.indexOf(clip) - 1])) {
        await pick(clip);
        await press("◀ Earlier");
      }
      const was = widget.start.film.find((p) => p.clip === clip)?.cut ?? [0, 0];
      for (const [end, name] of ["✂ Cut the start", "✂ Cut the end"].entries())
        for (let n = was[end]; n < cut[end] && !(await done()); n++) {
          await pick(clip);
          await press(name);
        }
    }
    if (await done()) return;
    if (want.title !== widget.start.title || want.sound !== widget.start.sound) await drop();
    if (want.title !== widget.start.title) await root.locator(`[data-title="${want.title}"]`).click();
    if (want.sound !== widget.start.sound) await root.locator(`[data-sound="${want.sound}"]`).click();
    if (want.played && !(await done())) {
      await press("▶ Play");
      await expect(root.locator(".ve-screen[data-playing]")).toHaveCount(0, { timeout: 30_000 });
    }
  } else if (widget.type === "material-lab") {
    for (const op of (answer as LabWork).did.slice(widget.start.did.length)) if (!(await page.locator(".together[data-done]").isVisible())) await root.locator(`[data-do="${op}"]`).click();
  } else if (widget.type === "who-survives") {
    for (const did of (answer as LiveWork).did.slice(widget.start.did.length)) {
      await root.locator(did.startsWith("tap:") ? `[data-spot="${did.slice(4)}"]` : `[data-do="${did}"]`).click();
      if (await page.locator(".together[data-done]").isVisible()) return;
    }
  } else if (widget.type === "clue-hunt") {
    const { marks, idea } = answer as HuntWork;
    const { units } = huntPieces(widget.text);
    for (const [unit, pen] of [...Object.entries(marks).filter(([u, p]) => widget.start.marks[u] !== p), ...Object.entries(widget.start.marks).filter(([u]) => !marks[u])]) {
      if (widget.pens.length > 1) await press(pen);
      await root.getByRole("checkbox").nth(units.indexOf(unit)).click();
    }
    if (idea) await press(idea);
  } else if (widget.type === "on-stage") {
    for (const [i, how] of (answer as StageWork).said.entries()) {
      const dials = dialsOf(widget.moments[i]).filter((d) => how[d] && how[d] !== widget.start.said[i][d]);
      if (dials.length && widget.moments.length > 1) await press(new RegExp(`^Line ${i + 1}\\b`));
      for (const d of dials) await root.locator(`[data-dial="${d}"]`).getByRole("button", { name: how[d], exact: true }).click();
    }
  } else if (widget.type === "conversation") {
    for (const [i, said] of (answer as TalkWork).said.entries())
      for (const reply of said.slice(widget.start.said[i].length)) await root.locator(".cv-replies").getByRole("button", { name: reply, exact: true }).click();
    await expect(root.locator("[data-now]")).toHaveCount(0); // the last answer has been heard
  } else if (widget.type === "word-homes") {
    const now = [...widget.start.in];
    for (const [i, home] of (answer as HomesWork).in.entries()) {
      if (now[i] === home) continue;
      const word = (k: number) => (now[k] >= 0 && widget.look !== "boxes" ? root.locator(`.ho-slot[data-home="${now[k]}"]`) : root.locator(".ho-word").filter({ has: page.getByText(widget.words[k].text, { exact: true }) }));
      await word(i).click();
      await (home < 0 ? root.locator(".ho-back") : root.locator(`[data-home="${home}"]`)).click();
      now.splice(0, now.length, ...putHome(widget, { in: now }, i, home).in);
    }
    await expect(root.locator("[data-now]")).toHaveCount(0); // what the last word means has been heard
  } else if (widget.type === "cut-stick") {
    let now: StripsWork = widget.start;
    const want = (answer as StripsWork).on;
    const strip = (i: number) => root.locator(".sk-strip").filter({ has: page.getByText(widget.strips[i].text, { exact: true }) });
    const hold = async (i: number) => {
      if ((await strip(i).getAttribute("aria-pressed")) !== "true") await strip(i).click();
    };
    for (const i of now.on.flat().filter((k) => !want.flat().includes(k))) {
      await hold(i);
      await press("take it off");
      now = stick(now, i, -1);
    }
    if (widget.sheets) {
      for (const [n, sheet] of want.entries())
        for (const i of sheet.filter((k) => !now.on[n].includes(k))) {
          await hold(i);
          await press(`stick on: ${widget.sheets[n].name}`);
          now = stick(now, i, n);
        }
    } else {
      for (const i of want[0].filter((k) => !now.on[0].includes(k))) {
        await strip(i).click();
        now = stick(now, i, 0);
      }
      for (const [place, i] of want[0].entries())
        for (let at = now.on[0].indexOf(i); at > place; at--) {
          await hold(i);
          await press("move it up");
          now = stick(now, i, 0, at - 1);
        }
    }
    await expect(root.locator("[data-now]")).toHaveCount(0); // the page has been read out
  } else if (widget.type === "fold-and-cut") {
    const want = answer as FoldWork;
    const by = { ...widget.start.line };
    for (const _ of widget.start.cuts ?? []) await press("Undo");
    for (const line of (widget.by === "fold" ? want.folds : want.cuts) ?? []) {
      while (by.turn !== line.turn) {
        await press("↻ Turn");
        by.turn = (by.turn + 1) % 4;
      }
      for (; by.at !== line.at; by.at += Math.sign(line.at - by.at)) await press(line.at > by.at ? (by.turn === 2 ? "down" : "right") : by.turn === 2 ? "up" : "left");
      await press(widget.by === "fold" ? "Fold it" : "Cut it");
    }
    for (const i of want.on ?? []) await press(`part ${i + 1}`);
  } else if (widget.type === "pattern-maker") {
    const want = answer as PatternWork;
    for (const _ of widget.start.laid) await press("Undo");
    for (const t of want.laid) await press(t);
    let size = 1;
    for (const n of want.did ?? []) {
      for (; size !== n; size += Math.sign(n - size)) await press(n > size ? "one more" : "one fewer");
      await press("Stamp it!");
    }
  } else if (widget.type === "number-machine") {
    for (const n of (answer as NumberWork).did.slice(widget.start.did.length)) {
      if (!widget.keys) for (const d of String(n)) await press(d);
      await press(widget.keys ? String(n) : "Make it!");
    }
  } else if (widget.type === "try-device") {
    for (const g of (answer as DeviceWork).did.slice(widget.start.did.length)) {
      if (widget.things.length > 1) await root.locator(".td-things").getByRole("button", { name: STUFF[g.give].name, exact: true }).click();
      await root.locator(".td-devices").getByRole("button", { name: DEVICES[g.use].name, exact: true }).click();
    }
  } else if (widget.type === "guess-number") {
    for (const n of (answer as GuessWork).guesses) {
      for (const d of String(n)) await press(d);
      await press("Guess!");
    }
  } else if (widget.type === "pack-it") {
    const want = answer as PackWork;
    const { numbers, by, rows, words } = widget;
    const show = (n: number) => root.locator(".pk-numbers button").nth(numbers.indexOf(n)).click();
    let size = 2;
    for (const p of want.did.slice(widget.start.did.length)) {
      if (numbers.length > 1) await show(p.n);
      if (by) await press(`Pack in ${by}s`);
      else if (rows) await press(`rows of ${p.by}`);
      else {
        for (; size !== p.by; size += Math.sign(p.by - size)) await press(p.by > size ? "one more in a row" : "one fewer in a row");
        await press("Pack it!");
      }
    }
    for (const [i, w] of (want.said ?? []).entries()) {
      if (numbers.length > 1) await show(numbers[i]);
      await root.locator(".pk-words").getByRole("button", { name: words![w], exact: true }).click();
    }
  } else if (widget.type === "true-size") {
    for (const [i, n] of (answer as SizeWork).set.entries())
      if (n >= 0 && n !== widget.start.set[i]) await root.locator(".ts-items > div").nth(i).getByRole("button", { name: saySize(widget.things[i].sizes[n]), exact: true }).click();
  } else if (widget.type === "time-machine") {
    const { trip, step = 1 } = widget;
    let at = widget.start.at;
    for (const stop of (answer as TimeWork).did) {
      const ahead = go(trip, stop, -at);
      const back = ahead > TRIPS[trip] / 2;
      let left = back ? TRIPS[trip] - ahead : ahead;
      const way = back ? "back" : "on";
      for (; step < 60 && trip === "day" && left >= 60; left -= 60) await press(`1 hour ${way}`);
      for (; left > 0; left -= step) await press(trip === "day" ? `${step === 60 ? "1 hour" : `${step} min`} ${way}` : way);
      await press("Stop here!");
      at = stop;
    }
  } else if (widget.type === "hide-and-seek") {
    for (const did of (answer as HideWork).did) await (widget.by === "put" ? root.locator(`[data-spot="${did}"]`) : root.locator(".hs-words").getByRole("button", { name: did, exact: true })).click();
  } else if (widget.type === "side-by-side") {
    const want = answer as CompareWork;
    const { look } = widget;
    const names = namesOf(widget);
    for (const i of [0, 1]) {
      const by = Math.round(((want.at?.[i] ?? 0) - (widget.start.at?.[i] ?? 0)) / (look.kind === "line" ? look.snap : 1));
      const way = look.kind === "lengths" && look.up ? ["up", "down"] : ["right", "left"];
      for (let n = 0; n < Math.abs(by); n++) await press(`${names[i]} ${way[by > 0 ? 0 : 1]}`);
      const bar = want.bars?.[i];
      if (bar) {
        await press(`cut ${names[i]} into ${bar.cut}`);
        await root.locator(".sb-bar").nth(i).getByRole("button", { name: `part ${bar.on}`, exact: true }).click();
      }
    }
    for (let n = 0; n < (want.pairs ?? 0); n++) await root.locator(".sb-row").first().locator("button:enabled").first().click();
    if (want.poured) await root.locator(".sb-pours button").nth(want.poured === "a" ? 0 : 1).click();
    for (const [i, all] of (want.counted ?? []).entries()) for (const n of all) await root.locator(".sb-purse").nth(i).locator(".sb-money button").nth(n).click();
    if (look.kind === "hops") {
      if (want.sign) await root.locator(".sb-signs").getByRole("button", { name: { "+": "plus", "−": "minus", "×": "times", "÷": "divided by" }[want.sign], exact: true }).click();
      for (const [i, sum] of look.sums.entries()) for (const h of hopsOf(sum, want.sign)!) await root.locator(".sb-sum").nth(i).getByRole("button", { name: `hop ${h.label}`, exact: true }).click();
    }
    if (want.col !== undefined && look.kind === "places") await root.locator(".sb-place").nth(columnsOf(look.numbers).indexOf(want.col)).click();
    if (want.pick) await root.locator(".sb-picks button").nth((widget.words ? ["a", "b", "same"] : ["a", "same", "b"]).indexOf(want.pick)).click();
  } else if (widget.type === "spell-shop") {
    for (const [i, want] of (answer as SpellWork).wrote.entries()) {
      const had = widget.start.wrote[i];
      let same = 0;
      while (same < had.length && had[same] === want[same]) same++;
      const slip = root.locator(`.sp-slip[data-order="${i}"]`);
      const many = widget.orders.length > 1;
      if (many && widget.quiet) await slip.click();
      else if (many) await expect(slip).toHaveAttribute("aria-pressed", "true"); // the one before it has come back
      if (widget.cover) await press("🙈 Cover it");
      for (let n = had.length; n > same; n--) await press("rub out");
      for (const key of want.slice(same)) await root.locator(".sp-keys").getByRole("button", { name: key, exact: true }).click();
      if (widget.quiet) continue;
      await press("Send it 🚚");
      await expect(many ? slip.and(root.locator("[data-done]")) : root.locator(".sp-note[data-right]")).toBeVisible();
    }
    await expect(root.locator("[data-now]")).toHaveCount(0); // what came back has been heard
  } else if (widget.type === "word-machine") {
    const { tiles, made } = answer as MachineWork;
    const ways = widget.columns.reduce<string[][]>((all, column) => all.flatMap((w) => column.map((t) => [...w, t])), [[]]);
    const column = (i: number) => root.locator(`[data-column="${i}"] button`);
    for (const way of [...made.map((w) => ways.find((x) => inWindow(widget, { tiles: x }).word === w)!), tiles])
      for (const [i, t] of way.entries()) {
        if (await page.locator(".together[data-done]").isVisible()) return;
        const at = widget.columns[i].indexOf(t);
        if (widget.columns[i].length > 1 && (await column(i).nth(at).getAttribute("aria-pressed")) !== "true") await column(i).nth(at).click();
      }
  } else if (widget.type === "word-cut") {
    const [now, want] = [cutsOf(widget.start), cutsOf(answer as CutWork)];
    // Touched on the screen, as a finger would: the word itself finds the nearest gap.
    for (const at of [...want.filter((c) => !now.includes(c)), ...now.filter((c) => !want.includes(c))]) await root.locator(`[data-gap="${at}"]`).click({ force: true });
  } else if (widget.type === "word-squash") {
    const [now, want] = [widget.start.out, (answer as SquashWork).out];
    for (const at of want.filter((i) => !now.includes(i))) await root.locator(`[data-at="${at}"]`).click();
    for (let n = 0; n < 9 && now.some((i) => !want.includes(i)) && (await root.locator("[data-mark]").count()); n++) await root.locator("[data-mark]").first().click();
  } else if (widget.type === "living-lab") {
    for (const did of (answer as StepWork).did.slice(widget.start.did.length)) {
      await root.locator(`[data-do="${did}"]`).click();
      if (await page.locator(".together[data-done]").isVisible()) return;
    }
  } else if (widget.type === "space-lab") {
    for (const did of (answer as SpaceWork).did.slice(widget.start.did.length)) {
      const to = Number(did.split(":")[1]);
      if (!did.startsWith("to:")) await root.locator(`.space-tools [data-do="${did}"]`).click();
      else if (widget.lab !== "stars") await root.getByRole("slider").fill(String(to));
      else for (let n = (await root.locator(".space-spot[data-made]").count()) + 1; n <= to; n++) await root.locator(`[data-do="to:${n}"]`).click();
      if (await page.locator(".together[data-done]").isVisible()) return;
    }
  } else if (widget.type === "food-web") {
    for (const did of (answer as FeedWork).did.slice(widget.start.did.length)) {
      const [at, id] = did.split(":");
      const what = did === "sun" || did === "year" ? `[data-do="${did}"]` : did === "dry" || did === "rain" ? '[data-do="weather"]' : at === "flip" ? `[data-flip="${id}"]` : id === "" ? `[data-place="${at}"]` : `[data-life="${id ?? did.slice(1)}"]`;
      await root.locator(what).click();
      if (await page.locator(".together[data-done]").isVisible()) return;
    }
  } else if (widget.type === "sorting-game") {
    const press = (what: string) => root.locator(what).click();
    for (const did of (answer as SortWork).did.slice(widget.start.did.length)) {
      const [, id, to] = did.match(/^([^?>:=]*)[?>:=]?(.*)$/)!;
      if (did.startsWith("=")) await press(`[data-ask="${to}"]`);
      else if (widget.game === "tree") {
        await press(`[data-group="${id}"]`);
        await press(`[data-ask="${to}"]`);
      } else {
        const [it, inHand] = [root.locator(`[data-thing="${id}"]`), root.locator('.so-shelf [aria-pressed="true"]')];
        if (widget.game === "rule") await it.click();
        else if ((await it.getAttribute("aria-pressed")) !== "true") {
          if (!(await root.locator(`.so-shelf [data-thing="${id}"]`).count()) && (await inHand.count())) await inHand.click(); // put it down first
          await it.click();
        }
        if (did.includes("?")) await press(`[data-look="${to}"]`);
        else if (to) await root.locator(`[data-to="${to}"]`).click(did.includes(">") ? { position: { x: 30, y: 8 } } : {}); // clear of what is in the box already
      }
      if (await page.locator(".together[data-done]").isVisible()) return;
    }
  } else if (widget.type === "test-bench") {
    const want = answer as TestWork;
    let { set } = widget.start;
    const done = () => page.locator(".together[data-done]").isVisible();
    const turn = async (to: TestWork["set"]) => {
      for (const [dial, x] of Object.entries(to)) if (set[dial] !== x && !(await done())) await root.locator(`[data-dial="${dial}"][data-to="${x}"]`).click();
      set = to;
    };
    for (const t of want.tests.slice(widget.start.tests.length)) {
      await turn(t);
      if (await done()) return;
      const go = root.getByRole("button", { name: "▶ Go", exact: true });
      await go.click();
      await expect(go.and(page.locator(":enabled")).or(page.locator(".together[data-done]")).first()).toBeVisible({ timeout: 10_000 });
    }
    await turn(want.set);
  } else if (widget.type === "photo-tricks") {
    const want = answer as TrickWork;
    const { start } = widget;
    const done = () => page.locator(".together[data-done]").isVisible();
    const light = (want.light ?? 0) - (start.light ?? 0);
    for (let n = 0; n < Math.abs(light); n++) await press(light > 0 ? "Brighter" : "Darker");
    for (const [i, side] of ["left", "right"].entries()) for (let n = start.cut?.[i] ?? 0; n < (want.cut?.[i] ?? 0) && !(await done()); n++) await press(`cut a strip off the ${side}`);
    for (const id of want.gone ?? []) if (!start.gone?.includes(id)) await root.locator(`[data-paint="${id}"]`).click();
    for (const id of want.added ?? []) if (!start.added?.includes(id)) await root.locator(`[data-paste="${id}"]`).click();
    if (!!want.label !== !!start.label) await press("Say it's edited");
  } else if (widget.type === "search-engine") {
    const want = answer as FindWork;
    const done = () => page.locator(".together[data-done]").isVisible();
    for (const id of (want.been ?? []).slice(widget.start.been?.length ?? 0)) if (!(await done())) await root.locator(`[data-page="${id}"]`).click();
    for (const w of widget.words) if (want.words.includes(w) !== widget.start.words.includes(w) && !(await done())) await root.locator(".fe-words").getByRole("button", { name: w, exact: true }).click();
    for (const c of widget.counting ?? []) if (!!want.counts?.includes(c) !== !!widget.start.counts?.includes(c) && !(await done())) await root.locator(`[data-count="${c}"]`).click();
  } else if (widget.type === "word-swap") {
    for (const [i, word] of (answer as SwapWork).picked.entries()) {
      if (word === widget.start.picked[i]) continue;
      await root.locator(".sw-page button").nth(i).click();
      await root.locator(".sw-choices").getByRole("button", { name: word.trim() || "✂ Take it out", exact: true }).click();
    }
  } else if (widget.type === "punctuate") {
    const want = wordsOf((answer as SentenceWork).text);
    let work = widget.start;
    const plain = (core: string) => core.replace(/[-']/g, "").toLowerCase();
    const pick = async (i: number) => {
      const word = root.locator(".pu-page button").nth(i);
      if ((await word.getAttribute("aria-pressed")) !== "true") await word.click();
    };
    const pen = async (i: number, p: Exclude<Pen, "gap" | "'">) => {
      await pick(i);
      await press(PEN_NAMES[p]);
      work = mark(work, i, p);
    };
    const inside = async (i: number, at: number, what: " " | "'") => {
      await pick(i);
      await press(what === " " ? PEN_NAMES.gap : PEN_NAMES["'"]);
      await root.getByRole("button", { name: at === wordsOf(work.text)[i].core.length ? /at the end$/ : new RegExp(`place ${at}$`) }).click();
      work = putInside(work, i, at, what);
    };
    for (const [i, w] of want.entries()) {
      // The same letters first: gaps and hyphens.
      for (let now = wordsOf(work.text)[i].core; plain(now) !== plain(w.core); now = wordsOf(work.text)[i].core) {
        if (plain(now).length < plain(w.core).length) await pen(i, w.core[now.length] === "-" ? "-" : "close");
        else if (now.includes("-")) await pen(i, "unhyphen");
        else await inside(i, w.core.length, " ");
      }
      const now = () => wordsOf(work.text)[i];
      if (now().core[0] !== w.core[0]) await pen(i, "capital");
      if (now().core.indexOf("'") !== w.core.indexOf("'")) {
        if (now().core.includes("'")) {
          await pick(i);
          await press(PEN_NAMES["'"]);
          work = takeApostrophe(work, i);
        }
        if (w.core.includes("'")) await inside(i, w.core.indexOf("'"), "'");
      }
      if (now().stop !== w.stop) await pen(i, (w.stop || now().stop) as Pen as ".");
      for (const m of ["“", "("] as const) if (now().open.includes(m) !== w.open.includes(m)) await pen(i, m);
      for (const m of ["”", ")"] as const) if (now().close.includes(m) !== w.close.includes(m)) await pen(i, m);
      if (now().dash !== w.dash) await pen(i, "–");
    }
    expect(work, "the driver mended the sentence").toEqual(answer);
  } else {
    const want = answer as FilmWork;
    const { frames } = widget.start;
    let { at } = widget.start;
    const same = (i: number) => frames[i]?.at === want.frames[i]?.at && !!frames[i]?.hand === !!want.frames[i]?.hand;
    let shot = frames.length;
    if (frames.length) {
      const bad = frames.findIndex((_, i) => !same(i));
      await press(new RegExp(`^photo ${bad + 1}\\b`));
      await press(`Take out photo ${bad + 1}`);
      if (bad === frames.length - 1) at = frames[bad - 1].at;
      shot--;
    }
    for (const f of want.frames.slice(shot)) {
      for (; f.at - at >= BIG; at += BIG) await press("Big jump");
      for (; at < f.at; at += TINY) await press("Tiny move");
      await press("📷 Take a photo");
    }
    if (want.played) {
      await press("▶ Play");
      await expect(root.locator("[data-playing]")).toHaveCount(0, { timeout: 10_000 });
    }
  }
}

type Pt = { x: number; y: number };
const MOVE_NAMES: Record<Move, RegExp> = {
  left: /^(slide|translate) left$/,
  right: /^(slide|translate) right$/,
  up: /^(slide|translate) up$/,
  down: /^(slide|translate) down$/,
  clockwise: /^(turn|rotate) clockwise$/,
  anticlockwise: /^(turn|rotate) anticlockwise$/,
  across: /^(flip|reflect) left to right$/,
  over: /^(flip|reflect) top to bottom$/,
};

/** Put points on a grid with the arrow keys and Enter. */
async function placePoints(page: Page, widget: Extract<WidgetSpec, { type: "shape-draw" | "plot-point" | "graph-draw" }>, points: Pt[]): Promise<void> {
  const { grid, snap = 1 } = widget;
  const snapY = (widget.type === "graph-draw" && widget.snapY) || snap;
  const near0 = ([lo, hi]: [number, number]) => Math.min(Math.max(0, lo), hi);
  const at = { x: near0(grid.x), y: near0(grid.y) };
  await page.locator(".w-grid-input").focus();
  await page.keyboard.press("Enter"); // the first press only shows the cursor
  for (const p of points) {
    for (; at.x < p.x; at.x += snap) await page.keyboard.press("ArrowRight");
    for (; at.x > p.x; at.x -= snap) await page.keyboard.press("ArrowLeft");
    for (; at.y < p.y; at.y += snapY) await page.keyboard.press("ArrowUp");
    for (; at.y > p.y; at.y -= snapY) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
  }
}

/** A wrong answer of the right shape. */
export function wrongAnswer(a: Answer, widget: WidgetSpec): Answer {
  if (widget.type === "equation-entry") return "1 = 2";
  if (widget.type === "single-choice" || widget.type === "audio-choice") return widget.options!.find((o) => o.value !== a)!.value;
  if (widget.type === "word-build" || widget.type === "sentence-build") return [...(a as string[])].reverse();
  if (["fold-and-cut", "hide-and-seek", "pattern-maker", "time-machine", "true-size", "number-machine", "pack-it", "try-device", "guess-number", "text-editor", "circuit-build", "spreadsheet", "file-desk", "typing", "photo-editor", "stop-motion", "sound-editor", "shape-drawing", "website", "punctuate", "word-swap", "pegboard", "lucky-dip", "shape-moves", "balance-scale", "sentence-train", "pretend-screen", "network-build", "search-engine", "video-editor", "photo-tricks", "material-lab", "test-bench", "sorting-game", "food-web", "who-survives", "living-lab", "word-machine", "word-cut", "word-squash", "clue-hunt", "on-stage", "conversation", "word-homes", "cut-stick", "spell-shop", "side-by-side", "space-lab"].includes(widget.type)) return (widget as Extract<WidgetSpec, { type: "text-editor" }>).start; // handed in as it was
  if (widget.type === "database") return (widget.start ??= {});
  if (widget.type === "magnet-lab") return widget.start ?? { tried: [] };
  if (widget.type === "light-lab") return (widget.start ??= startOf(widget)); // handed in as it was
  if (widget.type === "multi-choice") return [widget.options.find((o) => !(a as string[]).includes(o.value))?.value ?? (a as string[])[0]];
  if (widget.type === "highlight-text") return Array.isArray(a) ? [String(a) === "0" ? "1" : "0"] : a === "0" ? "1" : "0";
  if (widget.type === "true-false") return a === "true" ? "false" : "true";
  if (widget.type === "drag-sort") return (a as [string, string][]).map(([item, bucket]) => [item, widget.buckets.find((b) => b.value !== bucket)!.value]);
  if (widget.type === "moon-orbit") return PHASES.find((p) => p !== a)!;
  if (widget.type === "drag-order") return [...(a as string[])].reverse();
  if (widget.type === "label-diagram" && (a as [string, string][]).length === 1) return (a as [string, string][]).map(([spot, l]) => [spot, widget.labels.find((x) => x.value !== l)!.value]);
  if (widget.type === "match-pairs" || widget.type === "label-diagram") return (a as [string, string][]).map(([l], i, all) => [l, all[(i + 1) % all.length][1]]);
  if (widget.type === "solid-count" || widget.type === "cube-fill") return (a as number) - 1;
  if (widget.type === "shape-pick") return Array.isArray(a) ? [widget.shapes.find((x) => !(a as string[]).includes(x.value))!.value] : widget.shapes.find((x) => x.value !== a)!.value;
  if (widget.type === "net-build") return "overlap"; // checked as it is
  if (widget.type === "shape-draw") {
    const [first, ...rest] = a as Pt[];
    if (rest.length > 2) return rest; // a corner short
    const { x } = widget.grid;
    return [{ ...first, x: first.x + 1 > x[1] || rest.some((p) => p.x === first.x + 1 && p.y === first.y) ? first.x - 1 : first.x + 1 }, ...rest]; // one corner in the wrong place
  }
  if (widget.type === "net-fold") return widget.opposite ? ["A", "B", "C"].find((x) => x !== a && x !== widget.opposite)! : (widget.start ?? "flat");
  if (widget.type === "number-line-place") return Math.abs(Number(a) - Number(widget.min)) < 1e-9 ? Number(widget.max) : Number(widget.min);
  if (widget.type === "code-read" && widget.tap === "block") return codeRows(widget.code).find((r) => r.block && r.path !== a)!.path;
  if (widget.type === "code-read" && widget.options) return widget.options.find((o) => o.value !== a)!.value;
  if (widget.type === "code-build") return [widget.palette.find((p) => JSON.stringify(p) !== JSON.stringify((a as CodeBlock[])[0]))!];
  if (widget.type === "algebra-entry") return `${a as string} + 1`;
  if (widget.type === "place-objects") return Array.isArray(a) ? [(a as number[])[0] ? 0 : 1, ...(a as number[]).slice(1)] : a ? (a as number) - 1 : 1;
  if (typeof a === "number") return a + 1;
  if (widget.type === "clock-set" && typeof a === "object" && "h" in a) return { ...a, h: (a.h % 12) + 1 };
  if (typeof a === "object" && "d" in a) return { ...a, n: a.n + 1 };
  if (typeof a === "object" && "tens" in a) return { ...a, ones: a.ones + 1 };
  if (Array.isArray(a) && a.every((x) => typeof x === "number")) return a.map((x) => x + 1);
  if (typeof a === "object" && "x" in a) return { ...a, x: a.x === 0 ? 1 : a.x - 1 };
  if (typeof a === "string") return a === "9" ? "8" : a === "x" ? "y" : /^\d+$/.test(a) ? "9" : "x"; // typed in
  if (Array.isArray(a)) return (a as string[]).map((x) => wrongAnswer(x, widget) as string);
  throw new Error(`e2e/pip.ts can't make a wrong answer from ${JSON.stringify(a)} yet`);
}

/** Tap Next on the well done, unless it has already moved on by itself. In one go, so that it can't leave in between. */
const skipCheer = (page: Page) => page.evaluate(() => document.querySelector<HTMLElement>(".cheer .btn-go")?.click());

/** Do something, then wait for the session to move on to its next step (or end). */
async function andMoveOn(page: Page, act: () => Promise<void>) {
  await page.evaluate(() => {
    const w = window as PipWindow;
    w.__seen = w.__step;
  });
  await act();
  await page.waitForFunction(() => (window as PipWindow).__step !== (window as PipWindow).__seen);
}

/** Watch the lesson to the end, in real time, getting each "your turn" right. */
async function watchEpisode(page: Page) {
  const beats = await page.evaluate(() => {
    const s = (window as PipWindow).__step;
    return s?.kind === "episode" ? s.episode.beats.length : 0;
  });
  const turns = await page.evaluate(() => {
    const s = (window as PipWindow).__step;
    return s?.kind === "episode" ? s.episode.beats.filter((b) => b.yourTurn).length : 0;
  });
  expect(beats).toBeGreaterThan(0);
  for (let t = 0; t < turns; t++) {
    await expect(page.getByText("Your turn!").or(page.locator(".together:not([data-done])"))).toBeVisible({ timeout: 60_000 });
    const { widget, answer } = (await page.evaluate(() => (window as PipWindow).__beat!.yourTurn))!;
    const together = await page.locator(".together").isVisible();
    if (together && widget.type === "text-editor") await meetGoals(page, widget); // Pip sees when it's right, without Check
    if (together && widget.type === "circuit-build") await buildCircuit(page, widget, answer as Circuit);
    if (together && widget.type === "magnet-lab") await workMagnet(page, widget, answer as MagnetWork);
    if (together && widget.type === "light-lab") await playWithLight(page, widget, answer as LightWork);
    if (together && widget.type === "spreadsheet") await fillSheet(page, widget, answer as SheetWork);
    if (together && widget.type === "database") await askDatabase(page, widget, answer as DataWork);
    if (together && widget.type === "file-desk") await workFiles(page, widget, answer as DeskWork);
    if (together && widget.type in MAKERS) await make(page, widget as MakerSpec, answer as Made);
    if (!(await page.locator(".together[data-done]").isVisible())) await enterAnswer(page, widget, answer);
    await expect(page.locator(".episode .bubble")).toBeVisible();
    await page.getByRole("button", { name: "Next ▶", exact: true }).click();
  }
}

type ItemStep = Extract<Step, { kind: "item" }>;

export interface Child {
  /** Whether to get this question right (default: always). */
  knows?: (step: ItemStep) => boolean;
  /** Called with each step once it is on screen, before the child responds. */
  sees?: (step: Step) => Promise<void> | void;
}

/** Play the session from the current step until `until` matches (that step is left on screen) or the session ends. */
export async function play(page: Page, child: Child = {}, until?: (s: Step) => boolean): Promise<Step | undefined> {
  for (;;) {
    const shown = await page.evaluateHandle(() => (window as PipWindow).__step);
    const step = await shown.jsonValue();
    if (!step) return undefined;
    if (step.kind === "feedback" && step.correct) {
      await child.sees?.(step);
      if (until?.(step)) return step;
      await skipCheer(page);
      await page.waitForFunction((s) => (window as PipWindow).__step !== s, shown);
      continue;
    }
    if (step.kind !== "episode") await expect(page.locator(".session .bubble")).toContainText(step.kind === "item" ? step.item.say : step.line);
    await child.sees?.(step);
    if (until?.(step)) return step;
    await andMoveOn(page, async () => {
      switch (step.kind) {
        case "item": {
          const right = child.knows?.(step) ?? true;
          return enterAnswer(page, step.item.widget, right ? step.item.answer : wrongAnswer(step.item.answer, step.item.widget));
        }
        case "episode":
          return watchEpisode(page);
        case "reflect":
          return page.getByRole("button", { name: "Easy!" }).click();
        default:
          return page.locator(".session .btn-go").click();
      }
    });
  }
}
