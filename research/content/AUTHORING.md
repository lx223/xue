# Authoring content packs

The guide every content author (person or agent) follows. One pack teaches one knowledge point (KP). A pack is a JSON file: an animated teaching episode, a shorter reteach, item templates that code fills with numbers, and the misconceptions the items can spot.

Read first: `README.md` (Adding content), `research/platform/CHANGES.md`, `research/knowledge-points/SPEC.md`, and two finished packs: `src/content/packs/npv2/k3.json` (the original hand-made bar) and `src/content/packs/MA/Y2/MA.Y2.NPV.4.k3.json` (the pilot pattern, annotated at the end of this file).

Design principles that decide most questions:

1. **Concrete → pictorial → abstract.** Start with things, then the school picture (base-10, ten frame, number line, bar model), then symbols.
2. **Small steps.** One KP = one idea. If the episode needs two new ideas, the KP is too big: say so in your report, don't cram.
3. **The maths is the plot.** The story is a problem the maths solves. The child's theme only wraps it (`{items}`, `{setting}`); "your turn" screens show only the maths.
4. **Feedback reacts to what the child did.** Every wrong answer we can predict gets its own line. No generic "well done".
5. **No timers, no speed.** Never "quick!", "fast", "beat the clock", even in fluency KPs.
6. **Everything original.** See Copyright.

---

## 1. Recipe (per KP)

