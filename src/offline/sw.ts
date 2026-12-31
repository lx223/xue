// The service worker: keeps a copy of Pip on the device, so that it opens without the internet. Built by plugin.ts, which
// puts RELEASE in front of it: the page and the files of the release this worker belongs to.
// - Online, the page always comes from the network, so a new release shows straight away.
// - Offline, or when the network is too slow, the worker gives the page of its own release, whose files it already has.
//   A new release's worker waits until it has every file. Then it takes over when no page is using the old one, or when
//   the page says so (index.ts). So what opens offline is always complete.
// - From the second time Pip opens, the page may use several of the processor's cores: see sharing() below.
// Everything else goes to the network untouched.

interface Release {
  /** Different for every release, and written in its page too. */
  id: string;
  /** index.html */
  page: string;
  /** What every child needs, apart from lessons and pictures. */
  app: string[];
  /** One file with every picture in it, by address: 650 separate downloads would be slow. */
  pictures: string;
  /** Curriculum and lesson files by subject and year, such as "MA.Y2". */
  lessons: Record<string, string[]>;
  /** Every file of this release. Any other that was kept belongs to an old one. */
  files: string[];
}
declare const RELEASE: Release;

type Message =
  /** Keep the lessons this child needs, such as ["MA.Y1", "MA.Y2"]. */
  { type: "keep-lessons"; lessons: string[] } | { type: "which-release" } | { type: "take-over" };

const worker = self as unknown as ServiceWorkerGlobalScope;
const CACHE = "pip-offline";
const CHOICE = "chosen-lessons"; // which lessons this child needs, remembered for the next release
const SLOW_MS = 3000;

const home = new URL("./", worker.location.href).href;
const open = () => caches.open(CACHE);
const kept = async (url: string) => (await open()).match(url, { ignoreVary: true });

worker.addEventListener("install", (e) => e.waitUntil(chosenLessons().then((lessons) => keep([...RELEASE.app, RELEASE.pictures, ...lessons]))));

worker.addEventListener("activate", (e) => e.waitUntil(forgetOldFiles().then(() => worker.clients.claim())));

// What the page (index.ts) can ask for.
worker.addEventListener("message", (e) => {
  const message = e.data as Message;
  switch (message.type) {
    case "keep-lessons":
      return e.waitUntil(
        open()
          .then((cache) => cache.put(CHOICE, Response.json(message.lessons)))
          .then(chosenLessons)
          .then(keep)
          .then(forgetOldFiles),
      );
    case "which-release":
      return e.ports[0].postMessage(RELEASE.id);
    case "take-over":
      return e.waitUntil(worker.skipWaiting());
  }
});

worker.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith(home) || request.headers.has("range")) return; // part of a file can't be kept
  const path = request.url.slice(home.length).replace(/[?#].*/, "");
  if (request.mode === "navigate") {
    if (path === "" || path === "index.html") e.respondWith(page(request));
  } else if (path.startsWith("assets/")) e.respondWith(asset(request, (saving) => e.waitUntil(saving)));
  else if (path.endsWith(".svg")) e.respondWith(picture(request, path));
});

async function page(request: Request): Promise<Response> {
  const saved = () => sharing(new Response(RELEASE.page, { headers: { "content-type": "text/html; charset=utf-8" } }));
  const latest = fetch(request, { cache: "no-cache" }).then((r) => (r.ok ? sharing(r) : r.type === "opaqueredirect" ? r : saved()), saved);
  return Promise.race([latest, new Promise<Response>((done) => setTimeout(() => done(saved()), SLOW_MS))]);
}

/**
 * The same response, with the headers that let a page share memory between processor cores. Pip's voice is then made on
 * several cores, not one. GitHub Pages can't send these headers, so a page that didn't come through this worker, such as
 * the first one ever, uses one core. In return, the browser blocks anything from another site that doesn't allow it
 * (https://web.dev/articles/coop-coep). The scripts need the headers too, or the page can't start a worker.
 */
function sharing(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("cross-origin-opener-policy", "same-origin");
  headers.set("cross-origin-embedder-policy", "require-corp"); // Safari doesn't know "credentialless"
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function asset(request: Request, during: (saving: Promise<void>) => void): Promise<Response> {
  const response = await file(request, during);
  return response.ok && /\.js$/.test(new URL(request.url).pathname) ? sharing(response) : response;
}

/** Names in assets/ change with their contents, so a kept file is never out of date. */
async function file(request: Request, during: (saving: Promise<void>) => void): Promise<Response> {
  const have = await kept(request.url);
  if (have) return have;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    during(open().then((cache) => cache.put(request.url, copy)));
  }
  return response;
}

let pictures: Promise<Record<string, string>> | undefined;
async function picture(request: Request, path: string): Promise<Response> {
  pictures ??= kept(new URL(RELEASE.pictures, home).href).then((r) => (r ? (r.json() as Promise<Record<string, string>>) : {}));
  const svg = (await pictures)[path];
  return svg ? new Response(svg, { headers: { "content-type": "image/svg+xml" } }) : fetch(request);
}

async function chosenLessons(): Promise<string[]> {
  const choice = await kept(new URL(CHOICE, home).href);
  const lessons = choice ? ((await choice.json()) as string[]) : [];
  return lessons.flatMap((l) => RELEASE.lessons[l] ?? []);
}

/** Download the files that aren't here yet, a few at a time. Fails if any can't be had. */
async function keep(files: string[]): Promise<void> {
  const cache = await open();
  const have = new Set((await cache.keys()).map((r) => r.url));
  const missing = files.map((f) => new URL(f, home).href).filter((url) => !have.has(url));
  const next = async (): Promise<void> => {
    const url = missing.pop();
    if (!url) return;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    await cache.put(url, response);
    return next();
  };
  await Promise.all(Array.from({ length: 6 }, next));
}

/**
 * Not while a second window is open: it may be in the middle of a lesson, on the release these files belong to. Nor while
 * a newer release is on its way: these files may be that one's.
 */
async function forgetOldFiles(): Promise<void> {
  if (worker.registration.installing || worker.registration.waiting) return;
  if ((await worker.clients.matchAll({ type: "window", includeUncontrolled: true })).length > 1) return;
  const cache = await open();
  const current = new Set([CHOICE, ...RELEASE.files].map((f) => new URL(f, home).href));
  await Promise.all((await cache.keys()).filter((r) => !current.has(r.url)).map((r) => cache.delete(r)));
}
