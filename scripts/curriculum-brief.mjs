#!/usr/bin/env node
// What to know before designing a lesson: the outcomes it is for, why they matter, the official words behind them, what
// comes before and after, and the lessons there are already. For people and agents who write lessons.
//
//   npm run curriculum:brief -- MA.NPV.9 EN.TRN.32      # these outcomes
//   npm run curriculum:brief -- MA.Y2.NPV.4.k3          # the outcomes that a lesson teaches
//   npm run curriculum:brief -- MA.CAL                  # a whole strand or sub-strand, one line for each outcome
//   npm run curriculum:brief -- MA.CAL-MON              # one topic of it
//   npm run curriculum:brief                            # every strand, sub-strand and topic, with its code
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const FILES = ["maths", "english", "science"];

const statements = new Map();
for (const file of ["nc2014", "nc2028", "eyfs"]) {
  const { label, sections } = read(`curriculum/sources/${file}.json`);
  for (const { years, url, statements: list } of sections)
    for (const s of list) {
      const about = { label, years: years.map((y) => (y === "R" ? "Reception" : `Year ${y.slice(1)}`)).join(", "), url };
      statements.set(s.id, { ...about, text: [s.text, ...(s.parts ?? []).map((p) => p.text)].join(" / ") });
      for (const p of s.parts ?? []) statements.set(p.id, { ...about, text: `${s.text} ${p.text}` });
    }
}

const groups = new Map(); // "MA.GEO" or "MA.CAL-MON" to its titles, purpose and outcomes
const topicsOf = new Map(); // "MA.CAL" to the codes of its topics
const outcomes = new Map();
const lessonsOf = new Map(); // a lesson to the outcomes it teaches
const titles = new Map(); // of lessons
for (const file of FILES) {
  const subject = read(`curriculum/${file}.json`);
  const { can } = read(`curriculum/for-children/${file}.json`);
  const guide = read(`curriculum/for-agents/${file}.json`);
  const { lessons, partly } = read(`curriculum/lessons/${file}.json`);
  for (const [lesson, ids] of Object.entries(lessons)) lessonsOf.set(lesson, ids);
  // A topic has the purpose of its sub-strand.
  const walk = (node, path, purpose = guide.groups[node.code]) => {
    const code = `${subject.subject}.${node.code}`;
    if (node.topics) topicsOf.set(code, node.topics.map((t) => `${subject.subject}.${t.code}`));
    if (node.outcomes) {
      groups.set(code, { path, ...purpose, ids: node.outcomes.map((o) => o.id) });
      for (const o of node.outcomes) outcomes.set(o.id, { ...o, group: code, can: can[o.id], why: guide.why[o.id], partly: partly[o.id] });
    }
    for (const child of [...(node.strands ?? []), ...(node.subSubjects ?? []), ...(node.subStrands ?? [])]) walk(child, [...path, child.title]);
    for (const topic of node.topics ?? []) walk(topic, [...path, topic.title], purpose);
  };
  walk(subject, [subject.title]);
  const maps = join("src/curriculum/data", file);
  for (const f of readdirSync(join(root, maps)))
    for (const o of read(join(maps, f)).objectives ?? []) for (const k of o.knowledge_points) titles.set(k.id, k.title);
}
const again = new Map(); // an outcome to the later ones that go over it again
for (const { id, revisits = [] } of outcomes.values()) for (const r of revisits) again.set(r, [...(again.get(r) ?? []), id]);
const teaching = (id) => [...lessonsOf].filter(([, ids]) => ids.includes(id)).map(([lesson]) => lesson);

function printGroup(code) {
  const { path, purpose, url, ids } = groups.get(code);
  console.log(`\n# ${path.join(" > ")} (${code})\n\nWhat it is for, in the 2028 draft's words (written for ages 5 to 16):\n  ${purpose}\n  ${url}`);
  return ids;
}

function printOutcome(id) {
  const o = outcomes.get(id);
  const { ids } = groups.get(o.group);
  const at = ids.indexOf(id);
  const near = (list) => list.map((n) => `  ${n}  ${outcomes.get(n).text}`).join("\n") || "  (none)";
  const linked = (title, list) => (list?.length ? `\n${title}\n${near(list)}\n` : "");
  const lessons = teaching(id);
  console.log(`\n## ${id}  ${o.text}

A child who has learnt it says: I can ${o.can}.

Why it matters:
  ${o.why}

Official words (the outcome is our wording of these):
${o.sources.map((s) => `  [${statements.get(s).label}; ${statements.get(s).years}] ${statements.get(s).text}`).join("\n")}
${linked("Goes over these again, so build on them and don't teach them as new:", o.revisits)}${linked("Gone over again later in:", again.get(id))}
Just before it in this group:
${near(ids.slice(Math.max(0, at - 2), at))}
Just after it:
${near(ids.slice(at + 1, at + 3))}

Lessons that teach it: ${lessons.length ? `\n${lessons.map((l) => `  ${l}  ${titles.get(l) ?? ""}`).join("\n")}` : "none yet, so it is a gap"}${o.partly ? `\nNot fully covered: ${o.partly}` : ""}`);
}

const asked = process.argv.slice(2);
if (!asked.length) for (const [code, { path, ids }] of groups) console.log(`${code.padEnd(12)}  ${path.join(" > ")} (${ids.length})`);
let shown; // the group printed last, so that its purpose isn't repeated
for (const id of asked.flatMap((a) => topicsOf.get(a) ?? a)) {
  if (groups.has(id)) {
    for (const o of printGroup(id)) console.log(`\n${o}  ${outcomes.get(o).text}${teaching(o).length ? "" : "  [no lesson]"}\n    Why: ${outcomes.get(o).why}`);
  } else if (outcomes.has(id) || lessonsOf.has(id)) {
    const ids = outcomes.has(id) ? [id] : lessonsOf.get(id);
    if (!outcomes.has(id)) console.log(`\nLesson ${id}, “${titles.get(id) ?? ""}”, teaches ${ids.join(", ") || "nothing in the curriculum"}.`);
    for (const o of ids) {
      if (outcomes.get(o).group !== shown) printGroup((shown = outcomes.get(o).group));
      printOutcome(o);
    }
  } else {
    console.error(`"${id}" isn't an outcome (MA.NPV.9), a lesson (MA.Y2.NPV.4.k3) or a strand or topic (MA.CAL, MA.CAL-MON).`);
    process.exitCode = 1;
  }
}
