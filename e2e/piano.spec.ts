import type { Page } from "@playwright/test";
import { stepsFor, LESSONS } from "../src/core/piano/course";
import { keyName, type Midi } from "../src/core/piano/notes";
import { parseScore } from "../src/core/piano/score";
import { songById } from "../src/core/piano/songs";
import { makeRng } from "../src/core/util/rng";
import { expect, expectFits, history, openAs, openGrownUps, SAM, test } from "./pip";

type PianoWindow = Window & { plugInKeyboard?: () => void; strike?: (m: Midi) => void };

async function openPiano(page: Page) {
  await page.getByRole("button", { name: "Choose what to learn" }).click();
  await page.getByRole("button", { name: /^Piano/ }).click();
}

const key = (page: Page, m: Midi) => page.getByRole("group", { name: "piano keys" }).getByRole("button", { name: keyName(m), exact: true });
const next = (page: Page) => page.getByRole("button", { name: "Next" }).click();

/** Lesson 1, playing each note it asks for. `play` presses a key, on the screen or on the child's own piano. */
async function firstLesson(page: Page, play: (m: Midi) => Promise<void>) {
  await page.getByRole("button", { name: "Lesson 1" }).click();
  for (const step of stepsFor(LESSONS[0], makeRng(1))) {
    await expect(page.locator(".bubble")).toContainText(step.line);
    await expectFits(page, step.line);
    if (step.kind === "press" || step.kind === "find") await play(parseScore(step.tune).notes[0].midi);
    if (step.kind === "beats") await page.getByRole("group", { name: "beats" }).getByRole("button", { name: String(step.answer) }).click();
    await next(page);
  }
  await expect(page.locator(".bubble")).toContainText("Well done, Sam!");
}

test("a child learns middle C on the screen's keys, plays the first song, and it is remembered", async ({ page }) => {
  await openAs(page, SAM);
  await openPiano(page);
  await page.getByRole("button", { name: /^📱 Keys on the screen/ }).click();
  await expect(page.getByRole("heading", { name: "Piano" })).toBeVisible();
  await expectFits(page, "piano lessons");
  await firstLesson(page, (m) => key(page, m).click());

  await page.getByRole("button", { name: "Hello, Middle C" }).click();
  await expectFits(page, "a song");
  await page.getByRole("button", { name: /Play with help/ }).click();
  await expect(page.getByText("middle C: right thumb")).toBeVisible();
  await key(page, 62).click();
  await expect(page.getByText("That was D. This note is middle C.")).toBeVisible();
  await expectFits(page, "playing a song");
  for (const n of songById("hello-c").score.notes) await key(page, n.midi).click();
  await expect(page.locator(".bubble")).toContainText("Here's your star.");
  expect((await history(page)).at(-1)).toMatchObject({ type: "piano_song_played", song: "hello-c", way: "help", notes: 11, right: 10, heard: "screen" });

  await page.getByRole("button", { name: "All done" }).click();
  await expect(page.getByRole("button", { name: "Hello, Middle C, 1 of 3 stars" })).toBeVisible();
  await page.getByRole("button", { name: "back" }).click();
  await expect(page.getByRole("button", { name: "Piano, 1 of 9 learnt" })).toBeVisible();
  await page.getByRole("button", { name: "back" }).click();
  await openGrownUps(page);
  await expect(page.getByText("1 of 9 lessons done.")).toBeVisible();
});

test("with their own keyboard plugged in, there are no keys on the screen", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as PianoWindow;
    const input = { state: "connected", onmidimessage: null as ((e: { data: Uint8Array }) => void) | null };
    const access = { inputs: new Map<string, typeof input>(), onstatechange: null as (() => void) | null };
    w.plugInKeyboard = () => {
      access.inputs.set("1", input);
      access.onstatechange?.();
    };
    w.strike = (m) => {
      input.onmidimessage?.({ data: new Uint8Array([0x90, m, 80]) });
      input.onmidimessage?.({ data: new Uint8Array([0x90, m, 0]) }); // letting go: the other way keyboards say it
    };
    Object.defineProperty(navigator, "requestMIDIAccess", { value: () => Promise.resolve(access), configurable: true });
  });
  const strike = (m: Midi) => page.evaluate((n) => (window as PianoWindow).strike!(n), m);
  const keys = page.getByRole("group", { name: "piano keys" });

  await openAs(page, SAM);
  await openPiano(page);
  await page.getByRole("button", { name: /My own piano or keyboard/ }).click();
  await expectFits(page, "how Pip hears");
  await page.getByRole("button", { name: /Plug it in/ }).click();
  await expect(page.getByText("Plug your keyboard in and switch it on.")).toBeVisible();
  await page.evaluate(() => (window as PianoWindow).plugInKeyboard!());
  await expect(page.getByText("Play a note to try it.")).toBeVisible();
  await strike(64);
  await expect(page.getByText("I heard E!")).toBeVisible();

  await firstLesson(page, async (m) => {
    await expect(keys).toHaveCount(0);
    await strike(m);
  });
  await page.getByRole("button", { name: "Hello, Middle C" }).click();
  await page.getByRole("button", { name: /Read it myself/ }).click();
  await expect(keys).toHaveCount(0);
  await strike(72);
  await expect(page.getByText("Right letter, but that one is too high.")).toBeVisible();
  for (const n of songById("hello-c").score.notes) await strike(n.midi);
  await expect(page.locator(".bubble")).toContainText("You read 10 of 11 notes first time!");
});

