# Platform changes: from Year 2 place value to curriculum-as-data

2026-11-28, platform agent.

## Results

- `npm test`: **158 passed** (before: 60), across 10 test files. `npx tsc --noEmit` passes, and so does `vite build`.
- All 60 original tests still pass, in the same form. Hard-coded values were replaced with values derived from the data:
  - "37 objectives" became "every objective in the data files".
  - `NPV.2-u1` / `NPV.2-u2` became "first unit the planner offers" and "unit it unlocks". A test pins these to the legacy ids through the alias table.
  - The `EMITS` mirror became `GeneratorDef.emits(params)`.
- **Trial with the real map.** I imported all 39 files in `research/knowledge-points/` into a scratch copy of the app. The run left `src/curriculum/data` untouched.
  - The map has 1,715 objectives and 4,694 knowledge points.
  - The loader found 0 SPEC problems and 0 dangling prerequisites. Loading takes about 4 ms and the first plan about 14 ms.
  - The full test suite passes against it.
  - The map's `MA.Y2.NPV.2.k1–k6` match the 6 existing units one for one (same order, same prerequisite chain), so every pack still lands on the right knowledge point.
  - A new child is still started on `MA.Y2.NPV.2.k1`: its prerequisite `MA.Y1.NPV.4.k5` has no content, so the planner looks through it.
- **Scripted browser check** (dev server, my own Chrome tab, closed afterwards):
  1. Seeded a v0.1 log in localStorage (`NPV.2-u1` known 3 days ago).
  2. The log migrated to v2 as `MA.Y2.NPV.2.k1`; v1 was kept. Pip greeted "Last time you learnt making tens".
  3. The re-check was due. It ran with the bundle and tens/ones widgets driven through the real DOM, and passed.
  4. The next unit, k2, was offered and checked as known.
  5. With all-wrong answers, k3 stepped back, which sent k2 to relearn. The episode player then rendered the PlaceValueChart scene.

## What changed

### 1. Curriculum from data
- `src/core/curriculum/kp.ts` loads SPEC-format files into the graph. A unit is a knowledge point: subject, year, strand, objective, title, description, prerequisites, `prerequisites_maybe`, interactions, representations and difficulty band.
- The loader checks the files against the SPEC: id formats, subject/year/strand consistency, duplicate ids, vocabulary (`other:<name>` is allowed), band 1–3, missing text, and prerequisite resolution through aliases.
- Prerequisites into files that aren't loaded become `externalPrereqs` and give a warning, not an error.
- `src/curriculum/index.ts` finds `src/curriculum/data/*/*.json` automatically.
- Fixture: `src/curriculum/data/maths/y2.json`, in SPEC format. It holds the 37 original Y2 objectives (with `legacy_id`) and `MA.Y2.NPV.2.k1–k6`.
- `npm run curriculum:import` (`scripts/import-curriculum.mjs`) copies the research files into the app and strips the `refs` arrays.
  - It can also do subsets (`--only`), clean-up (`--clean`) and `--dry-run`.
  - It warns about packs and aliases that point at knowledge points that no longer exist.
  - Choice: a copy-in step, so that a half-written research file can't break the app build. Full validation then runs in `npm test`.
- Order is year → subject → file order. `Objective` now has `subject`, a `year` code (`"R"`…`"Y13"`), `statutory` and `legacyId`.
- `y2-maths.ts` is deleted.

### 2. IDs and migration
- Unit id = knowledge-point id (`MA.Y2.NPV.2.k1`). `src/curriculum/aliases.json` maps `NPV.2-u1…u6` to `MA.Y2.NPV.2.k1…k6`.
- Rep tags now use the SPEC vocabulary: `base10` → `base-10`, `place_value_chart` → `place-value-chart`, `part_whole` → `part-whole`, `symbolic` → `symbols`.
- `src/core/events/migrate.ts` is pure and idempotent.
- `LocalStorageEventLog` copies `tutor.events.v1` into `tutor.events.v2` with ids and reps rewritten. **v1 is left in place as a backup.** Aliases are applied again on every load, so later renames in the map carry progress forward.
- `computeMastery` also resolves old ids through aliases, as a second safeguard.
- "Reset progress" in Grown-ups clears both v1 and v2, so a reset log can't be imported again.

### 3. No registries kept in sync by hand
- These are all found automatically with `import.meta.glob`:
  - **Packs** (`.ts` exporting `pack`, or `.json`)
  - **Generators** (`src/core/items/generators/*.ts`)
  - **Scenes** (`src/scenes/library/*.tsx`)
  - **Widgets** (`src/widgets/kinds/<type>.tsx`)
- Removed: the `EMITS` test mirror, the import list in `content/index.ts`, the `SceneName` union and the `tryTogether` switch. Parent tips are now a pack field, `parentTip`.
- `src/catalog.ts` validates every pack when it loads. Invalid packs are dropped and reported in Grown-ups → Content and the dev console, and `npm test` fails.
- The planner skips units with no pack and reports them (`eligible().noContent`). It also looks through prerequisites that have no content.
- The session no longer throws on a missing pack.
- **Bug found with the real map, fixed:**
  - Before: a unit whose only prerequisite had no content went to `step_back` after an all-wrong check. Nothing could be relearned, so the child looped forever.
  - Now: `check` steps back only to prerequisites that can be taught, and otherwise teaches. The step-back targets are logged on the event (`stepBackTo`).
- Indexed `getUnit`/`unitsInOrder`: the old linear `find()` inside the mastery fold would have been O(events × units).
- The parent report lists only units that have content or activity.

### 4. Generic content machinery
- **`template` generator.** Items are declared as data:
  - vars: `int` range with `step`/`not`, `choose`, or an expression
  - per-band overrides (`bands`), constraints (`where`), an answer expression, an optional `check`
  - misconception rules as data: `{id, when: "response == a - b"}` or `{id, equals}`
  - choice and card lists given as plain values, then shuffled
- `src/core/items/expr.ts` is a small safe expression language: no `eval`, own-property lookups only, and an allow-list of functions.
- **Answer types and grading:**
  - number (with tolerance; numeric strings and "1,250" are accepted)
  - text (normalises case, spaces, hyphens, curly quotes and punctuation; `accept` lists alternatives)
  - choice, multi-select set, ordered list (one adjacent swap counts as a near miss), pairs, coordinates
  - tens/ones (standard form, as before)
  - per-blank checks
- The default check comes from the widget type. The original items grade exactly as before.
- **Typed params checked at load:** every scene, widget spec, visual and generator declares a schema (`src/core/schema.ts`). Bad or unknown props fail validation and tests. Scenes no longer fall back silently to defaults (`num(props.n, 47)` is gone).
- **Scene templates usable by any unit:**
  - `Show` draws any visual (blocks, chart, part-whole, number line, ten frame, objects, array, equation, text).
  - `Caption`
  - `NumberLineJump`
  - `PlaceValueChart` now takes `hundreds`.

### 5. Baseline bugs fixed
- `NumberView` showed only two digits (100 appeared as "10"). It now shows any number of digits, coloured by place, including minus and decimals.
- The keypad was capped at 3 digits. The cap is now `maxDigits` (default 6), with optional minus and decimal keys.
- `numberToWords` only went to 100. It now uses British English up to 999,999,999,999 ("three hundred and five", "two thousand and twenty-four", "minus three").
- Added a hundreds column to the chart, hundred flats to the blocks view, and a hundreds stepper to `base-10-build`.
- Part-whole now takes 2–4 parts.
- Choice options now draw their `visual`.

