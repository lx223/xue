# Knowledge-point map — shared spec

Owner: team lead. All mapping agents and the platform agent follow this file. Change it only via the lead.

## Purpose

A curriculum graph: objectives (one per National Curriculum statement or equivalent) broken into knowledge points (the smallest separately-teachable thing). A planning checklist of skills, kept outside this repo, is used to check coverage: every checklist skill must land on at least one knowledge point.

## Content rule (copyright)

- Checklist names, codes and ids go in `refs` fields only; never use them as our titles.
- `title` and `description` are written in our own words.
- Never copy question text, examples or explanations from any published resource.
- National Curriculum / EYFS / GCSE / A-level subject-content text from gov.uk is Open Government Licence — may be quoted verbatim in `statement_text`.

## IDs

- Subject: `MA` maths, `EN` English, `SC` science, `CO` computing.
- Year: `R`, `Y1` … `Y13`.
- Objective: `<SUBJ>.<YEAR>.<STRAND>.<n>` e.g. `MA.Y2.NPV.2`. Strand codes are short uppercase (2–4 letters), consistent within a subject across years (list them in your README).
- Maths Year 2 must reuse the existing strands/numbers in `../coverage/app-baseline.json` (`Y2.NPV.2` → `MA.Y2.NPV.2`; put the old id in `legacy_id`).
- Knowledge point: `<objective id>.k<n>` e.g. `MA.Y2.NPV.2.k3`.

## Files

`<subject>/<year>.json` (e.g. `maths/y2.json`, `maths/r.json`):

```json
{
  "subject": "MA",
  "year": "Y2",
  "source": "England NC maths programme of study, Year 2",
  "objectives": [
    {
      "id": "MA.Y2.NPV.2",
      "legacy_id": "Y2.NPV.2",
      "strand": "NPV",
      "statement_id": "maths-y2-002",
      "statement_text": "verbatim statutory text",
      "statutory": true,
      "knowledge_points": [
        {
          "id": "MA.Y2.NPV.2.k1",
          "title": "own words, ≤ 8 words",
          "description": "own words: what the learner can do once they know it, 1–2 sentences",
          "prerequisites": ["MA.Y1.NPV.1.k2"],
          "interactions": ["number-entry", "single-choice"],
          "representations": ["base-10", "place-value-chart"],
          "difficulty_band": 1,
          "refs": [{"ref_id": "ABC", "slug": "...", "year": "year-2", "code": "B.3"}]
        }
      ]
    }
  ],
  "unmapped_refs": []
}
```

- `difficulty_band`: 1–3 within the objective (intro → fluent → reasoning/problem solving).
- `prerequisites`: knowledge-point ids, may point to earlier years/other files. Best judgement; mark doubtful ones by putting them in `prerequisites_maybe` instead.
- `statutory`: false for non-statutory / extras. Checklist skills with no curriculum statement get an objective under strand `EXT` (extension) — never dropped.
- `unmapped_refs` must be empty when you finish.
- One checklist skill may map to several knowledge points; one knowledge point usually has several.
- Granularity guide: a checklist skill that is a variant of another (same idea, bigger numbers, with/without pictures) joins the same knowledge point at a higher band, not a new point.

## Interaction vocabulary (use these names; add `other:<name>` only if none fits and list it in your README)

number-entry, text-entry, single-choice, multi-choice, true-false, drag-order, drag-sort, match-pairs, fill-blanks, number-line-place, number-line-read, clock-read, clock-set, coin-select, money-entry, shade-fraction, array-build, base-10-build, bar-model, shape-pick, shape-draw, measure-read, plot-point, graph-read, graph-draw, table-fill, chart-read, chart-build, tally, label-diagram, highlight-text, sentence-build, word-build, audio-choice, equation-entry, algebra-entry, place-objects, bundle-tens, tens-ones, exact-entry, touch-count, written-method, code-read, code-build, text-editor, circuit-build, magnet-lab, light-lab, spreadsheet, database, file-desk, typing, photo-editor, stop-motion, sound-editor, shape-drawing, website, punctuate, word-swap, pegboard, lucky-dip, shape-moves, balance-scale, sentence-train, pretend-screen, network-build, search-engine, video-editor, photo-tricks, material-lab, test-bench, sorting-game, food-web, who-survives, living-lab, word-machine, word-cut, word-squash, clue-hunt, on-stage, conversation, word-homes, cut-stick, spell-shop, side-by-side, space-lab, fold-and-cut, hide-and-seek, pattern-maker, time-machine, true-size, number-machine, pack-it, try-device, guess-number, moon-orbit, solid-count, net-fold, net-build, cube-fill

## Representations vocabulary (same rule)

objects, base-10, place-value-chart, ten-frame, number-line, part-whole, bar-model, array, clock, coins, fraction-shape, fraction-wall, pictogram, tally-chart, block-diagram, bar-chart, line-graph, pie-chart, table, venn, carroll, grid, coordinates, shape-2d, shape-3d, ruler, scale, thermometer, jug, symbols, text-passage, picture, diagram, audio, dot-plot, stem-and-leaf, sentence, word-card, dictionary-entry, box-plot, normal-curve, code-blocks, screen

## Deliverables per mapping agent

- The JSON files above, under this directory.
- `<subject>/README.md`: strands, counts (objectives, knowledge points, checklist skills mapped) per year, open questions.
- Run `python3 -I scripts/validate.py <subject>` (the first agent to need it writes it here: `scripts/validate.py`; checks schema, id format, unique ids, every checklist skill for that subject mapped, prerequisites resolve or are flagged). If it already exists, use it; don't rewrite another agent's script — extend carefully.

## Validator

`scripts/validate.py` (stdlib only). Run from this directory:

```
python3 -I scripts/validate.py <maths|english|science|all> [--years r,y1,y2]
```

- Errors (exit 1): schema, id formats/prefixes/year, duplicate ids, vocab (`other:<name>` is reported as info; `other:` + a plain vocab name is also accepted), band 1–3, title ≤ 8 words, KP title equal to any checklist name of the subject (case- and punctuation-insensitive), empty description, non-empty `unmapped_refs`, ref_id not in the checklist, checklist skills (of the chosen subject/years) not in any `refs` list (listed by year with name), prerequisite cycles.
- Warnings: KP title sharing ≥ 80% of its word tokens with the name of one of its own `refs` (count of shared tokens ÷ the longer token set); unresolved prerequisites (other years may still be in progress); refs slug/year differing from the checklist. `prerequisites_maybe` is not checked.
- `--years` limits validation and coverage to those year files and checklist years; all files are still read to resolve prerequisites. Ends with a per-year table: objectives, KPs, checklist skills mapped, missing, total.
- Test overrides: `--root DIR` (contains `<subject>/*.json`), `--catalog CSV`.
- Objective ids: strand `[A-Z]{1,4}`, number `\d+[a-z]?` (e.g. `AS.3a`). Knowledge points with empty `refs` are allowed (NC statements with no checklist skill; optional `"source": "nc-only"`); counted as info per year. A file with `same_as_year` + `knowledge_point_refs` (and no objectives) is valid; refs must resolve (warning otherwise). Coverage under `--years` also counts `refs` entries from other year files.
