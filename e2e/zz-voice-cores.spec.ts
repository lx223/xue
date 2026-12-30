// TEMPORARY, not for merging: times the real voice in each browser, with the files from the live site.
import { createServer } from "node:http";
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { extname, join } from "node:path";
import { expect, test } from "@playwright/test";

const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2" };
test.use({ serviceWorkers: "allow" });

test("the voice on one core and on several", async ({ page, browserName }, info) => {
  test.setTimeout(280_000);
  const files = new Map<string, Buffer>();
  for (const f of ["model.q8.gguf", "config.json", "tokenizer.json", "pippa.safetensors"])
    files.set(`v/${f}`, Buffer.from(await (await fetch(`https://lanxiao.dev/xue/voice/phonon-31m-v1/${f}`)).arrayBuffer()));
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url!, "http://site").pathname).slice(1) || "index.html";
    Promise.resolve(files.get(path) ?? readFile(join("dist-e2e", path))).then(
      (b) => res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(b),
      () => res.writeHead(404).end(),
    );
  });
  await new Promise<void>((r) => server.listen(0, "localhost", r));
  const url = `http://localhost:${(server.address() as AddressInfo).port}/`;
  const say = (...x: unknown[]) => console.log(`CORES ${info.project.name} ${process.platform} ${page.context().browser()?.version()}`, ...x.map((v) => JSON.stringify(v)));
  page.on("console", (m) => /error|warn/.test(m.type()) && !/WebGL|GL Driver/.test(m.text()) && say(m.type(), m.text().slice(0, 300)));
  page.on("pageerror", (e) => say("pageerror", e.message));
  await page.addInitScript(() => localStorage.setItem("tutor.profile.v1", JSON.stringify({ name: "Sam", theme: "dinosaurs", year: "R", dailyMinutes: 0, voice: "device" })));
  const chunk = (re: RegExp) => `assets/${readdirSync("dist-e2e/assets").find((f) => re.test(f))}`;
  const time = (threads: number | "auto") =>
    page.evaluate(
      async ([src, threads]) => {
        const { PhononTTS } = (await import(new URL(src as string, location.href).href)) as typeof import("phonon-tts");
        const at = (f: string) => new URL(`v/${f}`, location.href).href;
        const t0 = performance.now();
        const loading = PhononTTS.load({ lang: "en", model: { weights: { q8: at("model.q8.gguf") }, tokenizer: at("tokenizer.json"), config: at("config.json") }, cache: false, threads: threads as "auto" }).then(
          (t) => t,
          (e: unknown) => String(e),
        );
        const tts = await Promise.race([loading, new Promise<string>((r) => setTimeout(() => r("HUNG for 20 s"), 20_000))]);
        if (typeof tts === "string") return { asked: threads, failed: tts };
        const load = Math.round(performance.now() - t0);
        await tts.addVoice("pippa", at("pippa.safetensors"));
        const speed: number[] = [];
        for (let i = 0; i < 3; i++) {
          const s = performance.now();
          const pcm = await tts.synth("Well done! You found every number bond to ten.", { voice: "pippa" });
          speed.push(+(pcm.length / tts.sampleRate / ((performance.now() - s) / 1000)).toFixed(2));
        }
        const { threads: got, threadsReason: why } = tts as unknown as { threads: number; threadsReason: string };
        tts.dispose();
        return { asked: threads, got, why, load, speed };
      },
      [chunk(/^phonon-tts-/), threads] as const,
    );
  await page.goto(url);
  await expect(page.getByText("Hi Sam!")).toBeVisible({ timeout: 30_000 });
  say("first visit", await page.evaluate(() => ({ isolated: crossOriginIsolated, cores: navigator.hardwareConcurrency })));
  say(await time("auto"));
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60_000 });
  await page.reload();
  await expect(page.getByText("Hi Sam!")).toBeVisible({ timeout: 30_000 });
  say("second visit", await page.evaluate(() => ({ isolated: crossOriginIsolated })));
  for (const n of ["auto", "auto", 2, 2, "auto", 2, 1] as const) say(await time(n));
  void browserName;
  server.closeAllConnections();
  server.close();
});
