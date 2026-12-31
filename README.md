# Pip — a learning buddy (prototype)

A web app a 6–7 year old opens on their own. Pip, the buddy, finds something they haven't learnt yet, teaches it in a short animated episode with "your turn" moments, practises it, checks it, and re-checks it days later to prove it stuck.

It has lessons in Maths, English, Science and Computing (see "Subjects"). Computing and the stories are hidden from children for now (see "What children are offered"). The curriculum is a map of knowledge points, Reception to Year 13. Knowledge points without content are skipped. To see how much of a year is written, run `npm run content:coverage -- --subject EN --year Y1`. CI keeps the finished years complete (`.github/workflows/ci.yml`). Packs are drafts (`meta.reviewed: false`): no teacher has reviewed them yet.

The parent picks the child's school year at setup. The first time the child opens Maths that year, a short adaptive quick check of maths (at most 10 items) looks for gaps in earlier years. The quick check can be skipped at any point with **Skip warm-up**, and isn't offered again for that year. After that the child is taught their own year. Earlier years are offered only where a gap was found, and later years only once everything taught up to them is secure. All subjects are on by default. A grown-up can turn some off in Grown-ups → Settings.

Platform changes and open decisions: `research/platform/CHANGES.md`. Curriculum statements quoted in the map come from the National Curriculum, the EYFS framework and DfE subject content: contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

## Run it

```bash
npm install
npm run dev                 # http://localhost:5173. On an iPad on the same Wi-Fi, use the Network URL
npm test                    # engine, content, curriculum, migration, widget and simulated-session tests
npm run test:e2e            # the built app in real browsers (see "End-to-end tests")
npm run typecheck
npm run lint                # a few rules for mistakes that type-check but don't work (.oxlintrc.json)
npm run build               # static build in dist/ (relative URLs: host at any address, such as GitHub Pages)
npm run voice:fetch         # download Pip's natural voices (66 MB) first, or the build leaves them out
npm run curriculum:import   # copy the knowledge-point map into the app (see below)
npm run content:check       # validate every pack strictly, lints included (for content authors)
npm run content:coverage -- --year Y3   # which knowledge points of a year have packs, missing, extras
```

- On first run, the child chooses their Pip, then a grown-up fills in a short form (see "The first time Pip opens").
- **Grown-ups** button (press and hold for 2 s, then the PIN if there is one) has these tabs:
  - progress: the curriculum with where the child is on each outcome, and their lessons with "still knew it" proof
  - content review: watch every episode, and see what loaded, what was rejected and how many knowledge points have no content yet
  - settings
  - testing tools that jump the clock forward so re-checks come due
- `?mute=1` starts Pip muted, for automated checks: silent lines take no time, and no voice is downloaded.
- `voice-trial.html` lets a grown-up try a more natural voice (Phonon, about 70 MB) on their own device, and time it. It has every British voice, and takes the files from Hugging Face. The code is in `src/voice-trial/`, and nothing in the app links to it.
- `?storyboard=<kp id>[,<kp id>…]` shows a pack's episode and re-teach beats as stills, with Pip's lines and the your-turn widgets, then its questions with their answers. It is meant for reviewers, and is also linked from Grown-ups → Content.

## Architecture

Modules pass data to each other and don't reach into each other's internals. The engine (`src/core`) has no React and is fully tested. Registries are found automatically (`import.meta.glob`), so adding a file is enough: there are no lists to keep in sync by hand.

```
curriculum/                                 what children should learn (outcomes), and which lessons teach it
src/curriculum/data/<subject>/<year>.json   knowledge-point map (SPEC format), imported from research/knowledge-points
src/curriculum/aliases.json                 old unit ids → knowledge-point ids (migrates stored progress)
src/curriculum/index.ts                     finds the data files; loadCurriculum(subjects, upToYear) loads them lazily (one chunk per file)
src/catalog.ts                              loadCatalog(subjects, …): curriculum + validated packs + load report (the one wiring point)

src/core/curriculum   kp.ts loader (SPEC → graph), ids, vocabularies, graph (index, order, effective prereqs)
src/core/events       append-only event log (the source of truth) + migrate.ts (id/rep renames)
src/core/learner      mastery per unit, folded from events
src/core/planner      planner: what's allowed next (skips units with no content; scope.ts = school year + subjects)
                      · picker: chooses within that
src/core/circuit      the circuit kit: what a circuit does, and the goals it is marked by
src/core/light        the light lab: what can be seen in the dark, how shadows change, where a beam goes
src/core/magnets      the magnet lab: what sticks, what two bars do, and the goals it is marked by
src/core/sheet        the spreadsheet: formulas, and the goals a sheet is marked by
src/core/database     the database: sorting, filtering and adding records, and the goals it is marked by
src/core/files        files and folders: opening, naming, saving, filing away, and the goals they are marked by
src/core/making       tools to make things with: a keyboard, a camera, stop-motion, sound, shapes, a website, punctuation, swapping words (with a little theatre that plays the sentence), a train of sentence parts, two things side by side to compare, paper to fold and cut, hide and seek, patterns to lay or stamp, a time machine, devices to try, things at their true size (or not), a machine that makes any number, things to pack in equal rows, a word machine, scissors that cut words into sounds, beats or parts, a squasher for contractions, pens for hunting clues in a passage, a stage for acting, conversations to take part in, ladders and boxes that show what words mean, strips of writing to cut and stick, a shop that sends exactly what was spelt, a pretend screen for trying out what to do online, a network, a search engine, a video editor, photos that trick people, a lab bench for materials, a test bench for forces, sounds, plants, habitats, bodies, life cycles, the past and fair tests, sorting games, food chains and food webs, animals that change over generations, the inside of a body to travel through, life cycles to help along, rocks and fossils to make, a pegboard for shapes, a lucky dip for chance, slides, turns and flips, and a balance scale
src/core/doc          pages of the text editor: editing them, and the goals they are marked by
src/core/journeys     lessons joined into journeys: order, a child's place on one, checks (see "Journeys"); storylines.ts (stories across subjects)
src/core/items        registry.ts + generators/*.ts (code generators and the data-driven "template" generator),
                      expr.ts (safe expression language), words.ts (number words)
src/core/grader       answer checks: number (±tolerance), text (normalised), choice, set, list, pairs, point, tens/ones, blanks
src/core/content      pack types, schemas (visuals, widget specs), validate.ts (pack checks at load)
src/core/stages       check, teach, practise, quiz, reflect (one interface, generator-based)
src/core/session      flows (stage lists + branch rules), the session runner, placement.ts (quick check),
                      mixed-review.ts (due re-checks), finale.ts (the end of a journey)
src/core/buddy        scripted lines with slots
src/core/parent       parent report and weekly note
src/core/tables       times tables, 1 × 1 to 9 × 9: facts.ts (facts, tricks, hints), memory.ts (how well each fact is known),
                      round.ts (one round, as a generator of steps); screens in src/ui/tables
src/core/piano        the piano: notes.ts, score.ts (reads a tune written as text), songs.ts, course.ts (lessons), play.ts (marks playing),
                      listen.ts and onsets.ts (which note a microphone hears), progress.ts; screens, sound and sheet music in src/ui/piano
src/core/pip          decorations.ts (what Pip can wear), wardrobe.ts (how they are earned)
src/content/packs     content packs, JSON only: packs/<SUBJECT>/<YEAR>/<knowledge-point id>.json (npv2/ = the original six)
src/content/journeys  journeys, JSON only: journeys/<SUBJECT>/<YEAR>.json
src/content/storylines  storylines, JSON only: storylines/<YEAR>.json
src/visuals           shared SVG views used by scenes AND widgets: blocks (H/T/O), place-value chart (H/T/O),
                      part-whole, number line, ten frame, objects, array, equation, number, words, text
src/scenes            registry.ts + library/*.tsx: each scene = component + param schema; timeline.ts (the clock scenes draw from),
                      ScenePlayer.tsx (plays a scene, or shows it stopped at one frame)
src/widgets           registry.ts + kinds/<interaction>.tsx: one widget per SPEC interaction type, Placeholder fallback
src/space3d           the Sun, Earth, Moon, planets and stars in 3D, painted by code, for the moon-orbit and space-lab widgets; what is so in each model is in src/core/space
src/solids            solids, nets and cube models to turn by hand, drawn as SVG (so no WebGL): Turn3D.tsx; the geometry is in src/core/solids
src/pip3d             Pip in 3D: body.ts (the character and moods), decorations.ts (one shape per decoration),
                      stage.ts (draws Pip into any canvas on the page)
src/analytics         what may be shared with us, and the switch for it (see "Analytics")
src/core/time         learning time by day and subject, and the daily limit; counted in the browser by src/ui/time
src/offline           keeps Pip on the device and offers new versions (see "Installing, offline and updates")
src/ui/cheer          the well done after a right answer: confetti, a fanfare, and on to the next question
src/ui                screens: welcome (the first time), home and choose (subjects, topics and lessons), dress (dressing Pip up), session, episode player, grown-ups, setup
```