### 6. Widget framework
- `WidgetSpec.type` uses the SPEC interaction names.
- Old names (`number`, `choice`, `build`, `bundle`, `tens_ones`) are renamed when packs load and when items are generated.
- The registry is keyed by type. Unknown types render a **Placeholder** with a Skip button: the item is logged as `item_skipped`, and no answer is faked.
- Items whose widget isn't built are filtered out when items are selected. Unbuilt widgets used in an episode's your-turn give a validation warning, not an error.
- **Built (13):** `number-entry`, `single-choice`, `multi-choice`, `true-false`, `text-entry`, `fill-blanks`, `drag-order`, `drag-sort`, `match-pairs`, `number-line-place`, `base-10-build`, `other:bundle-tens`, `other:tens-ones`.
- The drag widgets work by tap-then-tap and also by HTML5 drag. Tap-then-tap is reliable on tablets for 6-year-olds.
- **Coverage against the real map:** 92.4% of knowledge points list at least one built interaction, and 69.9% list only built ones.

## Migration notes
- Children's progress migrates on first load (see 2). Nothing to do. To roll back, restore the snapshot: the old app still reads `tutor.events.v1`, which was not touched (progress made after the upgrade won't be there).
- **Pack authors:**
  - `unit` is now a knowledge-point id.
  - Widget names are the SPEC ones (old names still load).
  - Rep tags are SPEC names.
  - `schoolStep` moved to `meta.schoolStep`. The child-facing title can be overridden with `meta.title`.
- Code that imported `Y2_MATHS`, `PACKS` from `src/content`, `GENERATORS` from `core/items/generators` or `SCENES` should now import from:
  - `src/catalog.ts` (`CURRICULUM`, `PACKS`, `LOAD_REPORT`)
  - `core/items/registry.ts`
  - `scenes/registry.ts`
- `grade()` takes the item's widget into account (default check). `answersEqual(expected, response, check?)` has an optional third argument.

## Still unbuilt