type MicWindow = Window & { asked: number; answer: "yes" | "no"; play?: (m: Midi) => void; struck?: boolean };

/**
 * Stands in for the browser's question about the microphone, answered with `answer`. The microphone hears a quiet room, and
 * a piano across it: `play` strikes a key, about 50 dB below full volume, as a laptop might pick it up.
 */
async function fakeMicrophone(page: Page, answer: "yes" | "no") {
  await page.addInitScript((first) => {
    const w = window as unknown as MicWindow;
    w.asked = 0;
    w.answer = first;
    // On the prototypes, because Safari can throw navigator.mediaDevices away and make another, without the changes.
    MediaDevices.prototype.getUserMedia = async () => {
      w.asked++;
      if (w.answer === "no") throw new DOMException("Permission denied", "NotAllowedError");
      const ctx = new AudioContext();
      const mic = ctx.createMediaStreamDestination();
      const room = ctx.createBufferSource();
      room.buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      room.buffer.getChannelData(0).forEach((_, i, x) => (x[i] = (Math.random() - 0.5) * 0.0003));
      room.loop = true;
      room.connect(mic);
      room.start();
      w.play = (m) => {
        for (const harmonic of [1, 2, 3, 4]) {
          const [string, volume, now] = [ctx.createOscillator(), ctx.createGain(), ctx.currentTime];
          string.frequency.value = 440 * 2 ** ((m - 69) / 12) * harmonic;
          volume.gain.setValueAtTime(0, now);
          volume.gain.linearRampToValueAtTime(0.004 / harmonic, now + 0.01);
          volume.gain.exponentialRampToValueAtTime(0.00001, now + 0.8);
          string.connect(volume).connect(mic);
          string.start();
          string.stop(now + 0.9);
        }
      };
      // Firefox runs no sound at all on a machine with nothing to play it on, such as GitHub's. There, make the samples here.
      for (let i = 0; i < 20 && !ctx.currentTime; i++) await new Promise((r) => setTimeout(r, 50));
      if (!ctx.currentTime) {
        let struck = { hz: 0, at: 0 };
        w.play = (m) => (struck = { hz: 440 * 2 ** ((m - 69) / 12), at: performance.now() });
        AnalyserNode.prototype.getFloatTimeDomainData = function (sound) {
          const since = (performance.now() - struck.at) / 1000;
          sound.forEach((_, i) => {
            const t = since - (sound.length - i) / this.context.sampleRate;
            const string = struck.hz && t > 0 ? 0.004 * Math.min(1, t / 0.01) * Math.exp(-7 * t) * Math.sin(2 * Math.PI * struck.hz * t) : 0;
            sound[i] = string + (Math.random() - 0.5) * 0.0003;
          });
        };
      }
      return mic.stream;
    };
    Permissions.prototype.query = () => Promise.resolve({ state: w.answer === "no" ? "denied" : "granted", onchange: null } as PermissionStatus);
  }, answer);
}
const timesAsked = (page: Page) => page.evaluate(() => (window as unknown as MicWindow).asked);

test("Pip asks for the microphone only when the child is about to play, and again after a no", async ({ page }) => {
  await fakeMicrophone(page, "no");
  await openAs(page, SAM);
  await openPiano(page);
  // someone who began with the keys on the screen can still find it
  await page.getByRole("button", { name: /^📱 Keys on the screen/ }).click();
  await page.getByRole("button", { name: /let Pip listen/i }).click();
  await expect(page.getByText("Pip listens when I play.")).toBeVisible();
  await page.getByRole("button", { name: /^Hello, Middle C/ }).click();
  await expect(page.getByRole("button", { name: /Play with help/ })).toBeVisible();
  expect(await timesAsked(page)).toBe(0);

  await page.getByRole("button", { name: /Play with help/ }).click();
  await expect(page.locator(".bubble")).toContainText("I'm not allowed to hear your piano yet.");
  await expect(page.getByRole("region", { name: "How to allow the microphone" })).toBeVisible();
  await expectFits(page, "microphone help");
  expect(await timesAsked(page)).toBe(1);

  await page.evaluate(() => ((window as unknown as MicWindow).answer = "yes"));
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("middle C: right thumb")).toBeVisible();
  expect(await timesAsked(page)).toBe(2);
});