**IDs.** A teachable unit is a knowledge point, so its id is the knowledge point's id, for example `MA.Y2.NPV.2.k1`. Old ids (`NPV.2-u1`…) are listed in `src/curriculum/aliases.json`. On load, the browser log (`tutor.events.v1`) is copied to `tutor.events.v2` with the ids rewritten. v1 is kept as a backup. Aliases are applied again on every load, so later renames in the map carry a child's progress forward.

**Joining lessons.** When two lessons teach one idea, join them: keep one id, put both lessons' question sets in its pack, delete the other's pack and knowledge point, and add `"old id": "kept id"` to `aliases.json`. A child who has learnt either one knows the joined lesson, and its re-checks ask about both halves. Their results keep the old id in `was`, so two lessons learnt still count as two for decorations and the grown-up's reward (`lessonsEarned` in `src/core/learner/mastery.ts`). Then mend what named the old id: other lessons' `prerequisites`, journeys and storylines. The tests name any that are left. In maths, 63 lessons of Year 3 (2026-12-28) and 49 of Year 4 (2026-12-29) were joined into others this way, so importing those years again would split them.

**Order and prerequisites.** Units are ordered by year, then subject (MA, EN, SC, CO), then journey order (file order for lessons with no journey). If a prerequisite has no content, the planner looks through it to that unit's own prerequisites, so a gap in content never blocks a child. A prerequisite in a subject the child isn't learning in Pip counts as met: they learn it elsewhere. A child who gets every opening question of a lesson wrong goes back to the prerequisites that Pip only assumed they knew, from earlier years. If they have learnt all of them in Pip, the lesson is taught. Prerequisites that point into files that aren't loaded are kept as `externalPrereqs` and give a warning, not an error. A unit with no pack is never offered. The planner reports it in `eligible().noContent`.

