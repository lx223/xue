// The app without the internet, and changing to a new release. Each test has a web server of its own, so that it can be
// switched off, or given a new release, whatever the browser.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { extname, join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, goHome, history, openAs, openGrownUps, play, SAM, startSession, test as base } from "./pip";

const TYPES: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

interface Site {
  url: string;
  /** Put a new release online: the same app under another release name. */
  release(id: string): void;
  goOffline(): void;
}

const test = base.extend<{ site: Site }>({
  serviceWorkers: "allow",
  site: async ({}, runTest) => {
    const read = async (file: string) => readFile(join("dist-e2e", file));
    const built = /name="release" content="(\w+)"/.exec(String(await read("index.html")))![1];
    let current = built;
    const server = createServer((req, res) => {
      const path = decodeURIComponent(new URL(req.url!, "http://site").pathname).slice(1) || "index.html";
      // e2e/pip.ts answers these for PostHog, but Safari doesn't let it once the service worker runs.
      if (path.startsWith("posthog/")) return void res.writeHead(200, { "content-type": "application/json" }).end('{"status":1}');
      read(path).then(
        (body) => {
          const named = path === "index.html" || path === "sw.js" ? String(body).replaceAll(built, current) : body;
          res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(named);
        },
        () => res.writeHead(404).end(),
      );
    });
    await new Promise<void>((ready) => server.listen(0, "localhost", ready));
    const stop = () => {
      server.close();
      server.closeAllConnections();
    };
    await runTest({ url: `http://localhost:${(server.address() as AddressInfo).port}/`, release: (id) => void (current = id), goOffline: stop });
    stop();
  },
  baseURL: async ({ site }, runTest) => runTest(site.url),
});

const release = (page: Page) => page.locator('meta[name="release"]').getAttribute("content");

/** The app and Sam's lessons (Reception to Year 3, three subjects) are on the device. */
async function savedForOffline(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const files = (await (await caches.open("pip-offline")).keys()).map((r) => r.url);
          return navigator.serviceWorker.controller ? files.filter((f) => /packs-/.test(f)).length : 0;
        }),
      { timeout: 60_000 },
    )
    .toBeGreaterThanOrEqual(12);
}

/** Everything has loaded. Firefox reports a file still on its way from the service worker when the page closes or reloads. */
const settled = (page: Page) => page.waitForLoadState("networkidle");

