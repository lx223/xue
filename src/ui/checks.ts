// Browser tests need to know what is on screen (which question, which answer) and to replay the same questions.
// On in dev and in the build the Playwright tests make (`vite build --mode e2e`); compiled out of the real build.
export const UI_CHECKS = !!import.meta.env.DEV || import.meta.env.MODE === "e2e";

/** ?seed=<n> repeats a session's questions exactly. Only read when UI_CHECKS is on. */
export function sessionSeed(): number {
  const seed = UI_CHECKS ? new URLSearchParams(location.search).get("seed") : null;
  return (seed ? Number(seed) : Date.now()) & 0xffffffff;
}