**UI components:** [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/react`, Vercel Labs, beta `0.1.0-beta.26`). It provides unstyled, accessible parts that are styled through `data-slot` and state attributes. `src/ui/styles.css` gives the child screens Pip's look, and `src/ui/grownups.css` (scoped to `.gu-*`) gives the grown-up pages theirs. The bundled docs are in `node_modules/@ui-sdk/react/docs`. Versions are pinned.

**Phones and tablets.** `src/ui/touch.css` is loaded last and holds every small-screen rule: phone upright (≤ 600px wide), phone on its side (≤ 500px high), tablet upright, and landscape. The aim is that the question and its Check button are on screen together, nothing scrolls sideways, and touch targets are at least 44px. Check new widgets in `?gallery` at 360×640 and 740×360. On grids, a child can hold and slide to aim, and lifting places the point.

**Settings.** Grown-ups → Settings (`src/ui/settings`) has one short row for each setting, with what it is set to now. A row with a lot to choose from, such as the voices, opens underneath. Every change saves itself and the row says "Saved" for a moment, so there is no Save button. Only a PIN has one, because half a PIN is no use. A new setting is a `Row` in the section it belongs to; text that a grown-up types uses `useDraft`, which saves when typing pauses and when they leave. The switch for sharing is called "Usage analytics" there, and is always in view under "Privacy and safety", because it is how families opt out. Pip's section has a Pip to try the name, voice, pace and stories on.

**First load.** The home and setup screens don't import the engine, widgets or packs. Those download behind them (`src/ui/App.tsx`), with packs in one file per subject and year (`vite.config.ts`). Keep `src/ui/services.ts` and `Home.tsx` free of static imports from `src/catalog.ts`, `src/widgets` and `src/scenes`.

**Links.** Every screen has a link, so a refresh, a bookmark or the browser's back button leads to the same place. `src/ui/route.ts` turns links into screens and back; `src/ui/navigation.ts` keeps the browser's history.

| Link | Screen |
|---|---|
| (none) | home, where the child chooses a subject |
| `#/choose/EN`, `#/choose/EN.WR` | a subject's page, a topic's lessons |
| `#/learn/EN` | a lesson Pip picks in a subject. Once it starts, the link changes to that lesson's |
| `#/choose/<storyline>`, `#/story/<storyline>` | a storyline's page, and its next chapter (or its finale) |
| `#/lesson` | the same from every subject, or the storyline the child is on. Nothing in the app leads here |
| `#/lesson/<unit>`, `#/practice/<unit>` | one lesson, or just its practice |
| `#/topic-check/<topic>`, `#/finale/<journey>` | a topic check, or the end of a journey or storyline |
| `#/times-tables`, `#/times-tables/7`, `#/times-tables/mix` | times tables, and a round |
| `#/piano`, `#/piano/lesson/<id>`, `#/piano/song/<id>`, `#/piano/instrument` | the piano |
| `#/can-do/MA` | what the child can do in a subject |
| `#/dress-up`, `#/grown-ups`, `#/grown-ups/settings` | dressing up Pip, and Grown-ups and its tabs |

- A lesson, check or round that is refreshed starts again from its beginning. What was already answered is kept in the event log.
- A link doesn't get round the daily limit or the PIN. One to something that isn't there, or isn't open to the child yet, leads to the nearest screen that is.
- ✕ goes back to where the screen was opened from. The back button does too, and never into a lesson that is over.
- **A new screen** needs a case in each function in `route.ts` and a line in `importScreen` in `src/ui/App.tsx`. Move between screens with `useNavigation()`, not with state of your own.

**Lesson animation:** [Motion](https://motion.dev) (`motion`, MIT) runs the playback clock and supplies the springs. A scene keeps no animation state: it reads the current frame from `useTimeline()` and draws that moment, using `springAt()` for movement. That is what lets the storyboard and the tests show any moment of a lesson. Timings are in frames, 30 to a second, but playback draws at the screen's own rate, so `frame` can be fractional: never compare it with `===`.

**Pip:** use `<Buddy>` (`src/ui/Buddy.tsx`) wherever Pip appears. It draws Pip in 3D with [three.js](https://threejs.org) (MIT), wearing whatever the child chose. Everything is built from code, so there are no model files and no artwork licences to track. three.js is about 140 KB compressed and downloads after the home screen shows.
- Until it arrives, in a browser without WebGL 2, or if the browser takes 3D away, `FlatPip.tsx` draws the same Pip as an SVG, with the child's colour but no decorations, and dressing up isn't offered.
- One WebGL context serves every Pip on the page, and every other 3D picture (`Stage.paint`), because phones allow only a few. Give a 3D activity a flat version too, for browsers without WebGL 2: see `src/space3d/FlatMoon.tsx`, or `FlatSpace.tsx`, which draws any of the space lab's pictures flat.
- With no graphics chip, on a device too slow to keep up, or when the device asks for reduced motion, Pip is a still picture that changes only when something does.

## The first time Pip opens

`src/ui/Welcome.tsx` shows these pages, one after another. A refresh keeps the child's place and choices (`tutor.welcome.v1` in session storage).

1. **Choose your Pip**: what Pip is, and a colour.
2. **Choose Pip's voice**: a tap plays that voice's recording. A build without the natural voices leaves this page out.
3. **What do you love?** The answer sets the theme of the stories.
4. **Set up Pip** (`src/ui/Setup.tsx`), for a grown-up: the child's name, school year, daily limit, PIN and sharing. The voice starts to download here. A real-world reward, how fast Pip speaks and the subjects are only in Settings, and so are the child's choices if they need changing.

Then Pip says hello by name on the home screen, where the child chooses a subject. That is where Pip opens every time after this.

## Choosing and dressing up Pip

The child chooses what Pip is, such as a unicorn, a robot or the Monkey King, and a colour, the first time Pip opens. Bodies and colours are always free, and can be changed later in Dress up Pip.

Children collect decorations by learning, and dress Pip in them. Pip wears them on every screen, lessons included. They collect dances and greetings the same way, and Pip does those after a right answer.

Where Pip waits for the child, Pip can be played with (`src/ui/PlayPip.tsx`): on the home screen, the child's first pages and Dress up Pip. Dragging sideways turns Pip round. On the first two, a tap brings a greeting that the child can tap again to join in with, and the next tap a dance, the costume's pose or a hop (`playFor` in `src/core/pip/moves.ts`). Only moves the child has collected are used, so a tap never gives one away. In Dress up Pip, a tap is a hop and a spin. When the day's time is up, Pip stays asleep.

- **Earning** (`src/core/pip/wardrobe.ts`): a new child has one choice. Each lesson learnt gives one more, and so does every fifth times tables fact learnt. Two lessons that were later joined into one still count as two.
- **Outfits** (`OUTFITS` in `src/core/pip/decorations.ts`): some decorations make a set, such as an astronaut's helmet, suit, boots, rocket pack and flag. The pieces are earned one at a time like the rest, and can be mixed. A child can try a whole outfit on at any time, and Pip puts it all on when the last piece is kept. Every child is offered every outfit.
- **Nezha and Wukong** are both outfits and bodies. They are from the old Chinese stories *Investiture of the Gods* and *Journey to the West*, not from any film or game. `src/ui/speech.ts` spells their names out for an English voice.
- **Moves** (`src/core/pip/moves.ts`): a choice can go on a dance or a greeting instead of a decoration. They are on the **Moves** shelf, where Pip shows any of them first. Everyone has the high five from the start. A costume's own pose comes with the costume.
- **The child chooses** what to keep, and can try anything first. Nothing is random, nothing runs out, and forgetting a lesson or staying away takes nothing back. Keep it that way.
- It is separate from the grown-up's reward, which counts lessons the child knows now.
- What was chosen is in the event log (`decoration_chosen`, `move_chosen`). What Pip has on now is in `tutor.pip.v1`.

To add a decoration, add it to `DECORATIONS` in `src/core/pip/decorations.ts` and its shape to `src/pip3d/decorations.ts`, or to `src/pip3d/outfits.ts` for a piece of an outfit. If it changes the body under it (sleeves, a hood), say so in `FIT` there. To add a body, add it to `BODIES` there and its shape to `src/pip3d/bodies.ts`. `tests/wardrobe.test.ts` checks that both fit in the picture. Never rename an id: it is in children's saved history. A new outfit also needs its own celebration in `src/pip3d/poses.ts`.

## Journeys

A lesson teaches one small idea. A **journey** joins 3 to 9 of them into a story with a big question, so a child can see where they are going: "How can you count a huge pile without getting lost?". Journeys are data, one file per subject and year (`src/content/journeys/MA/Y2.json`), listed in teaching order. The lessons, their ids and children's progress stay as they are.

- **Order.** Pip teaches a year's lessons in journey order, then any lesson that has no journey. A lesson comes after the lessons it builds on.
- **Around a lesson.** The first lesson starts with the journey's `open`. The others start with their `link`, which joins them to the lesson before and replaces the pack's intro. If the lesson before isn't learnt (the child chose this one), Pip uses the pack's intro. After a lesson is learnt, `next` hints at the one to come. All of these are shown on the journey's map.
- **Finale.** Once every lesson is learnt, Pip's next session is the finale (`src/core/session/finale.ts`): a story in 3 to 8 steps, each a question on one of the lessons. A child gets two tries, and adds a `piece` to the picture either way. A miss brings that lesson's next re-check forward, as in a topic check. A step without an `item` asks one of its lesson's hardest questions, so its `say` only sets the scene: a line like "Which holds more?" could be followed by "Which holds less?".
- **Topics.** `area` says which topic a journey is listed under. It can have lessons from other strands.

| Field | What it is |
|---|---|
| `id` | `<SUBJECT>.<YEAR>.<slug>`. Don't change it: finished journeys are remembered by it. |
| `area` | a strand code with a name in `TOPIC_LABELS` |
| `title`, `icon`, `question` | what the child sees; `icon` is from `src/core/content/icon-names.ts` |
| `open` | Pip's line that starts the story |
| `lessons` | `{ unit, link, next }`: no `link` on the first, no `next` on the last |
| `finale` | `title`, `intro`, `steps` (`{ say, piece, unit, item? }`) and `win`, which answers the big question |

Lines may use `{name}`. Don't write "last time" or "yesterday" in a `link`: the gap may be a minute or a month. `item` is `{ generator, params }`, as in a pack, asked at band 3. `tests/journeys.test.ts` checks every journey, and that the years listed in it have no lesson left out. A journey with a problem is left out of the app, and its lessons are taught without it.

### Storylines

A **storyline** is a story that crosses subjects: a lost penguin is a science lesson about habitats, a maths lesson on a thermometer, an English lesson on commands and a computing lesson on giving directions. Each year from Reception to Year 6 has one, and it mixes maths, English, science and computing. It borrows lessons from the ordinary journeys, and doesn't change what is taught, the order Pip teaches it in, or whose turn it is. A lesson learnt in a story is learnt everywhere.

- **Hidden for now.** A story is offered only when every subject in it is, and each one has computing lessons (see "What children are offered").
- **The child starts it**, from its card on the home screen. Pip never begins one.
- **The child carries on with it** from the same card. A subject's **Let's learn!** stays in its subject, so it never opens a chapter. Only a session with no subject does (`#/lesson`): there the story comes after re-checks and anything that has to be learnt again (`storylineOn` in `src/core/journeys/storylines.ts`).
- **A chapter is always taught**, ready or not, as a chosen lesson is. One the child has already learnt is skipped.
- **The picture.** Each chapter wins something that drops into the story's picture (`src/ui/journey/StoryScene.tsx`); before that it is only a shape. The finale changes the whole scene: a lighthouse lights up, a radio show goes on air.

Storylines are data too, one file per year (`src/content/storylines/Y2.json`), with the same fields as a journey, except:

| Field | What it is |
|---|---|
| `id` | `ST.<YEAR>.<slug>`. There is no `area`. |
| `scene` | the picture, one of `SCENES` (`src/core/journeys/types.ts`), drawn in `src/ui/journey/scenes.tsx` on a 500 × 300 canvas |
| `lessons` | also `wins: { icon, line, at, size }`: what the chapter adds, what Pip says about it, and where it goes. `at` is its centre and `size` its width, in % of the picture. |

Choose lessons that the story needs, not lessons that are only given a story's words. All of them are from the story's own year, from at least two subjects, and a lesson comes after any it builds on in that year. `tests/storylines.test.ts` checks the data, and `e2e/story.spec.ts` plays every finale. If a lesson used in a story is renamed or merged into another, change the story too: the test names it.

## A right answer

Pip celebrates over the whole screen (`src/ui/cheer/Cheer.tsx`) in lessons, checks and times tables, then moves on by itself after about 2 seconds. **Next** skips the rest.

- Pip celebrates as whoever Pip is dressed up as (`src/pip3d/poses.ts`): a fairy flies, a dinosaur stomps, the Monkey King looks out from one leg. The clothes decide, or the body if it is Nezha or Wukong.
- That pose takes turns with five dances (`src/pip3d/dances.ts`): disco, floss, twist, robot and chicken. Without a costume, a jump for joy does. Pip does only the moves the child has collected (see "Choosing and dressing up Pip"). `src/core/pip/moves.ts` decides whose turn it is, and `tutor.cheers.v1` keeps count from one day to the next.
- Every third right answer is a **greeting** the child has (`src/pip3d/greetings.ts`): a high five, a kung fu salute (抱拳), a fist bump, gong xi (恭喜, congratulations) or a handshake. Pip waits about 4 seconds, and moves on a second after the child taps. Nothing is lost by not tapping.
- Flat Pip only jumps for joy.
- The lines are `correct` and `correct_after_hint` in `src/core/buddy/lines.ts`. Keep them to a few words, and don't repeat the answer: the child has just given it.
- It waits while "Stop for today?" is open.
- Muting silences the fanfare. With reduced motion on the device, nothing flies or bounces.
- A wrong answer still explains, and waits for Next.

## Remembering what was learnt

A lesson the child has learnt is re-checked after 2 days, then 7, 21 and 60 days after each re-check it passes. Re-checks that are due open the next session as one **mixed review** (`src/core/session/mixed-review.ts`):

- Up to six lessons, most overdue first, asked in mixed order with one middle-difficulty question each. Anything over six waits for the next session.
- After a miss, Pip explains the answer and asks a second question on the same lesson. If that is right, the lesson stays on schedule. If it is wrong too, the lesson is taught again next time and its gaps start again from 2 days.
- A lesson the child chose themselves also starts with the mixed review.

Times tables keep their own review schedule for each fact (`src/core/tables/memory.ts`).

## Where progress is kept

The event log is in `localStorage` (`tutor.events.v2`), which saves each answer at once but holds only about 5 million characters: about 320 days of learning at three lessons a day.

- When the log passes a million characters, or the browser says it is full, everything so far moves to IndexedDB (`tutor.history`, `src/core/events/archive.ts`), which has far more room. New answers carry on in `localStorage`.
- Events leave `localStorage` only once IndexedDB has them safely. The entry left behind says where they are, and both parts are joined when Pip opens (`open` in `store.ts`).
- If the older part can't be read, Pip says so and offers to try again. Without it, Pip would treat the child as new.
- To see all of a child's history, use `services.log`, not `localStorage`.

## Analytics

When a build has a PostHog key, Pip sends a few summaries of how lessons go, so we can find the ones that don't work. It is on by default, for every family. A grown-up is told at setup, and can switch it off there or in Grown-ups → Settings.

- `src/analytics/events.ts` lists every event, detail and allowed value. Anything else is dropped just before the network (`onlyListed` in `posthog.ts`). If you change the list, change `public/privacy.html` too.
- `src/analytics/tracker.ts` works the events out from the child's event log, so the engine doesn't know about PostHog.
- PostHog runs in cookieless mode: it stores nothing on the device and can't link one day to the next. Everything it can collect by itself is off, and it downloads only when there is something to send.
- Nothing is sent in development, in a build without a key, or while the test clock is moved. The Playwright build sends to a stand-in on the test server (`.env.e2e`).

The live site's key is the GitHub Actions secret `VITE_POSTHOG_KEY` (repository Settings → Secrets and variables → Actions), so a fork's builds don't send to our project. Without it, the site has no analytics, and the Build job says so. The key belongs to a PostHog project (EU region) that other products use too, so every Pip event carries `app: pip`: filter by that in PostHog. The project must have **Cookieless tracking** on (Settings → Web analytics), or PostHog discards every event.

## Installing, offline and updates

**Get the app** (home screen, setup, and Grown-ups → Settings) puts Pip on the home screen, dock or desktop. The code is in `src/ui/install`.
- Chrome, Edge and most Android browsers show their own question. Elsewhere, Pip shows the steps for that device.
- On iPhone, iPad and in Safari on a Mac, an installed app [can't see what the browser saved](https://bugs.webkit.org/show_bug.cgi?id=181849). So a new family is told to install Pip before setting it up, and others get **Copy progress** in the browser and **Paste progress** in the app. That moves everything in `localStorage` whose name starts with `tutor.`, so give new keys that start. Progress that has moved to IndexedDB comes along too.

**Offline.** `src/offline/sw.ts` is the service worker. `src/offline/plugin.ts` builds it as `sw.js`, with the list of the release's files in it.
- Once the lessons have loaded, it keeps the app (about 1 MB compressed), every picture in one file (350 KB) and the lessons the child needs. Later releases download only the files that changed.
- Online, the page always comes from the network. With no connection, or after 3 seconds without an answer, the kept one opens.
- It also adds two headers (`Cross-Origin-Opener-Policy` and `Cross-Origin-Embedder-Policy`), which GitHub Pages can't send. Browsers let a page use several of the processor's cores only with them, and Pip's voice is made faster by using two. The first time Pip ever opens there is no worker yet, so the voice uses one core. In return, the browser blocks anything from another site that doesn't [allow it](https://web.dev/articles/coop-coep), so serve pictures, scripts and frames from our own site. The Playwright tests run with the same headers.
- A `.wasm` file is kept once it has been used. Anything outside `assets/` and the pictures isn't touched, so large downloads such as a voice must look after themselves, in a cache of their own.

**New versions.** Opening Pip online always gives the newest. A Pip that is left open looks for a new release every 15 minutes, and when it comes back to the front. When all of it has downloaded, Pip changes to it by himself on the home screen (`useSelfUpdate`): straight away if he is out of sight, or once nobody has touched him for 30 seconds. He never does it on another screen, so a lesson is never cut short, but Grown-ups offers an **Update** button. Progress is kept.
- He waits while a window (`role="dialog"`) is open on the home screen, and changes by himself at most once every 15 minutes.
- The old release's files stay while a second window is open, because a lesson there may still need them.

**Icons.** `public/icon-3d-*.png` are pictures of the 3D Pip. The maskable one keeps Pip inside the middle 80%, because Android cuts it to a circle. To change them, give the files new names: Chrome [only looks at the names](https://developer.chrome.com/blog/improvements-to-web-app-updates). An app already on an iPhone or iPad [keeps its old icon](https://bugs.webkit.org/show_bug.cgi?id=216197) until it is removed and added again.

There is no service worker in `npm run dev`. To try it, run `npm run build` and `npm run preview`.

## The subject curriculum

`curriculum/` holds what children should learn in maths, English and science, from Reception to Year 6: the current national curriculum, the 2028 draft and the early years framework, combined into one list of outcomes. It also names the outcomes that each lesson teaches. `npm run curriculum:gaps` lists the outcomes that no lesson teaches yet. See `curriculum/README.md`.

It has two forms, one for each reader: `for-children/` says each outcome in a child's words, and `for-agents/` says why it matters. `npm run curriculum:brief -- <id>` puts together what to know before designing a lesson.

**What I can do**, on each subject's page, is the children's form (`src/ui/outcomes/CanDo.tsx`, `src/core/outcomes/can-do.ts`). For each strand (or topic, where a strand is long) it shows a star for every outcome learnt, what the child is still learning, and up to three that could come next from their year. Tapping a star makes Pip say it, and tapping the others opens the next lesson. It never counts what is left. An outcome that Pip teaches only part of gets its star once its lessons are learnt, and only grown-ups are told what is missing.

**Grown-ups → Progress** shows it for each of the child's subjects: every strand, topic and outcome, with where the child is on each. `src/core/outcomes` works that out from the lessons that teach an outcome:

| Label | When |
|---|---|
| Not started, Learning | none of its lessons are started, or some are |
| Learnt | all of its lessons are learnt |
| Learnt in part | the same, but the outcome is in `partly`: its lessons don't cover all of it |
| Got wobbly | a lesson was forgotten at its re-check |
| No lesson yet | no lesson names it |

The page reads the files as they are, so a new outcome or lesson shows up by itself. The school year is only written next to an outcome, and is read from its sources' ids (`28:SC.Y3-6.ATT.1` is Years 3 to 6). The files in `sources/` aren't in the app.

## Importing the knowledge-point map

The app's copy of the map is in `src/curriculum/data/`. Its source files, `research/knowledge-points/<subject>/<year>.json` (format: `research/knowledge-points/SPEC.md`), are kept outside this repo. With those files in place, bring them into the app with:

```bash
npm run curriculum:import                                   # all subjects and years
npm run curriculum:import -- --only maths/y1,maths/y2,maths/y3
npm run curriculum:import -- --dry-run                      # counts and warnings only
npm run curriculum:import -- --clean                        # also delete app data files the source no longer has
npm test                                                    # full SPEC validation + packs against the new map
```

The script copies files to `src/curriculum/data/` with the `refs` arrays removed (about 2 MB for the full map; the app loads one subject's files at a time). It warns if a pack or alias points at a knowledge point that no longer exists. If the map renumbers a knowledge point that has a pack, change the pack's `unit` and add `"old id": "new id"` to `aliases.json`, so children's progress follows.

The loader also accepts two other forms. Knowledge points marked `"source": "nc-only"` (empty `refs`) are kept and flagged `ncOnly`. Year files that use `same_as_year` + `knowledge_point_refs` (English Y13 = Y12) reuse the referenced knowledge points at that year. The full map was imported on 2026-11-28.

## Adding content

A pack teaches one knowledge point. It is a JSON file at `src/content/packs/<SUBJECT>/<YEAR>/<knowledge-point id>.json`, for example `packs/MA/Y2/MA.Y2.NPV.4.k1.json`. New content is JSON only. Nothing needs registering.

Run `npm run content:check` to check every pack. To check just some packs, add a name filter: `npm run content:check -- -t MA.Y2.NPV.4`. It checks:
- the unit exists in the map
- generators and their params are valid
- sampled items in every band generate and grade their own answer as correct
- every misconception rule fires on its `example` wrong answer
- scene names and props match each scene's schema
- widget specs and answers match their schema
- every misconception an item can raise is explained in the pack

- every misconception id is in the registry, `research/content/misconceptions.md` for maths and `misconceptions-<SUBJECT>.md` for the others (one id, one meaning, across all of them)
- the content lints (`src/core/content/lint.ts`, rules in `research/content/AUTHORING.md` §6a); `--lint-report <file>` writes a summary

It fails on warnings too: a rule without an `example`, an unbuilt widget, an old unit id, or a lint finding.

`npm run content:coverage -- --year Y3 [--kps <file>] [--subject MA] [--json]` compares a year's knowledge points (or a list of ids, one per line) with the packs: which have packs, which are missing, and which files in `src/content/packs/<SUBJECT>/<YEAR>/` don't belong. It exits 1 when anything is missing or extra.

In the app (and in `npm test`) a pack with problems is dropped and reported in Grown-ups → Content. It never crashes a session.

- **Items as data:** `{ "generator": "template", "band": 2, "params": { "vars": { "a": { "int": [21, 89] }, "b": { "int": [1, 9] } }, "where": ["ones(a) + b < 10"], "rep": "symbols", "prompt": "{a} + {b} = ?", "widget": { "type": "number-entry", "show": { "kind": "equation", "parts": ["{a}", "+", "{b}", "=", null] } }, "answer": "a + b", "explain": "…", "misconceptions": [{ "id": "subtracted", "when": "response == a - b" }] } }`
  - `bands` overrides ranges per difficulty band, and `check` sets how answers are compared.
  - Option and card lists can be plain values (`"{[a, b, c]}"`). They are shuffled.
  - Full example covering every widget type: `tests/fixtures/demo-pack.json`. Functions you can use in expressions: `FUNCS` in `src/core/items/expr.ts`.
- **Banks** (`question-bank`, `sort-bank`, `match-bank`) are for facts and ideas: rows of plain JSON that code picks from and shuffles. See `AUTHORING.md` §15.
- **Code generators** are for anything a template can't express. Add `src/core/items/generators/<topic>.ts` exporting `generators: GeneratorDef[]`, each with `generate`, a `params` schema and `emits(params)` (its misconception ids).
- **Episodes** use scenes by name. Generic templates work for any unit:
  - `Show { visual, caption? }` draws any visual.
  - `Caption { text, sub? }`
  - `NumberLineJump { min, max, start, jumps }`
  - The place-value scenes are `Spill`, `BundleTens`, `PlaceValueChart` (pass `hundreds` for H/T/O), `DigitValue`, `PartWhole`, `Exchange` and `ZeroPlaceholder`.
  - `CodeRun { code, world?, inputs? }` runs a block program one block at a time. Block programs are data that really runs (`src/core/code`): see `AUTHORING.md` §16.
  - To add a scene, add a file to `src/scenes/library/` that exports `scenes = [defineScene({ name, params, component })]`.
  - `Animate { w, h, elements }` draws a diagram whose parts appear, slide, circle or jiggle.
- **Doing it together:** a beat with `"together": true` on its `yourTurn` has no scene. The child does the step with Pip, a miss gets a hint and another go, and `carry` passes their work to the next step (`src/ui/Together.tsx`, `AUTHORING.md` §3a). `CO.Y2.CRE.1.k1` teaches bold, italic and underline this way, by making a poster in a text editor (`src/core/doc`), and the circuit lessons (`SC.Y4.ELC`, `SC.Y6.ELC`) by building and testing in a circuit kit (`src/core/circuit`). In `SC.Y3.FRC` the child finds out what a magnet does by playing with one (`src/core/magnets`), and in the light lessons (`SC.Y3.LGT`, `SC.Y6.LGT`) by looking into a dark box, putting on a shadow show and sending a beam round mirrors (`src/core/light`). In computing, children lose a picture by not saving it (`CO.Y1.CRE.1.k3`), name files and tidy them into folders (`CO.Y2.CRE.1.k3`, `src/core/files`), look after a pet database (`CO.Y5.DAT.1`, `src/core/database`) and plan a party in a spreadsheet that really works things out (`CO.Y6.DAT.1`, `src/core/sheet`). They also make things (`src/core/making`): a sign on a keyboard (`CO.Y1.CRE.1.k2`), a photo without a thumb in it (`CO.Y2.CRE.1.k2`), a stop-motion film (`CO.Y3.CRE.1.k1`), a podcast (`CO.Y4.CRE.1.k1`), a robot drawn with shapes (`CO.Y5.CRE.1.k2`) and a website about owls (`CO.Y6.CRE.1.k1`). In English they mend Pip's sentences, and see the meaning change with one comma: "Let's eat Grandma!" (`EN.Y4.GRM.7.k1`). They are his editor too: they swap a tired verb and see whether the cat wakes up (`EN.Y3.CMP.3.k1`), or cut a report down to size (`EN.Y5.CMP.6.k1`).
- **Letters:** English lessons up to Year 2 are set in [Andika](https://software.sil.org/andika/) (SIL Open Font License, `public/licenses/andika-OFL.txt`), whose letters look the way children are taught to write them.
- **Icons:** `{ "kind": "icon", "icon": "hedgehog" }` draws a flat picture from `public/icons`, copied from Microsoft's [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT, `public/icons/LICENSE`).
- **Widgets** are keyed by the SPEC interaction vocabulary, and every SPEC interaction is built (90). Try them all at `?gallery` or in Grown-ups → Widgets. Params, answer shapes and limits: `research/platform/CHANGES.md` → "Widgets". Unknown `other:` types show a placeholder, and items that need it are skipped. Year 7+ items get the calmer "secondary" styling. To add a widget:
  1. Add its schema and default answer check to `MORE_WIDGET_SPECS` in `src/core/content/widget-specs.ts`.
  2. Add its type to the `WidgetSpec` union.
  3. Add `src/widgets/kinds/<type>.tsx` and a demo in `src/widgets/gallery-demos.ts`.
  `tests/widgets.test.ts` checks that both sides match.
- Optional pack fields:
  - `meta.title` (a child-facing title, overriding the map's)
  - `meta.schoolStep`
  - `meta.mastery` (overrides the mastery rule)
  - `parentTip` ("Try together: …" in the weekly note)

## Subjects

A subject is a two-letter code: `MA`, `EN`, `SC` or `CO`. To add one, put its name in `SUBJECTS` (`src/core/curriculum/ids.ts`), its data folder in `SUBJECT_DIRS` (`src/curriculum/index.ts`) and `SUBJECT_DIR` (`scripts/content-coverage.mjs`), its picture in `SUBJECT_ICONS` and its topics in `TOPIC_LABELS` (`src/core/planner/topics.ts`), and a line in the Content job of `ci.yml`.

- **Taking turns.** Pip suggests a subject on the home screen (`suggestedSubject` in `src/core/planner/planner.ts`), and the child may choose another. A subject keeps its turn for three new lessons, and for a fourth if that finishes a journey. Then it is the turn of the subject with the smallest share of its year learnt (`takeTurns` in `src/core/planner/planner.ts`), so the subjects finish the school year together, and one with more lessons gets more turns. No subject has two turns in a row, or starts the next school year, while another still has lessons for this one. Within a subject, Pip carries on with the journey the child is on. A lesson that was forgotten at a re-check goes first, whatever its subject.
- **Downloads.** The app loads only the child's subjects, up to the school year after theirs. Grown-ups → Content loads one subject at a time, every year.
- **A year with nothing written yet** in a subject: a primary child isn't offered that subject. After Year 6 they get the nearest earlier year.

### What children are offered

`src/ui/offered.ts` lists what is offered: maths, English, science and the piano. Since 2026-12-31, computing and the stories are hidden from children. Their lessons, a child's progress in them and their tests are all kept, and computing is still in Grown-ups → Content. To bring something back, add it to that file. The stories come back with computing.

- A link to something hidden leads home. A subject a grown-up had switched off stays off when it comes back.
- Tests of what is hidden use `test.use({ everything: true })`.

## Choosing what to learn

The home screen is the choice of subject, every time Pip opens (`src/ui/choose/SubjectPicker.tsx`). The subject whose turn it is says **Pip's pick**, unless the child has only one.

A subject's page (`SubjectPage.tsx`) has two ways on:
- **Let's learn!** lets Pip pick the lesson (`nextUp` in `src/core/planner/planner.ts`), and Pip says what it is. Everything in that session is from the subject: the quick check (only maths has one), the re-checks, the lesson and any finale. If all that is left waits for a lesson in another subject, it is taught anyway, so a child who only likes science is never stuck.
- **A topic** opens its journeys and lessons (`ChooseScreen.tsx`). A topic is offered if it has lessons in the child's year (`src/core/planner/topics.ts`). It is a curriculum strand. Give a new strand its child-facing name in `TOPIC_LABELS`. Maths also has times tables.

The subject page only shows what it is given, so it can change when the learning paths are designed.

A chosen lesson (`SessionDeps.chosen`) differs from one Pip picks:
- There is no quick check first. It is still offered the next time Pip picks.
- Any lesson can be chosen, ready or not, and it is always taught. A poor warm-up doesn't send the child back to an earlier lesson.
- A lesson already learnt opens a choice. **Watch the lesson again** teaches and practises it without a quiz (the `again` flow). **Just practise** asks eight questions, easy to hard, with hints and no teaching (the `practise` flow, `src/core/session/practice.ts`). Neither changes its mastery or re-check date.
- Re-checks that are due in the same subject still come first, except before Just practise.

### Topic checks

A topic's **Topic check** (`src/core/session/topic-check.ts`) opens once four of its lessons are learnt, or all of them in a smaller topic. A topic with one lesson has no check.

- It asks up to ten questions, one try each, only on lessons the child has learnt. Lessons take turns, and the ones no check has asked about for longest go first, so a few checks cover a big topic.
- The first question on a lesson is middle difficulty. If there are fewer than ten lessons, more questions on the same ones are the hardest.
- It ends with a score and up to three lessons to practise. Grown-ups → Progress shows the latest check of each topic, with every lesson missed.
- A wrong answer doesn't undo a lesson. It brings the lesson's next re-check forward to 2 days away, and the mixed review decides whether it was forgotten.
- Scores stay on the device: they aren't in the list of what Pip shares (see "Analytics").

## Times tables

**Times tables**, in **Maths**, opens practice that any child can use, whatever their year. A round shows up to three new facts as rows of things, asks each one, then asks again mixed in with facts already known. A wrong answer gets a hint and the picture, then the worked answer, and the fact comes back later in the round. Nothing is timed.

- **Facts, not questions.** 3 × 4 and 4 × 3 share one memory, so the 81 questions are 45 facts.
- **Memory** is folded from `fact_answered` events (`src/core/tables/memory.ts`). Two right answers make a fact learnt. It then comes back after 2, 7, 21 and 60 days, and only an answer on or after that day moves it up a step. These events have no `unit`, so they don't affect lesson mastery or the reward.
- **To go to 12 × 12,** raise `MAX_FACTOR` in `src/core/tables/facts.ts`, add the new tables to `LEARN_ORDER`, `TRICKS` and `hintText`, and allow 3-digit answers in `src/ui/tables/TableRound.tsx`.

To change the flow, edit `src/core/session/flows.ts`.

## Piano

**Piano** has a card of its own beside the subjects. It is for a beginner of about 6 with a real piano or keyboard: there are no keys to play on the screen. There are 19 short lessons and 24 songs.

- **Playing comes first.** Pip plays a few notes, the child plays them back, and only then does Pip name them or show how they are written. The three parts (`PARTS` in `src/core/piano/course.ts`) follow the order of beginners' books for 5 and 6-year-olds, which also leave the stave until later:
  - **Play and listen:** high and low, the black keys by finger number, copying, finding a note by ear, long and short, and making up tunes.
  - **Keys with letters:** middle C to G for the right hand, then down to low G for the left.
  - **Read the notes:** the same keys on the stave, one or two at a time, then quavers, three in a bar and dotted notes.
- **Songs are bubbles before they are notes.** `Trail.tsx` draws a tune as bubbles: longer for longer notes, and higher for higher ones. White keys have a letter in them, black keys a finger number. Songs in the last part are on a stave, and the earlier ones are too once the child can read all their notes (`isWritten`).
- **Lesson steps** are listed in `course.ts` (`LessonStep`) and drawn in `LessonStep.tsx`. The tests keep them playful: every lesson starts with the child playing or listening, `look` only shows what was just played, no lesson has more than 9 steps, and lines are short. A step that goes well moves on by itself, because the child's hands are on the piano. A child who is stuck sees the next key light up. After three slips or 15 seconds with a microphone, they can also say that they played it.
- **How Pip hears the piano.** The first time, a grown-up helps choose the microphone, a cable or Bluetooth (Web MIDI, which Safari doesn't have, so not on an iPhone or iPad), or neither. With neither, the child taps when they have played. Under the music, `Hearing.tsx` shows that Pip is listening, how loud it is, and a picture of the keys: the key Pip heard lights up green if it was right and orange if not. While Pip plays, the microphone hears Pip too, so those notes are left out (`wasPip` in `playing.ts`).
- **The microphone** is asked for only when the child is about to play something Pip must hear, and stays on until they leave that lesson or song. `WhenListening.tsx` does the asking. If the answer is no, it says how to allow the microphone in that browser (`mic-help.ts`) and offers to try again or play without it. Everything is worked out on the device. Nothing is recorded or sent, and `public/privacy.html` promises that. A note can be taken for the one an octave away, so only the letter is marked.
- **Two ways of listening work together** (`ears.ts`). Spotify's [Basic Pitch](https://github.com/spotify/basic-pitch-ts), a small neural network run by TensorFlow.js in a worker (`ear.worker.ts`), decides which keys were struck, even while others still ring. It takes about 0.4 seconds, so `listen.ts`, a simple pitch detector, gives a first guess after about 0.2. A guess counts only if it is the note the child was to play. `listen.ts` also hears the notes alone until Basic Pitch has loaded, and on devices that are too slow for it. How loud a note must be depends on the room (`ABOVE_ROOM`), not on a fixed limit: a laptop's microphone can be very quiet. So Pip hears the room for a moment before saying that it is listening.
- **Voices don't count** (`src/core/piano/string.ts`). Both ways of listening hear notes in talking and singing. So each note waits 0.26 seconds after it was struck, and counts only if it behaves like a string: struck at once, then steady to a few hundredths of a semitone. A voice slides. Of notes struck within 0.15 seconds of each other, only the most like a string counts, because a strike disturbs whatever a voice was singing (`StringsOnly`). A child who talks or sings along can still be heard playing. Measured on 45-second recordings: notes heard in children's talk fell from 57 a minute to 3, in adults' talk from 28 to 0, and in singing from 95 to 9. It kept 209 of 211 notes on clean recordings of four pianos, 323 of 334 with someone talking or singing over them, and 184 of 205 on pianos made badly out of tune. The talk is from [speechocean762](https://huggingface.co/datasets/mispeech/speechocean762) (ages 6 to 8) and LibriSpeech, the singing from VocalSet. The recordings aren't in this repository.
- **Three stars a song:** played with help, played without it (three quarters right first time), and played in time with Pip (60%). `piano_lesson_done` and `piano_song_played` events hold the progress. They have no `unit`, so they don't affect lesson mastery or the reward.
- **To add a song,** add it to `src/core/piano/songs.ts` (the text format is explained in `score.ts`) and to a lesson in `course.ts`. The tests check that its bars add up and that it uses only keys and rhythms already taught.
- **Only use tunes that are out of copyright,** with an arrangement of our own. In the UK that means 70 years after the writer's death. John Thompson (*Easiest Piano Course*, "小汤") died in 1963, so his own pieces and arrangements are protected here until the end of 2033 and can't be copied.
- **Credits.** Piano sounds: [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, CC BY 3.0 (`public/licenses/salamander-piano.txt`). Hearing notes: [Basic Pitch](https://github.com/spotify/basic-pitch-ts) by Spotify, Apache 2.0 (`public/licenses/basic-pitch-Apache-2.0.txt`). Music symbols: [Bravura](https://github.com/steinbergmedia/bravura), SIL Open Font License (`public/licenses/bravura-OFL.txt`).

## Learning time

Grown-ups → Progress shows how long the child has learnt each day, by subject. There is a daily limit of 30 minutes (`DEFAULT_LIMIT`) until a grown-up changes it or turns it off, at setup or in Settings. Families from before the limit are told in the grown-ups area until they press OK.

- **What counts.** Lessons, practice, checks, times tables rounds, and piano lessons and songs, while they are on screen. Menus and dressing up Pip don't count. Two minutes after the last sign of the child, counting stops until the next one (`IDLE_MS` in `src/core/time/learning-time.ts`). A sign is a tap, a key, a mouse move, the next part of a lesson, or a note played on or by the piano.
- **A new module** calls `useLearningTime(area)` in the component that teaches or plays, and adds its area to `AREAS`. It calls `stillLearning()` when it can tell the child is there without a touch, for example when it hears a note. Before it starts something and when something ends, it checks `isTimeUp(profile)` and goes to the home screen if so.
- **When the time is up,** the child finishes what they are on. Then the home screen says so and offers no more lessons until the next day. Pip says goodbye, then dozes off beside an alarm clock (the `sleepy` mood, `src/pip3d/sleepy.ts`). A grown-up can allow 15 more minutes in Progress.
- Times are in `tutor.time.v1` on the device, apart from the event log, which would otherwise grow with every few seconds. They aren't in the list of what Pip shares (see "Analytics").

## The grown-ups' PIN

A grown-up can set a 4-number PIN at setup or in Settings. Without one, Grown-ups opens with a press and hold.

- Five wrong tries in a row pause it for 5 minutes.
- **Forgotten:** the PIN is removed 24 hours after someone asks, and progress stays. The wait stops a child tapping past it. Entering the right PIN calls the reset off and says that someone asked.
- The rules are in `src/core/pin/pin.ts`. The PIN is stored as it is in `tutor.pin.v1`, because hashing 4 numbers would protect nothing. It stops a child, not someone who opens the browser's storage or changes the device's clock.

## Checks and deploys

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`:
- **Test**: the full `npm test`
- **Build**: `npm run build`, type check included
- **Content**: every knowledge point in the finished years (listed in the workflow) still has a pack. On a pull request, every pack it adds or changes must also pass the strict `content:check`.
- **Dependencies** (pull requests only): no new package with a known serious vulnerability
- **presubmit** (pull requests only): passes when every other check has. It is the one check the branch rule for `main` should require, by this exact name.

A push to `main` that passes Test, Build and Content is deployed to https://lx223.github.io/xue/.

## End-to-end tests

`npm run test:e2e` builds the app, serves it and uses it in real browsers, the way a child or a grown-up would. The tests are in `e2e/`, and run on every pull request.

```bash
npx playwright install                                  # once, to download the browsers
npm run test:e2e                                        # everything
npm run test:e2e -- --project=ipad lesson               # one device, one file
npm run test:e2e -- --project=chrome --headed           # watch it happen
```

- Projects (`playwright.config.ts`): `chrome`, `safari`, `firefox`, `android-phone`, `iphone`, `ipad`. CI runs them all on Linux, plus `safari` on a Mac and `chrome` on Windows.
- Service workers are off, except in `e2e/offline.spec.ts`, which has its own web server to switch off or give a new release.
- Any browser error, or a file that fails to load, fails the test.
- `play()` in `e2e/pip.ts` works through a session step by step. It reads the expected answer from `window.__step`, then enters it by tapping the widget. That hook and `?seed=` (the same questions every run) exist only in dev and in the tests' own build (`src/ui/checks.ts`), not in the real one.
- After a session in which a lesson was learnt, call `skipDressUp()`: Pip offers a new decoration before going back.
- `e2e/pip-pictures.spec.ts` compares Pip in every outfit, dressing up, after a right answer (with every dance and greeting) and when time is up, with the pictures in `e2e/pictures`. It runs in Chrome on Linux only, because each browser draws 3D a little differently. A new outfit gets its tests by itself. After changing how Pip looks, run `npm run test:e2e -- pip-pictures --project=chrome --update-snapshots=changed` on Linux, and look at each new picture before committing it.
- If a test meets a widget it can't answer yet, it says so: add the widget to `enterAnswer()`.

## Pip's voice

The child chooses Pip's voice the first time Pip opens, and a grown-up can change it in Grown-ups → Settings. There are six natural British voices (Pippa is the default), five story characters and the device's own. Settings also sets how fast Pip speaks, and has a box to respell the child's name when Pip says it wrong. All of them work on the device, so what Pip says is not sent anywhere.

- The natural voices are [Phonon](https://huggingface.co/gradium/phonon-31m-en) 31M through `phonon-tts` (Apache 2.0, `public/licenses/phonon-Apache-2.0.txt`), run by the browser's processor in a worker. One model serves every voice.
- The files (about 65 MB) are served from our own site. The app downloads them in the background in 2 MB pieces and keeps each piece, so a download that stops partway carries on at the next visit (`src/ui/voice/download.ts`, Cache API store `pip-voice`). They are too big for git: `npm run voice:fetch` puts them in `public/voice/`, and CI does that before each build. A build without them doesn't offer the choice.
- The button in the top left corner of every child screen turns all of Pip's sound off or on (`setMuted` in `src/ui/speech.ts`), and the device remembers it. Without sound, a line still takes as long as it would to say, so that it can be read. The piano goes quiet too. **Hear Pip** and the Hear buttons in Settings always play.
- The download starts while the grown-up fills in the form, or on later visits after the lessons are in, and gives way to them. There is none when the browser reports mobile data or data saving, or with `?mute=1`.
- Pip uses the device's voice until the natural one is ready, and if it fails. If the device is too slow, or the page ran out of memory while starting the voice, that is remembered and Settings offers to try again (`src/ui/voice/natural.ts`). A device that was too slow on one core gets another go once it can use several.
- Phonon misreads some sums, fractions and money, so `src/ui/voice/spoken.ts` turns those into words first.
- `public/voice-samples/` has a short recording of each voice for choosing one, made with the same model.

## Known gaps

- Content needs review by a person. White Rose step names are approximate.
- Browser speech voices vary by device. An iPad needs a tap before it will speak (the Start button provides it).
- The natural voices haven't been timed on real tablets and phones. They mispronounce some names, such as Aoife, unless a grown-up respells them in Settings, and they can't say letter sounds such as "sh".
- Pip only uses voices that run on the device, because online ones send the text (and the child's name) to a company. A device with no English voice of its own shows the words without sound.
- A session stopped half-way restarts that unit's flow next time.
- The tap-cubes bundling widget is custom SVG, not a UI SDK part (there's no ready-made equivalent).
