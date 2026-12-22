#!/usr/bin/env node
// Copy the knowledge-point map into the app: research/knowledge-points/<subject>/<year>.json
//   → src/curriculum/data/<subject>/<year>.json (`refs` arrays stripped to keep the bundle small).
// Full SPEC validation happens in the app loader; run `npm test` afterwards (tests/content.test.ts fails on problems).
//
//   npm run curriculum:import                       # everything under research/knowledge-points
//   npm run curriculum:import -- --only maths/y1,maths/y2,maths/y3
//   npm run curriculum:import -- --from ../elsewhere/knowledge-points --dry-run
//   npm run curriculum:import -- --clean            # also delete app data files the source no longer has
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? undefined : args[i + 1];
};
const flag = (name) => args.includes(`--${name}`);

const from = resolve(root, opt("from") ?? "research/knowledge-points");
const to = join(root, "src/curriculum/data");
const only = opt("only")?.split(",").map((s) => s.trim().replace(/\.json$/, ""));
const dry = flag("dry-run");

const KP_ID = /^([A-Z]{2})\.(R|Y(?:[1-9]|1[0-3]))\.([A-Z]{1,5})\.(\d+[a-z]?)\.k(\d+)$/;
const FILE = /^(r|y(?:[1-9]|1[0-3]))\.json$/;

if (!existsSync(from)) {
  console.error(`No knowledge-point directory at ${from}`);
  process.exit(1);
}

const found = [];
for (const subject of readdirSync(from)) {
  const dir = join(from, subject);
  if (!statSync(dir).isDirectory() || subject === "scripts") continue;
  for (const f of readdirSync(dir)) if (FILE.test(f)) found.push(`${subject}/${f.replace(/\.json$/, "")}`);
}
const selected = found.filter((k) => !only || only.includes(k)).sort();
if (!selected.length) {
  console.error(`No <subject>/<year>.json files found in ${relative(root, from)}${only ? ` matching ${only.join(",")}` : ""}.`);
  process.exit(1);
}

let objectives = 0;
let kps = 0;
let errors = 0;
const ids = new Set();
const written = [];
for (const key of selected) {
  const src = join(from, `${key}.json`);
  let data;
  try {
    data = JSON.parse(readFileSync(src, "utf8"));
  } catch (e) {
    console.error(`✗ ${key}: not valid JSON (${e.message})`);
    errors++;
    continue;
  }
  if (!data.subject || !data.year || !Array.isArray(data.objectives)) {
    console.error(`✗ ${key}: needs subject, year and objectives[]`);
    errors++;
    continue;
  }
  let n = 0;
  for (const o of data.objectives) {
    objectives++;
    for (const kp of o.knowledge_points ?? []) {
      n++;
      if (!KP_ID.test(kp.id ?? "")) console.warn(`  ! ${key}: bad knowledge-point id ${kp.id}`);
      ids.add(kp.id);
      if (Array.isArray(kp.refs)) {
        kp.ref_count = kp.refs.length;
        delete kp.refs;
      }
    }
  }
  kps += n;
  if (data.unmapped_refs?.length) console.warn(`  ! ${key}: ${data.unmapped_refs.length} unmapped refs (mapping not finished)`);
  const out = join(to, `${key}.json`);
  written.push(out);
  if (!dry) {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(data) + "\n");
  }
  console.log(`✓ ${key}: ${data.objectives.length} objectives, ${n} knowledge points`);
}

if (flag("clean") && !dry) {
  for (const subject of existsSync(to) ? readdirSync(to) : []) {
    const dir = join(to, subject);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (f.endsWith(".json") && !written.includes(p)) {
        rmSync(p);
        console.log(`− removed ${relative(root, p)}`);
      }
    }
  }
}

// Packs and aliases must still point at knowledge points that exist after the import.
const allIds = new Set(ids);
for (const subject of existsSync(to) ? readdirSync(to) : []) {
  const dir = join(to, subject);
  if (!statSync(dir).isDirectory()) continue;
  for (const f of readdirSync(dir)) {
    if (written.includes(join(dir, f)) || !f.endsWith(".json")) continue;
    try {
      for (const o of JSON.parse(readFileSync(join(dir, f), "utf8")).objectives ?? [])
        for (const kp of o.knowledge_points ?? []) allIds.add(kp.id);
    } catch {
      /* reported by the app loader */
    }
  }
}
const packUnits = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|json)$/.test(f)) {
      const m = /"?unit"?\s*:\s*"([^"]+)"/.exec(readFileSync(p, "utf8"));
      if (m) packUnits.push([relative(root, p), m[1]]);
    }
  }
};
walk(join(root, "src/content/packs"));
const aliases = JSON.parse(readFileSync(join(root, "src/curriculum/aliases.json"), "utf8"));
const resolveAlias = (id) => {
  for (let i = 0; i < 10 && aliases[id] && !allIds.has(id); i++) id = aliases[id];
  return id;
};
const orphans = packUnits.filter(([, u]) => !allIds.has(resolveAlias(u)));
const badAliases = Object.entries(aliases).filter(([, v]) => !allIds.has(resolveAlias(v)));

console.log(`\n${dry ? "(dry run) " : ""}${selected.length} file(s), ${objectives} objectives, ${kps} knowledge points → ${relative(root, to)}`);
for (const [file, unit] of orphans)
  console.warn(`! pack ${file} teaches ${unit}, which is not in the map now: rename its unit (and add "${unit}": "<new id>" to src/curriculum/aliases.json so children's progress follows)`);
for (const [from, v] of badAliases) console.warn(`! alias ${from} → ${v}: target not in the map`);
console.log(`Next: npm test   (validates the map against SPEC, packs against the map)`);
process.exit(errors ? 1 : 0);
