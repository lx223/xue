# The subject curriculum

What children should learn in maths, English and science, from Reception to Year 6. This is the one source of truth: lessons and learning paths point here.

It combines three official documents:

| Label | Document | Status |
|---|---|---|
| `current` | [National curriculum in England](https://www.gov.uk/government/collections/national-curriculum) | Taught now |
| `2028 draft` | [Draft national curriculum](https://nationalcurriculum.uk) | A draft, open for comments until 7 February 2027. To be taught from September 2028 |
| `early years` | [Early years foundation stage framework](https://www.gov.uk/government/publications/early-years-foundation-stage-framework--2) | Used for Reception |

## Files

```
maths.json  english.json  science.json    the outcomes, in the order they build on each other
sources/                                  every official statement, word for word, with its page and years
lessons/                                  which outcomes each lesson teaches
for-children/                             the outcomes in a child's words, for their own progress page
for-agents/                               why each outcome matters, for whoever designs the lessons
```

**Structure:** subject > sub-subject > strand > sub-strand > topic > outcome. Sub-subjects, sub-strands and topics are optional. Only science has sub-subjects (biology, chemistry, physics). "Thinking and working scientifically" belongs to all three, so it sits once, directly under science. The strands are the 2028 draft's.

**Topics** split a sub-strand that is too long to read as one list. Only three have them: number and place value, calculation, and transcription. They follow headings that the current curriculum already has, such as "Addition and subtraction" and "Spelling". A sub-strand with topics has no outcomes of its own. A topic's code starts with its sub-strand's: `CAL-MON` is money in calculation. Grown-ups, children and `curriculum:brief` all see the same topics.

**Order:** within its group, an outcome comes after the ones it builds on. The usual years follow from that, so a test fails when an outcome comes after one that is usually taught more than a year later.

**An outcome** is one thing a child can know or do, in plain words:

```json
{"id": "MA.CAL.16", "text": "Recognise odd and even numbers", "sources": ["14:MA.Y2.MD.1"]}
```

- **`id`** has no year in it and never changes, even when the outcome moves to another group: `MA.CAL.16` now sits in number and place value. Don't work out the group from the id. A new outcome takes the next free number in its strand or sub-strand, wherever it goes in the list. Don't reuse the number of a removed one.
- **`sources`** are the official statements behind it. `14:` is the current curriculum, `28:` the 2028 draft and `EY:` early years. An outcome in both versions is one entry with both sources. One in only one version has only that source.
- **`revisits`** (optional) names earlier outcomes that this one goes over again, when the official documents ask for the same thing in two years. It is there so that nobody teaches it as new. The two stay apart because each has its own lessons, and joining them would take back a star that a child has.
- **The version and the usual years** aren't written on the outcome. They come from its sources, so they can't disagree with them. The year is a label for grown-ups. It never decides what a child may learn.

One official statement can stand behind several outcomes, and several statements behind one.

## Two forms

The outcomes are written once. Two more files for each subject say them again for a different reader, by outcome id:

**For children** (`for-children/<subject>.json`): `can` holds the end of "I can …", such as "count in 2s, 5s and 10s". The app shows it on **What I can do**, on each subject's page, and Pip says it as "You can …!". So:
- start with something a child can do (say, find, spell), not "know" or "understand"
- use words the child would use, up to about 12 of them, and no "I", "my" or "you"
- give an example in place of a technical name: "spell words like happy and funny"

`groups` holds a child's name and a picture for each strand, sub-strand or topic that has outcomes.

**For agents** (`for-agents/<subject>.json`): `why` says what the outcome is good for: what it makes possible next, where it is used, or the mistake it prevents. `groups` holds the purpose of each strand or sub-strand, quoted from the 2028 draft. A topic shares its sub-strand's. Read it all together, with the official words, the neighbouring outcomes and the lessons there are, before designing anything:

```bash
npm run curriculum:brief -- MA.NPV.9          # an outcome
npm run curriculum:brief -- MA.Y2.NPV.4.k3    # what a lesson is for
npm run curriculum:brief -- MA.CAL            # a strand or sub-strand, one line for each outcome
npm run curriculum:brief -- MA.CAL-MON        # one topic of it
npm run curriculum:brief                      # the codes
```

A new outcome needs a line in both, or `tests/outcomes.test.ts` fails. Claude wrote the `can` and `why` lines, and no teacher has checked them.

## What is left out

- Notes and guidance that schools don't have to follow, and the word lists themselves.
- Early years goals outside the three subjects, such as managing feelings, drawing or the past.
- Six statements that only say "see the appendix" (`pointsTo` in the sources). The appendix they point to is included.

## Lessons

`lessons/<subject>.json` names the outcomes that each lesson teaches. An empty list means that the lesson teaches something neither curriculum asks for. An outcome that no lesson names is a gap. `partly` lists the outcomes that have a lesson but aren't fully covered, with the reason.

```bash
npm run curriculum:gaps                             # counts, and every outcome with no lesson
npm run curriculum:gaps -- --subject EN --partly    # one subject, with the partly covered ones
```

When you add, join or remove a lesson, change its line here too. `tests/outcomes.test.ts` fails if a lesson has no line, an id doesn't exist, or an official statement has no outcome.

## When the draft becomes final

1. Replace the wording in `sources/nc2028.json`, keeping the ids of statements that stay.
2. Run `npm test`. It lists statements that no outcome covers, and sources that no longer exist.
3. Change the outcomes to match, then run `npm run curriculum:gaps`.

## Licence

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). © Crown copyright. The statements in `sources/` and the purposes in `for-agents/` are quoted from the Department for Education. The outcomes are our own wording of them, and the Department has not endorsed them.
