// TEMPORARY: finds out why a screen sometimes never opens in Firefox. Removed before merging.
import { openAs, SAM, test } from "./pip";

for (const variant of ["as-is", "no-webgl", "no-stage"] as const)
  for (let i = 0; i < 50; i++)
    test(`diag ${variant} ${i}`, async ({ page, browserName }) => {
      test.skip(browserName !== "firefox");
      const pending = new Map<string, number>();
      const failed: string[] = [];
      const t0 = Date.now();
      page.on("request", (r) => pending.set(r.url(), Date.now() - t0));
      page.on("requestfinished", (r) => pending.delete(r.url()));
      page.on("requestfailed", (r) => failed.push(r.url()));
      if (variant === "no-stage") await page.route(/stage-.*\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: "export const Stage = { create: () => null };" }));
      await page.addInitScript((off) => {
        const w = window as unknown as { __gl: string[] };
        w.__gl = [];
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
          if (!kind.startsWith("webgl")) return (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
          const from = performance.now();
          w.__gl.push(`start ${Math.round(from)}`);
          const c = off ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
          w.__gl.push(`${c ? "yes" : "null"} after ${Math.round(performance.now() - from)}ms`);
          return c;
        } as typeof get;
      }, variant === "no-webgl");
      await openAs(page, SAM);
      await page.getByRole("button", { name: "Choose what to learn" }).click();
      const clicked = Date.now() - t0;
      const ok = await page.getByRole("button", { name: /^Maths/ }).waitFor({ timeout: 15_000 }).then(() => true, () => false);
      if (ok) return;
      const alive = await Promise.race([
        page.evaluate(async () => {
          const within = <T>(p: Promise<T>, ms = 3000) => Promise.race([p.then(() => "ok", (e: unknown) => `failed ${String(e)}`), new Promise<string>((r) => setTimeout(() => r("STUCK"), ms))]);
          const urls = performance.getEntriesByType("resource").map((r) => r as PerformanceResourceTiming);
          const js = [...new Set(urls.map((r) => r.name).filter((n) => /assets\/.*\.js/.test(n)))];
          return {
            text: document.body.innerText.slice(0, 200),
            ready: document.readyState,
            hidden: document.hidden,
            raf: await within(new Promise((r) => requestAnimationFrame(r))),
            gl: (window as unknown as { __gl: string[] }).__gl,
            imports: await Promise.all(js.map(async (u) => `${u.split("/").pop()} ${await within(import(/* @vite-ignore */ u))}`)),
            entries: urls.map((r) => `${r.name.split("/").pop()} ${r.initiatorType} ${Math.round(r.startTime)}-${Math.round(r.responseEnd)}`),
            links: [...document.querySelectorAll("link[rel=modulepreload]")].map((l) => (l as HTMLLinkElement).href.split("/").pop()),
          };
        }),
        new Promise<string>((r) => setTimeout(() => r("PAGE NOT ANSWERING"), 10_000)),
      ]);
      throw new Error(`DIAG ${JSON.stringify({ variant, i, clicked, pending: [...pending], failed, alive }, null, 1)}`);
    });
