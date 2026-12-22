// A pack that fails to load (bad schema, unknown widget or visual, unregistered misconception, second pack for a
// unit…) is rejected: it gets no per-unit tests, so a filtered run (`-t MA.Y3.GS.3`) would match nothing for it and
// pass. Every content:check run therefore also runs "every pack file loads", which names each rejected file.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const LOAD_TEST = "every pack file loads";

const FLAGS = ["-t", "--testNamePattern"];

/** Widen every test-name filter in `args` so the load test always runs too. */
export function withLoadCheck(args) {
  const out = [];
  const widen = (p) => `(?:${p})|${LOAD_TEST}`;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const eq = FLAGS.find((f) => a.startsWith(`${f}=`));
    if (FLAGS.includes(a) && i + 1 < args.length) out.push(a, widen(args[++i]));
    else if (eq) out.push(`${eq}=${widen(a.slice(eq.length + 1))}`);
    else out.push(a);
  }
  return out;
}

/** Pack files under `dir` that aren't valid JSON, as `path: message` (vite's own error doesn't name the file). */
export function unparsablePacks(dir) {
  const bad = [];
  for (const f of readdirSync(dir, { recursive: true })) {
    if (!String(f).endsWith(".json")) continue;
    const path = join(dir, String(f));
    try {
      JSON.parse(readFileSync(path, "utf8"));
    } catch (e) {
      bad.push(`${path}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return bad.sort();
}
