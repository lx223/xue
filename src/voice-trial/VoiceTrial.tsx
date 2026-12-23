import { Button } from "@ui-sdk/react/button";
import type { PhononTTS } from "phonon-tts";
import { useState } from "react";
import { Buddy } from "../ui/Buddy";
import { speak, stopSpeaking } from "../ui/speech";
import { say, stopPlaying, summarise, type Timing, unlockAudio } from "../ui/voice/player";
import { fetchBritishVoices, trialLines, type TrialVoice } from "./voices";

type Device = "cpu" | "webgpu";
const DEVICE_NAMES: Record<Device, string> = { cpu: "Processor", webgpu: "Graphics chip" };
const LOADING = "voice-trial.loading"; // still set after a reload if the browser gave up on the page while it loaded

const speed = (t: Timing) => `${t.timesRealTime.toFixed(1)}× real time, first sound after ${(t.firstSoundMs / 1000).toFixed(2)} s`;

function Loader({ onReady }: { onReady: (tts: PhononTTS, voices: TrialVoice[], loadSeconds: number) => void }) {
  const [device, setDevice] = useState<Device>("cpu");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState(() =>
    sessionStorage.getItem(LOADING) ? "The page restarted while the voice was loading. This device probably ran out of memory." : "",
  );

  const load = async () => {
    setError("");
    setStatus("Starting…");
    sessionStorage.setItem(LOADING, "1");
    const start = performance.now();
    try {
      const [{ PhononTTS }, voices] = await Promise.all([import("phonon-tts"), fetchBritishVoices()]);
      const tts = await PhononTTS.load({
        lang: "en",
        device,
        onProgress: ({ file, loaded, total }) => {
          if (file !== "weights") return;
          const mb = (n: number) => Math.round(n / 1e6);
          setStatus(total && loaded >= total ? "Getting the voice ready…" : `Downloading: ${mb(loaded)}${total ? ` of ${mb(total)}` : ""} MB`);
        },
      });
      onReady(tts, voices, (performance.now() - start) / 1000);
    } catch (e) {
      setError(`The voice didn't load: ${e instanceof Error ? e.message : String(e)}`);
      setStatus(null);
    }
    sessionStorage.removeItem(LOADING);
  };

  return (
    <section>
      <p>
        This downloads about 70 MB from Hugging Face the first time, so use Wi-Fi. After that, everything Pip says is made on this device, and the
        words are not sent anywhere.
      </p>
      <div className="vt-row" role="group" aria-label="Run it on">
        {(["cpu", "webgpu"] as const).map((d) => (
          <Button key={d} className="btn btn-soft vt-pick" aria-pressed={device === d} disabled={status !== null} onClick={() => setDevice(d)}>
            {DEVICE_NAMES[d]}
          </Button>
        ))}
      </div>
      <p className="vt-small">Start with the processor. The graphics chip may be faster, but not every browser supports it.</p>
      <Button className="btn btn-go" disabled={status !== null} onClick={() => void load()}>
        Load the voice
      </Button>
      <p role="status">{status}</p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function Trial({ tts, voices, loadSeconds }: { tts: PhononTTS; voices: TrialVoice[]; loadSeconds: number }) {
  const [voice, setVoice] = useState(voices[0]);
  const [name, setName] = useState("Sam");
  const [playing, setPlaying] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState<Timing>();
  const lines = trialLines(name.trim() || "Sam");

  const run = async (id: string, work: () => Promise<void>) => {
    stopPlaying();
    stopSpeaking();
    if (playing === id) return setPlaying(null);
    setPlaying(id);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(`That didn't work: ${e instanceof Error ? e.message : String(e)}`);
    }
    setPlaying((now) => (now === id ? null : now));
  };
  const ready = async () => {
    if (!tts.voices.includes(voice.name)) await tts.addVoice(voice.name, voice.url);
  };
  const play = (id: string, text: string) => {
    unlockAudio(tts.sampleRate);
    void run(id, async () => {
      await ready();
      await say(tts, text, voice.name);
    });
  };
  const check = () =>
    void run("check", async () => {
      setChecked(undefined);
      await ready();
      const timings: Timing[] = [];
      for (const l of lines) {
        const t = await say(tts, l, voice.name, { silent: true });
        if (!t) return; // stopped
        timings.push(t);
      }
      setChecked(summarise(timings));
    });

  return (
    <>
      <section>
        <h2>Voice</h2>
        <div className="vt-row" role="group" aria-label="Voice">
          {voices.map((v) => (
            <Button key={v.name} className="btn btn-soft vt-pick" aria-pressed={voice === v} disabled={playing === "check"} onClick={() => setVoice(v)}>
              {v.name}
              {v.about && <small>{v.about}</small>}
            </Button>
          ))}
        </div>
      </section>
      <section>
        <h2>Lines</h2>
        <label className="vt-name">
          Child's name <input id="child-name" value={name} maxLength={30} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <ul className="vt-lines">
          {lines.map((text, i) => (
            <li key={i}>
              <span>{text}</span>
              <Button className="btn btn-go" disabled={playing === "check"} aria-label={`Play line ${i + 1}`} onClick={() => play(`new${i}`, text)}>
                {playing === `new${i}` ? "Stop" : "Play"}
              </Button>
              <Button
                className="btn btn-soft"
                disabled={playing === "check"}
                aria-label={`Play line ${i + 1} in today's voice`}
                onClick={() => void run(`old${i}`, () => speak(text))}
              >
                {playing === `old${i}` ? "Stop" : "Today's voice"}
              </Button>
            </li>
          ))}
        </ul>
        {error && <p role="alert">{error}</p>}
      </section>
      <section>
        <h2>Speed on this device</h2>
        <p>This makes every line without sound and times it. Above 1× the voice keeps up. Aim for 2× or more, so Pip doesn't stutter.</p>
        <Button className="btn btn-soft" onClick={check}>
          {playing === "check" ? "Stop" : "Check the speed"}
        </Button>
        <p role="status">{playing === "check" ? "Timing…" : checked && `Slowest line: ${speed(checked)}`}</p>
        <p className="vt-small">
          Running on: {DEVICE_NAMES[tts.device]}. Loaded in {loadSeconds.toFixed(1)} s. {navigator.userAgent}
        </p>
      </section>
    </>
  );
}

export function VoiceTrial() {
  const [loaded, setLoaded] = useState<{ tts: PhononTTS; voices: TrialVoice[]; loadSeconds: number }>();
  return (
    <main className="vt">
      <header>
        <Buddy mood="wow" size={110} />
        <h1>Pip's voice trial</h1>
      </header>
      {loaded ? <Trial {...loaded} /> : <Loader onReady={(tts, voices, loadSeconds) => setLoaded({ tts, voices, loadSeconds })} />}
    </main>
  );
}
