// Pack validation at load time. A pack with problems is dropped (its unit then counts as "no content")
// instead of crashing a child's session; tests fail on any problem.
import { findUnit } from "../curriculum/graph";
import type { Curriculum, Rep, UnitId } from "../curriculum/types";
import { answersEqual, grade } from "../grader/grade";
import { evaluate, type Env } from "../items/expr";
import { nearRightAngles } from "./angles";
import { answerSetIssues, isEarlyYears, reviewMsg, unspokenChoices, yesNoMismatch, type Band3Trap } from "./lint-review";
import { blockedPhraseHits, difficultyParts, FORM_WORDS, harderOnSomePart, lintMsg, plusMinusOne, ruleOverlap } from "./lint";
import type { GeneratorDef, Item } from "../items/types";
import { check, type Schema } from "../schema";
import { makeRng } from "../util/rng";
import { defaultCheck, normaliseWidget, takesStart, widgetProblems, WIDGET_SPECS } from "./schemas";
import type { Beat, ContentPack, Episode, WidgetSpec } from "./types";
import { blocksProblems, expectedAnswer } from "./your-turn";

export interface SceneSchemaDef {
  params: Schema;
}

export interface ValidateContext {
  curriculum: Curriculum;
  generators: Record<string, GeneratorDef>;
  scenes: Record<string, SceneSchemaDef>;
  /** Items generated per spec and band to check answers (default 40). 0 = structural check only (app start-up). */
  samples?: number;
  /** Extra items generated per spec until every misconception rule has met its example (default 4000). */
  extraSamples?: number;
  /** Run the content lints (content:check). Their findings are warnings starting "lint:<code>:". */
  lint?: boolean;
  /** Publisher small-step titles that must not be copied (research/content/blocked-phrases.txt). */
  blockedPhrases?: string[];
  /** Registered misconception ids (research/content/misconceptions*.md); with lint, a pack's unknown id is a warning. */
  misconceptionIds?: ReadonlySet<string>;
}

export interface PackReport {
  unit: UnitId;
  file?: string;
  problems: string[]; // pack is unusable
  warnings: string[]; // worth a look; pack still runs (`npm run content:check` fails on these)
  notes?: string[]; // informational only
  /** Review findings (round 9 lints, "review:<code>: …"): reported; fail only with content:check --strict-review. */
  review?: string[];
  unbuilt: string[]; // interaction types the pack uses that have no widget yet
  reps: Rep[]; // representations its items produced
}

export const BEAT_SLOTS = ["name", "item", "items", "setting"];

const PACK_SCHEMA: Schema = {
  t: "object",
  extra: false,
  props: {
    unit: { t: "string", nonEmpty: true },
    version: { t: "string" },
    reviewed: { t: "boolean" },
    draftedBy: { t: "string" },
    sources: { t: "array", of: { t: "string" } },
    meta: { t: "object", props: {}, extra: true, opt: true },
    intro: { t: "string", nonEmpty: true },
    win: { t: "string", nonEmpty: true },
    parentTip: { t: "string", opt: true },
    episode: { t: "object", props: {}, extra: true },
    reteach: { t: "object", props: {}, extra: true },
    // An item spec is exactly {generator, params?, band?}: a misplaced or invalid band must fail, not silently skip tests.
    items: {
      t: "array",
      of: {
        t: "object",
        props: { generator: { t: "string", nonEmpty: true }, params: { t: "object", props: {}, extra: true, opt: true }, band: { t: "number", int: true, min: 1, max: 3, opt: true } },
      },
      min: 1,
    },
    misconceptions: {
      t: "array",
      of: {
        t: "object",
        props: {
          id: { t: "string", nonEmpty: true },
          description: { t: "string", nonEmpty: true },
          reaction: { t: "string", nonEmpty: true },
          hint: { t: "string", nonEmpty: true },
        },
      },
    },
  },
};

/** Rename legacy widget types inside a pack (episodes' your-turn widgets). Returns a new pack. */
export function normalisePack(pack: ContentPack): ContentPack {
  const ep = (e: Episode): Episode =>
    e && Array.isArray(e.beats)
      ? {
          ...e,
          beats: e.beats.map((b) => (b.yourTurn ? { ...b, yourTurn: { ...b.yourTurn, widget: normaliseWidget(b.yourTurn.widget) } } : b)),
        }
      : e;
  return { ...pack, episode: ep(pack.episode), reteach: ep(pack.reteach) };
}