1. **Read what it is for** (maths, English and science): `npm run curriculum:brief -- <kp id>`. It gives the outcomes the lesson teaches, why each matters, the official words, and what comes before and after. For a new lesson, choose its outcomes first (`npm run curriculum:gaps` lists those with no lesson) and give their ids instead. Then **read the KP** in `research/knowledge-points/<subject>/<year>.json`: `title`, `description` (this is the brief), `prerequisites` (what you may assume), `interactions` and `representations` (what the map expects), `difficulty_band`, and the objective's `statement_text` (statutory, OGL: may be quoted).
2. **Plan in four lines** (in your head or scratch): what the child will be able to do at the end, that they couldn't before; the one idea; the concrete hook, which shows why it is worth knowing; the buddy's planted mistake (the most common misconception for this KP). If the quiz could be passed without being able to do the outcome, change the quiz. The "why" is for you: show it through the problem, and don't have Pip lecture about it.
3. **Write the pack** at `src/content/packs/<SUBJ>/<YEAR>/<kp id>.json`, e.g. `src/content/packs/MA/Y2/MA.Y2.NPV.4.k3.json`. Copy the skeleton in §9.
4. **Check it:** `npm run content:check -- -t <kp id>` (strict: warnings fail). While the app's curriculum doesn't contain your KP yet, use the research-map checker:
   `npx vitest run --config research/content/tools/vitest.config.ts` (env `ONLY=MA.Y2.NPV.4.` filters by id prefix: end an objective with a dot so `AS.1.` doesn't match `AS.1x`; results go to `research/content/tools/last-check.json`, or `last-check-<ONLY>.json` when filtered). Before calling a batch done, run `research/content/tools/sweep.sh`: it checks at 5, 20, 25 and 60 samples, the counts the app and the tests use (see §6, rare cases). It runs the same validator, plus: every misconception rule fires on some generated wrong answer and never on the right one; widget types with no component yet; KP interactions/representations your pack doesn't use.
5. **Fix until clean** (0 problems, 0 warnings). Scratch scripts go in your own subfolder of the scratchpad (`…/scratchpad/<batch>/`); parallel authors share its root. Read the review checklist (§8) once more.
6. Leave `"reviewed": false`. A person flips it.

**Year range card.** Stay inside the KP's year unless the KP is marked extension (`EXT`, off the default path). Year 2:
- whole numbers to 100; place value is tens and ones only (no hundreds flat, no HTO; `EXT.2` counting in hundreds is the exception)
- × and ÷: the 2, 5 and 10 tables in symbol-only items, products ≤ 100; counting in 3s is fine; 3 and 4 only with objects or arrays
- fractions 1/2, 1/3, 1/4, 2/4, 3/4 of a shape, set, length or quantity; no comparing other fractions
- time to 5 minutes; money in one unit (pence or whole pounds, no £2.50); no decimals
**A range card for every year (required).** No batch starts until its year has a card, written from the statutory text by the year coordinator. Cards in force: Y2 (above), Y1, Y4, Y5 and Y6 (below), Reception in `ledger/R.md`, Y3 in `ledger/Y3.md`. A card must:
- say which limits are for **recall** and which for **calculation** ("products ≤ 96 for table facts in symbol-only items; 2-digit × 1-digit to 999");
- state measure and money exceptions explicitly (Y3: g and ml to 2999 only when converting from kg or l). Check each year's statutory text for km, decimals, negative numbers and £.p notation; don't assume;
- say what "met" means: taught in the episode only, with no item spec;
- name the year's clock, unit and vocabulary words, matching the years either side.

Year 1 (from `ledger/Y1.md`, with review additions):
- counting, numerals, the hundred square, one more/less and counting in tens go to 100 where the KP says so; everything else stays within 20 (number line to 30)
- + and −: numbers and answers 0–20, including zero; signs + − = only; compare in words (no < >)
- × and ÷ in words or repeated addition, no signs; totals ≤ 20 (band 3 ≤ 30, in 2s, 5s, 10s); no counting in 3s or 4s, not even in a reaction
- fractions: half and quarter, in words; a half or quarter of a multi-part shape (2 of 8) only in band 3
- measures: comparison and non-standard units, counts ≤ 20; no cm, kg or l
- time: o'clock and half past, digital too; days, months, seasons; a.m./p.m. met only; durations ≤ 3 hours and never crossing 12; never timing the child. Say "the long hand, the minute hand" and "the short hand, the hour hand", as Y2 does
- money: totals ≤ 20p in bands 1–2 (band 3 ≤ 50p); never £ and p mixed; no change
- shapes: sides and corners (not vertices); "clockwise" is Y2; no coordinates
- language: prompts ≤ 8 words (max 10), spoken sentences ≤ 10 words (max 12)

Year 4
- whole numbers to 10,000, written without a separator up to 9999 and as "10,000"; negative whole numbers in counting and temperature only
- + and −: columns to 4 digits. × and ÷: recall to 12 × 12; written × to 3 digits × 1 digit; ÷ beyond the tables is an extension (`EXT.5`)
- fractions: denominators to 12, plus 100 for hundredths; + and − only with the same denominator; mixed numbers met as totals; no fraction × or ÷ beyond "a fraction of an amount" with a whole-number answer
- decimals: tenths and hundredths; compare only with the same number of places; rounding only from one place to a whole number
- measures: km/m, m/cm, cm/mm, kg/g, l/ml, whole numbers or one simple half ("1 1/2 km"); £.p notation is used; perimeter of rectilinear shapes with "2 × (length + width)" said in words; area by counting squares, no formula and no cm²
- time: 12- and 24-hour clocks, hours/minutes/seconds, years/months, weeks/days
- shapes: acute and obtuse by eye against a right angle, no degrees; coordinates in the first quadrant; translations in words ("3 right and 2 up")
- data: bar charts, pictograms, tables, time graphs; scales in 2s, 5s, 10s, 20s, 25s, 50s, 100s

Year 5
- whole numbers to 1,000,000, with commas from 10,000 on screen ("45,000"; 4500 has none); negative whole numbers in context and through zero; Roman numerals to M
- × and ÷: written × to 4 digits × 2 digits, short ÷ to 4 digits ÷ 1 digit; squares, cubes and primes to 100
- fractions: related denominators only (one a multiple of the other); fraction × whole number; no fraction × fraction, no ÷
- decimals: to 3 places; + and − to 3 places; × and ÷ only by 10, 100 and 1000. Percentages: as hundredths, and of the listed fractions; "a percentage of an amount" only through 1/2, 1/4, 1/5 and 1/10 equivalents
- measures: metric conversions to 3 places; imperial only as rough equivalents, always given in the question; area of rectangles in cm² and m² with "length × width"; volume by counting cm³ cubes
- angles in degrees, protractor to the nearest 5° (1° in band 3); angles at a point, on a line and in rectangles only, not in triangles (`EXT.6` excepted)
- reflection in lines parallel to the axes, translation in words; first quadrant only
- data: line graphs, tables, timetables

Year 6
- whole numbers to 10,000,000 with commas; negatives in context, difference across zero, and in the four quadrants
- × and ÷: 4 digits × 2 digits and ÷ 2 digits (long and short), remainders as whole numbers, fractions or decimals; order of operations with brackets, no powers in mixed calculations
- fractions: + and − with any denominators; proper fraction × proper fraction; proper fraction ÷ whole number; no ÷ by a fraction
- decimals: to 3 places; decimal × whole number and ÷ whole number with answers to 2 places; percentages of amounts; fraction, decimal and percentage equivalents
- ratio in words and as a : b; scale factors, whole numbers and simple halves
- algebra: letters for formulae, sequences and unknowns; "3n" is met with "3 × n" beside it; no negative solutions, no collecting terms beyond the KP
- measures: conversions to 3 places; miles and km as 5 miles ≈ 8 km; area of parallelograms and triangles; volume of cuboids in cm³ and m³
- geometry: angles in triangles, quadrilaterals and regular polygons, vertically opposite angles, parts of circles (no π); reflection in the axes
- data: pie charts, line graphs, the mean. Probability and the other averages only in `EXT`

In Years 4 to 6, "met" means shown in an episode only, with no item.

Time budget once you know the format: 10–15 minutes per KP. Don't polish one pack past the checklist while others have none.

---

## 2. Pack anatomy

| Field | Rule |
|---|---|
| `unit` | The KP id. The file name must be `<unit>.json`. |
| `version` | `"0.1.0"` for a first draft. |
| `reviewed` | Always `false` from an author. |
| `draftedBy` | Who and when: `"content agent (Claude), 2026-11-28"`. |
| `sources` | What you used: the statutory text, the KP description. Never name a publisher, even "structure only". |
| `meta.title` | Optional child-facing title, ≤ 6 words, if the map's title is too adult ("Tens first, then ones"). |
| `meta.schoolStep` | Optional: the school step in our own words. Never copy a scheme's small-step title (the parent page shows it). |
| `intro` | Pip's "today" line. One sentence, says the goal in child words. |
| `win` | Celebration, names what they can now do. May use `{name}`. |
| `parentTip` | One offline activity with household things, lower-case start ("Try together: " is prepended). |
| `episode` | `{ id, title, beats[] }` — the teach. §3. |
| `reteach` | `{ id, title, beats[] }` — after a failed quiz. Different representation, 2–3 beats. |
| `items` | 2–4 item specs. Must produce **≥ 2 representations** (quiz rule). §4. |
| `misconceptions` | Every id any item rule or `diagnose` can raise. §6. |

Ids: `episode.id` = `<strand><obj>-k<n>-main` (`npv4-k3-main`), `reteach.id` = `…-reteach`.

---

## 3. Episode beats

A beat = `{ scene, props, say, seconds?, yourTurn? }`. Aim for 4–6 beats, 25–45 s of watching, with 2 your-turns. The usual shape:

| # | Beat | Purpose |
|---|---|---|
| 1 | **Hook** (concrete) | A tiny problem with the child's `{items}`. "I've got 7 {items}…" |
| 2 | **Show** (pictorial) | The school representation does the explaining. Movement = the concept. |
| 3 | **Name it** (abstract) | The symbol / word / rule, said once, simply. |
| 4 | **Pip's mistake** (your turn) | Pip says the common misconception out loud; the child fixes it. `diagnose` the misconception response → a reaction that agrees "that's what I did!" and explains. |
| 5 | **Your turn** | A clean example, child does it alone. |

**Doing beats telling.** If the skill is something a child can do on screen, teach it by doing it (§3a), not with this shape.

Reteach: 2–3 beats, a **different** representation from the episode (episode on a number line → reteach with blocks), no your-turn needed, no new content.

**Scenes** (props are validated; unknown props fail):

| Scene | Props | Use |
|---|---|---|
| `Show` | `visual` (any Visual, §5), `caption?` | Default for everything. |
| `Caption` | `text`, `sub?` | A number sentence or rule. Keep `text` ≤ 16 chars for the big size. |
| `NumberLineJump` | `min, max, start, jumps[]` (negative = back), `step?, labelEvery?` | Counting on/back, adding, subtracting, skip counting, intervals. Max 10 jumps. |
| `Spill` `BundleTens` `PlaceValueChart` `DigitValue` `PartWhole` `Exchange` `ZeroPlaceholder` | see `src/scenes/library/place-value.tsx` | Place value; reuse them in addition/subtraction with regrouping. |
| `Regroup` (round 5) | `hundreds?, tens, ones` (≤ 9 / 19 / 19), `steps[1–6]`: `{do, hundreds?, tens?, ones?}` with `do` = `add`, `remove`, `make-ten`, `break-ten`, `make-hundred`, `break-hundred`; `caption?`: `"blocks"` (default, "3 tens and 12 ones"), `"total"`, `"none"` | Base-10 blocks on a mat, then each step animated: ten ones **combine into a ten** (`make-ten`), a ten breaks into ten ones (`break-ten`, exchange), blocks added or taken away. 38 + 25: `{tens: 3, ones: 8, steps: [{do: "add", tens: 2, ones: 5}, {do: "make-ten"}]}`. 42 − 17: `{tens: 4, ones: 2, steps: [{do: "break-ten"}, {do: "remove", tens: 1, ones: 7}]}`. A step that leaves a negative count or overfills the mat fails validation. Give 3+ steps `"seconds": 7` or more. |

`Show` draws **every** visual in §5 (since round 3, 2026-11-28). The original eleven (blocks, chart, part_whole, equation, number, words, text, number_line, ten_frame, objects, array) animate inside the scene; all others (clock, coins, fraction, shapes, charts, table, diagram, row, …) are the same pictures the widgets use, scaled to fill the stage and faded in. Check a pack's beats as stills with **`?storyboard=<kp id>`** (or Grown-ups → Content → Storyboard).

`say` slots in beats: only `{name}`, `{item}`, `{items}`, `{setting}`. `react` lines may use `{name}` and `{answer}`. Episode widgets are **not** templates: write `{0}` blanks, and options/cards as `{label, value}` objects (plain-value lists only work in templates). A `diagnose` key needs only a `react` line, not a `misconceptions[]` entry (add one anyway if items can raise the same error).

**Your-turn**: `{ widget, answer, check?, diagnose?: [{response, key}], react: {correct, other, <key>…} }`. The answer must be exactly what the widget submits (§5). Every `diagnose` key needs a `react` line. Reactions explain *why*, using the numbers on screen.

**Episode musts** (round 1 review):
- Every episode has a planted-mistake beat, and Pip's mistake is a misconception a teacher would name, not a preference ("I love adding, so it's plus" is not one) or a joke ("sleep takes about 10 seconds").
- **Pip's planted-mistake line ends with the exact question the widget answers** ("How many sides?", "Which one is 2?"). "Am I right?", "Right?" or "Is that fair?" only before a true-false or yes/no choice: a child who answers "no!" and then meets a number pad is lost. (Review lint `yes-no`, §14.)
- Don't give a your-turn's answer in the beat just before it (or two beats before): not in a caption, and not in a table or scene that lists or encodes it (a table putting "home from school" under afternoon before "School ends. When is it?").
- Every episode `diagnose` must be reachable with that widget: the response must be one the child can enter (on the line's snap `step`, among the options, within the pad's digits); a form check on `equation-entry` makes some diagnosed sentences ungradeable. (lint pending)
- The reteach uses a different **kind** of picture (blocks ↔ number line ↔ objects ↔ bar model ↔ coins), not the same picture with new numbers.

### 3a. Doing it together

A beat can be a step that Pip and the child do together: the widget is on screen while Pip talks, and there is no scene to watch first. Leave out `scene`, `props` and `seconds`, and add `"together": true`:

```json
{ "say": "B is for bold. Make the word Today bold.",
  "yourTurn": {
    "together": true, "carry": true,
    "widget": { "type": "text-editor", "start": ["Today at 3"], "goals": [{ "words": "Today", "look": { "bold": true } }], "tools": ["bold"] },
    "answer": [{ "words": [{ "t": "Today", "bold": true }, "at 3"] }],
    "react": { "correct": "See how thick it is? That's bold.", "other": "Tap the word Today. Then press B." } } }
```

- A miss gets its `react` line and another go, on the same work. After two misses Pip offers **Show me**. So `other` says how to do it, and never only that it's wrong. A widget that takes a `start` is then filled in for the child. For any other, Pip reads out `correct`, so that line must give the answer ("36! Each step is 2 degrees.").
- `"carry": true` starts the widget from what the child made in the beat before, so a lesson builds one thing. Both beats must be `together`, with the same widget, and it must be one that takes a `start` (`text-editor`, `circuit-build`, `code-build`, `base-10-build`, `clock-set`, `chart-build`, `graph-draw`, `table-fill`, `label-diagram`). Write `start` anyway: it is what the check and the storyboard use.
- Any widget works. With `text-editor` and `circuit-build`, Pip reacts as soon as the step is right. With the others, the child presses Check. A widget can do the same by calling `onWork` with the child's work each time it changes.

Shape of a lesson: a real thing to make or fix, one new idea in each step, Pip's planted mistake as a step to put right, and a last step that is the child's own. Name the idea after they have done it ("It leans over! Leaning letters are called italic."), not before.

Use it when the skill is an action: making, moving, building, sorting, measuring, setting. Keep scenes to watch for what can't be done on a screen, or can't be seen without them.

---

## 4. Item templates

Items are `{ "generator": "template", "band"?: n, "params": {…} }` — exactly these keys (round 5: any other key, a `band` that isn't 1, 2 or 3, or `band` inside `params` fails the pack instead of being ignored). Code picks numbers and computes the answer; you write the rules.

```json
{
  "generator": "template",
  "params": {
    "vars": { "a": { "int": [21, 89] }, "b": { "int": [1, 9] } },
    "bands": { "1": { "a": { "int": [11, 19] } }, "3": { "a": { "int": [61, 89] } } },
    "where": ["ones(a) + b < 10"],
    "rep": "symbols",
    "prompt": "{a} + {b} = ?",
    "say": "What is {a} add {b}?",
    "widget": { "type": "number-entry", "show": { "kind": "equation", "parts": ["{a}", "+", "{b}", "=", null] } },
    "answer": "a + b",
    "answerText": "{a + b}",
    "explain": "{a} add {b}: the ones make {ones(a) + b}, so it's {a + b}.",
    "misconceptions": [
      { "id": "subtracted", "when": "response == a - b", "example": "a - b" },
      { "id": "added_to_tens", "when": "response == a + 10 * b", "example": "a + 10 * b" }
    ]
  }
}
```

- **vars**, in order: `{ "int": [lo, hi], "step"?, "not"?: [...] }`, `{ "choose": [...] }`, a number, or an expression over earlier vars (`"a + 7"`). For words/names, choose an index and use `at(['apples','pears'], i)`.
- **where**: constraints; the generator retries up to 200 times. Keep them satisfiable (a constraint met < 5% of the time is a bug waiting to happen).
- **Expressions** (`src/core/items/expr.ts`): `+ - * / % **`, comparisons, `&& || !`, `c ? a : b`, `'strings'` (escape quotes with `\'`), `[lists]`, **object literals** `{kind: 'clock', h: h, m: 0}`, **field/index access** `t.h`, `xs[0]`, `xs[-1]`, and `floor ceil round abs min max ones tens hundreds digit digits words str num len sum sorted reversed unique join at has range plural even odd time frac dims pt money pad2`, plus (round 3) `concat repeat indexOf slice insertAt keys upper lower` and the per-element forms `map(xs, <expr of it, i>)`, `filter(xs, …)`, `count(xs, …)`, `any(xs, …)`, `all(xs, …)`. String + number concatenates; **list + list concatenates**.
- **Visuals built per item:** a widget string that is exactly `"{{ … }}"` holding an object literal becomes that object, e.g. `"show": "{{kind: 'row', items: map(range(1, n), {kind: 'clock', h: it, m: 0})}}"`. (`"{{0}}"` is still the literal blank marker.)
- **Right answer at a random position:** a `pos` var `{ "int": [0, 3] }` and `insertAt(wrongs, pos, right)`.
- **Text fields** (`prompt`, `say`, `explain`, `answerText`, widget strings) interpolate `{expr}`. A string that is exactly `"{expr}"` keeps its type (numbers, lists). Literal braces: `{{` `}}`, so **`fill-blanks` slots inside a template are written `{{0}}`, `{{1}}`** (a bare `{0}` silently becomes the text "0").
- **String vars are expressions.** `"op": "+"` is a parse error; write `"op": "'+'"` or `{ "choose": ["+"] }`.
- **Names in expressions:** every var and `band` (1–3); in rules and examples also `response` and `answer`. `==` compares lists by value; drag-order and multi-choice responses are lists of **strings**, so compare with `str(response) == str(...)`. coin-select submits a list of coins: use `sum(response)`.
- **Time as text** (round 5): `timeWords(h, m)` → "quarter past seven", "twenty-five to seven", "thirteen minutes past seven", "one minute to eight" (UK school phrasing; hours read on a 12-hour face, so 19:20 → "twenty past seven"; never "35 minutes past"). `timeDigital(h, m)` → "7:05", `timeDigital(h, m, 'ampm')` → "7:05 pm", `timeDigital(h, m, '24')` / `time24(h, m)` → "19:05", "07:05". Each also takes a time object: `timeWords(t)`, `timeDigital(t, '24')`. Use them in prompt, say, answerText and cards instead of building the words by hand.
- `check` is filled like other fields, so `accept` lists can be generated: `"check": {"kind": "text", "accept": "{[words(n), str(n)]}"}`.
- **Cards** in `drag-order`, `drag-sort` and `match-pairs` are `{value, label?, visual?}`: text, a picture (any §5 visual) or both, e.g. `{"value": "a", "visual": {"kind": "clock", "h": 3, "m": 0}}` to match clocks to times. A card needs a label or a visual; give pictures a label anyway when it helps screen readers. A `row` holds at most 6 visuals.
- In expressions use ASCII `-`. In on-screen text and equation parts `−` reads better; never in `equation-entry` answers.
- **prompt** is on screen (short, ≤ 12 words). **say** is spoken (defaults to prompt; write it when the prompt has symbols a voice reads badly).
- **answerText** is spoken after an answer ("Yes! {answer}!") and fills `{answer}` in misconception reactions. **Set it whenever the answer value isn't natural speech** (sign choices, option ids, times, pence). A phrase starts lower-case ("a cube") because it fills "It's {answer}." mid-sentence; a full sentence ("That's true: …") keeps its capital. (Engine capitalising a phrase at a sentence start: pending.)
- **explain** is the worked answer, said after the last wrong try. One or two sentences, uses the numbers.
- **shuffle**: options/items are shuffled by default. Set `"shuffle": false` for fixed-order options (`<, >, =`; `true/false`-style word options).
- **rep**: one SPEC representation tag per spec. The pack must cover ≥ 2 different tags across its specs; prefer the KP's own `representations`.

### Difficulty bands

The item's band is the spec's `band` if it has one; otherwise the **stage** sets it (round 3): the check probes at band 2, practice climbs 1 → 2 (first half band 1), the quiz alternates 2 and 3, and the mixed review (spaced re-checks) asks band 2. "Just practise" climbs 1 → 2 → 3, and a topic check asks 2, then 3 if it returns to the same lesson. The checker generates **every band (1–3)** for specs without a fixed band, so a template must work in all three.

| Band | Meaning | Typical change |
|---|---|---|
| 1 | Intro: smallest numbers, picture support, no traps | `bands.1` narrows ranges, adds a visual |
| 2 | Fluent: the KP's full range | the base `vars` |
| 3 | Reasoning: the trap cases (crossing ten, zero, same digits, reversed question) | `bands.3` or a `where` forcing the hard case |

`bands` keys are `"1"`, `"2"`, `"3"` only, and may override only vars that `vars` defines (round 5: anything else fails the pack). Use `bands` for range changes; use a separate spec with `"band": 3` for a different *kind* of question (missing number, "explain which is wrong"). A spec with a fixed `band` is asked at that band in every stage.

**Band 3 must be harder** (the quiz uses it half the time). Every spec without a fixed band gets a `bands.3` override that forces this KP's trap case: crossing or exchanging a ten, zero (in a digit or as an answer), boundary values (exactly 10, 100, 0), same tens, digit swaps (47/74), reversed questions, close distractors. Write the trap with `band3Trap` when the lint's difficulty measure can't see it (shapes, words, option labels). Code generators must read `band` too.

**`band3Trap` is a claim the reviewer checks, not an opt-out.** Before writing the string, generate and read 10 band-3 items. Band 3 must:
- contain the named trap in at least half its items;
- keep every rule that diagnoses that trap (if the trap has a predictable wrong answer, it needs a rule: a forced "after half past" time needs `hour_hand_ignores_minutes`);
- never be easier than band 1 on the trap's own measure (band-3 "nearly right" angles closer to 90° than band 1's, not further);
- stay inside the KP's year range card.

Bigger numbers alone are not a trap. Reviewers list each `band3Trap` beside a band-3 sample.

**Distribution.** `where` re-draws *all* vars, so `choose` weights are not the real weights (the pilot's "=" came out at 36%, not 25%). Build the trap case directly from a `kind` var instead of rejecting. Then check, by generating a few hundred items per band:
- no single answer value is more than 50% of a spec's items (true-false 40–60%);
- the right option is never in a fixed position (`insertAt` with a random index). Fixed-order options (`shuffle: false`, per-slot visuals) count against the 50% cap by position: no slot holds the answer in more than half the items;
- the answer isn't predictable from where it sits in the voice line ("Which is more, x or y?" must not always be the second): randomise the order;
- the `show` picture doesn't encode the answer (a sun drawn where the answer is "afternoon");
- no duplicate option labels; drag-order cards never start in the right order.

### Answer-set integrity

Run this on every choice, true-false, sort and match spec. No lint sees these yet; they are the main source of children marked wrong for a right answer.

- [ ] **No second right answer.** Every distractor is wrong under the KP's rule as the prompt states it. When options come from a category (months, shapes, units, times, coins), draw distractors from the complement, never the whole list: for "Which month has 31 days?" the distractors are 30-day months and February. Read statements literally: "A rectangle has 1 pair of parallel sides" is true; write "exactly 1 pair".
- [ ] **No collapsing options.** For every number in every band, options never fall below 3 (2 only for true-false-style pairs) and no distractor equals the answer. Duplicates are removed silently, so exclude the coinciding case in `where` (when u = d/2, "used" and "left" are the same fraction).
- [ ] **Realistic distractors.** Each wrong option is an answer a child would really give, ideally one a rule names. Not a non-error ("2/0"), not a value outside the year (a denominator of 11 in Y3), and no invented misspellings for early spellers (band 3 only, at most one per item). The right answer is never the only option with a surface feature (the only "p.m.", the only correctly spelled word, the only even number) unless that feature is the skill.
- [ ] **Pictures clear of the boundary.** A shape keyed "not a right angle", "not parallel" or "outside" is at least 10° (or a visible margin) away from the boundary; right angles and parallels are exact on the grid; nothing straddles a line it is keyed against. Shapes that look regular but aren't appear only when that is the question.
- [ ] **Checked by machine.** Write the option's rightness as an expression and confirm, over 300 items per band, that exactly one option (or exactly the answer set) satisfies it. Put it in the template's `isRight` key (round 9, §14): `content:check` then confirms that exactly the answer satisfies it in every sampled item (review lint `answer-set`).

### Grading matches the question

- Don't use `keepPunctuation` or exact-block grading (`answer: "blocks"`) unless the form is the skill and the prompt says so. A full stop never fails a maths answer. "Make 249 with only 1 hundred" grades the value and the hundreds, not one exact set of blocks.
- Where real answers or school conventions differ, accept every defensible answer: estimates, sensible units (a bee in mm or cm), curved edges and vertices, hyphens in number words (a missing hyphen is right, with a note at most), a circle's sides.
- When a picture or words fix one number sentence (crossed-out pictures, "write these words with − and ="), add a form check with `notSameAs` listing the inverse sentence (`"{a} - {a - b} = {b}"` for "{a} take away {b}"), even if the prompt names no form.
- If a second reading of the picture is wrong for this prompt (columns when the prompt says "add the rows", the swapped repeated addition), give it a rule so the child hears why, rather than a plain "try again".

### Idioms

- Distinct digits so face-value and swap errors are visible: `"where": ["tens(n) != ones(n)", "ones(n) != 0"]`.
- A deliberate mix of cases: `"kind": { "choose": ["tens", "tens", "ones", "same"] }` then build `b` from `kind`.
- Options from values: `"options": "{[a, b, a + b]}"` (duplicates are removed; make sure ≥ 2 remain).
- Word problems: pick from the cast with `at(CAST, who)`. **Cast** (rotate; mixed heritage and gender): Amara, Kwame, Mei, Jun, Oliwia, Tomasz, Siobhan, Ciaran, Priya, Arjun, Zainab, Yusuf, Chloe, Harry, Ruby, Alfie, Isla, Noah, Grace, Kofi, Ana, Mateo, Ffion, Rhys. After the first mention use a pronoun or "they"; no more than 2 uses of a name per passage; no fixed roles. No brands.
- **Edge cases in text.** Use `plural(n, 'ten')` or a branch for every counted noun, and branch on 0 ("no ones"), 1, exactly ten and a value sitting on a labelled mark. Read the generated prompt, say, explain and answerText at the smallest and largest numbers of each band. Never: "1 tens", "1 jumps", "0 tens", "and 0 more", a raw `{0}`, a lower-case sentence start, or an explain describing a step that didn't happen ("then the £1 coins" when there are none). Also "a" before a vowel ("half of a arrow"), double spaces, and slot joins that break grammar ("We school ends…"). Read the text yourself until a generated-text lint covers plurals after 1, "0 tens", lower-case starts and sentence length per key stage (lint pending).
- Facts tables: keep coin/unit facts in parallel lists (`"SIDES": "[3, 4, 5]"`, `at(SIDES, i)`) so every answer is computed, never typed per item. **For library shapes use `shapeFact(name, key)`** (round 4) instead of typing a table: keys `sides`, `curvedSides`, `vertices`, `rightAngles`, `parallelPairs`, `faces`, `curvedFaces`, `edges`, `curvedEdges`. These facts are tested against the drawings (`tests/shapes.test.ts`), so the picture and the answer can't disagree. House conventions: a circle has 0 straight sides, 1 curved side, 0 vertices; a cone has 2 faces (1 curved), 1 curved edge, 1 vertex (the apex); a cylinder 3 faces, 2 curved edges, 0 vertices. Where schools differ (a circle "has 1 side"), accept both answers.
- **More house conventions.** A semicircle has 1 straight side, 1 curved side and 2 vertices; at Y1, where a corner is "where 2 straight sides meet", don't ask a semicircle's corners. Inclusive names: a square is a rectangle and a cube is a cuboid. Never define a rectangle as "2 long and 2 short sides", never offer the wider name as a wrong option, and teach the link where the statutory text says "including". A definition a pack gives in its episode binds every item in that pack.
- **Realistic measures.** Masses, capacities and lengths in stories are plausible for the object: a suitcase in kg, an apple in g, a pencil in cm, a bee in mm. Keep a per-object range in parallel lists (`OBJ`, `UNIT`, `LO`, `HI`) and draw every story from it, so a 272 g suitcase can't appear.
- **Number lines and grids.** `number_line` labels count from `min`, so align `min` with `labelEvery` (0, 5, 10, not 7, 12, 17). Don't ask "about where" on a line with a tick for every whole number: that is counting, not estimating: use an unmarked line (`unmarked: true`, §14). Before coordinates are taught (Y4), `plot-point` needs `readout: false` (no "(x, y)" text, §14).
- Right option at a random position when options can't be shuffled (per-slot option visuals; `shape-pick` is never shuffled): a `pos` var and `insertAt(...)`.
- Diagram parts of varying number: build the `elements` list with `map(...)` and object literals, or concatenate lists with `+`.
- Multi-select answers from conditionals: `unique([...])`.

---

## 5. Widgets and answers

The answer shape is what the widget submits. The default check comes from the widget; override with `check` only when needed.

| Widget | Key params | Answer |
|---|---|---|
| `number-entry` | `show`, `unit?`, `maxDigits?`, `allowNegative?`, `allowDecimal?` | number |
| `single-choice` | `show`, `options[]` (`{label, value, visual?}` or plain values) | option value (string) |
| `multi-choice` | `show`, `options[]` | list of option values |
| `true-false` | `show`, `statement?` | `"true"` / `"false"` |
| `text-entry` | `show`, `placeholder?` | string (case/space/hyphen-insensitive; `check.accept` for alternatives) |
| `fill-blanks` | `show`, `text` with `{0}…{n}`, `blanks[{input}]`, `anyOrder?` | list, one per blank; `check: {kind:"blanks", blanks:[…]}` for mixed. **`anyOrder`** (round 5): groups of blanks whose values may come in either order, e.g. `"anyOrder": [[0, 1]]` for `{0} + {1} = 10` or `n − {0} = {1}`; `true` = all blanks. Same option on a `list` check: `{"kind": "list", "anyOrder": [[1, 2]]}` |
| `drag-order` | `show`, `items[]`, `ends?` | list of item values in order |
| `drag-sort` | `show`, `items[]`, `buckets[]` | `[[item, bucket], …]` |
| `match-pairs` | `show`, `left[]`, `right[]` | `[[left, right], …]` |
| `number-line-place` | `show`, `min, max, step?, labelEvery?`; round 8: `denominator?`, `mixed?`, `readout?` (§13) | number; with `denominator` a fraction `{n, d}` |
| `number-line-read` | `line{min,max,step?,labelEvery?,arrow,marks?}` + respond* | number or option |
| `base-10-build` | `target`, `hundreds?`; round 5: `start?` (blocks already on the mat: a number, or `{hundreds?, tens, ones}` e.g. `{tens: 3, ones: 12}`), `exchange?` (show "1 ten → 10 ones" / "10 ones → 1 ten" buttons, and the same for hundreds; default on when `start` is set), `only?` (`"remove"`: blocks can only be taken away — subtraction, needs `start`; `"add"`: only added), `answer?` (`"value"`, default, or `"blocks"`) | number = target; with `answer: "blocks"` the exact blocks left `{tens, ones}` (+ `hundreds`), graded `tens_ones`, so 63 must be 6 tens 3 ones, not 5 tens 13 ones. Act out exchange: 42 − 17 = `{"type": "base-10-build", "start": 42, "only": "remove", "target": 25}`; regroup in addition: `{"start": 38, "only": "add", "target": 63, "answer": "blocks"}` with answer `tensOnes(63)` |
| `bundle-tens` / `tens-ones` | `count, ask` / `show` | `{tens, ones}` |
| `clock-read` | `time{h,m}`, `options?`, clock face* | `time(h, m)` or option |
| `clock-set` | `step?` (default 5), `start?`, clock face* | `time(h, m)` (12-hour unless `hour24`) |
| `coin-select` | `coins[]` (pence), `unlimited?`, `showTotal?`, `fewest?` | pence total (number) |
| `money-entry` | `unit?: "£" \| "p" \| "£p"` (`"£p"`: £ and p boxes, round 8) | pence (number; 345 = £3.45) |
| `shade-fraction` | `shape?`, `parts`, `rows?`, `preset?`, `exact?` | `frac(n, d)` (by value unless `exact`) |
| `chart-read` | `chart` (a chart Visual) + respond* | number or option |
| `measure-read` | `instrument` (ruler/scale/jug/thermometer Visual) + respond* | number or option |
| `table-fill` | `rows` with `null` blanks, `header?`, `input?`, `start?` (what the blanks begin with) | list, one per blank, row by row |
| `shape-pick` | `shapes[{value,label?,visual}]`, `multiple?` | value, or list if `multiple` |
| `array-build` | `maxRows?, maxCols?, orientation?` | `dims(rows, cols)` |
| `bar-model` | `bars[]` with `null` blanks | list, one per blank |
| `tally` | `rows[{label,start?}]` | count, or list per row |
| `chart-build` | `chart: bar\|pictogram\|block\|dot`, `categories`, `max`, `step?`, `key?` | list, one number per category |
| `plot-point` | `grid`, `count?` | `pt(x, y)` or list |
| `graph-draw` | `grid` (`fit: true` and `yStep` when the two axes need different scales), `mode: line\|points`, `count?`, `snap?`, `snapY?` (up and down, when it differs), `join?`, `start?` (points already there) | list of `{x, y}`. In mode `points`, every value must be a multiple of `snap` or `snapY`, so that a finger can reach it |
| `equation-entry` | `keys?` | number sentence text, e.g. `"7 + 3 = 10"`. **If the prompt names a form (subtraction, take away, division, times, turnaround, "the other"), a `check` with `operation` (and `notSameAs` the given fact, `sameOrder` for turnarounds) is required**; where any true sentence really is fine, mark `anyTrueSentence: true`. By default **any true sentence using the same numbers** passes (`3 + 7 = 10`, `10 = 7 + 3`, `10 - 7 = 3`). To grade a form, add `check: {"kind": "equation", …}` with `operation` (`"+"`, `"-"`, `"×"`, `"÷"`: "write the subtraction", "uses × not +"), `sameOperation: true`, `sameOrder: true` (each side reads exactly like the expected one; sides may swap: "write the turnaround" with expected `"4 + 3 = 7"`), and `notSameAs: ["3 + 4 = 7"]` (true sentences that don't count, e.g. the one given). `"1/2 of 6 = 3"` and `½` parse. |
| `audio-choice` | `say`, `options?` + respond* | option or typed |
| `place-objects` | `zones[]`, `pool?` | count, or list per zone |

*respond = `options` (tap one) or `input: "text"` or a number pad (`unit`, `allowDecimal`…). *clock face = `style: analogue|digital|both`, `hour24?`, `numerals?`, `ticks?`.

**Visuals** (`show`, `visual`, option `visual`): `none, blocks{tens,ones,hundreds?}, chart{tens,ones,hundreds?,digits?,highlight?}, part_whole{whole,parts}, equation{parts}` (null = the box)`, number{n}, words{text}, text{text}, number_line{min,max,step?,labelEvery?,marks?,arrow?}, ten_frame{filled,frames?}, objects{count,shape?,groups?}, array{rows,cols}, clock{h,m,…}, coins{coins[],total?}, fraction{shape?,parts,shaded}, fraction_wall{rows,shaded?}, bar_model{bars}, ruler|scale|jug|thermometer{max,min?,major?,minor?,value?,unit?}, bar_chart|pictogram{key}|tally_chart|block_diagram{categories,values}, table{header?,rows}, venn{sets,regions}, carroll, grid, shape{shape,rotate?,label?}, passage{text}, diagram{w,h,elements}, picture{src,alt}, row{items[]}`. Full schema: `src/core/content/visual-schema.ts`.

**Early years (R–Y1):** picture options without letters, spoken options and cards (`say`), `touch-count`, and the `pictures`, `picture_scene`, `balance`, `fingers` and `flash` visuals. See §12.

**KS2 (Y3–Y6):** `written-method` (column add/sub, short/long multiplication, short/long division, graded per digit), the `written` visual and `Written` scene, fraction number lines (`denominator`, `mixed`), `money-entry` `unit: "£p"`, coin totals as "£1 and 50p", your-turn `blocks`, and shape `symmetryLines`. See §13.

**Secondary (Y7+):** `exact-entry`, `algebra-entry` modes (`solutions`, `inequality`) and forms, and the `figure`, `tree`, `box_plot` and `histogram` visuals; also grid curves and number-line intervals. See §11.

Interactions to prefer when the KP lists one that doesn't exist yet: say so in your report and use the nearest built one (e.g. `equation-entry` → `fill-blanks` with number blanks).

---

## 6. Misconceptions

Two parts: **rules** on items (detect) and **entries** in `misconceptions[]` (explain).

Rule: `{ "id", "when": "<expression over vars and response>", "example": "<expression for a wrong answer this rule must catch>" }` (or `"equals"` for a fixed value). The checker generates items and demands every rule fires on its `example`; a rule without an example is a warning, and `content:check` fails on warnings.

- **Rules are checked in order; the first match wins.** Put the most specific first.
- **Conditional rules: make the example conditional too.** When the rule doesn't apply to these numbers, let the example return the right answer (right examples are skipped): `"example": "ones(min(a,b)) > ones(max(a,b)) ? min(a,b) : max(a,b)"`. This keeps the check free of "misses its example sometimes" warnings.
- A rule must never match the right answer. Guard with `a != b` etc.
- If an *earlier* rule catches a rule's example for some numbers, you get "misses its example sometimes": make the example fall back to the right answer in that overlap.
- **Rare cases are fine now (round 3).** Start-up validation is structural only (schemas, generators, params, scenes, widget specs); it no longer samples, so it can't drop a pack that `content:check` passed. `content:check` keeps generating items (up to 4,000 more per spec) until each rule has met a case where its example is wrong, so a rule for a 1-in-80 case passes. It still fails if the example is never recognised.
- `npm run content:check` tests each rule with its own `example` only, so rules on any answer shape (sentences, points, pairs, coin lists) work there. **The research checker (`tools/`, `sweep.sh`) is stricter and can only test rules on answers it can perturb:** numbers (±300, ×/÷ 2, 10, 100, reversed digits), option and true-false values, ordered lists (reverse, adjacent swaps, ±1/2/10 per entry), times, fractions, text (upper case, hyphen→space, +s). It can't make wrong `equation-entry` sentences, points, arrays, drag-sort/match pairs or coin lists. Put rules for those errors on a number or choice item; leave rules off the others (they would warn "never fired").
- Only write rules for *predictable* errors with a cause a teacher would name. Random wrong answers get the generic near-miss / try-again lines.
- **Rules vs slips (hard rule).** A named rule must not be satisfiable by answer ± 1, by an operand, by the starting or shown number, or by a value copied from the screen, unless that *is* the misconception (then `overlapOk: true`). Add guards (`a != 9`, `b != 2 * ones(a)`) or drop the rule. `off_by_one` means the fencepost only: one direction, and only where there is a start to count. Plain slips get no rule; the engine's near-miss line handles them. On 2-option and true-false items, at most one rule. If a method's adjustment is always 1 (round to 99, then adjust), its rule always equals answer ± 1: vary the adjustment (+ 98, + 99) so the rule tells a slip from the error.
- **One meaning per id.** Shared ids keep the library meaning (`misconceptions.md`): `equal_means_answer` is only "reads = as 'the answer comes next'"; use `chose_equal` for choosing = (or "same") between unequal amounts. A pack-level entry's reaction and hint must fit every item that raises it ("jumps" makes no sense on an array; "look at the sign" none on a story); otherwise use an item-specific id. Write the description with an example from *this* pack, never pasted from another.
- **Feedback names only what every item has.** A pack-level reaction or hint names no specific number, digit, coin, clock hand or picture part unless every item that raises it shows that thing ("the 2 in 20" also plays on 50p items; "the short hand" on a digital clock). Otherwise use an item-specific id, or build the words from the item's vars. No hard-coded example hint ("Sixteen is 1 ten and 6 ones") on a templated item. `overlapOk` takes a one-line reason, like `band3Trap`.
- **Register episode-only `diagnose` keys too**, so reports can group them, and check the meaning against any registered id with the same name.

Entry: `{ "id", "description", "reaction", "hint" }`.

| Field | Who reads it | Style |
|---|---|---|
| `id` | code, reports | snake_case, names the error, not the fix: `ones_first`, `face_value`, `sign_reversed` |
| `description` | parents, reviewers | adult, precise, with an example: "Compares the ones digits first (thinks 59 > 61 because 9 > 1)" |
| `reaction` | the child, straight after the error | 1–2 short sentences: name what happened kindly, then the right answer with `{answer}` |
| `hint` | the child, on the second try | a question or a nudge that points at the step, **never the answer** |

Shared ids: reuse these exact ids and meanings across packs so reports can group them. **`research/content/misconceptions.md` is the registry** (round 5; other subjects add theirs to `misconceptions-EN.md`, `-SC.md` or `-CO.md`, which are read together with it): every id a pack uses must be listed there, once, with one meaning, or `content:check` fails (`misconception-id` lint). Check it before inventing an id; reuse an id only when the meaning matches (not its mirror image: `added_ones_to_tens` 43 + 5 → 93 and `added_tens_to_ones` 34 + 20 → 36 are different ids). Year coordinators add new ids under their `## <YEAR>` section as `| \`id\` | meaning |` rows.

Three ids are narrower than their registry rows say (registry update pending; follow these meanings now):
- `off_by_one` is only the one-way fencepost: counted the start when counting on. Not for counting a picture, a ten-frame total or a recalled fact.
- `swap_tens_ones` with a "the ones are said first" reaction is only for 13–19 (twelve isn't said ones-first).
- `more_less_swapped` and `greater_less_swapped` are one error under two ids; a merge is pending. Don't mint a third.

`sign_reversed` · `equal_means_answer` · `ones_first` · `face_value` · `swap_tens_ones` · `picked_smaller` / `picked_greater` · `reversed` (order from the wrong end) · `subtracted` (did the other operation) / `added` · `off_by_one` (counted the start, fencepost) · `no_regroup` (didn't carry/exchange) · `smaller_from_larger` (subtracted the smaller digit from the larger in each column) · `added_ones_to_tens` (43 + 5 → 93) / `added_tens_to_ones` (34 + 20 → 36) · `counted_items_not_groups` · `unequal_parts` (fraction with unequal parts) · `denominator_as_count` · `hour_minute_swap` · `hour_hand_ignores_minutes` · `counted_coins_not_value` · `start_not_zero` (ruler/scale) · `scale_by_ones` (reads intervals as 1) · `key_ignored` (pictogram) · `commutes_subtraction` / `commutes_division` · `vertices_edges_confused` · `orientation_matters` (rotated shape "isn't" a square) · `wrong_step` (sequence).

---

## 6a. Lints in `npm run content:check` (rounds 4–5)

A filtered run (`npm run content:check -- -t MA.Y3.GS.3`) still fails if **any** pack in the tree is rejected or isn't valid JSON, and names the file — fix it, or ask whoever is writing it, before trusting a green batch.

`npm run content:check` runs these lints on top of validation, and fails on any of them like other warnings. Get a summary for a batch with `npm run content:check -- --lint-report research/content/lint-report.md`. Each finding names the pack, the item and an example.

| Lint | Flags | Fix | Opt-out (only when it's right) |
|---|---|---|---|
| `form-check` | an `equation-entry` item or your-turn with no `check` | `check: {"kind": "equation", "operation": "-"}` for "write the take away / division / times sentence"; `"sameOrder": true` + `"notSameAs": ["<the given fact>"]` for turnarounds and "the other fact" | `"anyTrueSentence": true` on the template params (or the your-turn), when any true sentence with those numbers really is right |
| `rule-overlap` | a misconception rule whose `example` equals the answer ± 1, or a number shown in the question (prompt, voice, picture, count), for some sampled numbers. Not "shown" (round 5): layout and drawing settings — `min`, `max`, `step`, `labelEvery`, `frames`, sizes, diagram coordinates (only a diagram's `text` counts), colours, file paths, and the coin set of `coin-select` | guard the rule's `when` so that case can't happen (`a != 9`, `b != 2 * ones(a)`), or drop the rule (plain slips get the engine's near-miss line) | `"overlapOk": true` on the rule, when the overlap *is* the misconception (e.g. "picked the number in the question") |
| `plus-minus-one` | a named rule that fires on both answer + 1 and answer − 1 | make it one-directional (`off_by_one` = the fencepost: one direction, only where there is a start to count) or remove it | `"overlapOk": true` |
| `band3-easy` | a spec without a fixed `band` whose band 3 gives exactly the same items as band 2, or isn't measurably harder on any part of the difficulty measure (below) | a `bands.3` override that forces the trap case (crossing ten, zero, same tens, reversed question), or a fixed `"band"` on the spec | `"band3Trap": "<what is harder, in a few words>"` on the template params, only for a real trap the measure can't see (e.g. "sixteen / sixty sound alike", "unequal parts drawn", "which blank is missing"). Put the reason in the string; reviewers read it. It never silences "exactly the same items" |
| `misconception-id` (round 5) | a pack misconception id that isn't in `research/content/misconceptions.md` | reuse a registered id with the same meaning, or (coordinators) add one under the year's section | none |
| `blocked-phrase` | any text field (incl. `meta.schoolStep`, `sources`) containing a line of `research/content/blocked-phrases.txt` (publisher small-step titles) | write it in our own words | none; add titles to the list as reviews find them |

**Difficulty measure** (`difficultyParts()` in `src/core/content/lint.ts`, 40 items per band from the same seed). Parts:
- **size**: log10(1 + the largest number in the question or answer)
- **carrying**: + 1 if the first `a + b` / `a − b` crosses a ten — written in the question, or (round 5) implied: the answer is the sum or difference of the first two numbers shown (a story, a number-line jump); + 0.5 for a product ≥ 20
- **steps**: + 0.5 per extra operation sign beyond the first; + 0.25 per extra coin in a fewest-coins answer
- **closeness**: + 1/(1 + gap) for numeric options; + 0.5 × similarity of the closest wrong text option ("twelve"/"twenty")
- **zero**: + 0.5 if a shown number or the answer (2+ digits) has a 0 digit
- **fraction**: + 0.5 for a non-unit fraction (3/4) in the question or answer
- **swap**: + 0.5 if a two-digit answer has ones > tens (reading items only)
- **words**: + 0.5 for a reading trap in the prompt or statement: not, isn't, fewer, less, least, smallest, shortest, lightest, lowest, before, odd one out, false
- **unknown**: + 0.5 when the unknown in a number sentence isn't last (`? + 4 = 9`, `{0} − 3 = 5`)
- **options**: + 0.25 × log2(number of options or cards)
- **pictures**: + 0.5 for a turned, flipped or irregular shape; + 0.5 when all option pictures are the same kind; + 0.5 for a pictogram with part symbols
- **backwards**: + 0.5 when the prompt or voice line lists 3+ numbers going down (counting back)

**Opt-out reasons (round 8).** `overlapOk` and `anyTrueSentence` take a reason string instead of `true`: `"overlapOk": "picking the shown number is the misconception"`. A reason is the canonical form for new packs; `true` and `meta.optOutReasons` still work, so nothing has to change. An empty string or a number is rejected.

**Review lints (round 9).** Six more checks — `answer-set`, `band3-trap`, `band3-unchecked`, `early-unspoken`, `yes-no`, `near-right-angle` — appear in the lint report but don't fail `content:check`; `content:check -- --strict-review` fails on them (use it on new batches). See §14.

Band 3 passes when its mean total, **or the mean of any one part**, is at least 0.05 above band 2's (round 5: a band 3 that forces one trap with smaller numbers is harder on that part). In the 175 existing packs, 121 of the 269 specs that carry `band3Trap` now pass without it; the rest are traps only a person can see — keep their reason strings.

---

## 7. Language, voice, accessibility

**Pip's voice.** Curious, warm, a bit muddled on purpose. Short sentences (≤ 15 words in KS1). Present tense. Says "we" when working together. Pip makes the mistake, never the child ("I think… how many sides?"). Pip speaks in the first person throughout: never "Pip thinks…" in his own lines, and never the child's line ("Yes! I stopped after step one" sounds as if the child stopped). A correct-answer reaction is about what the child did, not Pip owning his mistake. British English (maths, colour, centimetre, "take away", "pence"). No idioms that need explaining. No sarcasm.

Contingent, never generic: "Yes! 6 tens is sixty" — not "Great job!". Praise the method ("you checked the tens first") over the child ("you're clever"). Wrong answers: no "wrong", "oops, no!", or red-pen tone; say what happened and what to look at.

Never: timers, speed words, comparisons with other children, rewards for speed, scary or sad stories, food-shaming, brands, real people, religion or holidays as the only context, gendered roles ("mums cook").

**Language by key stage** (sentence length for spoken lines; on-screen prompts are shorter):

| Stage | Years | Sentences | Vocabulary | Reading load |
|---|---|---|---|---|
| EYFS | R | ≤ 8 words | everyday words; one maths word per pack | none on screen except numbers; all spoken |
| KS1 | Y1–Y2 | ≤ 12–15 words | statutory terms (greater than, less than, equal to, digit, tens, ones, total, difference, multiply, share, half, quarter, centimetre…) introduced with a picture | prompts ≤ 12 words; numbers in digits; everything also spoken |
| Lower KS2 | Y3–Y4 | ≤ 18 words | full NC term list for the year; "because" explanations | short prompts; word problems ≤ 2 sentences |
| Upper KS2 | Y5–Y6 | ≤ 20 words | formal terms (factor, multiple, equivalent, ratio); reasoning prompts ("explain why") | word problems ≤ 3 sentences |
| KS3 | Y7–Y9 | normal | precise notation; define then use | multi-step allowed |
| KS4–5 | Y10–Y13 | normal, exam register | exam command words (show that, hence, justify) | as exams, but no copied exam text |

The caps apply to generated `say`, `explain` and `answerText` too: read them at each band's largest numbers, and split a multi-step explain into two sentences. A spoken number list ("Touch each one once: 1, 2, 3, 4, 5.") doesn't count towards the cap. (lint pending)

**Vocabulary.** From Y3, use the statutory term once with a child gloss ("the denominator, the bottom number"), then the term; don't teach only the nickname ("top/bottom number"). Keep the same words and the same misconception ids as the years either side (clock hands, "exchange", "flat face").

**KS2 (Y4–Y6) language and representation.**
- **Reading level, ages 8–11.** Write on-screen text a Y4 child who reads below age level can still read alone: common words, one idea per sentence, active voice, no idioms, the caps in the table above. Everything is still spoken. Reasoning prompts ("Explain why", "Which is the odd one out?") give options or a sentence frame to complete, not a blank box.
- **Written methods alongside representations.** When a KP uses a written method, show it next to a picture that explains it (base-10 or place-value counters for columns, an area model for long multiplication, counters for short division), then fade the picture across the bands: picture in band 1, layout only by band 3. Talk in place value ("3 tens add 5 tens"), never "carry the 1"; say "exchange".
- **Fractions, decimals, percentages.** On screen, fractions as n/d or the `fraction` visual; spoken "three quarters", "five eighths", "two and a quarter". Decimals always have a leading zero (0.5, never .5), and the digits after the point are read one by one ("three point one four", never "three point fourteen"). Write "per cent" in words in text and speech; "%" only on screen beside a number. Accept equivalent fractions unless the question asks for simplest form. Show equivalences on one picture (a bar or line marked as fractions, decimals and percentages together). Which notations each year may use comes from its range card.
- **Negative numbers.** "−3" on screen, spoken "negative three", in the contexts the year's card allows (temperature, counting back through zero).
- **UK units and money.** Metric units (mm, cm, m, km; g, kg; ml, l; °C), symbols on screen with a space ("5 kg"), spoken in full; spell "metre", "litre", "gram". Imperial units only where the statutory text names them, as rough equivalents, never as the working unit. Conversions give mixed units ("1 kg 200 g") as well as single units (1200 g). Money: pence alone under £1 ("45p"); £.p decimals from the year the card allows ("£3.45", spoken "three pounds forty-five"); never "£3.45p" or "0.45p"; UK coins and notes only; prices plausible for the item. Dates as "3 March"; 24-hour times as "14:05".
- **Large numbers.** One digit-grouping style for 5+ digit numbers on screen (set on the range card: "12 450" or "12,450"); the child types answers without separators.

**Accessibility.**
- Every prompt is spoken (`say`), every visual has meaning in words somewhere (prompt, caption or explain). Never put the only copy of a number inside a picture, except when reading the picture *is* the skill (clocks, coins, scales, charts): then say the answer in `explain` and `answerText`.
- Don't rely on colour alone: "the shaded part", not "the blue part", and not "the bottom row, green" in a reaction. Highlights are extras.
- **Pre-readers (R–Y1, and any Y2 pack aimed at weak readers): hard rules** (lint pending; tools in §12):
  - every word or phrase option, card and bucket has `say` (or `readOptions: true`), or is a picture with `alt`, in items **and** episode your-turns, unless reading that word is the skill (number-word spelling);
  - once options speak, the item `say` doesn't list them; never list them in a different order from the tiles;
  - no letter labels (A/B/C) on options; drawn A/B inside a diagram only if Pip says the letter and no option depends on reading it ("the first / the second" is better);
  - every number shown in a sequence is spoken;
  - colour cues use `pictures` with `colour` + `named`, never plain diagram fills;
  - `clock-read` and every respond widget with options take `readOptions: true` (round 9), like single-choice.
  - Checked by the review lint `early-unspoken` (§14).
- ≤ 4 options for single-choice in KS1 (≤ 5 later). Fixed sensible order for signs and words.
- Drag widgets also work tap-then-tap; don't write "drag" in prompts — "Put… in order", "Sort…".
- One question per screen. No double negatives. No trick wording.
- Plain shapes for objects (`dot`, theme shape); pictures are decorative only.
- Fluency KPs still have no timer; "quickly" is banned.

**Maths language: rules that later stop being true** are banned: "you can't take a bigger number from a smaller one", "there's no room before 0", "the big number goes first", "multiplying makes bigger", "teen numbers start with 1". Say what is true now: "swapping a take away changes the answer".

**England conventions.**
- Time: o'clock, half past, quarter past, quarter to, "five/ten/twenty/twenty-five past", and after half past "twenty-five/twenty/ten/five to seven". Never "35 minutes past 6". In templates (until a time-words function is in FUNCS):
  `"h12": "h % 12 == 0 ? 12 : h % 12"`, `"nh": "h12 % 12 + 1"`,
  `"tw": "m == 0 ? words(h12) + \" o'clock\" : (m <= 30 ? at(['five', 'ten', 'quarter', 'twenty', 'twenty-five', 'half'], m / 5 - 1) + ' past ' + words(h12) : at(['five', 'ten', 'quarter', 'twenty', 'twenty-five'], (60 - m) / 5 - 1) + ' to ' + words(nh))"` (see `MA.Y2.M.7.k3`).
- "anti-clockwise" with the hyphen. "exchange" or "make a new ten" in child text, never "regroup", "borrow" or "carry".
- Units spoken in full ("2 litres", "60 millilitres"); symbols only on screen.
- `{setting}` already carries its article: "at {setting}", never "the {setting}".
- True-false: put the statement in `say`; answerText as a sentence ("That's true: 10 − 3 is 7"), and reactions end "{answer}." not "It's {answer}." when answerText is a sentence.
- "−" (U+2212) in on-screen subtraction; ASCII `-` in expressions and `equation-entry` answers.

---

## 8. Review checklist

Before you mark a pack done (author) and before you flip `reviewed` (person):

**Maths**
- [ ] Teaches exactly the KP description; nothing beyond its band or year (check `prerequisites`).
- [ ] Every number, answer, reaction and explain is right (recompute the episode by hand).
- [ ] Concrete → pictorial → abstract in the episode; the reteach uses a different representation.
- [ ] Items cover ≥ 2 representations, ideally the KP's own; at least one item is not multiple choice when the KP allows it.
- [ ] Each band generates sensible numbers (no 0-only, no trivial `a + 0` unless that's the point, no impossible items).
- [ ] Inside the year range card (§1), unless the KP is an extension.
- [ ] Band 3 forces the trap case; the answer histogram is balanced (no value > 50%, true-false 40–60%, no fixed position).
- [ ] Explain and answerText read right at 0, 1 and 10 (and the band's extremes).
- [ ] The picture matches the facts: properties stated (right angles, equal sides, edges) are those of the drawn shape (use `shapeFact()`, check `?storyboard=`). A shape keyed "not a right angle" or "not parallel" is at least 10° away; nothing straddles a boundary it is keyed against.
- [ ] Answer-set integrity (§4) on every choice spec: exactly one right option, no collapsing options, realistic distractors, checked over 300 items per band.
- [ ] Each `band3Trap` read against 10 band-3 items: the trap in at least half, its rule kept, not easier than band 1.
- [ ] Grading matches the question (§4): no punctuation or exact-form grading unless that is the skill; every defensible answer accepted; the inverse sentence rejected where a picture fixes one.
- [ ] Measures are plausible for the object; mixed units where the year expects them.

**Feedback**
- [ ] Pip's planted mistake is the KP's most common misconception, and the child fixes it in a your-turn.
- [ ] Every rule has an `example`; the checker is clean (0 problems, 0 warnings).
- [ ] Reactions explain why with the actual numbers; hints don't give the answer.
- [ ] `answerText` is natural speech; the true-false statement is spoken.
- [ ] Every `equation-entry` that implies a form has a form check.
- [ ] No named rule matches answer ± 1, an operand or a shown number (unless `overlapOk` and that is the error).
- [ ] No pack-level reaction or hint names a digit, coin, hand or picture part that some item raising it doesn't have.
- [ ] Pip's planted-mistake line ends with the question the widget answers; Pip speaks in the first person; every episode `diagnose` can be entered.

**Child**
- [ ] Language fits the key stage (§7); no timers or speed words; British English.
- [ ] Theme only in the hook (`{items}`, `{setting}`); your-turn screens show only the maths.
- [ ] Works with sound off (prompts on screen) and with colour off.
- [ ] R–Y1: every word option, card and bucket is spoken (items and episode); no letter labels; sequences spoken; no colour-only cue (§7).
- [ ] Neither the picture nor the beat before a your-turn gives the answer away; the answer isn't predictable from its position in the voice line.
- [ ] `?storyboard=` checked for overflowing labels in tables, strips and shape tiles, not only captions.

**Provenance**
- [ ] All wording original; `sources` list only the KP and statutory text, never a publisher (not even "structure only"); `reviewed: false`.
- [ ] `meta.schoolStep` and `meta.title` are our own words: never a scheme's small-step title (see `blocked-phrases.txt`) or any other published resource's title. Reword any exact match, even a generic one. Prompts and child text don't reuse those titles either.
- [ ] Patterned on another year's pack? Use it for structure and vocabulary, not text: your own title, intro and prompts, at most 3 strings identical to it, and band 3 inside your own year's range.
- [ ] Spot-check: search one distinctive phrase per pack; if it hits a publisher page, reword.

---

## 9. Skeleton and filled example

Skeleton (copy, fill, delete what you don't need):

```json
{
  "unit": "MA.Y2.X.n.kn",
  "version": "0.1.0",
  "reviewed": false,
  "draftedBy": "content agent (Claude), YYYY-MM-DD",
  "sources": ["NC Y2 maths statutory text (OGL): …", "KP description MA.Y2.X.n.kn"],
  "meta": { "title": "…" },
  "intro": "Today: …",
  "win": "You can … now, {name}!",
  "parentTip": "…",
  "episode": { "id": "xn-kn-main", "title": "…", "beats": [] },
  "reteach": { "id": "xn-kn-reteach", "title": "…", "beats": [] },
  "items": [],
  "misconceptions": []
}
```

Filled example: `src/content/packs/MA/Y2/MA.Y2.NPV.4.k3.json` ("Compare two-digit numbers with <, > and ="), version 0.2.0 after the round 1 review. What to notice:

- **Episode**: concrete first (`BundleTens`: 52 and 48 of the child's items) → the same numbers on the chart, where the one with *more ones* is smaller → rule "tens first" → same-tens case → **Pip's mistake** "9 is bigger than 1, so 61 < 59" (your-turn, `diagnose` `<` → `ones_first`) → a clean your-turn where the ones decide.
- **Reteach** switches the kind of picture (base-10 blocks side by side).
- **Item 1 (symbols) builds every case directly from `kind`**, with no rejecting `where`, so the weights are real ("=" is 17–25%, not 36%): `tidy` (tens and ones agree), `trap` (more tens but fewer ones), `ones` (same tens), `same`, and in band 3 `swap` (digit swaps such as 47/74). `bands.1` drops the trap, `bands.3` forces swaps, same-tens and traps.
- **Rules**, most specific first, each guarded and with a conditional `example`: `ones_first` (only when the ones disagree with the tens), `sign_reversed`, `chose_equal` (= between unequal numbers; not `equal_means_answer`). `answerText` says the whole sentence.
- **Item 2 (place-value chart)**: two charts side by side, "which is greater?", options from values.

Excerpt (item 1 vars; read the file for the rest):

```json
"vars": {
  "kind": { "choose": ["tidy", "trap", "ones", "same"] }, "flip": { "int": [0, 1] },
  "t1": { "int": [1, 9] }, "d1": { "int": [0, 7] }, "t2": "1 + (t1 + d1) % 9",
  "o1": { "int": [0, 9] }, "e1": { "int": [0, 8] }, "o2": "(o1 + 1 + e1) % 10",
  "lt": "min(t1, t2)", "ht": "max(t1, t2)", "lo": "min(o1, o2)", "hi": "max(o1, o2)",
  "x": "kind == 'tidy' ? lt * 10 + lo : (kind == 'trap' ? lt * 10 + hi : (kind == 'swap' ? t1 * 10 + t2 : t1 * 10 + o1))",
  "y": "kind == 'tidy' ? ht * 10 + hi : (kind == 'trap' ? ht * 10 + lo : (kind == 'swap' ? t2 * 10 + t1 : (kind == 'ones' ? t1 * 10 + o2 : t1 * 10 + o1)))",
  "a": "flip == 1 ? y : x", "b": "flip == 1 ? x : y"
},
"bands": { "1": { "kind": { "choose": ["tidy", "tidy", "ones", "same"] } },
           "3": { "kind": { "choose": ["swap", "swap", "ones", "ones", "trap", "same"] } } }
```

---

## 10. Format limits (work around, then report)

- One `rep` per item spec; a pack needs ≥ 2 specs to pass the quiz rule.
- Template answers are computed by expressions only; no loops. Sequences: build them from `range(a, b, step)`.
- (Fixed in round 3: per-stage bands, `Show` draws every visual, `equation-entry` form constraints, object literals and list functions in expressions, picture cards, rare-case rules.)
- (Fixed in round 5: `base-10-build` starting blocks and exchange, the `Regroup` scene, `timeWords()`, `fill-blanks` `anyOrder`, the misconception registry, strict `band`.)
- Coverage for a batch: `npm run content:coverage -- --year Y3 --kps <file of KP ids>` lists the KPs with packs, the missing ones and extra files; it exits 1 if anything is missing or extra.
- If the format can't express a KP's key idea, write the best sound pack you can and list the gap in your report. Never edit engine, widget or curriculum code from a content task.

---

## 11. Secondary maths (Y7–Y13): round 6 tools

Everything here is additive: primary packs need none of it. Every tool has a live demo in the gallery, under "Secondary maths features". Open one with `?gallery&w=<key>`; the key is given in brackets below. Y7+ units get secondary styling automatically.

### Typed algebra (`algebra-entry`, `equation-entry`)
- **`vars` is enforced.** A letter outside `vars` (and `pi`, `e`, `constants`) is "can't read", not a silent product. So list every letter the answer may use.
- **Function names:** `sqrt cbrt sin cos tan sec csc cosec cot asin acos atan arcsin arccos arctan ln log exp abs`.
  - `log_2(x)` gives a base.
  - `sin^2 x` means (sin x)².
  - `sin^-1 x` is asin.
  - `x⁻¹`, `∛` and `°` are accepted.
- **`angle: "deg"`** makes trig work in degrees, with exact values at 30°/45° multiples. Use it on the widget, or on an `expression`/`equation` check.
- **`constants: ["c"]`** handles "+ c": the answer must use the constant, and may differ from the expected answer by any constant. Demo: `algebra-constant`.
- **`form: "completed-square"`** requires a(x + p)² + q. Demo: `algebra-completed-square`.
- **`notSameAs: ["<the question's expression>"]`** stops "typing the question back" from passing, however it is spaced. Add it whenever the task is to simplify, factorise or rearrange.
  - The answer itself must pass its own form check; `content:check` tests this.
- **`mode: "solutions"`** takes answers like `x = 3 or x = −2`, `x = ±√5`, `3, −2` or `none`.
  - The check is `roots`: set equality, with `tolerance?` and `angle?`.
  - The answer is that text, or a list of numbers.
  - Don't reveal how many solutions there are. Demo: `solutions-quadratic`.
- **`mode: "inequality"`** takes answers like `x < 3`, `−2 ≤ x < 5`, `5 > x ≥ −2`, `x ≤ −1 or x > 4`, `x > 2 and x < 5`, `all` or `none`.
  - The check is `inequality`: the same solution set, with ends open or closed.
  - The answer is text in the same syntax. Demo: `inequality-number-line`.

### Exact answers (`exact-entry`)
`format` is one of `fraction | mixed | ratio | standard | surd`, plus `simplest?`, `mixed?: "required" | "either"`, `parts?` (ratio, 2–4), `names?`, `prefix?` and `unit?`.

| format | answer | graded |
|---|---|---|
| fraction | `frac(n, d)` or `simplest(n, d)` | by value; `simplest: true` requires lowest terms |
| mixed | `mixed(n, d)` → `{w, n, d}` | by value; the whole part must be taken out unless `mixed: "either"` |
| ratio | a list `[a, b]`, or `ratio(a, b)` (simplest form) | in proportion; `simplest` requires integers with gcd 1 |
| standard | `stdForm(x)` → `{a, e}` | 1 ≤ \|a\| < 10 and the same value |
| surd | `surd(n)` → `{k, r}` | same value; `simplest` requires r to be squarefree |

- Misconception `when` rules see `response.n`, `response.d`, `response.w`, `response.a`, `response.e`, `response.k` and `response.r`.
- Demos: `exact-entry` (the main gallery), `exact-mixed`, `exact-ratio`, `exact-standard`, `exact-surd`, `tree-without-replacement`.

### Template maths library (expressions)
- **Number:**
  - `sqrt cbrt root(x, n) isSquare isCube exp ln log(x, b) clean sign`
  - `gcd hcf lcm isPrime primes(a, b) primeFactors primeFactorText factors factorial nCr nPr`
- **Trig and geometry:**
  - `sin cos tan asin acos atan atan2` are in degrees and exact. `rsin rcos rtan` are in radians; convert with `rad deg`.
  - `hyp pi`
  - `polar(r, deg, from?) dist mid gradient bearing bearingText rotate`
- **Fractions and ratio:** `simplest toFrac fracAdd fracSub fracMul fracDiv fracValue fracText mixed mixedText ratio ratioText`
- **Rounding and forms:** `sf dp truncate fixed stdForm stdText sup surd surdText`
- **Statistics:** `mean median modes quartiles iqr spread variance sd sampleSd`. Quartiles are the medians of the two halves, with the median left out.

Full list: `src/core/items/maths.ts`.

### Figures from data (`{kind: "figure"}`)
- Points are in maths units, with y up: `points: {A: [0, 0], B: "{pt(a, 0)}", C: "{polar(b, 60)}"}`.
- Lists:
  - `segments` with `label`, `ticks`, `arrows` (parallel), `dashed`, `extend` and `arrow`.
  - `polygons` with `sides` labels and `ticks`.
  - `circles` and `arcs`, using `r` or `through`; arcs take `sector`.
  - `angles` with `label`, `right`, `reflex` and `arcs`.
  - `labels`, `north` (bearings), `names`, `dots`, `label` (caption) and `alt`.
- The renderer scales the figure and places the labels. Every name you use must exist in `points`.
- Demos: `figure-triangle`, `figure-circle`, `figure-bearing`, `construction-proxy`.

### Curves on a grid (`grid`)
- `curves: [{fn: "x^2 - 3x + 2", domain?, dashed?, label?, tone?, angle?}]`. The `fn` is typed like `algebra-entry`, and the curve breaks at poles.
- `asymptotes: [{x: 2}, {y: 0}]`.
- `shade: [{fn, fn2?, from, to}]` shades under a curve or between two curves.
- `strips: [{fn, from, to, n, rule}]` draws rectangles or trapezia for area estimates.
- `circles`, and `arrow` on `lines` (vectors).
- `fit: true` scales x and y separately. Use it with `yStep` and `yLabelEvery` for trig or steep curves.
- **Sketch-select:** `single-choice` with grid option visuals generated by `map` from distractor functions. Set `shuffle: false` when the labels are A–D.
- Demos: `plot-roots`, `plot-sketch-select`, `plot-trig-degrees`, `plot-reciprocal`, `plot-strips`.

### Statistics and probability visuals
- **`tree`:**
  - `branches: [{label, p?, children?}]`, where `p: null` draws "?".
  - `outcomes?` is one entry per leaf; `null` draws "?" and `""` leaves it blank.
- **`box_plot`:** `rows: [{label?, min, q1, med, q3, max, outliers?}], min, max, step?, label?`.
- **`histogram`:** `bins: [{from, to, f}]`. Heights are frequency density unless `density: false`.
- **`number_line`** gains `intervals: [{from?, to?, closedFrom?, closedTo?}]`: ● for closed ends, ○ for open; a missing end runs off the line as an arrow.
- Demos: `tree-without-replacement`, `box-plot-iqr`, `histogram-density`, `inequality-number-line`.

### Other checks
- **`{kind: "rule", when: "<expression>"}`** accepts any response that makes the rule true; `response` and `answer` are in scope. Use it for "give an example", counterexamples and open answers.
  - Also give `answerText`, e.g. "any n with 2ⁿ − 1 not prime, e.g. 4". Demo: `rule-counterexample`.
- **`number` check with `dp: 2` or `sf: 3`:** the response must equal the expected answer rounded that way.
- **`shape-draw` `snap: 0.5`** gives half-step corners, e.g. for enlargement by ½. Answer corners must lie on the snap.

### Still not possible (use a proxy and report it)
- Typeset maths in text (stacked fractions, Σ, ∫ with limits, column vectors): use Unicode, or a `table` for column vectors.
- `π`, recurring-decimal and exact-trig formats in `exact-entry`.
- "Factorise fully" and "lowest terms" form checks: use `notSameAs` plus value.
- Coordinate-pair solution lists.
- Drawing an interval, box plot or histogram as the answer.
- Lines of best fit with a tolerance band.
- 3-D solids, nets and elevations.
- Dragging a curve.
- 2-D inequality regions.
- On-screen compass constructions: use the `construction-proxy` pattern.
- Complex numbers.

---

## 12. Early years (R–Y1): round 7 tools

All additive: nothing changes for packs that don't use them. Each has a gallery demo under "Early years features" (`?gallery&w=<key>`; key in brackets).

### Options a child can't read
- **Picture-only options** [`early-picture-options`]: leave out `label` and give `alt` (the accessible name, e.g. `"a group of ducks"`) or `say`. Never `"A"`/`"B"`/`"C"`: a pre-reader can't use them. Content check rejects a picture option with no label, `alt` or `say`. Don't let the alt give the answer away ("the group of 5" when 5 is asked). Tiles are drawn tablet-size.
- **Spoken options** [`early-spoken-options`]: give each option a `say` (its spoken form; `{vars}` work). Pip then reads the options one by one after the prompt, highlighting each, and again when one is tapped or focused. A tap selects; **Check ✓** answers. So the item `say` no longer needs to list the options: "Where is teddy?" not "Is teddy on, under or next to the box?". `readOptions: true` reads the labels when no option has `say`; `false` turns reading off. Works on `single-choice`, `multi-choice` and `shape-pick`.
- **`shape-pick`** [`early-shape-tiles`]: tiles are now shuffled like options (keep their order with `"shuffle": false` on the template) and drawn big. Tiles take `say`/`alt` too.
- **Cards** [`early-card-audio`]: a `drag-order`, `drag-sort` or `match-pairs` card (and bucket, and left/right item) with `say` is spoken when tapped: `{"label": "Monday", "value": "mon", "say": "Monday"}`. Use it for days, months, seasons, number words — anything a child must hear to sort.

### Pictures instead of hand-drawn diagrams
- **`{kind: "pictures", pic, count, colour?, crossed?, layout?, seed?, named?}`** [`early-take-away`, `early-two-sets`]. `pic` is one of 78 simple drawings (`src/core/content/picture-names.ts`):
  - food: apple banana pear orange strawberry cherry grapes carrot cake cookie egg sweet sandwich icecream
  - animals: cat dog fish bird duck frog ladybird bee rabbit snail
  - toys: teddy ball kite block drum balloon dice partyhat
  - vehicles: car bus boat train plane bike rocket
  - everyday: cup sock shoe hat book pencil spoon key clock door window plate tin box table chair bed jug bottle bucket bowl
  - nature and weather: flower leaf tree sun cloud raindrop snowflake umbrella snowman
  - counting and shapes: counter cube circle square triangle rectangle oval star heart
  - `layout`: `row`, `grid` (rows of 5), `dice` (1–10), `ring` or `scatter`. Scatter is seeded: the same `seed` gives the same picture, so a beat and its your-turn can match.
  - `crossed: 2` crosses out the last two: take-away without a diagram.
  - Two kinds side by side: `sets: [{pic, count, colour?, crossed?}, …]`.
  - A pattern: `sequence: [{pic, colour}, …, null]`, where `null` is the "?" box.
  - Everyday 2-D/3-D shapes: one picture, `count: 1` — e.g. clock (circle), window (square), door (rectangle); ball (sphere), dice/box (cube, cuboid), tin (cylinder), partyhat/icecream (cone).
- **`{kind: "picture_scene", items: [{pic, x, y, size?, colour?, flip?}], w?, h?, ground?}`** — position words. `x` is the picture's centre, `y` where it stands (0–100 by 0–60 by default); later items are drawn in front. "Behind": draw the box after teddy and lift teddy so he peeks over.
- **`{kind: "balance", left: [{pic, count}], right: […], down: "left"|"right"|"level"}`** [`early-balance`] — the heavier side goes down.
- **`{kind: "fingers", n}`** [`early-fingers`] — 0–10 fingers on two hands.
- Not in the set (use a diagram, and say so in your report): hoop, shelf, slope, arrow, string, brick, feather, stone, pillow, scarf, lamb, pumpkin. Pictures have no size option except in `picture_scene`.

### Colour that doesn't rely on colour [`early-colour-pattern`]
Every `colour` (red blue yellow green orange purple pink brown black white) also has its own texture (stripes, dots, checks…). Add `named: true` to write the colour name under each picture when the colour is the point. So a colour-blind child can still sort, match and continue patterns.

### Flash (subitising) [`early-flash`]
`{kind: "flash", visual, ms, start?, again?}` wraps any visual: the child taps **Look!**, sees it for `ms` (300–10000; 1500–2000 for Reception), then it hides before they answer. `start: "auto"` shows it at once; `again: true` allows one more look. In an episode, a beat whose your-turn uses a flash shows an empty "?" box while the beat plays, so the picture isn't given away. Don't flash teaching beats.

### Touch to count [`touch-count`]
`{"type": "touch-count", "pic": "duck", "count": 7, "layout": "scatter", "seed": 3}` + respond (number pad by default). Each tap marks a picture with the next number and Pip says it; a picture counts once. **Start again** clears; the answer pad appears when every picture is counted, or on **Done**. Answer: the number. Use `layout: "row"` when the KP is "start at one end".

---

## 13. Written methods and KS2 tools (round 8)

All additive. Each has a gallery demo under "Written methods and KS2 features" (`?gallery&w=<key>`; key in brackets).

### Written methods [`written-add`, `written-sub`, `written-short-mul`, `written-long-mul`, `written-short-div`, `written-long-div`]
`{"type": "written-method", "method": "add", "a": "{a}", "b": "{b}", "working"?: true}`. `method`: `add`, `sub`, `short-mul` (b ≤ 12), `long-mul` (b two digits), `short-div` (÷ 2–99, bus stop), `long-div` (÷ 2–99). Laid out the UK way: digits in columns, exchanges written small under the answer line (add, multiply), crossed digits with the new value above and a small 1 before the digit that gained ten (subtract), a gold placeholder 0 (long multiplication), remainders carried in front of the next digit and "r n" (short division), take-away rows with the next digit brought down (long division).
- The child types digit by digit into answer boxes (right to left in columns, left to right in division). There is a box for every column the answer could use, and division always has remainder boxes, so the boxes don't give the length or the remainder away. On **Check ✓** each digit shows ✓ or ✗ for a moment, then the answer goes in.
- Answer: the number (`a + b`); a division with a remainder answers `"q r n"` (text check), e.g. `answer: "written('short-div', a, b)"` gives `37` or `"37 r 1"`. Content check rejects an answer that isn't the layout's.
- `working: true` (long-mul, long-div) makes the working rows boxes too and marks them; only the answer is graded.
- Expressions: `written(m, a, b)` (the answer), `exchanges(m, a, b)` (how many exchanges; use in `where` and bands: `where: "exchanges('add', a, b) == 2"`), `writtenSlip(m, a, b, slip)` (the answer a known mistake gives, for `equals` rules).
- Slips → registry ids:

| method | slip | e.g. | registry id |
|---|---|---|---|
| add | `no_exchange` (exchange dropped) | 47 + 36 → 73 | `no_regroup` |
| add | `exchange_written` (whole column sum written) | 47 + 36 → 713 | `no_regroup` |
| add, sub | `misaligned` (short number lined up on the left) | 345 + 21 → 555 | none yet — proposed `columns_misaligned` |
| sub | `smaller_from_larger` | 41 − 17 → 36 | `smaller_from_larger` |
| sub | `exchange_not_taken` (ten added, not taken) | 41 − 17 → 34 | `no_regroup` |
| short-mul | `no_exchange` / `exchange_added_first` | 26 × 3 → 68 / 98 | `no_regroup` |
| long-mul | `no_placeholder` / `tens_row_missing` | 23 × 14 → 115 / 92 | none yet — proposed `no_placeholder_zero` |
| short-div | `remainder_dropped` (each digit alone) | 74 ÷ 2 → 32 | `leftover_ten_dropped` |
| short-div, long-div | `remainder_ignored` | 75 ÷ 2 → 37 | — (a near miss) |

  `writtenSlip` returns null when a slip doesn't apply; guard with `when` or `where` so the rule never equals the answer (no exchange → no slip).
- Show it worked: `{kind: "written", method, a, b, show?: "question"|"answer", upTo?}` [`written-visual`], or animate it column by column in an episode with the **Written** scene: `{"scene": "Written", "props": {"method": "sub", "a": 403, "b": 127, "caption"?: "none"}}` (each step appears in turn; the caption gives the calculation when done).

### Fraction number lines [`fraction-line-place`, `fraction-line-mixed`]
- `number_line` visual, `number-line-read` and `number-line-place` take `denominator` (2–24): ticks every 1/d, labelled as fractions over d (6/8 stays 6/8); `mixed: true` labels past 1 as mixed numbers (1 1/4). Marks, arrows and line values can be fractions: `"3/4"`, `"1 1/2"`, `"-2/5"` (a whole number stays a number, not `"34"`).
- `number-line-place` with `denominator` answers a fraction `{n, d}` graded by value, so 2/4 = 1/2 and 9/4 = 2 1/4; the answer must be on a tick. `readout: false` hides the label over the placed point.
- **NumberLineJump** takes fraction `start` and `jumps` with `denominator`/`mixed`: `{"min": 0, "max": 1, "start": "1/7", "jumps": ["2/7", "3/7"], "denominator": 7}`.

### Pounds and pence [`money-pounds-pence`]
- `money-entry` `unit: "£p"`: two boxes, £ [ ] and [ ] p (arrows, "." or space move between them). Answer in pence, as for the other units.
- `coins` `total` and `coin-select` `showTotal` take `"and"` ("£1 and 50p") or `"decimal"` ("£1.50"; `true` is the same). `money(p, 'and')` in text. `coinsFor(p)` gives the fewest UK coins for p pence.

### Exact blocks in episodes
A `base-10-build` your-turn with `answer: "blocks"` keeps `answer` = the target and grades the exact blocks: the standard ones (6 tens 3 ones for 63), or give them with `"blocks": {"tens": 5, "ones": 13}` when the beat exchanged. Content check rejects `blocks` that don't make the answer.

### Lines of symmetry
Shape facts have `symmetryLines` (`shapeFact('kite', 'symmetryLines')` = 1); a test checks each drawn shape has exactly that many mirror lines. `right-triangle` is drawn scalene (0). A circle has no number (infinitely many), so it is null — don't ask it.

### Still not possible
- Exchange marks the child writes are not graded (only answer and working digits).
- Long multiplication's carries inside a partial product are not drawn.
- Decimals in written methods; written methods with more than two numbers.

## 14. Review lints and early-years tools (round 9)

All additive. Gallery demos under "Early years: spoken ends, towers, units, unmarked lines" (`?gallery`; key in brackets).

### Review lints
Listed in `--lint-report`; they fail only with `npm run content:check -- --strict-review` (coordinators: run it on every new batch; the existing tree doesn't pass it yet).

| Lint | Flags | Fix |
|---|---|---|
| `answer-set` | over sampled items: a wrong option the same as the answer (same text, or the same bare number: "0.5" / ".5"); two wrong options the same; options that collapse (fewer shown than written, because duplicates are dropped); with `isRight`, a set of options satisfying it that isn't exactly the answer | `where` to exclude the coinciding case; distractors from the complement of the category |
| `band3-unchecked` | `band3Trap` given as a reason string only | the object form below |
| `band3-trap` | `{when}` holds in under 50% of band-3 items; a listed rule never fires in band 3; a rule that fires in ≥ 10% of bands 1–2 never fires in band 3 | force the trap in `bands.3`; keep the rule reachable |
| `early-unspoken` | R and Y1: a widget with text options (any widget: choices, clock-read, measure-read, sort buckets…) none of which has `say`, without `readOptions: true`; some options spoken and some not; letter labels A–D; audio-choice text options without `say` | `say` on each option, or `readOptions: true`, or picture options with `alt` |
| `yes-no` | a `say` whose last sentence is a yes/no question ("Am I right?", "Is that fair?") before a widget that isn't true-false or yes/no options | end the line with the question the widget answers |
| `near-right-angle` | a drawn polygon (grid `polygons`, diagram `polygon`, `figure` polygons, as drawn: `fit` grids scaled) with an angle of 80°–100° that isn't 90° (within 0.5°) | make it exactly 90° or at least 10° away |

- **`isRight`** (template key): an expression true for a right option. Evaluated per option with the item's vars plus `option` (the value; a number if numeric) and `label`. `"isRight": "days[option] == 31"`.
- **`band3Trap` object form**: `{"reason": "…", "when": "<expression over vars, true when the item has the trap>", "rules"?: ["<rule id>", …]}`. The string form still works (and still satisfies `band3-easy`), but only the object form can be checked.

### Text answers
- A text answer ignores a trailing full stop, comma, ! or ? even with `keepPunctuation` (opt out per item: `"keepFinalPunctuation": true` on the check). Case is ignored unless `caseSensitive`.
- Without `keepPunctuation`, hyphens and spaces in number words were already interchangeable. With it, add `"hyphens": "any"` to accept "ninety three" for "ninety-three" (Y2 NPV.5.k3 keeps its `missing_hyphen` rule by leaving `hyphens` out).

### Spoken cards, tiles, ends and options
- At the primary level (R–Y6) text cards in `drag-order`, `drag-sort`, `match-pairs` and sentence tiles (`sentence-build`) are spoken on tap (`say` if given, else the label). Letter tiles in `word-build` are not (a letter's name isn't its sound).
- `drag-order` `ends` are buttons that speak: `["smallest", "largest"]` or `[{"label": "smallest", "say": "This end is for the smallest."}, …]` [`order-spoken-ends`].
- `readOptions: true` on `clock-read`, `measure-read`, `chart-read`, `graph-read`, `number-line-read` and `touch-count` options [`clock-spoken`].
- `audio-choice` options can be pictures with `alt` and no label [`sort-hoop`].

### Number lines and grids without symbols
- **NumberLineJump** `caption: "none"` (no equation; `"land"` shows only the landing number; default the sum) and `hopLabels: false` (no "+1" over the hops). Use both in R and wherever the KP has no symbols.
- **Unmarked line**: `unmarked: true` on the `number_line` visual, `number-line-read` `line` and `number-line-place`: ticks and labels at the ends only, no readout [`unmarked-line`]. Give a tolerance (`check: {"kind": "number", "tolerance": 2}`).
- **plot-point** `readout: false`: no "(x, y)"; the help says "x across, y up" [`plot-no-coords`].

### Places to put objects
- `place-objects` zones `{"kind": "two-frames"}` (20; the first frame fills first) [`place-two-frames`] and `{"kind": "tower"}` (20, stacked from the bottom) [`place-tower`]; `shape: "cube"`.
- A zone with `"object": {"object": "pencil", "length": 6}` draws the object above unit slots lined up with its start (a plant stands up, with a tower beside it) [`measure-with-cubes`]. Capacity: `length` rounded up + 3 unless given. Objects: pencil, ribbon, snake, stick, plant.
- One zone answers a count (`answer: "n"`); several answer a list.

### Measuring and pictures
- `unit_measure` visual (also as `measure-read` `instrument`): `{"kind": "unit_measure", "object": "snake", "length": 4.5, "unit": "cube"|"paperclip"|"hand"|"straw", "units"?: n, "gaps"?: true, "offset"?: 1}`. `units` sets how many units are drawn (default: the length rounded up; 0 = the object alone, for "how many will fit?"); `gaps` and `offset` draw bad measuring for "what went wrong?" items [`read-unit-measure`].
- Gauges (`ruler`, `scale`, `jug`, `thermometer`) take `numbers: false` (marks only; non-standard comparisons).
- `pictures`: `size: "small" | "medium" | "large"`; `hoop: true` draws the pictures inside a sorting hoop (keeps `named`); `"hoop"` is also a picture.
- `pictogram` `pics: ["cat", "dog", …]` and `table` `rowPics` / `headerPics` put a picture beside each name [`pictogram-pics`].

### Coverage at year close
`npm run content:coverage -- --year Y1` lists every KP of the year without a pack, nc-only included (with its source); `--year all` runs every year. Coordinators closing a year: `npm run content:check -- --require-coverage Y1` (repeatable, or `all`) also fails if any KP of that year has no pack.

### Shapes
The library arrow's tip is now 70° (it was 81.8°). A test checks that no library shape, at any rotation, has a corner within 10° of 90° unless its facts count it as a right angle.

### Still not possible
- Objects in a `picture_scene` can't be named by colour (`named` is `pictures` only).
- `unit_measure` measures length only (no capacity in cups or mass in cubes on a balance beyond `balance`).

## 15. Science and other fact-based subjects: banks, icons, moving diagrams

`template` (§4) is for numbers that vary. For facts and ideas, write rows of plain JSON and let code pick, mix and shuffle them. All three banks work in any subject and need no expressions.

### `question-bank`
`{"generator": "question-bank", "params": {"rep": "picture", "questions": [ … ]}}`. Each question:

| Key | Meaning |
|---|---|
| `band` | 1 meeting the idea, 2 using it, 3 the tricky cases. Left out: any band. Every band needs at least 2 questions; 3 or more keeps practice fresh |
| `rep` | overrides the bank's `rep` for this question |
| `prompt`, `say?`, `show?`, `explain`, `answerText?`, `check?` | as in a template (`say` defaults to the prompt, `answerText` to the right option) |
| `options` + `answer` | tap one; if `answer` is a list, tap all that fit |
| `statement` + `answer: true/false` | true or false |
| `order` (+ `ends?`) | cards to put in order, written in the right order; no `answer` |
| `widget` + `answer` | any other widget written in full: `label-diagram`, `fill-blanks`, `text-entry`, `word-build`, `sentence-build`, `highlight-text`, `audio-choice`, `measure-read`, … |
| `wrong` | `[{"answer": …, "id": "<misconception>"}]`: predicted wrong answers |
| `shuffle: false` | keep options in the order written |
| `readOptions` | overrides the bank's `readOptions` for this question |

Give exactly one of `options`, `statement`, `order` or `widget`. An option or card is text (`"wood"`), or `{label?, value?, icon?, visual?, say?, alt?}`; `value` defaults to the label. Reception and Year 1 options are read aloud unless `readOptions: false`.

### `sort-bank`
`{rep, prompt, buckets: ["fish", …], cards: [{label, icon?, bucket, band?, why?, wrong?: {"<group>": "<misconception>"}}], counts?: [4, 5, 6]}`. Each item deals a fresh handful with something in every group (when they fit). Mark the cards children often misplace `"band": 3` (at least 2): they fill half of a band 3 item. `why` is said after a miss.

### `match-bank`
`{rep, prompt, pairs: [{left, right, band?, say?}], counts?: [3, 4, 5]}`. Two lefts may share a right; they are never dealt together.

### Icons
`{"kind": "icon", "icon": "hedgehog", "label"?, "alt"?}` draws one of the flat pictures in `public/icons` (names: `src/core/content/icon-names.ts`). In a diagram: `{"el": "icon", "icon": "sun", "x", "y", "size"}`, with x and y the centre.

### Moving diagrams
The `Animate` scene takes a diagram (`w`, `h`, `elements`) whose elements may also have `at` / `until` (when they appear and go, 0–1 of the beat), `move: {x, y, from?, to?}`, `orbit: {x, y, turns?, tilt?}` and `shake`. Use it when the movement is the idea (water climbing a stem, the Moon going round the Earth). The storyboard shows the last frame.

### The circuit kit (`circuit-build`)
One loop of places, and a tray of parts to put in them. The circuit does what a real one would: bulbs glow, buzzers buzz and motors turn, more with more cells and less when more parts share the push. Tapping a switch presses it. Things tried in the loop are listed as "It works" or "It's off".

| Param | |
|---|---|
| `start` | `{"loop": [4 to 8 pieces]}`, clockwise from the top left: one on each side, the rest along the top and bottom. Pieces: `wire gap cell cell-back bulb buzzer motor switch-open switch-closed`, or a thing to test |
| `tray` | `wire gap cell bulb buzzer motor switch` and things to test, up to 10. `gap` is "take out". `[]`: the child can only press the switches |
| `goals` | 1 to 6, each one checked: any circuit that meets them all is right |
| `symbols` | draws it as a circuit diagram, and leaves the names off the tray |
| `turn` | tapping a cell turns it round |

Things to test: steel spoon, steel key, copper coin, gold ring, steel paper clip, steel bolt, pencil lead (dimmer than metal), plastic spoon, shiny plastic spoon (looks just like the steel one), plastic ruler, wooden log, glass cup, rubber glove, rubber balloon, wax crayon, wool scarf, clay brick. Also steel scissors, steel can, gold crown and plastic bottle. Add more in `src/core/things.ts`.

The answer is one right circuit, `{"loop": […], "tested"?: […]}`.

| Goal | Met when |
|---|---|
| `{"works": true}` or `false` | its bulbs, buzzers and motors are on, or it has some and they are off |
| `{"parts": {"bulb": 2, "gap": 0}}` | it has exactly this many of each one named: `cell bulb buzzer motor switch wire gap` |
| `{"push": "more"}` or `"less"` | each bulb, buzzer or motor gets more or less than at the start of the step |
| `{"holds": ["steel key"]}` | one of these is in the loop |
| `{"tested": ["steel key", "clay brick"]}` | each has been tried while the rest of the circuit worked, so it was a fair test |

A goal's `key` works as in the text editor (§16). Let the child find out first: "I say a tiny gap doesn't matter. Take out one piece of wire, and see if I'm right!"

### The magnet lab (`magnet-lab`)
A magnet to play with, in one of two places. Dragging, tapping and the arrow keys all work.

- **On a table:** `"things": [1 to 8 things]`, the same names as in the circuit kit. Magnetic things jump onto the magnet when an end comes near, and what was tried is listed as "It sticks" or "It doesn't". `"card": true` lays a sheet of card over them; the magnet works through it.
- **On a track:** `"other": "NS" | "SN" | "steel"` is the bar at the far end, by its poles from left to right. The child pushes their own magnet up to it, and can turn either one round. `"hide": true` hides what the bar is. `"start": {"mine": "SN"}` sets which way round the child's magnet begins (`NS` if left out).

The answer says what was done: `{"tried": […], "stuck": […]}` on a table, `{"mine", "other", "touching", "seen": ["S attract", "N repel"]}` on a track. `seen` names the end of the child's magnet that faced the bar.

| Goal | Met when |
|---|---|
| `{"tried": […]}`, `{"stuck": […]}` | the magnet has been near each of these; each of these is on it |
| `{"saw": "repel", "end"?: "S"}` | the bars did this, with this end of the child's magnet facing |
| `{"bothEnds": true}` | both ends of the child's magnet have been tried |
| `{"touching": true}` | the bars are together now |

Only steel things are magnetic here. Steel never repels: that is how a child tells a magnet from plain steel.

### The light lab (`light-lab`)
Light to play with, in one of three places. Give exactly one of `box`, `shadow` or `beam`.

- **A dark box:** `"box": [1 to 6 things]`, looked at through a peephole. The lid can be open, open a crack, or shut. In the dark only things that make their own light can be seen (`torch`, `phone screen`). `"torch": true` adds a torch that shines in through the side.
- **A shadow theatre:** `"shadow": [1 to 4 things]`. A thing 8 cm tall is held 10, 20, 30 or 40 cm from a torch, in front of a sheet 60 cm away, so its shadow is 48, 24, 16 or 12 cm tall. Card, brick and teddy make a dark shadow, tissue paper a faint one, and clear plastic and glass hardly any. `"measure": true` adds a ruler and a table to fill in; `"rays": true` draws the edges of the light.
- **A beam:** `"beam"` is a board at night, in rows of squares.

| Square | What it is |
|---|---|
| `>` `<` `^` `v` | the torch, one to a board. `"turn": true` lets the child turn it. |
| `/` `\` | a mirror: a tap turns it to the other one. In JSON, `\` is written `\\`. |
| `E` `G` | Pip's eye, a gem: where the light must get to |
| `B` `R` | a book, a rock: rough, so they scatter light every way, once |
| `#` | a black block, which stops light |
| `\|` | a card as tall as the board. Fill the whole column. `"holes": [1, 0]` gives the row of the hole in each card, from the left; a tap moves it down. |

The answer says how things are and what was done: `{"thing", "lid", "torch", "dark": […]}` for the box, `{"thing", "cm", "shadows": […], "sizes": […]}` for shadows, and `{"beam": [rows], "holes": […]}` for a beam. `start` has the same shape; without it the first thing is in the open box, nothing is in front of the torch, and the board is as given.

| Goal | Met when |
|---|---|
| `{"thing"}`, `{"lid"}`, `{"torch"}`, `{"cm"}` | that is how things are now |
| `{"dark": […]}` | each of these has been looked for with the lid shut and the torch off |
| `{"shadows": […]}`, `{"sizes": [10, 20]}` | each shadow has been seen; the shadow has been measured at each distance |
| `{"hits": true}` | the light gets to every eye and gem on the board |

No candles in the box: children might copy it.

### Science rules
- **True now and true later.** Don't teach a simplification that must be unlearned: not "heavy things sink", "plants eat soil", "the Sun moves round us", "all metals are magnetic", "electricity gets used up". Say "most", "many" or "usually" when there are exceptions, and never key an exception as wrong.
- **Classify by the feature, not the place**: a whale is a mammal because it breathes air and feeds its young milk.
- **Anything to try away from the screen must be safe for a young child**: no tasting unknown things, no looking at the Sun, no mains electricity, no flames or hot water, no wild fungi or berries, nothing small enough to choke on for Reception. Say "with a grown-up" for water, scissors, kitchens and going outside, and "wash your hands" after soil and animals.
- **Bodies, growing up and health**: factual and kind. No comparing bodies, no "good" and "bad" foods, no blame. Puberty and reproduction stay at the level of the statutory text.
- Real names of species are common British ones first (oak, robin, hedgehog); numbers and records are given only when the lesson needs them, and rounded.

## 16. Computing: block programs and pretend screens

Gallery demos under "Computing" (`?gallery`; key in brackets). Programs really run (`src/core/code/program.ts`), so answers are worked out or checked by running them, never typed in on trust.

### Programs
A program is a list of blocks, `{"do": …}`:

| Block | Reads as |
|---|---|
| `{do: "when", event: "green flag tapped"}` | when green flag tapped (first block only) |
| `move`, `back` (+ `steps?`, default 1), `left`, `right` | move 2, back 1, turn left, turn right (quarter turns) |
| `{do: "go", dir: "up", steps?}` | one arrow step, whichever way the robot faces (Reception, Year 1) |
| `{do: "say", text}`, `{do: "act", text}` | say "Hi", or any action ("turn the heater on"). `{score}` in the text is filled from a variable |
| `{do: "set", var, to}`, `{do: "change", var, by}` | set score to 0, change score by 1 |
| `{do: "ask", text, var}` | ask "How old are you?" and keep the answer in `age` |
| `{do: "repeat", times, body: []}`, `{do: "until", cond, body: []}` | repeat 4 times, repeat until |
| `{do: "if", cond, then: [], else?: []}` | if, if … else |

`steps`, `to`, `by`, `times` and `cond` can be expressions over variables and inputs (`"score > 3"`, `"temperature < 18"`). Two conditions look at the robot's grid: `wall_ahead` and `at_goal`. A program that runs over 500 blocks counts as never stopping.

A **world** is the robot's grid: `{cols, rows, start: [x, y], dir?, goal?, walls?, stars?, pen?}`. Squares count from 0 at the top left. `pen: true` draws the robot's path.

### Widgets
| Widget | Params | Answer |
|---|---|---|
| `code-read` | `code`, `world?`, `inputs?`, `tap?` | `tap: "cell"`: the square the robot stops on, `{x, y}`. `tap: "block"`: the block's path, `"1"` for the second block, `"1.0"` for the first block inside it, `"1.e0"` inside its else [`code-debug`]. `inputs` are written above the program ("temperature is 25"), so don't repeat them in the prompt. No `tap`: `options` or a number, as in `measure-read` [`code-variables`] |
| `code-build` | `palette` (1–8 blocks), `start?` (a program to fix), `world?`, `cases?` (`[{inputs?, answers?}]`), `uses?` (blocks that must appear), `maxBlocks?`, `facing?` (the last direction matters) | one right program [`code-loop`, `code-if`] |

`code-build` marks what a program **does**, so any program that works is right. It is right when the robot reaches the goal with every star and no bump; with `pen`, when the drawing is the same; without a world, when it says and does the same as the answer in every case. Give an `if` at least one case each side of the condition, and one on the boundary. Children can press Run as often as they like before Check. Each press tries the next case and says which ("Test 2 of 3: temperature is 15").

Content check refuses a `code-read` answer that isn't where the robot stops, a `code-build` answer that doesn't work or bumps, and a `start` that already works.

In templates: `codeEnd(code, world)` gives the last square, `codeRun(code, world?, inputs?, answers?)` gives `{x, y, dir, vars, out, bumped, stars}`, and `codeCount(code)` the number of blocks.

### The text editor
`text-editor` is a small word processor. A child taps a word (or slides across several) and presses a button; typing is a line at a time.

| Param | |
|---|---|
| `start` | the page: a list of lines. A line is `"plain words"`, `{"t": "words", "bold"?, "italic"?, "underline"?, "size"?: "small" \| "normal" \| "big" \| "huge", "colour"?}`, `{"words": ["mixed", {"t": "looks", "bold": true}]}`, or `{"picture": "<icon name>"}` |
| `tools` | the buttons: `bold italic underline size colour plain type picture move delete`. Undo is always there |
| `goals` | what the finished page must have, each one checked. `[]` is a page of their own: anything is right, and the button says "I'm done" |
| `pictures` | up to 8 icon names for the picture button |

The answer is one right page, in the same form as `start`. Any page that meets every goal is right.

| Goal | Met when |
|---|---|
| `{"words": "Cake sale"}` | the words are on the page, on one line |
| `{"words": "Cake sale", "look": {"bold": true}, "only"?: true}` | they have that look (`big` also accepts huge); `only`: no other word has it |
| `{"look": {…}}` | some word has it |
| `{"top": "Cake sale"}` | the first line with words has these |
| `{"picture": "dog"}` or `{"picture": true}` | that picture, or any |
| `{"wrote": 2}` | at least 2 words the page didn't start with |
| `{"colours": 2}`, `{"readable": true}` | at most 2 colours, black included; no yellow or orange words |

In a together step, a goal's `key` names the `react` line to use while it is the first goal missing. In templates, `docWith(page, 'words', {bold: true})` gives a page with a look added, and `docHas(response, {words: 'Cake sale'})` tests one goal in a misconception rule. What a child types stays on the device.

### The spreadsheet, the database, and files and folders
All three answer with the child's work as it ends up. Any work that meets every goal is right, and in a together step a goal's `key` names the `react` line to use while it is the first goal missing.

`spreadsheet` really works things out. A child taps a cell, types with the keys on screen, and taps other cells to put them in a formula. `start` and the answer are `{"cells": [["Party", "Price"], ["pizza", "6"], ["total", "=B2+B3"]]}`: what is typed in each cell, row by row. Formulas have `+ - * / ( )`, cell names and `SUM(B2:B5)`. `edit` lists the cells the child can change.

| Goal | Met when |
|---|---|
| `{"cell": "B4", "shows": 8}` or `{"cell": "B4", "atLeast": 8}` | the cell has that value, or more |
| `{"cell": "B4", "formula": true}` | it is worked out by a formula (`false`: typed in) |
| `{"cell": "B4", "shows": 12, "when": {"B2": "6"}}` | it would show that if B2 were changed. Use it to refuse a formula that is right by luck |
| `{"kept": ["B2"]}` | these cells are as they were |

`database` is one table: `fields` (the first one names the record) and `records`. `can` lists what the child may do: `sort`, `filter`, `add`, `point`. The answer is what was done: `{"sort": {"field": "Age", "down": true}, "filters": [{"field": "Pet", "op": "=", "value": "dog"}], "added": [["Rex", "dog", 3, "meat"]], "record": "Pickle", "field": "Age"}`, with only the parts that matter.

| Goal | Met when |
|---|---|
| `{"shows": ["Rex", "Pickle"]}` | these records and no others are on show, in any order |
| `{"top": ["Rex"]}`, `{"sorted": "Age"}` | these come first, in this order; it is sorted by that field |
| `{"filters": 0}` | this many filters are on |
| `{"added": {"Name": "Rex", "Age": 3}}` | a record was added with these values. Capitals don't matter |
| `{"record": "Pickle"}`, `{"field": "Age"}` | the child tapped that row, or the name of that column |

`file-desk` is a window of files. Tap one to see the picture in it, then give it a new name (from `names`) or put it in one of the `folders`. With `stamps` there is also a page to make a picture on, which is lost if it is closed without saving; `"saving": false` takes the Save button away, so that a child can find that out. `start` is `{"files": [{"id": "rocket", "name": "work 3", "picture": ["rocket"], "folder"?: "Photos"}], "open"?: "rocket", "page"?: []}`. A child never sees an `id`, and the picture they save has the id `mine`.

| Goal | Met when |
|---|---|
| `{"open": "rocket"}`, `{"opened": ["rocket", "bee"]}` | that file is open now; each of these has been opened |
| `{"named": {"rocket": "rocket picture"}}` | it has that name |
| `{"filed": {"rocket": "Photos"}}` | it is in that folder |
| `{"saved": true}`, `{"closed": true}`, `{"lost": true}` | their picture is saved; nothing is open; a picture was closed without saving |

### Tools to make things with
Six more widgets work the same way: a `start`, `goals`, and an answer that is the finished work, in the same form as `start`. Any work that meets every goal is right, and a goal's `key` picks the `react` line. The engines are in `src/core/making/`, with a comment on every goal.

| Widget | Its work | Goals | Also needs |
|---|---|---|---|
| `typing`: a sign and a keyboard | `{"text": "Pip is in\nhello"}`. Letters, spaces and new lines only | `{"text": "Pip", "anyCase"?: true}` | |
| `photo-editor`: a camera, then the photo it took | `{"taken", "still", "close", "light": -2 to 2, "turn": quarter turns, "small", "cut": [top, right, bottom, left]}`, all optional | the same fields but `cut`, and `clean` (the spoiler is cut out), `whole` (what it's of isn't cut) | `subject`, `tools`: `still close lamp shutter turn light crop smaller`, and `spoiler`?: `{"what": "thumb" or a picture, "at": "top left"}` |
| `stop-motion`: a toy, a camera and a strip of photos | `{"frames": [{"at": 0 to 100, "hand"?: true}], "at": 5, "played"?: true}` | `frames` (at least), `reach`, `smooth` (no move is bigger), `jumpy` (some move is this big), `moving`, `hands`, `played` | `toy` |
| `sound-editor`: a recording to split, trim and mix | `{"pieces": [["…", "Hello!", "cough"]], "music"?: 0 to 3, "played"?: true}`. `…` is a second of silence, `cough` and `bang` are noises, and Pip's voice says the rest | `starts`, `ends`, `without`, `keeps`, `music: [from, to]`, `played` | |
| `shape-drawing`: shapes in layers | `{"shapes": [{"id": "left eye", "kind": "circle", "x", "y", "size", "colour", "group"?}]}`, from the back to the front, on a page 100 across | `over`, `on`, `above`, `level`, `same`, `grouped`, `kept`, `colours`, `has`, `right` | `tools`: `move layer size colour copy add group delete`. A new shape's id is its kind and a number: `circle 1` |
| `website`: up to five pages, with links that work and a map | `{"at": "Home", "pages": [{"title": "Home", "rows": [{"text"}, {"link": words, "to": title}, {"picture", "credit"?: true}]}], "been"?: ["Quiz"]}` | `been`, `link`, `found` (every page can be got to), `home` (and got back from), `clear` (no "Click here"), `picture`, `allowed`, `credit` | `address` (end it in `.example`), `words` for links, `pictures`: `{"icon", "by", "licence": "CC BY" or "all rights reserved"}` |
| `punctuate`: a sentence to mend. Tap a word, then a pen | `{"text": "Let's eat Grandma!"}` | `text` (any one of these sentences), `capitals` and `small` (words that must and mustn't have one), `ends`, `on`: `[{"word", "mark"}]`, `word` (written just so), `words` (how many) | `pens`: `capital . ? ! , ; : “ ” ( ) – - ' gap close unhyphen`; `means`: `[{"text": ["…"], "pictures": [icons], "says"}]`, what the sentence means as it stands now. Give every right way to write it in `text`, the one to show first. Only marks, capitals and gaps can change, never the letters |
| `word-swap`: be the editor. Tap words in a piece of writing, then swap them or take them out | `{"picked": ["went", "big"]}`: the word now in each place | `are`: `[{"place": 0, "words": ["crept", "tiptoed"]}]` (the right words, all of them), `changed` (so many places have new words, any words), `atMost` (no more words than this; the count is shown) | `parts`: the writing, with a list wherever words can be chosen: `["The dog ", ["went", "crept"], " home."]`; `""` takes the words out. `means`: `[{"when": [{"place", "words"}], "pictures": [icons], "size"?: "small" or "big", "says"}]`; the first that fits is shown. Give places that are already right too, so that the child has to look. `scene`, instead of the pictures of `means`: a little theatre that plays the sentence as it stands now. `{"base": the stage at the start, "does": [{"jumps": {"act": "jump"}}, …]}`, with what each word changes, for each place in turn. A stage has `who`, `many` (1 to 6), `size` (`tiny small big huge`), `with` (small icons beside them); `to` (the other one), `toMany`, `toSize`; `act`: `still walk run jump fly roll shake sleep`, or `hit chase hug`, which are done to the other one; `pace`: `slow fast`; `where`, seen from the other one: `on under above behind front beside in between through over`; `sky`: `day night rain snow sea room`; `when`: `past` (an old photo), `now`, `next` (a thought); `time`: `[{"icon", "at": 0 to 10, "until"?}]`, a line of time where now is 5; and `says`. A place that changes nothing on the stage has `{}`. In a question, leave the scene out if it gives the answer away |
| `sentence-train`: couple parts of a sentence together like trucks, move them and take them off | `{"trucks": ["cat", "chased", "mouse"]}`: the trucks on the train, in order, by id | `says` (one of these sentences, just so; give every right one, the one to show first), `jobs` (lists of jobs in order, such as `[["who", "does", "where"]]`: any trucks with those jobs will do, so the child makes up the sentence), `first`, `has`, `without` (jobs or ids), `most`, `least` (trucks) | `trucks`: `[{"id", "text", "job"?, "pictures"?}]`, written as in the middle of a sentence. The capital, the commas and the end mark come by themselves and move about: `when`, `where` and `how` trucks get a comma at the front, a `join` truck at the front puts one after the next truck, and `comma: true` puts one before it (`, but`). `stuck`: it can't be moved. `asks`: ids that make it a question at the front. `end`: `!` or `?`. `signs`: show the jobs, with other names if you like (`{"who": "subject"}`, or `{}`). `means`: `[{"when": {…}, "pictures", "says"}]`, what happens in it now |
| `pretend-screen`: a pretend phone or web page to practise on. The child does something, sees what happens, and can always go back and choose again | `{"did": ["save", "block"], "marks"?: ["a"]}`: the acts done, in order, and the rows marked, by id | `did` (all of these), `one` (at least one of these, or `least` of them), `without`, `order` (done in this order); each takes acts and marked rows. `marks`: exactly these rows are marked | `app`: `chat web popup plain`, with a `title` or an `address` (end it in `.example`). `rows`: as on the `screen` visual, with `id`? and `icon`?. `acts`: `[{"id", "text", "icon"?, "says", "pictures"?, "adds"?: rows, "hides"?: row ids, "if"?, "unless"?}]`: `says` is what happens then, and `if` and `unless` name what must and mustn't be done first. `mark`: tapping a row with an id can `ring` it or `cover` it up. Let the unwise choice have a true, mild consequence, and never leave a child stuck there: telling a grown-up always works. No real names of people, apps or companies |
| `network-build`: join devices with cables, then send something and see which way it goes | `{"links": ["a-r", "b-r"], "sent"?: ["photo"], "order"?: [1, 2, 3]}`: a cable is the two ids in alphabetical order with a `-` between them; `order` is how the packets were put together | `joined` and `apart` (pairs of ids), `all` (everything can reach everything), `safe` (pairs that stay joined whichever one cable breaks), `through` (`[from, to, by way of]`), `most` (cables), `sent`, `whole` (the packets are in order) | `parts`: `[{"id", "name", "icon", "at": [across, down], "passes"?}]`, 0 to 100 on the board; only a part that `passes` things on, such as a router, lets a message through. `sends`: `[{"id", "from", "to", "icon", "text", "says", "packets"?}]`. `fixed` cables stay, `broken` ones let nothing through, `locked`: no cable can be changed, `loses`: packets on this cable get lost and are sent again. Packets share out the ways that have no cable in common, so a long way and a short way muddle them |
| `search-engine`: pick search words, send a crawler along the links, or choose what makes a page come first | `{"words": ["otter", "food"], "been"?: page ids the crawler went to, in order, "counts"?: ["title"]}` | `top` (this page comes first, adverts aside), `finds`, `without`, `most` (results), `mostWords`, `words`, `been`, `notBeen` | `pages`: `[{"id", "title", "text", "icon"?, "links"?: ids, "ad"?, "year"?}]`; a result has every search word in its title or text. `words`: the ones to choose from. `crawl`: the page where the crawler starts; then only pages it has been to can be found. `counting`: any of `title links new often` for the child to switch on and off |
| `video-editor`: put clips in order, cut their ends, add a title and sound, and watch the film | `{"film": [{"clip": "park"}, {"clip": "dog", "cut"?: [0, 2]}], "title"?, "sound"?, "played"?: true}`: `cut` is the seconds off the start and off the end | `film` (exactly these clips, in this order), `has`, `without`, `first`, `last`, `most` and `least` (seconds), `clean` (the camera is never on the ground), `whole` (nothing good is cut), `title` (`true` for any), `sound`, `played` | `clips`: `[{"id", "name", "icon", "place", "shot", "secs", "hear"?, "oops"?: {"at": "end", "secs": 2}}]`; `place`: `park pool beach room night`; `shot`: `long` or `close`; `oops`: the seconds where the camera was on the ground. `board`: the storyboard, a line for each shot. `titles`. `sounds`: `[{"id", "text", "icon", "says"?}]`: with `says` it is a voice-over, which covers what the clips sound like |
| `photo-tricks`: crop a photo, add or paint out things, change the light, and hear what somebody thinks who sees only the photo | `{"cut"?: [0, 4], "light"?: 0, "gone"?: ids, "added"?: ids, "label"?: true}`: `cut` is the strips off the left and the right, eighths of the photo | `seen`, `unseen` (ids), `light` (-1 dark, 0 right, 1 bright), `label` (it says "Edited"), `honest` (nothing added or painted out) | `place`, as for the video. `things`: `[{"id", "name", "icon", "at": [across, down], "size"}]` in a photo 200 wide and 100 high; `name` with its article. `extras`: the same, to add. `tools`: any of `crop light paint label`. `thinks`: `[{"if"?: a goal, "says"}]`, the first that fits; the last has no `if` |
| `material-lab`: heat, cool, stir, separate and mix materials in a glass dish | `{"did": ["stir", "filter", "hot"]}`: everything done, in order, starting with what `start` has done; `+salt` puts salt in | `form` (`{"water": "solid"}`: solid, liquid, gas or dissolved, in the dish), `been` and `never` (`["water:gas"]`), `pot` and `tray` (exactly these), `air` (went into the air), `temp`, `days` (at most), `waited` (days, at least), `tried` (things done, at least) | `pot` and `shelf`: ids from `STUFF` in `materials.ts`, which holds the real melting and boiling points; add a new material there. `tools`: `hot cold stir sieve filter magnet lid balloon wait light`. `temps`: the temperatures that `hot` and `cold` go through; `temp`: the first one (20 if left out). Water left for a day dries up in 4 days at 5 °C, 2 at 20 °C and 1 at 30 °C. The lid is cold and catches water vapour; the balloon catches any gas. Only a grown-up lights things |
| `test-bench`: set up a test (forces, sounds, plants, melting ice), press Go, watch, and compare the results as bars | `{"set": {"surface": "ice", "push": "big", "load": "empty"}, "tests": [the same, for each test done]}`: every dial is always set | `tested` (`[{"surface": "ice"}]`: a test with each of these was done), `fair` (`{"dial": "surface", "tests": 3}`: this many tests that change only this dial), `last` (how the last test was set up), `same` (`{"times": 3, "of": {"wings": "long"}}`: one test was done this many times), `reads` (`{"least": 3, "most": 5}`: what the last test read; use this or `last` in a question, so that trying everything isn't enough) | `rig`: `roll` (a car on a floor), `shoe` (pull it with a force meter), `force` (push and pull things), `tug` (two pulls on a box), `fall` (drop two things, with and without air), `chute`, `swim`, `lever`, `pulley`, `gears`, `drum`, `ruler`, `string`, `bell` (sound through air, water, wood or nothing), `walk` (away from a bell); for plants and fair tests, `plant` (light, water, space, soil and time), `seed`, `celery` (in blue water), `spread` (how seeds travel), `ramp`, `soak` (papers), `ice`, `cloth` (drying), `slope` (soil washed away), `bridge` (folded paper), `flood`, `spinner` (repeats, with an anomaly on the third), `scales` (a zero error); for habitats, `travel` (animals that swim, fly or walk), `beast` (design an animal for a place), `grower` (plants in four places), `log` (who stays damp), `huddle`, `watch` and `shoal` (living in groups), `beak`, `thirst` (design a desert plant), `snow` (the shape of a tree); for bodies, `pet` (what an animal needs), `sense`, `pulse` (exercise, rest and a fit heart), `arm` (two muscles), `bones` (take some away), `teeth`, `germs` (ways to wash hands), `plate` (a balanced meal), `vessel` (arteries, veins and capillaries); for life cycles, `young` (what a baby animal grows into), `brood` (how many eggs, and how many grow up), `pollen` (bee or wind), `snip` (take away a part of a flower), `copies` (new plants with no seeds); for rocks, the past and families, `drain` (three soils), `strata` (dig in layers), `horse` (55 million years of them), `kin` (a mammoth and an elephant), `suspect` (who nibbled the biscuit), `cliff` (old photos), `pups` (deal out a puppy's features), `passed` (inherited or learnt), `cross` (red and white flowers). Their dials, options and results are in `RIGS` in `experiment.ts`, `fair-tests.ts`, `habitat-tests.ts`, `body-tests.ts`, `cycle-tests.ts` and `past-tests.ts`; the pictures are in `rigs.tsx`, `fair-rigs.tsx`, `habitat-rigs.tsx`, `body-rigs.tsx`, `cycle-rigs.tsx` and `past-rigs.tsx`. `stuck`: dials that the child can't turn |
| `sorting-game`: look closely at things and sort them, in six games | `{"did": ["bat?skin", "bat>mammal"]}`: what the child did, in order. `bat?skin` looks at the bat; `bat>mammal` puts it in a box (in a hoop: `a`, `ab`, `b` or `out`); `y:fur` asks a question of the group at `y` in a tree; `bat:n` sends the bat down the "no" way of a key; `bat` feeds it to the machine; `=fur` guesses the rule, or asks about who is hiding | `placed` (`true`, or `["bat"]`: these are where they belong), `looked` (`["bat?skin"]`, or `["bat"]` for anything about it), `alone` (every thing is by itself), `even` (the first question makes two equal groups), `asked` (`["like"]`), `fed` (this many things were tried in the machine), `solved` (`true`, or the most questions or guesses it may take; in a question, use a number) | `game`: `boxes`, `hoops` (one or two rules, a Venn diagram), `tree` (make a key), `key` (use one: `key` has the question at each place, `{"": "backbone", "y": "fur"}`, and `ends` the names), `rule` (a machine with a secret rule: `secret` is one of the `asks`), `who` (`secret` is one of the `things`). `things`, `asks` (questions) and `looks` (ways to find out) are all in `things.ts`, with what is true of each thing; the content check says when a thing has no answer to a question. `like` ("Do I like it?") is a trap that sorts nothing |
| `food-web`: build a food chain and let the sun shine on it, or change a food web and let the years go by | `{"did": ["0:grass", "1:rabbit", "sun"]}`: what the child did, in order. In a chain: `0:grass` puts grass in the first place, `0:` empties it, `flip:0` turns the first arrow round, `sun` lets the food go along. In a web: `-fox` takes the foxes out, `+fox` puts them back, `dry` and `rain` stop and start the rain, `year` lets a year go by | in a chain `fed` (`true`: the row is full and food got to everybody; or `["fox"]`), `hungry` (`"fox"`: the sun has shone, and it got nothing); in a web `years` (at least this many), `more`, `fewer`, `gone` (`["owl"]`: in some year there were more than at the start, fewer, or none), `took` (`["fox"]`: the child took these out), `all` (the last thing was a year when it rained, and nothing is missing) | `game`: `chain` or `web`; `lives`: what lives there, or what there is to pick from. In a chain `places` (2 to 4), `turn` (the arrows can be turned; at most 3 places), `fixed` (only the arrows and the sun work). In a web `may` (what can be taken out), `drought` (the rain can be stopped). Who eats what is in `feeding.ts`, with how many there usually are. The numbers are chosen to show which way things go; they aren't measured, so never ask for one |
| `who-survives`: hunt, or let a hard year come, and see how a group of twelve animals changes from parents to young | `{"did": ["tap:3", "hard", "young"]}`: what the child did, in order. `tap:3` catches the animal in spot 3 (0 to 11; only beetles and moths); `hard` lets the birds or the weather take the rest of the six that are lost each year; `easy` is a year without that; `young`: those that are left have young like themselves; `move` moves them to the other place | `born` (at least this many generations), `most` (`"brown"`: 10 or more of the 12 are), `gone` (none of these are left), `same` (as many of each as at the start), `caught` (the child caught at least this many), `place` (they live there now) | `kind`: `beetles`, `moths`, `bears`, `giraffes` or `finches`; `place`, and `also` for a second place; `first`: how many there are of the first sort (green, pale, thin, short, small), an even number; `calm`: an easy year can be chosen. Nothing is left to chance, so work out how many years it takes with the content check. Never say that an animal changed itself, or wanted to |
| `living-lab`: go inside a living thing, or deep into the Earth, and do one step at a time | `{"did": ["mouth", "stomach", "chew"]}`: the steps that the child tried, in order. A step that can't work yet says why, and changes nothing | `so` (`["at:stomach", "soup"]`: these are so now), `was` (these were so at some time), `tried` (these steps were tried, whether they worked or not), `within` (at most this many steps that worked) | `scene`: `sandwich` (follow it from the plate to the toilet), `blood` (steer it round the body: every trip goes back through the heart, and needs oxygen first), or a life that goes round: `butterfly`, `frog`, `grasshopper`, `hen` (from an egg cell; it hatches only if a sperm cell joined it), `person` (what each age can do), `flower` (an apple tree: seed, flower, two visits by a bee, a tube, fruit, a bird; or a frost) `cone` (a pine cone, with wind, time and dry or wet days); or how the Earth changes: `rock` (melt, cool, crumble, squash and bake it), `fossil` (a fish, from the sea to stone), `footprint` (a dinosaur's), `mountain` (a crack, ice, a river, a volcano) and `soil`; `only`: the only steps that have a button. A `start` can have steps in it that are done already. The steps, what each one changes and what it says are in `SCENES` in `living.ts`, `life-cycles.ts` and `earth-scenes.ts`; the pictures are in `living-scenes.tsx`, `life-scenes.tsx` and `earth-views.tsx`. The scenes `flower`, `frog` and `person` have many steps, so use `only` to keep the buttons few |
| `space-lab`: move a small 3D model of the sky or of space, and see what changes; see "The space lab" below | `{"did": ["to:20", "place:japan"]}`: what the child did, in order, starting with what `start` has done. `to:20` moves the dial to 20 (and past everything on the way); the others turn a switch | `so` (`["uk:midnight"]`: these are so now), `seen` (these were so at some time), `order` (these became so in this order; other things may come in between) | `lab`: which model. `use`: what the child can turn, `to` for the dial and the names of switches. `pictures`: the big one, and the one in the round window. `figure`: for `stars`. `until`: where the dial stops. `secret`: don't say what the dial shows |
| `word-machine`: tap a tile under a column of the machine and it drops into the word, so that a new word is made | `{"tiles": ["h", "a", "t"], "made": ["hat"]}`: the tile in each column, and the words made on the way, without the start | `word` (the window shows one of these now), `made` (so many different words), `through` (all of these were made on the way) | `columns`: the tiles of each column, `[["c", "h"], ["a"], ["t", "p"]]`; a column with one tile can't be changed, and `""` is an empty tile (the e that is or isn't there). `words`: every word the tiles can make, by its tiles side by side: `{"hat": {"pictures": ["top-hat"], "says"?}, "happyness": {"word": "happiness"}, "hatt": {"wrong": true, "says": "why"}}`. Pip says "I don't know that word" of all others, so list every real one. `line`: a sentence with `__` for the word |
| `word-cut`: touch a word, slide the scissors to a gap between two letters, and let go to cut (or glue) | `{"pieces": ["rab", "bit"]}` | `pieces` (cut just so; one of these lists), `has` (these pieces are cut out), `count` (so many pieces) | `word`: at most 14 letters. `by`: `sounds` (a dot under each sound, a line under a team), `beats` (a clap for each) or `parts`. `pieces`: what a piece means, shown under it: `{"un": "not"}`. `picture`. The number of pieces is always shown |
| `word-squash`: tap letters to pop them out of two words; an apostrophe takes their place, and tapping it puts them back | `{"out": [4]}`: the places in `words` of the letters that are out | `says` (`["don't"]`) | `words`: `do not`. `means`: what to say for some results, `{"dont": "…"}`. Only for contractions that drop letters: `won't` can't be made |
| `clue-hunt`: tap the sentences or words in a passage that are clues; each gets a sticker, and Pip says what it tells. With enough clues, choose the idea that fits them | `{"marks": {"His ears burned.": "a clue"}, "idea": "He's embarrassed."}`: the pen of each marked piece, and the idea | `found` (so many right marks, with `pen` or with any), `marks` (all of these), `clean` (nothing marked that shouldn't be), `idea` | `text`: every sentence is a piece, and so are words in `{these}`; no two pieces the same; keep it under about 90 words. `title`. `pens`: `[{"name": "a clue"}]`, or up to five sorts of thing (`cause`, `effect`); `cut` makes one cross words out. `clues`: everything that is right to mark, `[{"mark": "His ears burned.", "pen"?, "says": "Hot ears! So he feels...", "picture"?}]`. `traps`: `[{"mark", "says"}]`, easy mistakes and why they are no use. `ideas`: `[{"name", "picture"?, "no": "what doesn't fit"}]`; only the right one has no `no`. `need`: clues to find before choosing. `quiet`: true in a question, so that it doesn't tell which marks are right |
| `on-stage`: choose what to say, and how loud, how fast and in what mood. Pip's voice says it like that, and the listeners react. A line that works opens the next. For performing a poem or a play, telling a story again, and talking with somebody | `{"said": [{"volume": "whisper", "mood": "scared"}, {"words": "Yes. Run!"}]}`: the choices for each line, `{}` for none | `right` (these lines work, counted from 0; without it, all of them) | `moments`: up to 6 lines, `{"who": picture, "name"?, "line": "Shh!"}`, or `"words": ["…", "…"]` to choose from instead of `line`. `want`: what works, a list for each thing to choose: `words`, `pause` (`straight on`, `stop first`), `volume` (`whisper`, `normal`, `loud`), `pace` (`slowly`, `steadily`, `quickly`), `mood` (from `moods`); only those in `want` can be chosen, so two at most. `cue`: a stage direction or what is going on. `asks`: `{"who", "text"}`, what somebody says first. `yes`, `feel`: what happens when it works, and how the listeners look. `no`: `{"loud": "Now the cat knows!"}`, needed for each wrong choice of words. `prop`: a picture that joins the scene. Also `place` (`stage`, `school`, `home`, `outside`, `forest`, `night`), `listeners`, `title`, and `quiet`: true in a question. How to say a line is a matter of taste, so leave only choices that plainly don't fit, and accept two where two work |
| `conversation`: somebody speaks, the child chooses what to say or do, and hears what they make of it. A reply that fits keeps the talk going. One that falls flat is answered too, and can be taken back. For listening, asking, reasons, keeping to the topic, agreeing and disagreeing, and formal or friendly talk | `{"said": [["Where was it?"], ["Sit", "Wave"]]}`: what was said or done in each turn | `turns` (these went well, counted from 0; without it, all of them) | `people`: up to 3, `{"picture", "name"}`. `turns`: up to 6, each with `heard` (`{"who": 0, "text", "picture"?, "pin"?}`), `replies` (2 to 6 of `{"text", "picture"?, "back"?, "by"?, "face"?, "pin"?}`) and `fits` (the texts that fit). `back` is the answer (one that doesn't fit must have it), `by` who gives it, `face` how they look then. `need`: how many that fit, in any order. `order: true`: all of them, in the order of `fits`. `does: true`: things to do, which aren't said. `cue`: what is going on. `ask`: instead of "What do you say?". `board`: up to 3 columns, and a `pin` (`{"on": 0, "text", "picture"?}`) keeps something in one. `rally: true` counts to and fro. `place`: `school`, `home`, `outside`, `shop`, `stage`, `night`. `you`: the child's picture. `quiet: true` in questions, where nobody answers back. In Reception and Year 1 give every reply a picture |
| `word-homes`: move each word to where it belongs, and hear and see what it means there. For shades of meaning, words with two meanings, groups, sayings, opposites and synonyms | `{"in": [2, 0, -1]}`: the home of each word, in the order of `words`; -1 is in none of them | `words` (these are home, counted from 0; without it, all of them) | `look`: `ladder` (weak to strong, one word on each rung, 0 at the bottom; needs `ends`: `["a little wet", "very wet"]`), `boxes` (many in each) or `links` (a row for each pair, with `tie`: what they are to each other). `homes`: `[{"name", "picture"?}]`, not for a ladder. `words`: `[{"text", "picture"?, "at": [homes], "says"?, "pictures"?, "no"?}]`; `at: []` belongs nowhere; `no` is what goes wrong in another home. `quiet`: for questions, nothing says whether a word is home |
| `cut-stick`: strips of writing to stick on a page and move up or down. The page is read out, and the reader stops at the first thing that makes no sense and says why. For stories, instructions, paragraphs and letters, facts under headings, alphabetical order and dictionary pages | `{"on": [[2, 0, 1]]}`: the strips on each sheet, from the top, counted from 0; the others are still on the table | `strips` (these are where they belong; without it, all of them) | `look`: `page`, `letter` (writing paper; `right: true` puts a strip on the right) or `shelf` (words in alphabetical order, which needs no `after` or `why`). `strips`: `[{"text", "pictures"?, "after"?: [strips that must come first], "why"?: "Who is he?", "on"?: sheet, "no"?, "right"?}]`. Give `after` only where another order makes no sense: any order that keeps it is right. `on: -1` belongs nowhere, and `no` says why. `sheets`: two or more, `[{"name", "picture"?, "guides"?: ["hand", "hero"]}]`; with `guides` the words themselves say which page they are on. `quiet`: for questions, nothing is read out |
| `fold-and-cut`: move and turn a line, then fold along it (do the halves match?) or cut along it (are the parts equal?) | `{"line": {"turn": 0, "at": 0}, "folds": [{"turn": 0, "at": 0}]}` or `{"line": …, "cuts": […], "on": [0]}` | `found` (how many different lines of symmetry), `tried` (how many different folds), `wonky` (folded, and the halves don't match); `parts`, `equal`, `on` (how many parts are coloured) | `paper`: a name from `PAPERS` in `folding.ts`; `by`: `fold` or `cut`; `still`: the line can't be turned; `colour`: parts can be coloured. A line is an eighth of a turn at a time (0 upright, 2 flat) and `at` steps from the middle |
| `hide-and-seek`: put somebody where Pip says, or say where they are | `{"did": ["behind", "inside"]}`: the spots that were tapped, or the words that were said | `done` (this many clues, or `true` for all) | `place`: `box`, `table`, `row`, `shelves` or `grid` (their spots and words are in `hiding.ts`); `who`: `{"icon", "name"}`; `by`: `put` or `tell`; `clues`: words to act on (`put`), or spots to describe (`tell`); `words`: what can be said |
| `pattern-maker`: lay tiles until the row repeats, or find how many tiles go in the stamp that prints it | `{"laid": ["star", "heart"]}`: what fills the gaps, from the left; or `{"laid": [], "did": [3]}`: how many tiles were in each stamp | `repeats` (`true`, or how many tiles repeat), `fits` (the smallest stamp that fits) | `by`: `lay` or `stamp`; `on`: `scarf`, `carpet`, `wall`, `flags` or `dance`; `row`: 4 to 12 tiles from `patterns.ts`, with `null` for a gap; `tray`: the tiles to choose from (`lay`); `numbers`: number the places. The part that repeats must be there twice, and gaps in a given row must have one answer. Tiles make sounds: claps, stamps and notes |
| `time-machine`: go on or back through a day, a week, a year or the seasons, and stop where Pip asks | `{"at": 1005, "did": [1035, 1005]}`: where it is, and everywhere it stopped. A day is in minutes from midnight; days, months and seasons are counted from 0 (Monday, January, spring) | `done` (this many stops, or `true` for all) | `trip`: `day`, `week`, `year` or `seasons`; `stops`: `[{"say": "Go to lunch time.", "at": 720, "to": 779?}]`; a day also has `clocks` (`face`, `digital`, `ampm`, `24`) and `step` in minutes (the other button is an hour). `foggy`: names show only once it stops. Don't rely on the window alone: 2 p.m. and 10 a.m. look the same |
| `number-machine`: press a number, and that many come out | `{"did": [5, 2]}`: every number that was made | `done` (this many rounds, or `true` for all) | `shows`: `things` (up to 20; needs `thing`: `{"icon": "duck", "one": "duck", "many": "ducks"}`), `blocks` (up to 9,999) or `places` (up to 9,999,999); `rounds`: `[{"say": "Make four ducks.", "make": 4}]`, or any number with a digit in a place: `{"say": …, "digit": 3, "place": "hundreds"}`; `keys`: whole numbers to press, for children who can't write numbers yet |
| `pack-it`: put things in equal rows, and see if any are left over | `{"did": [{"n": 12, "by": 5}], "said": [1]}`: what was packed, and which word was chosen for each number (from 0) | `tried` (`[2, 5]`: these row lengths), `found` (every way to make equal rows), `packed` (every number), `said` (what is said is true) | `numbers`: one to pack in many ways, or up to 6 to pack `by` the same; `rows`: the lengths to choose from; `about`: `fits` (needs `by`), `prime` or `square`; `words`: `["even", "odd"]`, or for `prime` `["prime", "composite", "neither"]` |
| `try-device`: give a device something, and see what comes out | `{"did": [{"give": "socks", "use": "printer"}, {"give": "socks", "use": "washer"}]}`: everything that was tried | `done` (this many rounds, or `true` for all) | `things` and `devices` (names in `src/core/making/devices.ts`, where what each one does is written once); `rounds`: `[{"say": "Wash the socks.", "give": "socks", "use": "washer"}]` (`give`, `use` or both; the same go never counts twice); `labels: true` writes input, process and output |
| `guess-number`: too big or too small, until it is found | `{"game": 0, "guesses": [50, 25, 37]}` | `within` (found in this many guesses; never less than halving needs) | `to` (the numbers are 1 to this); `secrets`: a number for each new game |
| `true-size`: choose how long, heavy, full or hot things are, and see each one at that size (a 7 m ladybird is as long as 2 cars) | `{"set": [0, 2]}`: which size is chosen for each thing, counted from 0; `-1` is none yet | `right` (`true` for all, or one thing by number), `try` (`{"item": 0, "size": "7 m"}`: see it at this size) | `things`, 1 to 4: `{"thing": "ladybird", "of": "long", "sizes": ["7 mm", "7 cm", "7 m"]}`; `of`: `long`, `heavy`, `holds` or `hot`. What each thing can really be is in `REAL` in `true-size.ts`, and the checks want exactly one true size: add a thing there, with a range that is sure. Units may be metric or imperial, and a unit of the wrong kind says what it measures |
| `side-by-side`: make two things fair to compare, then say which is more | `{"at": [0, 0], "pick": "a"}`, `{"pairs": 4, "pick": "b"}`, `{"poured": "a", "pick": "b"}`, `{"bars": [{"cut": 2, "on": 1}, {"cut": 4, "on": 1}], "pick": "a"}` or `{"at": [0, 0], "col": -1, "pick": "b"}` | `fair` (they can be compared now), `pick` (what is said is true). Use both, `fair` first, with a `key` for its hint | `look`: `{"kind": "lengths", "long": [6, 7], "up"?, "cubes"?}` (ribbons, or towers on boxes; `start.at` is where they begin), `{"kind": "rows", "count": [5, 4], "pictures": […], "gap"?: [1, 2]}`, `{"kind": "jugs", "size": [[2, 8], [8, 4]]}` (width and height), `{"kind": "bars", "make": ["1/2", "1 3/4"], "cuts": [2, 3, 4]}`, `{"kind": "line", "numbers": [45, 29], "min", "max", "every", "mark"?, "snap", "near"?}` or `{"kind": "places", "numbers": ["0.48", "0.6"]}` (`start.at`: how many places too far right), or `{"kind": "coins", "piles": [[10, 10], [5, 2, 1]]}` (pence; a number instead of a pile is a price; the answer has `"counted": [[0, 1], [0, 1, 2]]`), or `{"kind": "hops", "sums": ["500 − 199", "500 − 210"], "hide"?, "from"?, "to"?}` (the answer has `"hops": [2, 2]`; with `"signs": ["+", "−"]` and a `?` in a sum, the goal is `level` and the answer has a `sign`). `names`; `words`: what the answers say for the first, the second and the same, or without it the signs >, =, <; `less`: the smaller one is right; `ask`. The check works out which one is right |
| `spell-shop`: write words with letter tiles and send them off. What comes back is exactly what was written: a pear, or two socks for "pair" | `{"wrote": [["p", "ear"]]}`: the tiles of each word | `orders` (these words are right; without it, all of them) | `orders`: `[{"word", "pictures"?, "clue"?: "I ate a __.", "done"?, "tricky"?}]`, one to five. The clue is read out with the word in it. `keys`: the tiles, each used as often as needed; a tile is one spelling of one sound (`igh`) or one letter. `line`: one sentence with a `__` for each word, for dictation. `cover`: look, cover, write, check: the word is seen first, with its hard part marked (`"tricky": "bec[au]se"`), and written once it is covered. `sent`: what comes back for other spellings, `{"pair": {"says": "Two socks!", "pictures": ["socks"]}}`. All others get how many letters were right. `quiet`: for questions |
| `pegboard`: pull the corners of a shape, an angle or two lines from peg to peg | `{"at": [[1, 4], [5, 4], [3, 1]]}`: each corner as `[column, row]` from the top left, 0 to 6 and 0 to 5. An angle is `[end, corner, end]`, measured clockwise from the first arm; two lines are the ends of each | for shapes `name` (a square is a rectangle too), `sides`, `largest`, `right` (how many right angles), `pairs` (of parallel sides), `symmetry` (how many lines), `equal`, `regular`, `area`, `perimeter`; for angles `angle`, `degrees`; for lines `meet` | `figure`: `shape`, `angle` or `lines`; `pegs`: `squares`, or `triangles` when sides must be equal in a triangle or a hexagon; `fixed`: corners that stay; `says`: what the board tells the child as the shape changes: up to four of `name sides angles corners parallel symmetry regular angle degrees lines area perimeter`. Leave `says` out of a question that asks for just that |
| `lucky-dip`: fill a bag with coloured balls, or paint a spinner, then try it and see what comes up | `{"in": {"red": 3, "blue": 1}, "got": {"red": 7, "blue": 3}}`: what is in it (10 at most), and how often each has come up since it was last changed. What comes up is really random, so nothing Pip says can depend on it | `of` with `is` (`impossible`, `unlikely`, `an even chance`, `likely`, `certain`) or `chance` (`[3, 4]`; 6 out of 8 is fine too), `more` (`["red", "blue"]`: red is more likely), `same`, `total`, `has`, `tried` (at least so often), `seen` (it has come up at least once) | `colours`: two to four of `red blue yellow green`; `look`: `spinner`; `fixed`: what is in it can't be changed; `tries`: the buttons, such as `[1, 10]` (none: it can only be filled); `line` and `fraction`: a colour whose chance is shown on a line, or as "3 out of 4". Leave them out of a question that asks for just that |
| `shape-moves`: slide, turn and flip a shape or a picture on a grid | `{"moves": ["right", "right", "up", "clockwise", "across"]}`: each press of a button. `across` swaps left and right, `over` swaps top and bottom | `at` (where the corners end up, in any order; for a picture its box: top left, top right, bottom right, bottom left, as the picture sees it), `turned` (quarter turns clockwise in all; anticlockwise ones count below 0), `atMost` (steps; sliding on and on is one step, and so is turning on the same way) | `grid`: `{"x": [0, 8], "y": [0, 6], "axes"?}`; `shape`: its corners; `picture`: an icon, in a square box; `can`: `slide`, `turn`, `flip`; `pin`: the point to turn round, `mirror`: `{"x"?, "y"?}` the lines to flip over (without them it turns and flips on the spot); `target`: show where to land; `beside`: other shapes that lie still, to push it against or lay it on; `track`: mark a corner and say where it is; `around`: four pictures to face; `formal`: say translate, rotate and reflect |
| `balance-scale`: load two pans and see which side goes down, or solve an equation by keeping it level | `{"left": {"a": 1}, "right": {"one": 6}}`: how many of each thing is on each side, by id | `level`, `down` (`left` or `right`), `sign` (`<`, `>` or `=`), `apart` (these two are weighed against each other), `reads` (what the scale says, such as `3n + 2 = 14`; the other way round is fine), `alone` (the letter is solved), `most` (at most so many things from the shelf) | `things`: `[{"id", "weighs"}]`, with a `picture`, `cube` or `letter`; otherwise it is a weight with its number on. `many`: the shelf never runs out. `shelf`: what can be put on and off; `fixed`: a side that stays as it is; `sentence`: show it in signs, `8 + 7 > 9 + 2`. To solve: `solve` with any of `take add share times` in place of `shelf`, and two things, one letter and a weight of 1 that is counted: `{"n": 3, "one": 2}` is 3n + 2, and less than none is a balloon that pulls up, so `{"n": 1, "one": -6}` is n − 6. `letters`: the letter can be added and taken off too; `cut`: the letter starts shared, n ÷ 6 |

A child reads the names of shapes only if they use a screen reader, but name them well: "left eye", not "shape 3".

### Solids to turn, fold and fill
Four activities and one visual let children handle solids. All of them can be dragged round, turned with the arrow keys, or turned with the buttons.

| Widget | The child | Answer |
|---|---|---|
| `solid-count`: `solid`, `part` (`faces`, `edges`, `vertices`) | turns the solid and taps each part, hidden ones too | how many they marked |
| `net-fold`: `net`, `start?` (`flat`, `folded`) | folds the net up, or opens it out, with a slider | `folded` or `flat` (`part way` in between) |
| `net-fold` with `opposite: "A"` | taps the square that will be opposite A. Check folds the net to see | the letter |
| `net-build`: `squares` | adds and takes away squares to make a net of a cube. Check folds it, and squares that clash turn red | `cube`. Also `overlap`, `too few`, `too many` and `apart`, for `diagnose` |
| `cube-fill`: `box` (wide, deep, high), `start?`, `scoops?` (`cube`, `row`, `layer`) | fills a box with centimetre cubes | how many cubes are in it |

- `solid` is one of `cube`, `cuboid`, `square-pyramid`, `triangular-pyramid`, `triangular-prism`, `pentagonal-prism`, `hexagonal-prism`, `cylinder`, `cone`. `net` is `cube`, `cuboid`, `square-pyramid`, `triangular-pyramid`, `triangular-prism` or `cylinder`, or rows of squares for a cube: `[".A..", "BCDE", ".F.."]`.
- In a together step, `net-fold` and `cube-fill` let Pip react as soon as the step is right. The other two wait for Check, or a child could tap until Pip cheers.
- The visual `{ "kind": "solid", "solid": "cone" }` is a solid to turn while answering. `{ "kind": "solid", "plan": [[3, 2, 1], [1, 1, 1]], "lift": true }` is a model made of cubes: how many are stacked on each square, back row first. `lift` adds a button that lifts the layers apart. Use them where seeing round the back is the lesson, and `shape` or a diagram where the child should picture it.

### The space lab
`space-lab` is ten small models, drawn in 3D (and flat, on a device that can't). The child drags the picture or moves a dial, turns switches, and can swap the big picture with the one in the round window. What can be so in each is in `src/core/space/lab.ts`; its pictures are in `src/space3d/pictures.ts`.

| `lab` | The dial (`to:`) | Switches | Things that can be so |
|---|---|---|---|
| `day` | the hour in the UK, 0 to 48; starts at midday (12) | `place` (`uk`, `newyork`, `japan`, `australia`), `clouds` (`no`, `yes`), `glare` (`on`, `off`: the Sun is dimmed) | `hour:15`, `day`, `night`, `sunrise`, `midday`, `sunset`, `midnight`, `japan:midday`, `sun`, `moon`, `daymoon`, `stars`, `hidden-stars`, `daystars`, `shadow:long`, `shadow:shortest`, `shadow:west`, `round:1`. Pictures: `space`, `sky`, `garden` (a stick and its shadow) |
| `year` | months since January, 0 to 48 | `look` (`night`, `day`), `glare` | `month:July`, `summer`, `night:orion`, `day:orion`, `round:1`, `leap` |
| `month` | days, 0 to 30 | `gravity` (`on`, `off`) | `day:7`, `trip` (once round the Earth), `away` |
| `planets` | Earth years, 0 to 12 | `visit` (`sun`, `mercury` to `neptune`) | `visit:mars`, `lap:mars` (once round the Sun) |
| `eclipse` | the Moon on its path, 0 (new) to 12 (full) to 24 | `height` (`above`, `level`, `below`) | `solar`, `lunar`, `new-miss`, `full-miss` |
| `stars` | stars joined; needs `figure` (`orion`, `plough`, `cassiopeia`, `leo`, `cygnus`, `pegasus`) | `from` (`earth`, `side`) | `made:orion`, `side:orion` |
| `night` | hours after 6 in the evening, 0 to 12 | `facing` (`north`, `south`) | `plough:still-up`, `orion:highest`, `orion:set` |
| `far` | how far a star is, 0 (where the Sun is) to 6 (5,000 light years) | `star` (`sun`, `sirius`, `proxima`, `betelgeuse`) | `far:3`, `sun:dot`, `sirius:very bright`, `proxima:invisible` |
| `sail` | how far a ship has gone, 0 to 8 | `earth` (`ball`, `flat`) | `hull-gone`, `sails-only`, `gone`, `flat:whole` |
| `shade` | turns, 0 to 6 | `shape` (`plate`, `ball`) | `plate:line`, `ball:round`, `ball:3` |

Nothing is to scale, and days are like those in March and September. Never ask a child to look at the Sun: shadows are the way to follow it.

### Moving the Moon
`moon-orbit` is a 3D Sun, Earth and Moon, with Pip standing in the UK. The child drags the Moon round the Earth, and Pip's window shows the phase from there. The answer is the phase: `new moon`, `waxing crescent`, `first quarter`, `waxing gibbous`, `full moon`, `waning gibbous`, `last quarter` or `waning crescent`.

| Param | |
|---|---|
| `start` | the phase the Moon begins at (default `waxing crescent`). Not the answer. A together step can `carry` it |
| `names` | show the phase's name as the Moon moves: for a first look |
| `covered` | Pip's window is steamed up until the child presses Check, so they must work it out |
| `shadow` | show the Earth's shadow, for "the shadow doesn't make the phases" |

In a together step Pip reacts when the child lets go of the Moon, or on Check when the window is covered. The picture isn't to scale, and the widget says so.

### Pictures and scenes
- `{"kind": "code", "code"?, "world"?, "ran"?, "inputs"?, "highlight"?}` draws a program, a grid or both; `ran: true` shows the robot where it stops.
- `{"kind": "screen", "app": "web" | "chat" | "popup" | "plain", "title"?, "address"?, "rows": [{"t", "as"?, "from"?, "sub"?}]}` is a pretend web page, chat or pop-up [`screen-search`]. Always invented: no real sites, brands, usernames or addresses. Web addresses end in `.example`.
- The `CodeRun` scene runs a program one block at a time: `{code, world?, inputs?, answers?, caption?}`. Give it about a second for each block that runs.
- `pictures` also has: tablet, laptop, phone, desktop, keyboard, mouse, camera, printer, robot, headphones, microphone, speaker, television, washer, microwave, remote, trafficlight, till, torch, padlock, envelope, folder, router, server.
- Representation tags: `code-blocks` and `screen`.

### What each year covers
Written from the national curriculum (key stages 1 and 2 only; it doesn't split computing by year). Reception isn't part of it.

| Year | Programs | Not yet |
|---|---|---|
| R | arrows that point the way to go (`go`), up to 3 | turns, numbers over 3, words on options |
| Y1 | `move`, `back`, `left`, `right`, up to 5 blocks | loops, `when`, `say` |
| Y2 | + `when`, `say`, stars to collect, up to 7 blocks | loops |
| Y3 | + `repeat` a number of times, the pen | `until`, `if`, variables |
| Y4 | + loops inside loops, `until` with `wall_ahead` or `at_goal` | `if`, variables |
| Y5 | + `if`, `if … else`, inputs, `ask` (its answer is the only variable) | `set`, `change` |
| Y6 | + `set`, `change`, variables in conditions and text | |

Online safety, every year:
- Say who can help (a trusted grown-up at home or school) and that it's never the child's fault. Nothing scary, no real cases.
- Don't state a minimum age for an app or for social media: the rules are changing. Say "check the age rule with a grown-up".
- Childline (0800 1111) is free and for any worry, from Year 5. Children under 18 can report sexual abuse or grooming to the CEOP Safety Centre; say "a grown-up can help you report it", and nothing more about what it's for.
- Passwords: three random words, a different one for each account, never shared with friends.
- AI: it can make mistakes and it doesn't think or feel.

## 17. English

### Pictures for words
- **`{"kind": "marked", "text": "un[happy]", "label"?}`** draws words with parts marked: `[…]` underlined, `<…>` dashed (a second kind), `/` starts a new line. `"<The dog> [ran] home"` marks who and what they did. Use it for spelling patterns, prefixes, word classes, clauses and punctuation.
- **`passage` with `"read": true`** has a "Read it to me" button. Pip reads a sentence at a time and highlights it. In a question Pip reads it straight after the prompt. Give it in Reception and Year 1, and later only when reading the words isn't the skill. Short passages (under about 90 words by Year 2, 150 by Year 4, 220 by Year 6) keep the question on the same screen.
- **`{"kind": "audio", "say": "ship"}`** plays a hidden word: in a question it is spoken after the prompt.

### Sounds and spelling
- **Whole words only.** The device's voice can't say a sound on its own ("sh" comes out as letters or "shuh"). Never write a sound as speech: not "What does /ʃ/ say?". Compare whole words instead: "Which word starts like ship?", with pictures or spoken words.
- **What Pip says is also written in the speech bubble.** A word to be spelt goes in an `audio` visual or in `audio-choice`, never in `prompt`, `say` or an option.
- Letter tiles in `word-build` aren't spoken. A tile is one spelling of one sound (`sh`, `igh`), not always one letter.
- When reading the word is the skill, set `"readOptions": false` on the bank or the question.
- Rhymes and "same sound" sets must hold in most accents of England. Leave out *bath/grass*, *cup/put* and *poor/paw*.

### Answers
- `text-entry` and `fill-blanks` ignore capitals and punctuation. When those are the skill, add `"check": {"kind": "text", "caseSensitive": true, "keepPunctuation": true, "accept": […]}`.
- If a sentence can be built in more than one right order, list the others in `accept`, or pick another sentence.
- Writing, speaking and drama can't be marked by the app. Teach the part that can be: choosing the better sentence, ordering a plan, finding what to improve. Put the speaking or writing itself in `parentTip`.

### Texts
- Write passages yourself, or use texts that are out of copyright in the UK and US and name the source. Never quote or retell a living author's book. Myths, fables and folk tales are fine in your own words.
- Every answer must be in the passage, or follow from words you can point to. `explain` points to them.
- Standard English is "what we use in formal writing", never "correct" against a child's own dialect or accent.