**Interactions (25 of the SPEC's 36).** Usage counts are knowledge points in the current map that list each one:

| Interaction | KPs | Interaction | KPs | Interaction | KPs |
|---|---:|---|---:|---|---:|
| algebra-entry | 180 | equation-entry | 179 | label-diagram | 161 |
| highlight-text | 149 | table-fill | 102 | graph-read | 92 |
| chart-read | 87 | graph-draw | 70 | shape-draw | 64 |
| shape-pick | 57 | money-entry | 53 | audio-choice | 49 |
| word-build | 47 | sentence-build | 46 | number-line-read | 39 |
| plot-point | 39 | chart-build | 36 | measure-read | 31 |
| shade-fraction | 22 | coin-select | 10 | clock-read | 9 |
| clock-set | 9 | bar-model | 9 | array-build | 5 |
| tally | 2 | | | | |

Cheap next ones:
- `number-line-read` = `number-entry` showing a `number_line`.
- `equation-entry` is mostly `fill-blanks` or `number-entry`.
- `money-entry` = `number-entry` with `unit` and a £/p check.
- `chart-read` / `graph-read` = choice or entry once chart visuals exist.

The map also uses `other:place-objects` (12 KPs).

**Representations with no visual yet** (most-used first): text-passage beyond plain text, diagram, picture, table, coordinates/grid, shape-2d/3d, line-graph, bar-model, bar-chart, fraction-shape/wall, venn/carroll, clock, coins, thermometer/ruler/scale/jug, pictogram, tally-chart, block-diagram, pie-chart, audio. Each new visual goes in `views.tsx`, `VISUAL_SCHEMA` and the `Visual` union. It is then available straight away in widgets and in the `Show` scene.

**Other gaps:**
- No shared misconception library (packs still copy `swap_tens_ones` and others).
- Fluency timing (`ms`) is still not used.
- Visuals are a closed TS union (they are validated at runtime, but adding one means touching three places in one area).
- Episode `seconds` is not synced to TTS.

## Decisions needed
1. **Import the real map now?** The trial was clean. Recommendation: import `maths/r..y3` now and the rest once the mapping agents finish. `english/y13` currently has 0 objectives.
2. **Placement / year group.** The planner starts at the lowest year that has content. With content in several years, a Year 2 child would start at Reception. This needs a year-group setting (the design mentions it) and a placement check, so that the planner can skip already-known lower years.
3. **Subject order and interleaving.** The order is year → subject → file, and the picker takes the first unit. Once English and Science have content, decide whether the child chooses, or whether subjects rotate.
4. **Bundle size.** The full map is about 1.9 MB of JSON, all loaded at startup. That's fine for now. Later, load per subject/year (lazy glob plus an async catalog).
5. **Our `other:` interactions.** `other:bundle-tens` and `other:tens-ones` need to be either added to the SPEC vocabulary by the lead or folded into `base-10-build` / `fill-blanks`.
6. **Authoring format.** JSON packs work end to end (`tests/fixtures/demo-pack.json`). Should new packs be JSON-only, so that reviewers who aren't developers can edit them, with TS kept for code generators?
7. **Unbuilt widget priority.** The usage table suggests `equation-entry`/`algebra-entry` (KS3–5 maths), `label-diagram`/`highlight-text` (science and English), and charts/graphs.

---

# Round 2: map import, content:check, placement (2026-11-28, evening)

 A widget engineer was editing `src/widgets`, `src/visuals`, `src/core/grader` and `src/core/content/{types,schemas,widget-specs,…}` at the same time. I didn't touch those files, apart from removing one alias line of mine from `schemas.ts` that clashed with their plain-name mapping.

## Results
- `npm test`: **324 passed** (12 files, including the widget engineer's new tests). `npx tsc --noEmit` and `vite build` were both green at my last run. The build splits the map into one chunk per year file.
- `npm run content:check`: 64/64, including the content author's four `MA.Y2.NPV.4.k1–k4` packs.
- Scripted browser check (after restarting the dev server once the widget engineer had finished the Gallery rename): an old profile with no year was treated as Y2. The placement quick check probed `MA.Y2.NPV.2.k1` and `MA.Y2.NPV.4.k1`, found no gaps, and logged `placement_done`. The child then went on to normal planning (k1 check → known), and Grown-ups showed the "Which school year?" card.
  - Grown-ups → Progress listed the 10 taught units. Saving "Year 3" on the school-year card stored `year: "Y3"` on the profile and removed the card.

## What changed
1. **The map is imported:** `src/curriculum/data` now has 39 files: 1,964 objectives and 4,946 knowledge points, with 0 loader problems. The fixture has been replaced.
   - The 670 `"source": "nc-only"` knowledge points load and are flagged `ncOnly`.
   - English Y13 (`same_as_year: Y12` + 46 `knowledge_point_refs`) loads as `curriculum.yearRefs`. A Y13 child's scope treats those Y12 knowledge points as Y13.
   - Vocabularies follow the updated SPEC (`place-objects`, `bundle-tens`, `tens-ones`, plus 7 new representations). `other:<plain name>` is folded to the plain name.
2. **Lazy loading per subject:** `loadCatalog(subjects)` → `loadCurriculum(subjects)` uses a lazy `import.meta.glob`, so each year file is its own chunk. Maths loads on its own; English and science load only when switched on.
   - Per-year lazy loading is not done: prerequisites, step-back and the year ceiling need neighbouring years. It is possible later if maths alone (about 1 MB) gets too big.
   - Pack files are still bundled eagerly (they are small). Packs for subjects that aren't loaded are skipped, not rejected.
3. **JSON-only packs:**
   - The six original packs were converted to `src/content/packs/npv2/k1–k6.json`. A test confirmed each normalises to exactly the same pack as before, and then the `.ts` files were deleted.
   - Widget names are the plain ones (`bundle-tens`, `tens-ones`).
   - The loader now reads only `packs/**/*.json`, so `packs/MA/Y2/` is picked up.
4. **`npm run content:check`** (`VITE_CONTENT_STRICT=1 vitest run tests/content.test.ts`; filter with `-- -t <id>`):
   - It checks every subject and generates 60 samples per item spec and band.
   - Items must generate and grade their own answer as correct.
   - Each template misconception rule's **`example`** (an expression giving a wrong answer, e.g. `"a - b"`) must be recognised by that rule in at least one sample.
   - In strict mode warnings fail too: a rule with no example, unbuilt widgets, old ids.
   - "Misconception never raised by an item" is informational only. The original k2 pack defines `drop_zero` for an episode.
5. **Placement** (`src/core/session/placement.ts`):
   - Profiles have `year`; Setup asks for it, with Year 2 as the default.
   - Existing profiles get a one-off "Which school year?" card in Grown-ups → Progress, and use Y2 until a year is chosen.
   - In the first session for a given year and set of subjects, a quick check runs: at most 10 items, one per unit.
   - It starts at the year's entry units (taught units with no taught prerequisite in that year). If that year has no content, it uses the nearest earlier year that has some.
   - A wrong answer steps back through the unit's taught prerequisites. A wrong answer below the child's year is logged as a `placement_result` gap. It stops early when nothing is left to probe.
   - Changing the year runs it again.
6. **Year-qualified scheduling** (`src/core/planner/scope.ts`, passed in as `SessionDeps.scope`):
   - Earlier years are assumed known, unless a gap was found or the unit was already started.
   - A check that steps back to an assumed-known earlier-year prerequisite now marks it as a gap. Before, that would have looped.
   - The year ceiling starts at the child's year and rises one year at a time, only once every taught unit up to the ceiling is secure. A Y2 child can't be offered Y7 content until all taught content up to Y7 is secure (tested).
   - Subjects: maths always. English and science only with the Grown-ups → Settings toggle "Show English and science (preview)", which is off by default.
7. **Dev robustness:** the loaded catalog is kept on `globalThis`, so a hot reload of `services.ts` (set off by edits elsewhere) doesn't leave Grown-ups empty.

## Migration notes
- Existing children: the event log is unchanged. Their profile gains `year` once a grown-up picks one (until then Y2 is used). The first session after this upgrade runs the quick check once.
- Packs: `.ts` packs no longer load. Write JSON. Give every template misconception rule an `example`.
- Engine tests use only the six original packs, so new content can't change those behaviour tests. Content is covered by `content.test.ts`.

## Open
- The quick check gives one item per unit. A slip shows up as a gap, which costs at most one extra unit; there is no second probe.
- Probes that come out "known" aren't recorded as mastery. At-year units still run their own check stage, and that stage skips teaching when the child already knows it.
- The year ceiling counts "taught units". As content grows, the ceiling will rise more slowly. That is intended.
- Picker and subject interleaving: maths first, by map order. Interleaving English and science is still open, for when the toggle is in use.

# Widgets: every SPEC interaction built (2026-11-28, night)

Widget engineer.

## Results
- **All 39 SPEC interactions now have a widget.** No interaction in the map falls back to the placeholder (the placeholder remains for unknown `other:` types).
- `npm test`: **497 passed** (15 files) at my last run, including 4 new widget files with 210 tests. `npx tsc --noEmit` and `npm run build` are green.
- **Gallery:** open `?gallery` (add `&w=<type>` to jump to one) or go to Grown-ups → Widgets. Each of the 39 widgets has a demo item, written as template pack data (`src/widgets/gallery-demos.ts`), and is graded by the real grader. The gallery shows the result, the item as data, a "New numbers" button and a primary/secondary styling switch.
- **Browser check** (my own Chrome tab, closed afterwards; dev server on :5189, stopped):
  - All 39 render with no console errors and no horizontal overflow at desktop width.
  - Driven through the real DOM:
    - clock-set: a real pointer click at 9 gave 11:45, five "hour on" taps gave 4:45, graded correct.
    - algebra-entry: "3x+3x+7" was graded wrong (not simplified) and "6x + 7" right.
    - highlight-text, place-objects (fair share) and shade-fraction were each graded correct.
    - Secondary styling appeared automatically for the Y11 demo.

## What's built
Common to every new widget:
- an optional `show` visual
- a touch target of at least 56px (primary) or 46px (secondary)
- keyboard use: buttons, arrow keys on sliders, grids and passages, and physical-keyboard typing on the number pad, time and money entry
- a params schema checked when the pack loads
- `answerProblems` consistency checks between the spec and its answer
- a default check, which may depend on the spec

| Widget | Key params | Answer → default check |
|---|---|---|
| `number-line-read` | `line {min,max,step,labelEvery,arrow,marks}` + respond¹ | number / choice / text |
| `chart-read` | `chart: Visual` + respond¹ | number / choice / text |
| `graph-read` | `graph: Visual` + respond¹ | number / choice / text |
| `measure-read` | `instrument: Visual` + respond¹ | number / choice / text |
| `clock-read` | `time {h,m}`, face², `options?` | `{h,m}` → **time** (12-hour unless `hour24`), or choice |
| `clock-set` | face², `step` (minutes, default 5), `start?` | `{h,m}` → **time** |
| `coin-select` | `coins` (pence), `unlimited?`, `showTotal?`, `fewest?` | coins picked → **total** (= expected pence; `fewest` also checks the coin count) |
| `money-entry` | `unit: "£" \| "p"` | **pence** (an integer: £3.45 → 345) → number |
| `shade-fraction` | `shape rect\|circle\|bar\|grid`, `parts`, `rows?`, `preset?`, `exact?` | `{n,d}` → **fraction** (by value: 6/8 = 3/4) |
| `table-fill` | `header?`, `rows` (null = blank), `input` | one entry per blank, row by row → list |
| `shape-pick` | `shapes [{value, label?, visual}]`, `multiple?` | choice / set |
| `array-build` | `maxRows`, `maxCols`, `orientation` | `{rows,cols}` → **array** (4 × 3 counts for 3 × 4 unless `exact`) |
| `bar-model` | `bars [{parts [{value\|null, size?, label?}], total?, label?}]` | blanks in reading order → list |
| `tally` | `rows [{label, start?}]` | count (one row) / counts → number / list |
| `chart-build` | `chart bar\|pictogram\|block\|dot`, `categories`, `max`, `step?`, `key?`, `start?` | values → list |
| `plot-point` | `grid`³, `count?`, `labels?`, `snap?` | `{x,y}` → point; several → **points** |
| `graph-draw` | `grid`³, `mode line\|points`, `count?`, `join?` | points → **line** (every point on the expected line, at least 2) / points |
| `shape-draw` | `grid`³, `closed?`, `maxPoints?`, `match?` | corners → **polygon** (exact / translate / congruent, or properties: `sides`, `area`, `perimeter`) |
| `equation-entry` | `keys?`, `vars?` | text → **equation** (number sentences: true and the same numbers; with letters: the same solutions; `solvedFor`) |
| `algebra-entry` | `vars`, `form any\|expanded\|factorised\|simplified`, `prefix?` ("y ="), `keys?` | text → **expression** (equal at sample points, plus the form) |
| `highlight-text` | `text`, `unit word\|sentence\|segment` (segments split on `\|`), `multiple?`, `punctuation?` | unit index `"3"` → choice / set |
| `sentence-build` | `cards` (spare cards allowed) | tiles → **joined** (sep " ", punctuation attached; `accept` takes other orders) |
| `word-build` | `tiles` (letters or graphemes), `slots?` | tiles → **joined** (sep ""; use a `list` check to require graphemes) |
| `label-diagram` | `base: Visual`, `targets [{value, x%, y%}]`, `labels` (spares allowed) | pairs |
| `audio-choice` | `say`, `autoplay?`, options may have their own `say`, or respond¹ | choice / number / text |
| `place-objects` | `zones [{kind ten-frame\|plate\|box\|row, label?, start?, capacity?}]`, `pool?`, `shape?` | count / counts per zone → number / list (use `total` for "any split") |
| `bundle-tens`, `tens-ones` | renamed from `other:bundle-tens` / `other:tens-ones` | unchanged |

Notes:
1. Respond: `options` → tap one (choice); `input: "text"` → type (text); otherwise the number pad, with `unit`, `allowDecimal`, `allowNegative` and `maxDigits` (number).
2. Face: `style analogue|digital|both`, `hour24`, `ampm`, `numerals arabic|roman|none`, `ticks`.
3. `grid`: `{x:[min,max], y:[min,max], step, labelEvery, axes, dots, points, lines, polygons}`.

**Visuals** (`src/visuals`, in the `Visual` union and in `VISUAL_SCHEMA` → available to every widget, as option pictures, and in the `Show` scene):
- `clock`, `coins` (UK 1p–£2 to relative size; £5–£50 notes)
- `fraction` (rectangle, circle, bar, grid such as a 100-square), `fraction_wall`, `bar_model`
- measuring: `ruler`, `scale` (dial), `jug`, `thermometer` (negatives), `protractor`
- charts: `bar_chart` (vertical, horizontal or grouped), `pictogram` (key, part symbols), `tally_chart`, `block_diagram`, `dot_plot`, `pie_chart`, `line_graph` (several series, gaps), `stem_leaf`
- tables and sets: `table`, `venn` (2 or 3 sets), `carroll`
- `grid` (coordinates, square or dot grid, with points, lines and polygons)
- `shape` (22 2D and 10 3D shapes; hidden edges dashed)
- `passage`
- `diagram` (simple SVG drawn from data: rect, circle, ellipse, line/arrow, path, polygon, text). Science diagrams can be authored without image files.
- `picture` (same-origin path or a `data:` image only), `audio` (a speaker button), `row` (visuals side by side)

**Answer kinds added** (additive; `src/core/grader`): `time`, `total`, `fraction`, `array`, `points`, `line`, `polygon`, `expression`, `equation`, `joined`. `list` gains `accept`. New answer shapes: `Time {h,m}`, `Fraction {n,d}`, `Dims {rows,cols}`, `Point[]`. `inferCheck` knows all of them.

**Expression functions** for templates (`expr.ts`):
- answer shapes: `time(h, m)`, `frac(n, d)`, `dims(r, c)`, `pt(x, y)`, `tensOnes(n)`
- text: `money(p)` ("45p", "£3.45"), `pad2(n)`

**Styling scales by year.**
- `Widget` takes `level`, and `levelForUnit(id)` gives Year 7+ the "secondary" level: system font, square corners, no chunky shadows, smaller type, targets of 46px or more. Reception–Y6 keep the primary styling.
- `SessionScreen` passes the level from the item's knowledge point. That is a one-line change.
- Episode your-turns stay primary, because the player doesn't know the unit.

## Framework changes
- Widget specs added in this round live in `src/core/content/widget-specs.ts`, which is merged into `WIDGET_SPECS`. Visual schemas moved to `visual-schema.ts`, which `schemas.ts` re-exports.
- `WidgetSpecDef.check` may now be a function of the spec, and `defaultCheck` builds it. Template `toAnswer` uses it.
- `show` is now **optional on every widget**, the original 13 included, and `VisualView` accepts `undefined`. This came from a new content pack (`MA.Y2.AS.1.k3`) that omitted `show` on `number-line-place` and was being rejected. It loads now.
- **Renames:**
  - `other:bundle-tens` → `bundle-tens` and `other:tens-ones` → `tens-ones`, now that the SPEC lists them.
  - `other:place-objects` → `place-objects`.
  - The old names still load through `LEGACY_WIDGET_TYPES`; the `LegacyWidgetSpec` type covers them in `YourTurn`.
  - `vocab.ts` has been updated to the new SPEC lists.
- The number pad now also takes physical-keyboard digits, Backspace, Enter, "-" and ".".
- **UI touched (small):**
  - `main.tsx` (`?gallery`)
  - `ParentPage.tsx` (Widgets tab)
  - `SessionScreen.tsx` (level)
  - `tests/helpers.ts` (`alwaysWrong` knows the new answer shapes)
  - `tests/items.test.ts` and `tests/content.test.ts` (new names, optional `show`)

## Known limits
- **Audio** uses browser speech synthesis. Isolated phonemes (/s/, /sh/) are unreliable in TTS, so authors should write `say` as a word or a spelled sound ("sss"). Audio can't autoplay before the first tap on iOS.
- **Algebra/equations:**
  - Equivalence is numerical: 10 sample points, with roots searched on [−25, 25].
  - Not supported: complex numbers, inequalities, ±, and functions beyond sqrt, sin, cos, tan, ln, log, abs and exp.
  - "Simplified" is a heuristic: no brackets, no repeated like terms, one coefficient per term. It doesn't judge forms such as simplified fractions.
  - Repeated roots (x² = 0) are found only if a sample point happens to land on them.
  - Number sentences accept the same fact family (7 − 5 = 2 for 7 − 2 = 5), which is intended.
- **shape-draw** joins vertices with straight sides only. It has no compass or ruler constructions, no curves and no free-hand drawing; the 64 "construct…" knowledge points need data-drawn diagrams and choices, or a future construction tool. Reflection and rotation tasks work: set `match` to "exact" and give the image's corners.
- **graph-draw** handles straight lines and plotted points; curves are plotted as points (`mode: "points"`, `join`). There are no sketch-the-shape answers.
- **label-diagram** needs a picture: a data-drawn `diagram`, or files the content team adds under `public/`. Neither the map nor I supply science artwork.
- **Drag:**
  - The clock hands and chart columns respond to pointer drag or tap.
  - Every other "drag" widget is tap-then-tap. That works best for small hands and for keyboards.
  - I tested gestures with real clicks and DOM events, not on a physical iPad.
- **Accessibility:**
  - Controls have roles and labels, and the passage, grid and clock are reachable by keyboard.
  - It hasn't been tested with VoiceOver.
  - In the grid input, points are announced through the `aria-label` summary.
- The gallery's demos use made-up knowledge-point ids (for the level and a realistic look). They aren't content packs and aren't checked against the map.

---

# Round 3: format gaps from the Y2 pilot (2026-11-28, late)

Platform agent. I now own `src/widgets`, `src/visuals` and `src/core/grader` too. `tests/items.test.ts` was not changed.

## Results
- `npm test`: **1,918 passed** (17 files; 14 new tests in `tests/round3.test.ts` and 40 in `tests/show-scene.test.ts`).
- `npm run content:check`: 1,054/1,054.
- `research/content/tools/sweep.sh`: 0 problems and 0 warnings at 5, 20, 25 and 60 samples (169 packs).
- tsc and `vite build` are green.
- No pack needed migrating: every change is additive.
- **Browser check** (my own tab, closed afterwards):
  - I opened the new `?storyboard=` view for 14 Y2 packs across strands: clock M.6.k2, coins M.3.k1, fractions EXT.1.k1 and k4, pictogram S.1.k1, tally S.1.k3, shapes GS.1.k1, number line and objects AS.1.k16, bar model AS.1.k13, ruler M.1.k2, timetable M.6.k4, jug M.1.k6, Venn GS.4.k5, grid GP.2.k3.
  - That is 101 beats, each rendered as a still with Remotion `Thumbnail` at its last frame, so the stills are drawn by the same scene components as the episode player.
  - None was blank. Every `Show` beat with a newer visual had drawn content, and the beats without a `.scene-visual` were all Caption or native text.
  - Screenshots are in `research/platform/round3-screens/` (clock, coins, pictogram, shapes, fractions, number line).

## Changes
1. **`Show` draws every visual.**
   - The original 11 still animate inside the stage SVG.
   - Every other `Visual` kind is drawn by the same `VisualView` the widgets use: clock, coins, fractions, wall, bar model, gauges, charts, table, Venn, Carroll, grid, shape, passage, diagram, picture, audio, row. It sits in an HTML layer over the stage, is scaled to fill a 1060×560 box (`FitBox`) and fades in.
   - `ShowContent` is exported for testing. `tests/show-scene.test.ts` renders every kind in `VISUAL_SCHEMA` (samples are harvested from the packs, plus hand-written ones for unused kinds) and fails if any is blank. A new visual without a sample fails the test.
2. **Start-up validation matches `content:check`.**
   - `loadCatalog` validates structurally only (`samples: 0`): pack schema, units, generators, params, the misconceptions each generator can raise, representations (from `GeneratorDef.reps`), scenes, episode widgets.
   - Sampling is now `content:check`'s job. For every rule that hasn't yet met a case where its example is wrong, it keeps generating items (up to 4,000 more per spec) and still fails if the example is never recognised.
   - Tested: a rule that only applies when `a == 47` passes with 5 samples and loads at start-up.
   - `selectItems` skips a template that throws, so a bad item can't crash a session.
3. **Bands by stage** (`BAND_PLAN` in `stages.ts`): check at 2, practice 1, 1, 2, 2, quiz alternating 2/3, re-check 3. A spec's fixed `band` still wins.
4. **`equation-entry` structure.** The `equation` check takes these options (implemented in `sentenceFormOk` in `algebra.ts`):
   - `operation`: the response must use it ("uses × not +", "write the subtraction")
   - `sameOperation`
   - `sameOrder`: each side reads exactly as expected, sides may swap ("write the turnaround")
   - `notSameAs`: true sentences that don't count
   - The parser also accepts "1/2 of 6 = 3" (`of` = ×) and `½` (fraction slash).
5. **Expression language** (additive):
   - object literals; `.field` and `[index]` access (negative indices count from the end)
   - list + list concatenates
   - escaped quotes in strings
   - `concat`, `repeat`, `indexOf`, `slice`, `insertAt` (right answer at a random index), `keys`, `upper`, `lower`
   - per-element `map`, `filter`, `count`, `any`, `all` with `it`/`i`
   - A whole-string `"{{…}}"` with an object literal builds a visual per item; `"{{0}}"` is still the literal blank.
   - Template `check` is interpolated, so `accept` lists can be generated.
6. **Picture cards.** Cards in `drag-order`, `drag-sort` and `match-pairs` are `{value, label?, visual?}`; a card needs a label or a visual. `CardFace` draws the picture and/or the text. `label-diagram` labels stay text.
7. **Storyboard view:** `?storyboard=<kp>[,…]`, also linked from Grown-ups → Content. It shows every beat as a still, with lines and your-turn widgets. Meant for reviewers.

`research/content/AUTHORING.md` is updated in §3 (`Show`), §4 (expressions, cards, check, bands, idioms), §5 (`equation-entry`), §6 (rare-case rules) and §10.

## Not done / open
- From the pilot list:
  - `base-10-build` starting blocks
  - `fill-blanks` accepting either valid order
  - a shared misconception catalogue
  - the missing visuals (hundred square, crossed-out objects, balance, …)
  - a "combine into a ten" scene
- In `Show`, a `row` of `objects` draws each item at its own size, so groups with different counts look uneven. This is cosmetic.
- The storyboard's your-turn widgets are scaled down and can overflow their card. That's cosmetic in a review-only view.
- I verified the episode player itself through the same scene components, as stills. I didn't watch a live animated episode in a foreground tab.

---

# Round 4: lints, shape library, band-aware place value (2026-11-28, night)

Platform agent. These are engine changes only; the content author was fixing packs at the same time and I didn't edit any pack.

## Results
- Passing: `npm test` 1,956/1,956 (19 files; new: `tests/lint.test.ts`, `tests/shapes.test.ts`), tsc, `vite build`, and `sweep.sh` (0 problems and 0 warnings at 5, 20, 25 and 60 samples).
- **`npm run content:check` now fails on purpose:** 169 of the 1,054 checks fail, from the new lints. The content author is fixing the packs.
  - The report is `research/content/lint-report.md`: `npm run content:check -- --lint-report research/content/lint-report.md`.
  - At my last run, packs flagged per lint (the counts were falling while the author fixed packs):

| Lint | Packs | Findings |
|---|---:|---:|
| form-check | 15 | 19 |
| rule-overlap | 98 | 243 |
| plus-minus-one | 8 | 10 |
| band3-easy | 150 | 355 (276 specs where band 3 is exactly band 2; 79 where it differs but isn't measurably harder) |
| blocked-phrase | 5 | 6 (the npv2 `meta.schoolStep`s) |

## Changes
1. **Lints** (`src/core/content/lint.ts`). They run only in content:check (`ValidateContext.lint`), never at app start-up. Each finding is a warning prefixed `lint:<code>:`.
   - `form-check`: equation-entry with no `check`. Opt out with `"anyTrueSentence": true`.
   - `rule-overlap`: a rule's `example` equals answer ± 1 or a shown number for some sampled numbers. "Shown" means the prompt, the voice line, and the widget's picture, count or target. Opt out with the rule flag `"overlapOk": true`.
   - `plus-minus-one`: the same id fires for both answer + 1 and answer − 1.
   - `band3-easy`: band 3 gives the same items as band 2 (same seed), or its mean `difficulty()` is less than 0.05 above band 2's.
     - The measure adds up: size, crossing a ten, extra steps, how close the numeric distractors are, and the zero and swap traps. It is documented in the code and in AUTHORING §6a.
     - `"band3Trap": "…"` (or `GeneratorDef.band3Trap`) silences only the "not measurably harder" case.
   - `blocked-phrase`: any pack string containing a line of `research/content/blocked-phrases.txt`. It holds the 5 White Rose Y2 small-step titles the review found.
   - `npm run content:check` is now `scripts/content-check.mjs`. It sets strict mode, and `--lint-report <file>` writes a Markdown report (counts per lint, then findings per pack).
2. **Shape library:**
   - The kite no longer has a right angle (the old top corner was exactly 90°).
   - Flat-faced solids are drawn from edge data, every edge once, hidden ones dashed. The hexagonal prism now shows all 18 edges, 5 of them hidden.
   - `SHAPE_FACTS` (`src/core/content/shape-facts.ts`) holds the house facts, and `shapeFact(name, key)` exposes them to templates.
   - `tests/shapes.test.ts` derives sides, right angles and parallel pairs from the 2D coordinates, and edges, vertices and faces (Euler) from the solid data, and compares them with the facts. Before this round's fix, the kite and the prism both failed it.
3. **Band-aware place-value generators.** Band 2 and no band are number-for-number the old behaviour, and `tests/items.test.ts` is unchanged.
   - Band 1 uses smaller numbers or the easier blank.
   - Band 3 forces the trap, for example ones > tens, the whole as the blank, breaking 2–3 tens, and 60–90 for teen/ty.
   - Each generator declares its `band3Trap`.
4. The `schoolStep` comment in `curriculum/types.ts` now says "our own words", not "White Rose small step".

AUTHORING.md: new §6a (the lint table, opt-outs, the difficulty measure), plus `shapeFact()` and the house shape conventions in §4 idioms.

## Notes / open
- `rule-overlap` is broad by design. It flags every rule whose wrong answer can equal a number on screen, including real "picked the number in the question" misconceptions; those take `overlapOk`.
- The difficulty measure is a heuristic. Expect some false "not measurably harder" findings for traps it can't see; those take `band3Trap`.
- The form-check lint flags every equation-entry without a check. It mentions form words from the prompt in its message, but doesn't use them to decide.
- Other review items are still open on the engine side: the decimal readout on 0–1 number lines (F.1.k5), a clipped rotated scalene triangle, and `timeInWords` in answerText. These are content-side (M.7.k3) or small engine fixes.

---

# Round 5: before the maths fan-out (2026-12-15)

Platform agent. These are engine changes, plus one id renamed in one pack (below).

## Results
- `npm test` passes 1,996/1,996 (20 files; new: `tests/round5.test.ts`). tsc, `vite build`, and `sweep.sh` (0 problems and 0 warnings at 5, 20, 25 and 60 samples) are all green.
- **`npm run content:check` passes 1,055/1,055.** All 175 existing packs pass, the round 4 and round 5 lints included. `research/content/lint-report.md` shows 0 findings for every lint and 0 registry problems.
- **Browser check** (my own tab, closed afterwards):
  - The storyboard showed two `Regroup` beats I added to a throwaway copy of the app (not to any pack). The final stills read "2 tens and 5 ones" (42 − 17) and "63" (38 + 25 with a new ten).
  - In the gallery, the base-10 demo "Here is 55. Take away 19." broke a ten (5|5 → 4|15). The add buttons were disabled ("only remove"). Taking away 1 ten and 9 ones left 36, which was graded correct.
- **Environment note.** The project folder is in iCloud with "optimise storage" on, and the disk is 95% full. macOS keeps evicting files, including `node_modules` and `src`, to cloud-only placeholders, and each read then waits for a download. Two consequences:
  - `tsc` stalled for 10 minutes.
  - One file read returned empty while its download was in flight.
  - So I ran every gate in a copy outside iCloud (rsync of the tree). Every edit was made in the real tree, and each write checked the file's size first.
  - Content agents will hit the same slowness. Pinning the folder ("Keep Downloaded") or freeing disk space would fix it.

## Changes
1. **`base-10-build` starting blocks.**
   - New params:
     - `start` (a number, or `{hundreds?, tens, ones}` such as 3 tens 12 ones)
     - `exchange` (buttons "1 ten → 10 ones" and "10 ones → 1 ten", and the same for hundreds; on by default with `start`)
     - `only: "remove" | "add"` (with "remove" a count can't rise except by an exchange, so subtraction has to be acted out)
     - `answer: "blocks"`, which grades the exact blocks left with `tens_ones`, so 63 counts only as 6 tens 3 ones
   - Validation checks that the start and the target agree with `only`.
   - The mat holds up to 9 hundreds, 19 tens and 19 ones. `exchange()` and `toBlocks()` in `BuildWidget.tsx` are pure functions, and tested.
2. **The `Regroup` scene** (`src/scenes/library/regroup.tsx`) is the generic "combine into a ten" scene. It starts with blocks on a mat, then animates up to 6 steps: `add`, `remove`, `make-ten` (ten ones slide together into a stick), `break-ten`, `make-hundred` and `break-hundred`.
   - The caption shows the blocks, the total or nothing.
   - The step list is simulated at validation, so a step that leaves −5 ones fails the pack.
   - The old `Exchange` scene is unchanged.
3. **Template helpers.**
   - `timeWords(h, m)` gives UK school phrasing: "quarter past", "twenty-five to seven", "thirteen minutes past seven", "one minute to eight"; hours are on a 12-hour face.
   - `timeDigital(h, m, 'ampm' | '24')` and `time24(h, m)`.
   - All of them also accept a time object `{h, m}`.
   - The remaining open format gaps from the pilot report:
     - **fill-blanks in either order:** `anyOrder: [[0, 1]]` (or `true`) on the widget or on a `list` check.
     - **combine into a ten:** item 2.
4. **Lint fixes.**
   - **rule-overlap "shown" numbers** no longer count layout or drawing settings: min, max, step, labelEvery, frames, sizes, diagram coordinates (only a diagram's text counts), colours (hex codes), picture paths, and the `coin-select` coin set.
     - Array rows and columns, pictogram keys and widget values still count.
   - **The difficulty measure** is now split into parts (`difficultyParts`). New parts:
     - reading traps (not, fewer, least, …)
     - an unknown that isn't last (`? + 4 = 9`)
     - closeness of text options
     - number of options
     - turned or irregular shapes, all-alike option pictures, part symbols in a pictogram
     - counting back
     - extra coins in a fewest-coins answer
     - non-unit fractions
     - a zero in the answer
     - carrying in a story or number-line calculation that isn't written as a sum
   - **The `band3-easy` rule** now passes band 3 when it is at least 0.05 harder in total **or on any one part**. A band 3 that forces one trap with smaller numbers is harder on that part.
   - **Effect on the `band3Trap` opt-outs:** 121 of the 269 specs that carry one now pass without it. The rest are traps only a person can see (similar-sounding words, unequal parts drawn). The opt-out and its reason string are documented in AUTHORING §6a.
     - Excluding layout numbers first exposed 3 packs that had been passing only because of diagram coordinates. The new parts cover them, so no pack needed a change.
   - **Strict `band`.**
     - An item spec is exactly `{generator, params?, band?}`, and `band` must be the integer 1, 2 or 3.
     - `band` inside `params` is an error that says where `band` belongs.
     - `bands` keys must be "1", "2" or "3", and may override only vars that `vars` defines.
     - All of these used to be silently ignored or skipped.
5. **Misconception registry.**
   - **`research/content/misconceptions.md` is now the registry.** `content:check` reads every table row whose first cell is a backticked id, with its "meaning" column. An id may be listed only once.
   - New lint `misconception-id`: a pack that uses an unregistered id fails.
   - Coordinators keep adding ids under `## <YEAR>` as FANOUT.md says, so they need no engine access.
   - **Seeding:** the existing table, plus 9 ids the round-1 fixes had added (in a new `## Y2` section).
   - **`added_tens_to_ones`** meant 42 + 5 → 92 in AS.1.k11 and 34 + 20 → 36 in AS.3b.k2. It now means the latter only. AS.1.k11's 5 uses were renamed to `added_ones_to_tens` (43 + 5 → 93), which is the same error. No other content changed.
6. **`npm run content:coverage -- --year Y3 [--kps file] [--subject MA] [--json]`** (`scripts/content-coverage.mjs`).
   - It reports have / missing, plus extras: files in `packs/<SUBJECT>/<YEAR>/` whose unit isn't a KP of that year, whose name doesn't match the unit, or that duplicate another pack's unit.
   - It also lists ids in `--kps` that aren't in that year.
   - It exits 1 when anything is missing or extra, so it works as gate step 1.
7. **Secondary survey:** `research/platform/secondary-gaps.md`, done by a sub-agent and spot-read by me.
   - Of 1,353 Y7–Y13 KPs, 1,042 are faithful today (335 of them only with hand-built figures or lookup lists), 298 are degraded and 13 are blocked.
   - The top gaps:
     - figures from data: 190
     - template maths functions: 165
     - fraction, mixed-number and ratio entry: 115
     - curve plots: 79
     - maths typesetting: 46
     - algebraic form checks: 38
   - The document also proposes a Round 6 order and lists map decisions.

`research/content/AUTHORING.md` is updated: §3 (`Regroup`), §4 (strict band keys, time helpers, `bands` rules), §5 (`base-10-build`, `fill-blanks` `anyOrder`), §6 (the registry), §6a (the new lint, the "shown" rules, difficulty parts, `band3Trap`) and §10. README now covers `content:coverage` and the registry.

## Notes / open
- The survey found an engine bug that is worth fixing before Wave C: `algebra-entry` never enforces `vars`, so `sec(x)` silently parses as s·e·c·x.
- An episode `diagnose` on `equation-entry` can still become unreachable once a form check is added, and nothing warns about it. That is not linted yet.


---

# Round 6: secondary maths tools (2026-12-15)

Built what `secondary-gaps.md` proposed for Waves C/D, in its ranked order.
- The work was done in a throwaway copy and synced in small, green steps while Wave A packs were being authored.
- All changes are additive. Pack-format semantics, lint thresholds and primary test expectations are unchanged; `tests/items.test.ts` and the packs were not touched.
- How to author with these tools: AUTHORING §11. Demos: the gallery's "Secondary maths features" (`?gallery&w=<key>`).

1. **Parser bug fixed: `vars` is now enforced** (`src/core/grader/algebra.ts`).
   - Before, `sec(x)` read as s·e·c·x and `arcsin(x)` as a·r·c·sin x. Now an unknown letter gives "isn't a letter in this question".
   - I audited every function name. The parser now knows sqrt, cbrt, sin, cos, tan, sec, csc/cosec, cot, asin/arcsin, acos/arccos, atan/arctan, ln, log, `log_b`, abs and exp. It also reads `sin^2 x`, `sin^-1 x`, `x⁻¹`, `∛` and `°`.
   - New options: `angle: "deg"` (exact at 30°/45° multiples) and `constants: ["c"]`. With constants, a "+ c" answer is graded up to a constant.
2. **Figures from data:** a `{kind: "figure"}` visual (`src/visuals/figure.tsx`).
   - It takes points in maths units, segments (ticks, parallel arrows, extend, arrowheads), polygons with side labels, circles, arcs and sectors, angle arcs and right-angle marks, north lines, labels and captions.
   - It does its own scaling and label placement.
   - The schema checks every referenced name.
3. **Maths library for templates:** 72 functions in `src/core/items/maths.ts`, merged into the expression language.
   - Older names win, so nothing existing changes.
   - Covers degree trig (exact), primes, HCF and LCM, fractions and ratio, rounding, standard form, surds, nCr, statistics, and polar/bearing geometry.
4. **`exact-entry` widget:** fraction, mixed, ratio, standard and surd formats.
   - New checks: `fraction` `simplest`/`mixed`, plus `ratio`, `standard` and `surd`, in `src/core/grader/exact.ts`.
   - Added to the interaction vocabulary: vocab.ts, SPEC.md and validate.py.
5. **Curves on `grid`:** `curves`, `asymptotes`, `shade`, `strips`, `circles`, `fit`/`yStep`, and `arrow` on lines (`src/visuals/plot.ts`).
   - Curves are sampled with the algebra parser and break at poles.
   - Sketch-select works through generated option graphs; no new widget was needed.
6. **The rest of the list:**
   - `algebra-entry` `mode: "solutions"`, with a `roots` check: ±, "or", "none", set equality.
   - `mode: "inequality"`, with an `inequality` check: chains, or/and, open and closed ends, in `src/core/grader/solutions.ts`.
   - `number_line` `intervals`.
   - `tree`, `box_plot` and `histogram` (frequency density) visuals, in `src/visuals/stats.tsx`.
   - The `rule` check, for any valid answer.
   - `number` `dp`/`sf`.
   - `shape-draw` `snap`.
   - `form: "completed-square"`.
   - `notSameAs` on expressions, so typing the question back fails. `content:check` checks that the answer passes its own form.
   - A constructions proxy demo: figure arcs plus a choice.
7. **Gallery:** `FEATURE_DEMOS` holds 22 keyed demos, plus an `exact-entry` entry in `GALLERY`. Every demo is tested over 40 seeds, both as data and as grading.
8. **Tests:** 7 new files, `tests/round6-*.test.ts`, with 124 tests. `show-scene` now has samples of the new visuals.
9. **Re-count:** `research/platform/secondary-recount.py`, with results in `secondary-gaps.md` under "Round 6 status".
   - On the same rules, degraded or blocked KPs fall from 434 to 190 (32% → 14%), and costly from 297 to 50.
   - Still open:
     - typesetting
     - 3-D solids and nets
     - 2-D regions
     - the remaining form checks
     - π, recurring and exact-trig formats
     - coordinate-pair solutions
     - drawing charts and intervals as answers
     - curve-fit
     - the full constructions tool
     - complex numbers

**Gates (xue, at the end):**
- tsc, build and `sweep.sh` (169 packs, 0 problems) pass.
- `validate.py all` reports 0 errors.
- The name grep is clean.
- vitest: 4,341 passed and 5 failed. content:check: 58 failed. All of these are Wave A packs still being written.
  - I re-ran the pre-Round-6 engine (snapshot `~/az/xue-snapshots/xue-2026-12-15-pre-round6.tar.gz`) on the same packs. Every failure also fails there, and Round 6 adds none.

---

# Round 7: early-years tools (2026-12-15)

Built for the format gaps in `research/content/ledger/R.md`. Everything is additive: packs that don't use these tools behave as before, and no primary lint, threshold or test expectation changed. Built in a copy (`~/az/xue-round7-work`) from the snapshot `~/az/xue-snapshots/xue-2026-12-15-pre-round7.tar.gz`, then synced in green steps while the Y1 and Y3 coordinators kept writing.

1. **Spoken and picture-only options.**
   - Options take `say` and `alt`, and `label` is now optional. A picture option needs `alt` or `say`; content check enforces this.
   - When any option has `say` (or `readOptions: true`), Pip reads each option after the prompt and highlights it. A tap or focus speaks it, a tap selects, and **Check ✓** answers.
   - Picture-only tiles are 240×180 and shrink to fit narrow rows.
   - This works on `single-choice`, `multi-choice` and `shape-pick`. `audio-choice` options still need `label`.
   - `speech.ts` gains `whenQuiet` and `readInTurn`. Any new `speak` stops a reading in progress.
2. **`shape-pick`.** Tiles are shuffled like options (`"shuffle": false` on the template keeps them in order), drawn at about 150 px, and take `say`/`alt`.
3. **Card audio.** `drag-order`, `drag-sort` and `match-pairs` cards, buckets and items take `say` and speak it when tapped.
4. **Picture set.** 78 original SVG pictures in `src/visuals/pictures.tsx`, with names in `src/core/content/picture-names.ts`, plus four new visuals:
   - `pictures`: count, colour, `crossed`, `sets`, `sequence` with a "?" box, and `named`. Layouts are row, grid, dice, ring and seeded scatter. Every size class uses a fixed canvas, so options are drawn to the same scale.
   - `picture_scene`, for position words.
   - `balance`, where the heavier side goes down.
   - `fingers`, 0–10.
5. **Flash.** `{kind: "flash", visual, ms, start?, again?}` shows a visual after **Look!** and hides it after `ms`. In an episode, a beat whose your-turn uses a flash plays with an empty "?" box (`src/core/content/flash-beat.ts`), so the picture isn't shown first.
6. **`touch-count`** (a new interaction, added to vocab, SPEC.md and `validate.py`):
   - Each tap marks a picture with the next number and Pip says it. Each picture counts once, and refs keep quick double taps from repeating a number.
   - Buttons are **Start again** and **Done**. The answer pad appears when all pictures are counted.
7. **Colour-blind-safe colour.** Every colour has its own texture, and `named` writes the colour name under each picture.
8. **Reception packs migrated (36 packs, each bumped to 0.1.1).**
   - Changes are limited to switching to these features.
   - **Letter labels:** A/B/C labels replaced by `alt`/`say` in N.1.k1–k3, N.1.k7, N.2.k1–k2, NP.2.k2, M.1.k1, M.1.k3, M.1.k5, EXT.2.k1–k3 and EXT.5.k1.
   - **Spoken options:** GP.1.k1–k3, NP.2.k1–k2 and M.1.k4. Their item says no longer list the options.
   - **Card `say`:** EXT.4.k2–k3, GP.2.k4 and NP.2.k4.
   - **Pictures, scatter:** N.1.k3–k4 and NP.1.k4.
   - **Pictures, crossed out:** N.3.k5, N.3.k6 and N.3.k10. N.3.k10 item 0 gained a `band3Trap`, because its band-3 difficulty had depended on the old diagram's numbers.
   - **Pictures, fingers:** N.1.k7.
   - **Pictures, everyday shapes:** GS.1.k2, GS.1.k6 and GS.1.k7.
   - **Pictures, position scenes:** GP.1.k1 and GP.1.k3.
   - **Pictures, balances:** M.1.k2 and M.1.k4.
   - **Pictures, cube train:** M.1.k5.
   - **Pictures, seasons:** EXT.4.k1.
   - **Flash:** N.2.k1–k2. **Touch-count:** N.1.k3–k4. **Textures and names:** GP.2.k1–k4.
   - **Kept as diagrams, because the set has no faithful picture:** hoop, shelf, slope, arrow, brick, feather, stone, pillow, scarf, lamb and pumpkin; containers where the fill level matters; equal parts; the plate (drawn as an oval); the book (too square for the square-versus-rectangle trap).
   - **Left alone:** EXT.3.k2 (an `audio-choice` limit).
9. **Gallery and tests.**
   - The gallery has a new "Early years features" section with 10 demos, plus `touch-count` in `GALLERY`.
   - Tests: new `tests/round7-early.test.ts` (23 tests). `show-scene` has samples of the new visuals. `round6-gallery` now loops over its own section.
   - `research/content/AUTHORING.md` has a new §12 and a pointer from §5.

**Gates (xue, at the end):**
- tsc, build and `sweep.sh` (169 packs, 0 problems) pass.
- `validate.py all` reports 0 errors.
- The name grep is clean.
- `content:check` 3,359/3,359.
- vitest: 5,470 passed and 5 failed. All 5 are `items.test` templates in Y packs still being written, and they also failed before Round 7 was synced.

## Notes / open
- In N.3.k6 item 1, a distractor was always drawn fully crossed out (`n - n - t`). It is kept as children saw it; the R coordinator should confirm the intent.
- Fixed after Round 7: a pack that fails to load (is rejected) no longer drops out of filtered runs. `content:check` widens any `-t`/`--testNamePattern` filter so "every pack file loads" always runs, naming each rejected file. It also names any pack file that isn't valid JSON before vitest starts (`scripts/content-check-filter.mjs`, tests in `tests/content-check-filter.test.ts`). Unknown widgets in templates and unregistered misconception ids don't reject a pack: they fail that unit's own tests, so a filter covering the unit catches them.
- Possible next steps:
  - `audio-choice` `alt`
  - a size option for `pictures`
  - more pictures: hoop, shelf, arrow, brick, feather, stone, scarf, lamb, pumpkin

---

# Round 8: written methods and KS2 tools (2026-12-15)

Built for the gaps in `research/content/ledger/Y3.md`, ahead of Wave B (Y4–Y6). Everything is additive: packs that don't use these tools behave as before, and no lint threshold or test expectation changed. Built in a copy (`~/az/xue-round8-work`) from `~/az/xue-snapshots/xue-2026-12-15-pre-round8.tar.gz`, synced in green steps while Y1 was still being written. AUTHORING.md §13 has the details; gallery section "Written methods and KS2 features".

1. **Written methods** (`src/core/items/written.ts`, new interaction `written-method` in vocab, SPEC.md and `validate.py`):
   - Six methods in UK layout: column add and subtract (exchange marks, crossing out, the small 1), short and long multiplication (placeholder 0), short (bus stop) and long division (remainders, "r n").
   - Widget: digit-by-digit answer boxes; ✓/✗ per digit is shown before the answer is submitted; `working: true` adds the working rows. Box counts don't give the answer's length or a remainder away.
   - The `written` visual and the `Written` scene (step-by-step animation).
   - Expressions `written`, `exchanges`, `writtenSlip`. Slips model the misconceptions (exchange dropped, smaller from larger, misaligned columns, missing placeholder, remainder dropped) for `equals` rules.
2. **Fraction number lines.** `denominator` and `mixed` on the `number_line` visual, `number-line-read`, `number-line-place` and **NumberLineJump**. Values may be `"3/4"` or `"1 1/2"`. `number-line-place` answers `{n, d}`, graded by value (2/4 = 1/2).
3. **Pounds and pence.** `money-entry` `unit: "£p"` (two boxes); coin totals as `"and"` ("£1 and 50p") or `"decimal"`; `money(p, 'and')`; `coinsFor(p)`.
4. **Exact blocks in episodes.** A `base-10-build` your-turn with `answer: "blocks"` grades the exact blocks (standard, or `blocks: {tens, ones}`), while `answer` stays the target, so the content test that the your-turn answer equals the target still holds unchanged.
5. **Shapes and opt-outs.** `symmetryLines` in the shape facts, with a test that each drawn shape has that many mirror lines. `overlapOk` and `anyTrueSentence` accept a reason string; `meta.optOutReasons` still works.
6. **Tests:** `tests/round8-tools.test.ts` (33) and `tests/round8-shapes.test.ts` (21); `show-scene` has `written` and fraction `number_line` samples. Gallery: `written-method` in `GALLERY` plus 10 KS2 demos.

## Notes / open
- Y3 packs that should switch (routed by the lead; not edited here):
  - written-method: AS.2.k6–k9, MD.2.k11, MD.2.k14
  - fraction lines: F.1.k2, F.3.k4–k5, F.4.k2, F.5.k2, F.5.k4–k5, F.6.k1–k4, F.6.k6
  - `£p` and "and" totals: M.3.k1, M.3.k4, M.3.k5, M.3.k9
  - your-turn exact blocks: AS.1a.k1–k2, AS.1b.k2–k4, AS.2.k1–k5, AS.2.k7, NPV.4.k5–k6
  - `symmetryLines`: EXT.3.k1–k3
  - optional: reason strings for the 42 packs using `overlapOk: true` / `meta.optOutReasons`
- Proposed registry ids (for the misconceptions owner): `columns_misaligned`, `no_placeholder_zero`.
- Not done: exchange marks the child writes aren't graded; long multiplication doesn't draw carries inside partial products; no decimals in written methods.

# Round 9: review lints and early-years tools (2026-12-15)

From `research/content/review-wave-a-r-y3.md`, `review-wave-a-y1.md` and the R/Y1 ledgers. Additive: existing packs behave as before, no lint threshold or test expectation changed. Built in `~/az/xue-round9-work` from `~/az/xue-snapshots/xue-2026-12-15-pre-round9.tar.gz`. AUTHORING.md §14; gallery section "Early years: spoken ends, towers, units, unmarked lines".

1. **Review lints** (`src/core/content/lint-review.ts`, `angles.ts`): `answer-set` (second right answer, duplicate or collapsing options; `isRight` key), `band3-trap` / `band3-unchecked` (`band3Trap` object form `{reason, when, rules}` sampled in band 3), `early-unspoken` (R–Y1 text options in any widget), `yes-no` (a yes/no line before a non-yes/no widget), `near-right-angle` (drawn polygons, 80–100° but not 90°). Review level: in the lint report, failing only with `content:check -- --strict-review`.
2. **Text answers:** a trailing full stop/!/? never fails (opt out: `keepFinalPunctuation`); `hyphens: "any"` with `keepPunctuation`.
3. **Speech:** text cards in drag-order, drag-sort, match-pairs and sentence tiles speak on tap (primary level); drag-order `ends` speak (`{label, say}` allowed); `readOptions` on clock-read and the respond widgets; audio-choice picture options with `alt`.
4. **No-symbol tools:** NumberLineJump `caption: "none" | "land"` and `hopLabels: false`; `unmarked` number lines; plot-point `readout: false`.
5. **Early-years objects:** place-objects `two-frames` and `tower` zones, zones lined up with an object, `cube` shape; `unit_measure` visual (cubes, paperclips, hands, straws; gaps/offset); gauge `numbers: false`; `pictures` `size` and `hoop`; a `hoop` picture; pictogram `pics`, table `rowPics`/`headerPics`.
6. **Coverage:** `content:coverage` lists missing KPs with their source (nc-only included) and takes `--year all`; `content:check -- --require-coverage <year>` fails on a KP without a pack.
7. **Shapes:** the library arrow's 81.8° tip is now 70°; a test checks no library shape at any rotation has a near-right angle that isn't a right angle in its facts.
8. **R packs switched** (authorised by the lead; versions bumped): NumberLineJump `caption: "none"`, `hopLabels: false` in N.1.k10, NP.1.k1, NP.1.k2, NP.1.k5, NP.1.k6, NP.3.k1, N.3.k10; spoken ends in NP.2.k4; sorting groups in hoops in GP.2.k4.
9. **Tests:** `tests/round9-review.test.ts` (33, including the 10 demos); `show-scene` samples for the new visuals.

## Notes / open
- Review-lint findings at sync (packs/findings; Y1 was still being edited), R · Y1 · Y2 · Y3:
  - answer-set: 1/1 · 0 · 7/7 · 1/1
  - band3-trap: 0 · 4/4 · 8/12 · 13/18
  - band3-unchecked: 41/64 · 88/198 · 123/269 · 128/288 (every string `band3Trap`)
  - early-unspoken: 7/18 · 41/88 (R–Y1 only)
  - yes-no: 1/2 · 35/35 · 85/86 · 73/74
  - near-right-angle: 2/5 · 6/15 · 2/3 · 1/1
- Coverage at sync: R 65/65, Y1 123/123 (MA.Y1.M.1d.k2 now has a pack), Y2 175/175, Y3 197/197.
- Not done: colour names in `picture_scene`; `unit_measure` is length only.
