#!/usr/bin/env node
// Which outcomes of the subject curriculum (curriculum/) have no lesson, or are only partly covered.
//
//   npm run curriculum:gaps                      # every subject: counts, then the outcomes with no lesson
//   npm run curriculum:gaps -- --subject EN      # one subject (MA, EN or SC)
//   npm run curriculum:gaps -- --partly          # also the partly covered outcomes, with the reason
//   npm run curriculum:gaps -- --lessons         # also the lessons that teach no outcome
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../curriculum");
const read = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const args = process.argv.slice(2);
const only = args.includes("--subject") ? args[args.indexOf("--subject") + 1]?.toUpperCase() : undefined;

const FILES = { MA: "maths", EN: "english", SC: "science" };
if (only !== undefined && !FILES[only]) {
  console.error("usage: npm run curriculum:gaps -- [--subject MA|EN|SC] [--partly] [--lessons]");
  process.exit(2);
}

// Where each official statement comes from: its version's label and its years.
const statements = new Map();
for (const file of ["nc2014", "nc2028", "eyfs"]) {
  const source = read(`sources/${file}.json`);
  for (const { years, statements: list } of source.sections)
    for (const s of list) for (const { id } of [s, ...(s.parts ?? [])]) statements.set(id, { label: source.label, years });
}
const label = ({ sources }) => {
  const found = sources.map((id) => statements.get(id));
  const versions = [...new Set(found.map((s) => s.label))].join(" + ");
  const years = [...new Set(found.flatMap((s) => s.years))].sort((a, b) => a.replace("R", "Y0").localeCompare(b.replace("R", "Y0")));
  return `${versions}; ${years.join(", ")}`;
};

/** Every outcome under a node, with the titles above it. */
function* outcomes(node, path = []) {
  for (const o of node.outcomes ?? []) yield { ...o, path: path.join(" > ") };
  for (const child of [...(node.subSubjects ?? []), ...(node.strands ?? []), ...(node.subStrands ?? []), ...(node.topics ?? [])])
    yield* outcomes(child, [...path, child.title]);
}

for (const [code, file] of Object.entries(FILES)) {
  if (only && only !== code) continue;
  const subject = read(`${file}.json`);
  const { lessons, partly } = read(`lessons/${file}.json`);
  const taught = new Set(Object.values(lessons).flat());
  const all = [...outcomes(subject)];
  const gaps = all.filter((o) => !taught.has(o.id));
  const loose = Object.keys(lessons).filter((id) => lessons[id].length === 0);
  console.log(
    `\n${subject.title}: ${all.length} outcomes, ${gaps.length} with no lesson, ${Object.keys(partly).length} partly covered. ` +
      `${Object.keys(lessons).length} lessons, ${loose.length} teaching no outcome.`,
  );
  const list = (items, note) => {
    let path;
    for (const o of items) {
      if (o.path !== path) console.log(`  ${(path = o.path)}`);
      console.log(`    ${o.id}  ${o.text} [${label(o)}]${note ? `\n      ${note(o)}` : ""}`);
    }
  };
  list(gaps);
  if (args.includes("--partly")) {
    console.log("\n  Partly covered");
    list(all.filter((o) => partly[o.id]), (o) => partly[o.id]);
  }
  if (args.includes("--lessons")) console.log(`\n  Lessons teaching no outcome\n    ${loose.join("\n    ")}`);
}
