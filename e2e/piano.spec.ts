import type { Page } from "@playwright/test";
import { type Group, lessonById, stepsFor } from "../src/core/piano/course";
import type { Midi } from "../src/core/piano/notes";
import { parseScore } from "../src/core/piano/score";
import { songById } from "../src/core/piano/songs";
import { makeRng } from "../src/core/util/rng";
import { expect, expectFits, history, openAs, openGrownUps, SAM, test } from "./pip";

type PianoWindow = Window & { plugInKeyboard?: () => void; strike?: (m: Midi) => void };

async function openPiano(page: Page) {
  await page.getByRole("button", { name: /^Piano/ }).click();
}
const nextButton = (page: Page) => page.getByRole("button", { name: "Next" });

/** Stands in for a keyboard on a cable. Gives back a way to strike its keys, one or several at once. */
async function fakeKeyboard(page: Page) {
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
  return (...keys: Midi[]) => page.evaluate((all) => all.forEach((m) => (window as PianoWindow).strike!(m)), keys);
}

async function plugIn(page: Page) {
  await page.getByRole("button", { name: /Plug it in/ }).click();
  await expect(page.getByText("Plug your keyboard in and switch it on.")).toBeVisible();
  await page.evaluate(() => (window as PianoWindow).plugInKeyboard!());
  await expect(page.getByText("Play a note to try it.")).toBeVisible();
}

const IN_GROUP: Record<Group, Midi> = { any: 62, low: 48, high: 72, black: 66, c: 60 };

/** A whole lesson, playing what it asks for. A step that goes well moves on by itself. */
async function playLesson(page: Page, id: string, strike: (...keys: Midi[]) => Promise<void>) {
  const lesson = lessonById(id);
  await page.getByRole("button", { name: new RegExp(`${lesson.title} ${lesson.about}`) }).click();
  for (const step of stepsFor(lesson, makeRng(1))) {
    await expect(page.locator(".bubble")).toContainText(step.line);
    await expectFits(page, step.line);
    if (step.kind === "try" || step.kind === "make") await strike(...Array<Midi>(step.count).fill(IN_GROUP[step.among])); // a small child may well play them all at once
    else if (step.kind === "pick") await page.getByRole("group", { name: "answers" }).getByRole("button", { name: step.options[step.answer].text }).click();
    else if (step.kind === "hand") await page.getByRole("button", { name: "I did it!" }).click();
    else if (step.kind !== "look") for (const n of parseScore(step.tune).notes) await strike(n.midi);
    if (step.kind === "make") await expect(page.getByRole("button", { name: "Hear my tune" })).toBeVisible();
    if (step.kind === "look" || step.kind === "make") await nextButton(page).click();
  }
  await expect(page.locator(".bubble")).toContainText("Well done, Sam!");
}

test("a child learns on their own keyboard, plays a first song, and it is remembered", async ({ page }) => {
  const strike = await fakeKeyboard(page);
  await openAs(page, SAM);
  await openPiano(page);
  await expect(page.getByText("Keys on the screen")).toHaveCount(0);
  await expectFits(page, "how Pip hears");
  await plugIn(page);
  await strike(64);
  await expect(page.getByText("I heard E!")).toBeVisible();
  await expectFits(page, "piano lessons");

  await playLesson(page, "high-low", strike); // ends with the child's own tune, not a song
  await page.getByRole("button", { name: "All done" }).click();
  await playLesson(page, "two-black-keys", strike);
  await page.getByRole("button", { name: "Two Little Frogs" }).click();
  await expectFits(page, "a song");
  await page.getByRole("button", { name: /Play with help/ }).click();
  await expect(page.getByText("right hand, finger 2")).toBeVisible();
  await strike(66);
  await expect(page.getByText("Nearly! Try the key that's lit up.")).toBeVisible();
  await expectFits(page, "playing a song");
  for (const n of songById("two-frogs").score.notes) await strike(n.midi);
  await expect(page.locator(".bubble")).toContainText("Here's your star.");
  expect((await history(page)).at(-1)).toMatchObject({ type: "piano_song_played", song: "two-frogs", way: "help", notes: 11, right: 10, heard: "midi" });

  await page.getByRole("button", { name: "All done" }).click();
  await expect(page.getByRole("button", { name: "Two Little Frogs, 1 of 3 stars" })).toBeVisible();
  await page.getByRole("button", { name: "back" }).click();
  await expect(page.getByRole("button", { name: "Piano, 2 of 19 learnt" })).toBeVisible();
  await openGrownUps(page);
  await expect(page.getByText("2 of 19 lessons done.")).toBeVisible();
});

