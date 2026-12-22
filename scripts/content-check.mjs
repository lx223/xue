#!/usr/bin/env node
// npm run content:check [-- --lint-report <file.md>] [-- --strict-review] [-- <vitest args, e.g. -t MA.Y2.NPV.4>]
// Strict pack validation + content lints (tests/content.test.ts with VITE_CONTENT_STRICT=1). Warnings fail.
// Any pack that fails to load fails every run, filtered or not (see content-check-filter.mjs).
// --lint-report writes a Markdown summary of every lint finding (counts per lint, then per pack).
// --strict-review also fails on the round-9 review findings (answer sets, band-3 traps, early-years speech, yes/no).
// --require-coverage <year> (year close): also fails if any knowledge point of that maths year (nc-only included) has
// no pack — runs `content:coverage --year <year>`. Repeatable; "all" checks every year.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { unparsablePacks, withLoadCheck } from "./content-check-filter.mjs";

const args = process.argv.slice(2);
const env = { ...process.env, VITE_CONTENT_STRICT: "1" };
const i = args.indexOf("--lint-report");
if (i >= 0) {
  env.VITE_LINT_REPORT = resolve(args[i + 1] ?? "research/content/lint-report.md");
  args.splice(i, 2);
}
const years = [];
for (let k = args.indexOf("--require-coverage"); k >= 0; k = args.indexOf("--require-coverage")) {
  years.push(args[k + 1]);
  args.splice(k, 2);
}
const sr = args.indexOf("--strict-review");
if (sr >= 0) {
  env.VITE_REVIEW_STRICT = "1";
  args.splice(sr, 1);
}
const bad = unparsablePacks(resolve(import.meta.dirname, "../src/content/packs"));
if (bad.length) {
  console.error(`content:check: ${bad.length} pack file(s) are not valid JSON:\n${bad.map((b) => `  ${b}`).join("\n")}`);
  process.exit(1);
}
const r = spawnSync("npx", ["vitest", "run", "tests/content.test.ts", ...withLoadCheck(args)], { stdio: "inherit", env });
let uncovered = 0;
for (const y of years) {
  if (!y || y.startsWith("-")) {
    console.error("content:check: --require-coverage needs a year (R, Y1…Y13 or all)");
    process.exit(2);
  }
  console.log(`\ncontent:check --require-coverage ${y}:`);
  const c = spawnSync(process.execPath, [resolve(import.meta.dirname, "content-coverage.mjs"), "--year", y], { stdio: "inherit" });
  if (c.status) uncovered++;
}
if (uncovered) {
  console.error(`\ncontent:check: ${uncovered} year(s) have knowledge points with no pack (see above)`);
  process.exit(1);
}
if (env.VITE_LINT_REPORT) console.log(`\nLint report: ${env.VITE_LINT_REPORT}`);
process.exit(r.status ?? 1);
