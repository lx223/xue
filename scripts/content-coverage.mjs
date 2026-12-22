#!/usr/bin/env node
// Which knowledge points of a year have content packs, which are missing, and which pack files don't belong.
//
//   npm run content:coverage -- --year Y3                  # maths Y3: have / missing / extras
//   npm run content:coverage -- --year Y3 --kps batch.txt  # only these KP ids (one per line, or a JSON array)
//   npm run content:coverage -- --year Y3 --subject EN     # another subject (MA default)
//   npm run content:coverage -- --year Y3 --json           # machine-readable
//   npm run content:coverage -- --year all                 # every year of the subject: one line each + what's missing
//
// Every knowledge point in the year's map counts, whatever its source (nc-only KPs too): each missing one is listed
// with its source. content:check --require-coverage <year> runs this and fails on anything missing.
//
// Reads the app's copy of the map (src/curriculum/data/<subject>/<year>.json) and every pack under
// src/content/packs (by its "unit" field, wherever the file is). Extras: pack files in the year's folder
// (src/content/packs/<SUBJECT>/<YEAR>/) whose unit isn't a knowledge point of that year, whose file name doesn't
// match the unit, or whose unit has another pack too. Exit code 1 when anything is missing or extra.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? undefined : args[i + 1];
};
const flag = (name) => args.includes(`--${name}`);

const SUBJECT_DIR = { MA: "maths", EN: "english", SC: "science", CO: "computing" };
const subject = (opt("subject") ?? "MA").toUpperCase();
const yearArg = opt("year");
if (!yearArg || !SUBJECT_DIR[subject]) {
  console.error("usage: npm run content:coverage -- --year <R|Y1…Y13> [--subject MA|EN|SC|CO] [--kps <file>] [--json]");
  process.exit(2);
}
if (yearArg.toLowerCase() === "all") {
  // one run per map file of the subject, in curriculum order; exit 1 if any year has something missing
  const { spawnSync } = await import("node:child_process");
  const dir = join(root, "src/curriculum/data", SUBJECT_DIR[subject]);
  const order = (y) => (y === "r" ? 0 : Number(y.slice(1)));
  const years = readdirSync(dir).filter((f) => /^(r|y\d+)\.json$/.test(f)).map((f) => f.replace(".json", "")).sort((a, b) => order(a) - order(b));
  let bad = 0;
  for (const y of years) {
    const rest = args.filter((a, i) => a !== "--year" && args[i - 1] !== "--year");
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--year", y, ...rest], { stdio: "inherit" });
    if (r.status) bad++;
  }
  process.exit(bad ? 1 : 0);
}
const year = yearArg.toUpperCase() === "R" ? "R" : yearArg.toUpperCase().replace(/^(\d)/, "Y$1");
const mapFile = join(root, "src/curriculum/data", SUBJECT_DIR[subject], `${year.toLowerCase()}.json`);
if (!existsSync(mapFile)) {
  console.error(`no map file ${relative(root, mapFile)} (run npm run curriculum:import)`);
  process.exit(2);
}

// ---- the year's knowledge points ---------------------------------------------------------------
const map = JSON.parse(readFileSync(mapFile, "utf8"));
const yearKps = [];
const sourceOf = new Map(); // KP id → its source ("nc", "nc-only", …), shown for missing KPs
for (const o of map.objectives ?? [])
  for (const kp of o.knowledge_points ?? []) {
    yearKps.push(kp.id);
    if (kp.source) sourceOf.set(kp.id, kp.source);
  }
for (const id of map.knowledge_point_refs ?? []) yearKps.push(id); // a year that reuses another's KPs
const yearSet = new Set(yearKps);

let scope = yearKps;
const notInYear = [];
const kpsFile = opt("kps");
if (kpsFile) {
  const text = readFileSync(resolve(process.cwd(), kpsFile), "utf8").trim();
  const ids = text.startsWith("[") ? JSON.parse(text) : text.split(/\s+/).filter((l) => l && !l.startsWith("#"));
  scope = [...new Set(ids)];
  for (const id of scope) if (!yearSet.has(id)) notInYear.push(id);
}

// ---- every pack, by unit -------------------------------------------------------------------------
const packsDir = join(root, "src/content/packs");
const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith(".json")) files.push(p);
  }
};
if (existsSync(packsDir)) walk(packsDir);
const byUnit = new Map();
const unreadable = [];
for (const f of files) {
  let unit;
  try {
    unit = JSON.parse(readFileSync(f, "utf8")).unit;
  } catch (e) {
    unreadable.push(`${relative(root, f)}: ${e.message}`);
    continue;
  }
  if (!byUnit.has(unit)) byUnit.set(unit, []);
  byUnit.get(unit).push(f);
}

const have = scope.filter((id) => byUnit.has(id));
const missing = scope.filter((id) => !byUnit.has(id) && !notInYear.includes(id));
const extras = [];
const yearDir = join(packsDir, subject, year);
for (const f of files.filter((f) => dirname(f) === yearDir)) {
  let unit;
  try {
    unit = JSON.parse(readFileSync(f, "utf8")).unit;
  } catch {
    continue; // reported as unreadable
  }
  const rel = relative(root, f);
  if (!yearSet.has(unit)) extras.push(`${rel}: unit ${unit} is not a ${subject} ${year} knowledge point`);
  else if (basename(f, ".json") !== unit) extras.push(`${rel}: file name doesn't match unit ${unit}`);
  else if (byUnit.get(unit).length > 1) extras.push(`${rel}: ${unit} also has ${byUnit.get(unit).filter((x) => x !== f).map((x) => relative(root, x)).join(", ")}`);
}
const outside = kpsFile ? files.filter((f) => dirname(f) === yearDir).length - have.filter((id) => (byUnit.get(id) ?? []).some((f) => dirname(f) === yearDir)).length : 0;

const result = { subject, year, scope: scope.length, have: have.length, missing, extras, notInYear, unreadable, otherPacksInFolder: Math.max(0, outside) };
if (flag("json")) console.log(JSON.stringify(result, null, 2));
else {
  console.log(`${subject} ${year}${kpsFile ? ` (${kpsFile})` : ""}: ${have.length}/${scope.length} knowledge points have packs`);
  const list = (title, xs) => xs.length && console.log(`\n${title} (${xs.length}):\n${xs.map((x) => `  ${x}`).join("\n")}`);
  list("Missing", missing.map((id) => (sourceOf.has(id) ? `${id} (${sourceOf.get(id)})` : id)));
  list("Extras", extras);
  list(`Not ${subject} ${year} knowledge points (in --kps)`, notInYear);
  list("Unreadable pack files", unreadable);
  if (kpsFile && outside > 0) console.log(`\n(${outside} other pack${outside === 1 ? "" : "s"} in ${relative(root, yearDir)} outside this list)`);
}
process.exit(missing.length || extras.length || notInYear.length || unreadable.length ? 1 : 0);