test("Pip hears a quiet piano through the microphone, and shows which key it was and if it was right", async ({ page }) => {
  await fakeMicrophone(page, "yes");
  const broken: string[] = []; // a machine that is too slow for Basic Pitch is fine, but it must open in every browser
  page.on("console", (m) => /simpler way(?! slow device)/.test(m.text()) && broken.push(m.text()));
  const play = (m: Midi) => page.evaluate((n) => (window as unknown as MicWindow).play!(n), m);
  const lit = (kind: "right" | "wrong" | "heard") => page.locator(`.pn-hearing [data-mark="${kind}"]`);
  await openAs(page, SAM);
  await openPiano(page);
  await page.getByRole("button", { name: /My own piano or keyboard/ }).click();
  await page.getByRole("button", { name: /Let Pip listen/ }).click();
  expect(await timesAsked(page)).toBe(0);

  // From the first page of the first lesson, where a child is shown some keys and will want to try them.
  await page.getByRole("button", { name: "Lesson 1" }).click();
  await expect(page.getByText("I'm listening. Play your piano!")).toBeVisible();
  expect(await timesAsked(page)).toBe(1);
  await play(64);
  await expect(page.getByText("I heard E")).toBeVisible();
  await expect(lit("heard")).toHaveText("E");
  await next(page);
  await next(page);
  await expect(page.getByText("I'm listening. Play your piano!")).toBeVisible();
  await play(62);
  await expect(page.locator(".bubble")).toContainText("That was D. We want middle C.");
  await expect(lit("wrong")).toHaveText("D");
  await expectFits(page, "what Pip hears");
  await page.waitForTimeout(700); // the last note fades
  await play(60);
  await expect(page.locator(".bubble")).toContainText("Yes! That's middle C.");
  await expect(lit("right")).toHaveText("C");
  await page.getByRole("button", { name: "stop" }).click();

  await page.getByRole("button", { name: /^Hello, Middle C/ }).click();
  // The first note comes the very moment Pip says it is listening, sooner than any click from here could.
  await page.evaluate(() => {
    const w = window as unknown as MicWindow;
    new MutationObserver((_, watch) => {
      if (!document.querySelector(".pn-said")?.textContent?.includes("I'm listening")) return;
      watch.disconnect();
      w.play!(60);
      w.struck = true;
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await page.getByRole("button", { name: /Play with help/ }).click();
  await page.waitForFunction(() => (window as unknown as MicWindow).struck);
  const good = page.locator('.pn-note[data-state="good"]');
  for (let i = 1; i <= 3; i++) {
    if (i > 1) await play(60);
    await expect(good).toHaveCount(i);
    await page.waitForTimeout(900); // the string rings for a while, and only a new strike counts
  }
  expect(broken).toEqual([]);
});

test("without a cable or a microphone, the child says when they have played", async ({ page }) => {
  await fakeMicrophone(page, "no");
  await openAs(page, SAM);
  await openPiano(page);
  await page.getByRole("button", { name: /My own piano or keyboard/ }).click();
  await page.getByRole("button", { name: /Let Pip listen/ }).click();
  await page.getByRole("button", { name: /^Hot Cross Buns/ }).click();
  await page.getByRole("button", { name: /Play with help/ }).click();
  await page.getByRole("button", { name: "Play without it" }).click();

  await expect(page.getByRole("group", { name: "piano keys" })).toHaveCount(0);
  const line = page.getByRole("button", { name: "Next line" });
  const done = page.getByRole("button", { name: "I played it all" });
  await expect(line.or(done)).toBeVisible();
  while (!(await done.isVisible())) await line.click();
  await done.click();
  await expect(page.locator(".bubble")).toContainText("Here's your star.");
  expect((await history(page)).at(-1)).toMatchObject({ way: "help", heard: "child" });
});

test("a song played in time runs to the end, even if the child plays nothing", async ({ page }) => {
  await openAs(page, SAM);
  await openPiano(page);
  await page.getByRole("button", { name: /^📱 Keys on the screen/ }).click();
  await page.getByRole("button", { name: /^Hello, Middle C/ }).click();
  await page.getByRole("button", { name: "Slow" }).click();
  await page.getByRole("button", { name: /Play in time/ }).click();
  await expect(page.locator(".pn-count")).toBeVisible();
  await expect(page.locator(".bubble")).toContainText("0 of 11 notes were in time. Have another go for the star.", { timeout: 40_000 });
  expect((await history(page)).at(-1)).toMatchObject({ way: "time", right: 0 });
});