const lookForUpdate = (page: Page) => page.evaluate(async () => void (await (await navigator.serviceWorker.ready).update()));
/** All of the new version is on the device, ready to change to. */
const newVersionWaiting = (page: Page) => page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting);
/** Put Pip out of sight, as when the child goes to another app, or bring him back. */
const putAway = (page: Page, away: boolean) =>
  page.evaluate((hidden) => {
    Object.defineProperty(document, "visibilityState", { value: hidden ? "hidden" : "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }, away);

test("Pip opens and teaches without the internet", async ({ page, site }) => {
  await openAs(page, SAM);
  await savedForOffline(page);
  await settled(page);
  site.goOffline();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  await startSession(page);
  let answered = 0;
  await play(page, { sees: (s) => void (answered += s.kind === "item" ? 1 : 0) }, (s) => s.kind === "item" && answered > 1);
  expect((await history(page)).some((e) => e.type === "item_answered")).toBe(true);

  // Screens and pictures nobody has opened yet are there too.
  await settled(page);
  await page.reload();
  await expect(page.locator(".session")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "stop" }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await goHome(page);
  expect(await page.evaluate(async () => (await (await fetch("icons/hedgehog.svg")).text()).slice(0, 4))).toBe("<svg");
  await openGrownUps(page);
  await settled(page);
});

test("from the second time Pip opens, he may use several of the processor's cores", async ({ page, site }) => {
  const cores = () => page.evaluate(() => crossOriginIsolated);
  await openAs(page, SAM);
  expect(await cores()).toBe(false); // the site doesn't send the headers for it, as GitHub Pages doesn't
  await savedForOffline(page);
  await settled(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  expect(await cores()).toBe(true);

  await settled(page);
  site.goOffline();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  expect(await cores()).toBe(true);
  await settled(page);
});

test("on the home screen, Pip changes to a new version when nobody is using him, and keeps the child's progress", async ({ page, site }) => {
  await page.clock.install();
  await openAs(page, SAM);
  await savedForOffline(page);
  const before = await history(page);

  // It comes out while a lesson is open: nothing happens until the child is back home.
  await startSession(page);
  site.release("newer");
  await lookForUpdate(page);
  await newVersionWaiting(page);
  await page.clock.fastForward(60_000);
  await putAway(page, true);
  await putAway(page, false);
  await expect(page.locator(".session")).toBeVisible();
  expect(await release(page)).not.toBe("newer");
  await page.getByRole("button", { name: "stop" }).click();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await goHome(page);
  await settled(page);

  // Someone is still there.
  await page.clock.fastForward(20_000);
  await page.mouse.move(5, 200);
  await page.clock.fastForward(20_000);
  expect(await release(page)).not.toBe("newer");

  await page.clock.fastForward(15_000);
  await expect.poll(() => release(page).catch(() => null)).toBe("newer");
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  expect((await history(page)).slice(0, before.length)).toEqual(before);
  await savedForOffline(page);

  await settled(page);
  site.goOffline();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  expect(await release(page)).toBe("newer");
  await settled(page);
});

test("Pip changes to a new version when he is put away, but at most once in a while", async ({ page, site }) => {
  await openAs(page, SAM);
  await savedForOffline(page);
  await settled(page);
  site.release("newer");
  await lookForUpdate(page);
  await newVersionWaiting(page);
  await putAway(page, true);
  await expect.poll(() => release(page).catch(() => null)).toBe("newer");
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  await savedForOffline(page);
  await settled(page);

  site.release("newest");
  await lookForUpdate(page);
  await newVersionWaiting(page);
  await putAway(page, true);
  await page.waitForTimeout(1000);
  expect(await release(page)).toBe("newer");
  await putAway(page, false);

  // A grown-up needn't wait.
  await openGrownUps(page);
  await settled(page);
  await page.getByRole("button", { name: "Update" }).click();
  await expect.poll(() => release(page).catch(() => null)).toBe("newest");
  await settled(page);
});

test("a lesson in another window keeps its files when Pip changes version", async ({ page, context, site }) => {
  await openAs(page, SAM);
  await savedForOffline(page);
  await settled(page);
  // The releases in this test have the same files, so give the first one a file that the next doesn't have.
  const old = () => page.evaluate(async () => !!(await (await caches.open("pip-offline")).match("assets/old.js")));
  await page.evaluate(async () => (await caches.open("pip-offline")).put("assets/old.js", new Response("")));
  const lesson = await context.newPage();
  await lesson.goto("./?mute=1");
  await startSession(lesson);
  await settled(lesson);

  site.release("newer");
  await lookForUpdate(page);
  await newVersionWaiting(page);
  await putAway(page, true);
  await expect.poll(() => release(page).catch(() => null)).toBe("newer");
  await expect(page.getByRole("heading", { name: "Hi Sam!" })).toBeVisible();
  await settled(page);
  await expect(lesson.locator(".session")).toBeVisible();
  expect(await release(lesson)).not.toBe("newer");
  expect(await old()).toBe(true);

  await settled(lesson);
  await lesson.close();
  await page.reload();
  await expect.poll(old, { timeout: 60_000 }).toBe(false);
  await settled(page);
});

test("opening Pip again gets the new version without asking", async ({ page, site }) => {
  await openAs(page, SAM);
  await savedForOffline(page);
  await settled(page);
  site.release("newer");
  await page.reload();
  expect(await release(page)).toBe("newer");
  await page.waitForFunction(async () => {
    const { active, waiting } = await navigator.serviceWorker.ready;
    return active?.state === "activated" && !waiting;
  });
  await settled(page);
});