export function validatePack(pack: ContentPack, ctx: ValidateContext, file?: string): PackReport {
  const r: PackReport = { unit: pack?.unit, file, problems: [], warnings: [], unbuilt: [], reps: [] };
  const review = (m: string) => (r.review ??= []).push(m);
  const P = (s: string) => r.problems.push(s);
  const unbuilt = (t: string) => {
    if (!r.unbuilt.includes(t)) r.unbuilt.push(t);
  };

  r.problems.push(...check(PACK_SCHEMA, pack, "pack"));
  if (r.problems.length) return r;

  const unit = findUnit(ctx.curriculum, pack.unit);
  if (!unit) P(`unit ${pack.unit} is not a knowledge point in the loaded curriculum`);
  else if (unit.id !== pack.unit) r.warnings.push(`unit ${pack.unit} is an old id; use ${unit.id}`);

  const misIds = new Set<string>();
  for (const m of pack.misconceptions) {
    if (misIds.has(m.id)) P(`misconception ${m.id} defined twice`);
    misIds.add(m.id);
    if (ctx.lint && ctx.misconceptionIds && m.id && !ctx.misconceptionIds.has(m.id))
      r.warnings.push(lintMsg("misconception-id", `misconception "${m.id}" isn't in the registry (research/content/misconceptions*.md). Reuse a registered id with the same meaning, or add it to your subject's file, under your year's section`));
  }

  // ---- items: generator + params, then sample and check every item -----------------------
  const reps = new Set<Rep>();
  const emitted = new Set<string>();
  const n = ctx.samples ?? 40;
  pack.items.forEach((spec, si) => {
    const where = `items[${si}] (${spec.generator})`;
    const g = ctx.generators[spec.generator];
    if (!g) return P(`${where}: unknown generator`);
    const params = spec.params ?? {};
    if ("band" in params) return P(`${where}.params.band: band belongs on the item spec ({generator, params, band}), not inside params`);
    const pp = check(g.params, params, `${where}.params`);
    if (!pp.length) pp.push(...(g.packProblems?.(params) ?? []).map((m) => `${where}.params.${m}`));
    if (pp.length) return r.problems.push(...pp);
    for (const id of g.emits(params)) {
      emitted.add(id);
      if (!misIds.has(id)) P(`${where} can raise misconception "${id}" but the pack doesn't explain it`);
    }
    for (const rep of g.reps?.(params) ?? []) reps.add(rep);
    if (n === 0) return; // structural check only (app start-up); sampling is content:check's job
    const bands = spec.band !== undefined ? [spec.band] : [unit?.band ?? 1, 1, 2, 3].filter((b, i, a) => a.indexOf(b) === i);
    const rng = makeRng(1000 + si);
    // Misconception rules vs their example wrong answers: each must be recognised in at least one sample.
    const fired = new Map<string, number>();
    const wrongCaught = new Map<string, string>();
    const ruleIds = new Set<string>();
    const overlaps = new Map<string, string>(); // lint: rule id → first colliding example
    let pm1: string | undefined;
    const byBand = new Map<number, Item[]>(); // lint: sampled items per band (review lints)
    for (const band of bands) {
      for (let k = 0; k < n; k++) {
        let item: Item;
        try {
          item = g.generate({ rng, unit: pack.unit, params, seq: k, band });
        } catch (e) {
          P(`${where} band ${band}: ${(e as Error).message}`);
          return;
        }
        item.widget = normaliseWidget(item.widget);
        reps.add(item.rep);
        const wp = widgetProblems(item.widget, `${where}.widget`, item.answer, unbuilt);
        if (wp.length) {
          r.problems.push(...wp.slice(0, 3));
          return;
        }
        if (!grade(item, item.answer).correct) return P(`${where}: its own answer ${JSON.stringify(item.answer)} grades as wrong`);
        if (!item.prompt?.trim() || !item.say?.trim()) return P(`${where}: empty prompt or say`);
        if (ctx.lint) {
          for (const [id, ex] of Object.entries(item.examples ?? {})) {
            const o = !overlaps.has(id) && ruleOverlap(item, id, ex);
            if (o) overlaps.set(id, o);
          }
          pm1 ??= plusMinusOne(item);
          byBand.set(band, [...(byBand.get(band) ?? []), item]);
        }
        for (const [id, ex] of Object.entries(item.examples ?? {})) {
          ruleIds.add(id);
          if (grade(item, ex).correct) continue; // for these numbers the example happens to be right
          const got = item.diagnose(ex);
          if (got === id) fired.set(id, (fired.get(id) ?? 0) + 1);
          else if (!wrongCaught.has(id)) wrongCaught.set(id, `${JSON.stringify(ex)} → ${got ?? "nothing"}`);
        }
      }
    }
    // A rule for a rare case may not have met its case yet: keep sampling (cheaply) until its example applies.
    const pending = () => [...ruleIds].filter((id) => !fired.get(id));
    for (let k = 0; k < (ctx.extraSamples ?? 4000) && pending().length; k++) {
      let item: Item;
      try {
        item = g.generate({ rng, unit: pack.unit, params, seq: n + k, band: bands[k % bands.length] });
      } catch {
        break;
      }
      for (const id of pending()) {
        const ex = item.examples?.[id];
        if (ex === undefined || grade(item, ex).correct) continue;
        const got = item.diagnose(ex);
        if (got === id) fired.set(id, 1);
        else if (!wrongCaught.has(id)) wrongCaught.set(id, `${JSON.stringify(ex)} → ${got ?? "nothing"}`);
      }
    }
    for (const id of ruleIds) {
      if (!fired.get(id)) P(`${where}: misconception rule "${id}" never fires on its example (e.g. ${wrongCaught.get(id) ?? "example always correct"})`);
      else if (wrongCaught.has(id)) r.warnings.push(`${where}: rule "${id}" misses its example sometimes (${wrongCaught.get(id)})`);
    }
    const rules = (params as { misconceptions?: { id: string; when?: string; example?: string; equals?: unknown }[] }).misconceptions;
    if (ctx.lint) reviewSpec(where, params as { band3Trap?: Band3Trap; isRight?: string }, byBand, spec.band === undefined, pack.unit, review);
    if (ctx.lint) {
      for (const [id, o] of overlaps)
        r.warnings.push(lintMsg("rule-overlap", `${where}: rule "${id}" ${o}. Guard the rule, or mark it "overlapOk": true if that IS the misconception`));
      if (pm1) r.warnings.push(lintMsg("plus-minus-one", `${where}: "${pm1}" fires on both answer + 1 and answer − 1 — a slip, not a misconception`));
      const tp = params as { widget?: { type?: string }; check?: unknown; anyTrueSentence?: boolean; prompt?: string };
      if (spec.generator === "template" && (tp.widget?.type === "equation-entry") && !tp.check && !tp.anyTrueSentence)
        r.warnings.push(
          lintMsg(
            "form-check",
            `${where}: equation-entry with no form check${FORM_WORDS.test(tp.prompt ?? "") ? ` (the prompt names a form: "${tp.prompt}")` : ""}. Add check {kind: "equation", operation / sameOrder / notSameAs}, or "anyTrueSentence": true`,
          ),
        );
      if (spec.band === undefined) {
        // Same seed for both bands: if band 3 changes nothing, the items are identical and the scores equal.
        const sample = (band: number) => {
          const rr = makeRng(7000 + si);
          const items: Item[] = [];
          for (let k = 0; k < 40; k++) {
            try {
              items.push(g.generate({ rng: rr, unit: pack.unit, params, seq: k, band }));
            } catch {
              return undefined;
            }
          }
          return items;
        };
        const b2 = sample(2);
        const b3 = sample(3);
        if (b2 && b3) {
          const sig = (xs: Item[]) => JSON.stringify(xs.map((i) => [i.prompt, i.answer, i.widget]));
          const { harder, d2, d3 } = harderOnSomePart(b2.map(difficultyParts), b3.map(difficultyParts));
          const trap = (params as { band3Trap?: string }).band3Trap ?? g.band3Trap;
          if (sig(b2) === sig(b3))
            r.warnings.push(lintMsg("band3-easy", `${where}: band 3 gives exactly the same items as band 2. Add a bands.3 override that forces the trap case, or give the spec a fixed band`));
          else if (!harder && !trap)
            r.warnings.push(lintMsg("band3-easy", `${where}: band 3 is not measurably harder than band 2 (difficulty ${d3.toFixed(2)} vs ${d2.toFixed(2)}). Make it harder, or name the trap the measure can't see: "band3Trap": "…"`));
        }
      }
    }
    for (const rule of spec.generator === "template" ? (rules ?? []) : [])
      if (rule.example === undefined && rule.equals === undefined) r.warnings.push(`${where}: rule "${rule.id}" has no example wrong answer to check it with`);
  });
  r.reps = [...reps];
  if (reps.size < 2) P(`items cover ${reps.size} representation(s); need at least 2 for the quiz rule`);
  r.notes = [...misIds].filter((id) => !emitted.has(id)).map((id) => `misconception ${id} is never raised by an item (episode-only?)`);

  // ---- episodes ----------------------------------------------------------------------------
  for (const [name, ep] of [["episode", pack.episode], ["reteach", pack.reteach]] as const) {
    if (!ep.id || !Array.isArray(ep.beats) || !ep.beats.length) {
      P(`${name}: needs an id and at least one beat`);
      continue;
    }
    ep.beats.forEach((b: Beat, bi) => {
      const where = `${name}.beats[${bi}]`;
      const scene = b.scene === undefined ? undefined : ctx.scenes[b.scene];
      if (b.yourTurn?.together) {
        if (b.scene !== undefined || b.props !== undefined) P(`${where}: a together step has no scene: the widget is there from the start`);
      } else if (!scene) P(`${where}: ${b.scene === undefined ? "needs a scene, or yourTurn.together" : `unknown scene "${b.scene}"`}`);
      else r.problems.push(...check(scene.params, b.props ?? {}, `${where}.props`));
      if (typeof b.say !== "string" || !b.say.trim()) P(`${where}: empty say`);
      if (ctx.lint) {
        const bent = nearRightAngles({ props: b.props, yourTurn: b.yourTurn?.widget });
        if (bent.length) review(reviewMsg("near-right-angle", `${where}: ${bent[0]}. Make it exactly 90° or at least 10° away`));
      }
      for (const m of (b.say ?? "").matchAll(/\{(\w+)\}/g))
        if (!BEAT_SLOTS.includes(m[1])) P(`${where}: unknown slot {${m[1]}} (allowed: ${BEAT_SLOTS.join(", ")})`);
      if (b.seconds !== undefined && !(b.seconds > 0 && b.seconds <= 60)) P(`${where}: seconds must be 0–60`);
      const yt = b.yourTurn;
      if (!yt) return;
      if (ctx.lint) {
        const ytw = normaliseWidget(yt.widget) as WidgetSpec;
        const yn = yesNoMismatch(b.say, ytw);
        if (yn) review(reviewMsg("yes-no", `${where}: ${yn}`));
        const un = isEarlyYears(pack.unit) ? unspokenChoices(ytw) : undefined;
        if (un) review(reviewMsg("early-unspoken", `${where}.yourTurn: ${un}`));
      }
      if (ctx.lint && normaliseWidget(yt.widget).type === "equation-entry" && !yt.check && !yt.anyTrueSentence)
        r.warnings.push(lintMsg("form-check", `${where}.yourTurn: equation-entry with no form check. Add check {kind: "equation", …}, or "anyTrueSentence": true`));
      const w = normaliseWidget(yt.widget) as WidgetSpec;
      const want = expectedAnswer(yt);
      const ck = yt.check ?? defaultCheck(w);
      r.problems.push(...widgetProblems(w, `${where}.yourTurn.widget`, want, unbuilt));
      r.problems.push(...blocksProblems(yt).map((m) => `${where}.yourTurn: ${m}`));
      if (yt.carry) {
        const before = ep.beats[bi - 1]?.yourTurn;
        if (!yt.together || !before?.together) P(`${where}: carry needs together, here and on the beat before`);
        else if (normaliseWidget(before.widget).type !== w.type) P(`${where}: carry needs the same widget as the beat before`);
        if (!takesStart(w.type)) P(`${where}: ${w.type} can't carry on from earlier work: it has no start`);
      }
      const goals: { key?: string }[] = !ck ? [] : ck.kind === "made" ? ck.spec.goals : "goals" in ck ? ck.goals : [];
      for (const g of goals) if (g.key && !yt.react?.[g.key]) P(`${where}: no reaction for goal key "${g.key}"`);
      if (!yt.react?.correct) P(`${where}: yourTurn.react.correct missing`);
      if (!yt.react?.other) P(`${where}: yourTurn.react.other missing`);
      for (const d of yt.diagnose ?? []) {
        if (!yt.react?.[d.key]) P(`${where}: no reaction for diagnose key "${d.key}"`);
        if (answersEqual(want, d.response, ck)) P(`${where}: diagnose response for "${d.key}" is the right answer`);
      }
      if (WIDGET_SPECS[w.type] && !answersEqual(want, want, ck)) P(`${where}: answer doesn't match itself`);
    });
  }
  for (const t of r.unbuilt) r.warnings.push(`uses interaction "${t}", which has no widget yet (placeholder shown)`);
  if (ctx.lint && ctx.blockedPhrases?.length)
    for (const hit of blockedPhraseHits(pack, ctx.blockedPhrases)) r.warnings.push(lintMsg("blocked-phrase", hit));
  return r;
}