test("reading lessons show how a tune is written after the child has played it, and a slip gets help", async ({ page }) => {
  const strike = await fakeKeyboard(page);
  await openAs(page, SAM);
  await openPiano(page);
  await plugIn(page);
  await page.getByRole("button", { name: /Write it down/ }).click();
  await expect(page.locator(".pn-trail")).toBeVisible();
  await expect(page.getByText("Your turn!")).toBeVisible(); // once Pip has played
  await strike(62);
  await expect(page.locator(".bubble")).toContainText("Nearly! Try the key that's lit up.");
  await expect(page.locator(".pn-hearing [data-glow]")).toHaveText("C");
  for (const m of [60, 60, 60]) await strike(m);
  await expect(page.getByRole("img", { name: "music: middle C, middle C, middle C" })).toBeVisible();
  await page.getByRole("button", { name: "stop" }).click();

  await playLesson(page, "steps", strike);
  await page.getByRole("button", { name: "Up a Step, Down a Step" }).click();
  await page.getByRole("button", { name: /Read it myself/ }).click();
  await strike(72);
  await expect(page.getByText("Right letter, but that one is too high.")).toBeVisible();
  const { notes } = songById("up-a-step").score;
  for (const n of notes) await strike(n.midi);
  await expect(page.locator(".bubble")).toContainText(`You read ${notes.length - 1} of ${notes.length} notes right first time!`);
});