/** How many of these items each rule fires on (its example is wrong for the item and diagnosed as that rule). */
function firingRules(items: Item[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const it of items)
    for (const [id, ex] of Object.entries(it.examples ?? {})) if (!grade(it, ex).correct && it.diagnose(ex) === id) out.set(id, (out.get(id) ?? 0) + 1);
  return out;
}

const pct = (k: number, n: number) => `${Math.round((100 * k) / Math.max(1, n))}%`;

/** Round 9 review lints for one item spec, over its sampled items per band. */
function reviewSpec(where: string, params: { band3Trap?: Band3Trap; isRight?: string }, byBand: Map<number, Item[]>, banded: boolean, unit: string, review: (m: string) => void) {
  const all = [...byBand.values()].flat();
  if (!all.length) return;
  // answer-set: the first kind of problem, how often, and an example
  const hits = all.map((it) => ({ it, issues: answerSetIssues(it, params.isRight) })).filter((x) => x.issues.length);
  if (hits.length) {
    const kinds = new Map<string, { n: number; eg: string }>();
    for (const h of hits)
      for (const m of h.issues) {
        const k = m.replace(/"[^"]*"/g, "…").replace(/\d+/g, "#");
        const e = kinds.get(k) ?? { n: 0, eg: `${m} — "${h.it.prompt}"` };
        e.n++;
        kinds.set(k, e);
      }
    for (const { n, eg } of kinds.values()) review(reviewMsg("answer-set", `${where}: ${eg} (${pct(n, all.length)} of sampled items)`));
  }
  // early-unspoken and yes-no: once per spec
  const early = isEarlyYears(unit) ? all.map((it) => unspokenChoices(it.widget)).find(Boolean) : undefined;
  if (early) review(reviewMsg("early-unspoken", `${where}: ${early}`));
  const yn = all.map((it) => yesNoMismatch(it.say, it.widget)).find(Boolean);
  if (yn) review(reviewMsg("yes-no", `${where}: ${yn}`));
  const bent = all.map((it) => ({ it, a: nearRightAngles(it.widget) })).find((x) => x.a.length);
  if (bent) review(reviewMsg("near-right-angle", `${where}: ${bent.a[0]} — "${bent.it.prompt}". Make it exactly 90° or at least 10° away`));
  // band3-trap
  const trap = params.band3Trap;
  const b3 = byBand.get(3) ?? [];
  if (!trap || !banded || !b3.length) return;
  if (typeof trap === "string") review(reviewMsg("band3-unchecked", `${where}: band3Trap "${trap}" is a reason only. Give {"reason", "when"} so content:check can sample it`));
  else {
    if (trap.when) {
      let k = 0;
      for (const it of b3) {
        try {
          if (evaluate(trap.when, (it.vars ?? {}) as Env)) k++;
        } catch (e) {
          review(reviewMsg("band3-trap", `${where}: band3Trap.when can't be evaluated: ${(e as Error).message}`));
          k = -1;
          break;
        }
      }
      if (k >= 0 && k < b3.length / 2) review(reviewMsg("band3-trap", `${where}: band3Trap "${trap.reason}" (${trap.when}) holds in only ${pct(k, b3.length)} of band 3 items; force it in bands.3 (at least half)`));
    }
    const fire3 = firingRules(b3);
    for (const id of trap.rules ?? []) if (!fire3.has(id)) review(reviewMsg("band3-trap", `${where}: band3Trap names rule "${id}", which never fires in band 3`));
  }
  // a rule bands 1–2 use often (≥ 10% of items) that band 3 never gives a chance to fire
  const fire3 = firingRules(b3);
  const low = [...(byBand.get(1) ?? []), ...(byBand.get(2) ?? [])];
  const dropped = [...firingRules(low)].filter(([id, k]) => k >= low.length / 10 && !fire3.has(id)).map(([id]) => id);
  if (dropped.length) review(reviewMsg("band3-trap", `${where}: band 3 (with a trap) never fires rule${dropped.length > 1 ? "s" : ""} ${dropped.map((d) => `"${d}"`).join(", ")}, which bands 1–2 use`));
}