test("someone who used to play on the screen's keys is asked how Pip can hear their piano", async ({ page }) => {
  await page.addInitScript(() => localStorage.getItem("tutor.piano.v1") ?? localStorage.setItem("tutor.piano.v1", JSON.stringify({ heard: "screen" })));
  await openAs(page, SAM);
  await openPiano(page);
  await expect(page.getByRole("heading", { name: "Let's play the piano!" })).toBeVisible();
  await page.getByRole("button", { name: /I'll tell Pip/ }).click();
  await page.getByRole("button", { name: /Bears and birds/ }).click();
  await page.getByRole("button", { name: "I played it" }).click();
  await expect(page.locator(".bubble")).toContainText("like a big bear");
});

type MicWindow = Window & { asked: number; answer: "yes" | "no"; play?: (m: Midi) => void; sing?: (seconds: number) => void; struck?: boolean };

/**
 * Stands in for the browser's question about the microphone, answered with `answer`. The microphone hears a quiet room, and
 * a piano across it: `play` strikes a key, about 50 dB below full volume, as a laptop might pick it up.
 * `sing` is someone further away, whose pitch slides about like a voice.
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
      w.sing = (seconds) => {
        // The pitch slides up and down, as people talk, and wavers, as they sing.
        const pitch = ctx.createGain();
        for (const [hz, wide] of [[0.7, 75], [5, 30]]) {
          const [slide, by] = [ctx.createOscillator(), ctx.createGain()];
          slide.type = "triangle"; // never still, not even for a moment
          slide.frequency.value = hz;
          by.gain.value = wide;
          slide.connect(by).connect(pitch);
          slide.start();
        }
        for (const harmonic of [1, 2, 3, 4]) {
          const [cord, volume] = [ctx.createOscillator(), ctx.createGain()];
          cord.frequency.value = 330 * harmonic;
          volume.gain.value = 0.0015 / harmonic;
          const by = ctx.createGain();
          by.gain.value = harmonic;
          pitch.connect(by).connect(cord.frequency);
          cord.connect(volume).connect(mic);
          cord.start();
          cord.stop(ctx.currentTime + seconds);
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
  // someone who began by telling Pip can still find it
  await page.getByRole("button", { name: /I'll tell Pip/ }).click();
  await page.getByRole("button", { name: /Let Pip listen/ }).click();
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
  await page.getByRole("button", { name: /Let Pip listen/ }).click();
  expect(await timesAsked(page)).toBe(0);

  await page.getByRole("button", { name: /Bears and birds/ }).click();
  await expect(page.getByText("I'm listening. Play your piano!")).toBeVisible();
  expect(await timesAsked(page)).toBe(1);
  await play(64);
  await expect(page.getByText("I heard E")).toBeVisible();
  await expect(lit("right")).toHaveCount(1);
  await expect(page.getByRole("img", { name: "1 of 5 played" })).toBeVisible();
  await page.getByRole("button", { name: "stop" }).click();

  await page.getByRole("button", { name: /C, D and E/ }).click();
  await expect(page.getByText("I'm listening. Play your piano!")).toBeVisible();
  await play(62);
  await expect(page.locator(".bubble")).toContainText("Nearly! Try the key that's lit up.");
  await expect(lit("wrong")).toHaveText("D");
  await expectFits(page, "what Pip hears");
  await page.waitForTimeout(700); // the last note fades
  await play(60);
  await expect(lit("right")).toHaveText("C");
  await page.getByRole("button", { name: "stop" }).click();

  // Pip's own playing comes out of the speaker and into the microphone. It isn't the child's turn yet.
  const done = page.locator('.pn-bubble[data-state="good"]');
  await page.getByRole("button", { name: /Write it down/ }).click();
  await expect(page.locator('.pn-bubble[data-state="now"]')).toBeVisible();
  await play(60);
  await expect(page.getByText("Your turn!")).toBeVisible();
  await expect(done).toHaveCount(0);
  await page.waitForTimeout(400); // no child is quicker, and Pip's last note has to fade
  await play(60);
  await expect(done).toHaveCount(1);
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

test("Pip takes no notice of a voice, and still hears the piano over it", async ({ page }) => {
  await fakeMicrophone(page, "yes");
  await openAs(page, SAM);
  await openPiano(page);
  await page.getByRole("button", { name: /Let Pip listen/ }).click();
  await page.getByRole("button", { name: /C, D and E/ }).click();
  await expect(page.getByText("I'm listening. Play your piano!")).toBeVisible();
  // From here on, keep everything Pip says it heard, however briefly.
  await page.evaluate(() => {
    const w = window as unknown as MicWindow & { said: string[] };
    w.said = [];
    const status = document.querySelector(".pn-said [role=status]")!;
    new MutationObserver(() => w.said.push(status.textContent!)).observe(status, { childList: true, characterData: true, subtree: true });
    w.sing?.(12); // not in Firefox on GitHub, which runs no sound
  });
  const heard = () => page.evaluate(() => (window as unknown as { said: string[] }).said.filter((t) => t.startsWith("I heard")));
  await page.waitForTimeout(4000);
  expect(await heard()).toEqual([]);
  // Over a voice, a note can take a second try.
  await expect(async () => {
    await page.evaluate(() => (window as unknown as MicWindow).play!(60));
    await page.waitForTimeout(900);
    expect(await heard()).toContainEqual(expect.stringMatching(/^I heard .*C ✓$/));
  }).toPass();
});

test("without a cable or a microphone, the child says when they have played", async ({ page }) => {
  await fakeMicrophone(page, "no");
  await openAs(page, SAM);
  await openPiano(page);
  await page.getByRole("button", { name: /Let Pip listen/ }).click();
  await page.getByRole("button", { name: /^Hot Cross Buns/ }).click();
  await page.getByRole("button", { name: /Play with help/ }).click();
  await page.getByRole("button", { name: "Play without it" }).click();

  const line = page.getByRole("button", { name: "Next line" });
  const done = page.getByRole("button", { name: "I played it all" });
  await expect(line.or(done)).toBeVisible();
  while (!(await done.isVisible())) await line.click();
  await done.click();
  await expect(page.locator(".bubble")).toContainText("Here's your star.");
  expect((await history(page)).at(-1)).toMatchObject({ way: "help", heard: "child" });
});

test("a song played in time runs to the end, even if the child plays nothing", async ({ page }) => {
  await fakeKeyboard(page);
  await openAs(page, SAM);
  await openPiano(page);
  await plugIn(page);
  await page.getByRole("button", { name: /^Hello, Middle C/ }).click();
  await page.getByRole("button", { name: "Slow" }).click();
  await page.getByRole("button", { name: /Play in time/ }).click();
  await expect(page.locator(".pn-count")).toBeVisible();
  await expect(page.locator(".bubble")).toContainText("0 of 11 notes were in time. Have another go for the star.", { timeout: 40_000 });
  expect((await history(page)).at(-1)).toMatchObject({ way: "time", right: 0 });
});
