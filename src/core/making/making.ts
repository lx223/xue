// The tools children make things with: a keyboard, a camera, a film, a recording, a drawing, a website, a piece of writing, a pegboard, a lucky dip, a shape to move, a balance scale, a sentence train, a pretend screen, a network, a search engine, a video, a photo that tricks people, a lab bench for materials, a bench for testing forces and sounds, games for sorting things out, food chains and food webs, a machine, scissors and a squasher for words, pens for hunting clues in a text, a stage for acting, and a conversation. Each has its own small engine beside this
// file. All of them are marked the same way: by the first goal that the finished work doesn't meet.
import { check, s, type Schema } from "../schema";
import { FOLD_GOAL, FOLD_PROPS, FOLD_WORK, foldIs, type FoldGoal, foldProblems, type FoldProps, type FoldWork } from "./folding";
import { PATTERN_GOAL, PATTERN_PROPS, PATTERN_WORK, type PatternGoal, patternIs, patternProblems, type PatternProps, type PatternWork } from "./patterns";
import { NUMBER_GOAL, NUMBER_PROPS, NUMBER_WORK, type NumberGoal, numberIs, numberProblems, type NumberProps, type NumberWork } from "./number-machine";
import { DEVICE_GOAL, DEVICE_PROPS, DEVICE_WORK, type DeviceGoal, deviceProblems, type DeviceProps, devicesAre, type DeviceWork } from "./devices";
import { GUESS_GOAL, GUESS_PROPS, GUESS_WORK, type GuessGoal, guessIs, guessProblems, type GuessProps, type GuessWork } from "./guessing";
import { PACK_GOAL, PACK_PROPS, PACK_WORK, type PackGoal, packIs, packProblems, type PackProps, type PackWork } from "./packing";
import { SIZE_GOAL, SIZE_PROPS, SIZE_WORK, type SizeGoal, sizeIs, sizeProblems, type SizeProps, type SizeWork } from "./true-size";
import { TIME_GOAL, TIME_PROPS, TIME_WORK, type TimeGoal, timeIs, timeProblems, type TimeProps, type TimeWork } from "./time-travel";
import { HIDE_GOAL, HIDE_PROPS, HIDE_WORK, hideIs, type HideGoal, hideProblems, type HideProps, type HideWork } from "./hiding";
import { COMPARE_GOAL, COMPARE_PROPS, COMPARE_WORK, comparedIs, type CompareGoal, compareProblems, type CompareProps, type CompareWork } from "./comparing";
import { SPELL_GOAL, SPELL_PROPS, SPELL_WORK, spellingIs, type SpellGoal, spellProblems, type SpellProps, type SpellWork } from "./spelling";
import { STRIPS_GOAL, STRIPS_PROPS, STRIPS_WORK, stripsAre, type StripsGoal, stripsProblems, type StripsProps, type StripsWork } from "./strips";
import { HOMES_GOAL, HOMES_PROPS, HOMES_WORK, homesAre, type HomesGoal, homesProblems, type HomesProps, type HomesWork } from "./homes";
import { TALK_GOAL, TALK_PROPS, TALK_WORK, type TalkGoal, talkIs, talkProblems, type TalkProps, type TalkWork } from "./talking";
import { STAGE_GOAL, STAGE_PROPS, STAGE_WORK, type StageGoal, stageIs, stageProblems, type StageProps, type StageWork } from "./acting";
import { BALANCE_GOAL, BALANCE_PROPS, BALANCE_WORK, type BalanceGoal, balanceIs, balanceProblems, type BalanceProps, type BalanceWork } from "./balance";
import { CHANCE_GOAL, CHANCE_PROPS, CHANCE_WORK, type ChanceGoal, chanceIs, chanceProblems, type ChanceProps, type ChanceWork } from "./chance";
import { DRAW_GOAL, DRAW_TOOLS, DRAW_WORK, type DrawGoal, drawingIs, type DrawTool, type DrawWork } from "./drawing";
import { TEST_GOAL, TEST_PROPS, TEST_WORK, type TestGoal, testIs, testProblems, type TestProps, type TestWork } from "./experiment";
import { LIVE_GOAL, LIVE_PROPS, LIVE_WORK, type LiveGoal, liveIs, liveProblems, type LiveProps, type LiveWork } from "./evolving";
import { FEED_GOAL, FEED_PROPS, FEED_WORK, type FeedGoal, feedIs, feedProblems, type FeedProps, type FeedWork } from "./feeding";
import { FILM_GOAL, FILM_WORK, type FilmGoal, filmIs, type FilmWork } from "./film";
import { HUNT_GOAL, HUNT_PROPS, HUNT_WORK, type HuntGoal, huntIs, huntProblems, type HuntProps, type HuntWork } from "./hunting";
import { LAB_GOAL, LAB_PROPS, LAB_WORK, type LabGoal, labIs, labProblems, type LabProps, type LabWork } from "./materials";
import { STEP_GOAL, STEP_PROPS, STEP_WORK, type SceneProps, type StepGoal, stepProblems, stepsAre, type StepWork } from "./living";
import { MOVE_GOAL, MOVE_PROPS, MOVE_WORK, type MoveGoal, moveIs, moveProblems, type MoveProps, type MoveWork } from "./moving";
import { PEG_GOAL, PEG_PROPS, PEG_WORK, type PegGoal, pegIs, pegProblems, type PegProps, type PegWork } from "./pegboard";
import { PHOTO_GOAL, PHOTO_TOOLS, PHOTO_WORK, type PhotoGoal, photoIs, type PhotoTool, type PhotoWork, SCENE, type Scene } from "./photo";
import { PRETEND_GOAL, PRETEND_PROPS, PRETEND_WORK, type PretendGoal, pretendIs, pretendProblems, type PretendProps, type PretendWork } from "./pretend";
import { NET_GOAL, NET_PROPS, NET_WORK, type NetGoal, netIs, netProblems, type NetProps, type NetWork } from "./network";
import { FIND_GOAL, FIND_PROPS, FIND_WORK, type FindGoal, findIs, findProblems, type FindProps, type FindWork } from "./searching";
import { lettersOf, PEN, type Pen, SENTENCE_GOAL, SENTENCE_WORK, type SentenceGoal, sentenceIs, type SentenceWork, wordsOf } from "./punctuation";
import { SORT_GOAL, SORT_PROPS, SORT_WORK, type SortGoal, sortIs, sortProblems, type SortProps, type SortWork } from "./sorting";
import { SOUND_GOAL, SOUND_WORK, type SoundGoal, soundIs, type SoundWork } from "./sound";
import { SWAP_GOAL, SWAP_PROPS, SWAP_WORK, type SwapGoal, swapIs, swapProblems, type SwapProps, type SwapWork } from "./swapping";
import { TRAIN_GOAL, TRAIN_PROPS, TRAIN_WORK, type TrainGoal, trainIs, trainProblems, type TrainProps, type TrainWork } from "./train";
import { TYPE_GOAL, TYPE_WORK, typed, type TypeGoal, type TypeWork } from "./typing";
import { SITE_GOAL, SITE_PROPS, SITE_WORK, type SiteGoal, siteIs, siteProblems, type SiteWork, type WebPicture } from "./website";
import { TRICK_GOAL, TRICK_PROPS, TRICK_WORK, type TrickGoal, trickIs, trickProblems, type TrickProps, type TrickWork } from "./tricks";
import {
  CUT_GOAL, CUT_PROPS, CUT_WORK, type CutGoal, cutIs, cutProblems, type CutProps, type CutWork,
  MACHINE_GOAL, MACHINE_PROPS, MACHINE_WORK, type MachineGoal, machineIs, machineProblems, type MachineProps, type MachineWork,
  SQUASH_GOAL, SQUASH_PROPS, SQUASH_WORK, type SquashGoal, squashIs, squashProblems, type SquashProps, type SquashWork,
} from "./words";
import { SPACE_GOAL, SPACE_PROPS, SPACE_WORK, type SpaceGoal, spaceIs, spaceProblems, type SpaceProps, type SpaceWork } from "../space/lab";
import { VIDEO_GOAL, VIDEO_PROPS, VIDEO_WORK, type VideoGoal, videoIs, videoProblems, type VideoProps, type VideoWork } from "./video";
import { ICON_NAMES, type IconName } from "../content/icon-names";

/** What a sentence means when it is written like this: a few pictures, and words to say it. */
export interface Meaning {
  text: string[];
  pictures: IconName[];
  says: string;
}
export type MakerSpec =
  /** Type words on a keyboard. A real keyboard works too. */
  | { type: "typing"; start: TypeWork; goals: TypeGoal[] }
  /** Take a photo, or make one better. `tools`: what the child may use. */
  | ({ type: "photo-editor"; start: PhotoWork; goals: PhotoGoal[]; tools: PhotoTool[] } & Scene)
  /** Make a stop-motion film with a toy. */
  | { type: "stop-motion"; start: FilmWork; goals: FilmGoal[]; toy: IconName }
  /** Cut up a recording, and mix it with music. */
  | { type: "sound-editor"; start: SoundWork; goals: SoundGoal[] }
  /** Draw with shapes that can be moved, layered, painted and grouped. */
  | { type: "shape-drawing"; start: DrawWork; goals: DrawGoal[]; tools: DrawTool[] }
  /** Mend a sentence: capitals, marks and gaps. `means`: what it says now, shown as it changes, for some ways of writing it. */
  | { type: "punctuate"; start: SentenceWork; goals: SentenceGoal[]; pens: Pen[]; means?: Meaning[] }
  /** Be the editor: swap words in a piece of writing, or take them out. */
  | ({ type: "word-swap"; start: SwapWork; goals: SwapGoal[] } & SwapProps)
  /** Couple parts of a sentence together like trucks, and move them about. */
  | ({ type: "sentence-train"; start: TrainWork; goals: TrainGoal[] } & TrainProps)
  /** Swap the letters or parts of a word, and see which word that makes. */
  | ({ type: "word-machine"; start: MachineWork; goals: MachineGoal[] } & MachineProps)
  /** Cut a word into its sounds, beats or parts. */
  | ({ type: "word-cut"; start: CutWork; goals: CutGoal[] } & CutProps)
  /** Pop letters out of two words, so that an apostrophe takes their place, or put them back. */
  | ({ type: "word-squash"; start: SquashWork; goals: SquashGoal[] } & SquashProps)
  /** Mark the clues in a passage, see what each one tells, and choose the idea that fits them. */
  | ({ type: "clue-hunt"; start: HuntWork; goals: HuntGoal[] } & HuntProps)
  /** Choose what to say and how to say it, hear it, and see what the listeners make of it. */
  | ({ type: "on-stage"; start: StageWork; goals: StageGoal[] } & StageProps)
  /** Listen to somebody, choose what to say or do next, and hear what they make of it. */
  | ({ type: "conversation"; start: TalkWork; goals: TalkGoal[] } & TalkProps)
  /** Move words to where they belong: up a ladder from weak to strong, into boxes, or next to their partners. */
  | ({ type: "word-homes"; start: HomesWork; goals: HomesGoal[] } & HomesProps)
  /** Stick strips of writing on a page, in an order that makes sense, or under the heading where they belong. */
  | ({ type: "cut-stick"; start: StripsWork; goals: StripsGoal[] } & StripsProps)
  /** Write words with letter tiles and send them off. What comes back is exactly what was written. */
  | ({ type: "spell-shop"; start: SpellWork; goals: SpellGoal[] } & SpellProps)
  /** Make two things fair to compare, by lining up, matching, pouring, cutting or moving, and say which is more. */
  | ({ type: "side-by-side"; start: CompareWork; goals: CompareGoal[] } & CompareProps)
  /** Move a line, then fold along it to see if the halves match, or cut along it to make equal parts. */
  | ({ type: "fold-and-cut"; start: FoldWork; goals: FoldGoal[] } & FoldProps)
  /** Lay tiles until they repeat, or find the stamp that makes the row. */
  | ({ type: "pattern-maker"; start: PatternWork; goals: PatternGoal[] } & PatternProps)
  /** Go on or back through a day, a week, a year or the seasons, and stop where Pip asks. */
  | ({ type: "time-machine"; start: TimeWork; goals: TimeGoal[] } & TimeProps)
  /** Choose how long, heavy, full or hot something is, and see it at that size. */
  | ({ type: "true-size"; start: SizeWork; goals: SizeGoal[] } & SizeProps)
  /** Press a number, and that many come out. */
  | ({ type: "number-machine"; start: NumberWork; goals: NumberGoal[] } & NumberProps)
  /** Put things in equal rows, and see if any are left over. */
  | ({ type: "pack-it"; start: PackWork; goals: PackGoal[] } & PackProps)
  /** Give a device something, and see what comes out. */
  | ({ type: "try-device"; start: DeviceWork; goals: DeviceGoal[] } & DeviceProps)
  /** Guess a number: too big, or too small. */
  | ({ type: "guess-number"; start: GuessWork; goals: GuessGoal[] } & GuessProps)
  /** Put somebody in, behind or above something, or say where they are hiding. */
  | ({ type: "hide-and-seek"; start: HideWork; goals: HideGoal[] } & HideProps)
  /** Try out what to do in a chat, a game or on a web page, and see what happens. Nothing on it is real. */
  | ({ type: "pretend-screen"; start: PretendWork; goals: PretendGoal[] } & PretendProps)
  /** Join devices with cables, then send something and see which way it goes. */
  | ({ type: "network-build"; start: NetWork; goals: NetGoal[] } & NetProps)
  /** Search a small, made-up web: pick the words, send a crawler, or choose what makes a page come first. */
  | ({ type: "search-engine"; start: FindWork; goals: FindGoal[] } & FindProps)
  /** Put clips in order, cut them, and add a title and sound. */
  | ({ type: "video-editor"; start: VideoWork; goals: VideoGoal[] } & VideoProps)
  /** Change a photo, and see what people think who see only that. */
  | ({ type: "photo-tricks"; start: TrickWork; goals: TrickGoal[] } & TrickProps)
  /** Heat, cool, stir, separate and mix materials in a dish, and see what they do. */
  | ({ type: "material-lab"; start: LabWork; goals: LabGoal[] } & LabProps)
  /** Set up a test, press Go, and compare the results. */
  | ({ type: "test-bench"; start: TestWork; goals: TestGoal[] } & TestProps)
  /** Build a food chain and let the sun shine on it, or change a food web and let years go by. */
  | ({ type: "food-web"; start: FeedWork; goals: FeedGoal[] } & FeedProps)
  /** Go from place to place inside a living thing, and see what each step changes. */
  | ({ type: "living-lab"; start: StepWork; goals: StepGoal[] } & SceneProps)
  /** Move a model of the sky or of space, in 3D, and see what changes. */
  | ({ type: "space-lab"; start: SpaceWork; goals: SpaceGoal[] } & SpaceProps)
  /** Hunt, or let a hard year come, and see how a group of living things changes from parents to young. */
  | ({ type: "who-survives"; start: LiveWork; goals: LiveGoal[] } & LiveProps)
  /** Look closely at things and sort them: into boxes or hoops, with yes or no questions, or by finding out a secret rule. */
  | ({ type: "sorting-game"; start: SortWork; goals: SortGoal[] } & SortProps)
  /** Pull the corners of a shape, an angle or two lines from peg to peg. `says`: what the board says about it as it changes. */
  | ({ type: "pegboard"; start: PegWork; goals: PegGoal[] } & PegProps)
  /** Fill a bag with coloured balls, or paint a spinner, and try it out. What comes up is left to chance. */
  | ({ type: "lucky-dip"; start: ChanceWork; goals: ChanceGoal[] } & ChanceProps)
  /** Slide, turn and flip a shape or a picture on a grid. */
  | ({ type: "shape-moves"; start: MoveWork; goals: MoveGoal[] } & MoveProps)
  /** Load a balance scale and see which side goes down, or solve an equation by keeping it level. */
  | ({ type: "balance-scale"; start: BalanceWork; goals: BalanceGoal[] } & BalanceProps)
  /** Visit a website, and add links (their words come from `words`) and pictures. */
  | { type: "website"; start: SiteWork; goals: SiteGoal[]; address: string; words?: string[]; pictures?: WebPicture[] };
export type Made = FoldWork | HideWork | PatternWork | TimeWork | SizeWork | NumberWork | PackWork | DeviceWork | GuessWork | TypeWork | PhotoWork | FilmWork | SoundWork | DrawWork | SiteWork | SentenceWork | SwapWork | PegWork | ChanceWork | MoveWork | BalanceWork | TrainWork | PretendWork | NetWork | FindWork | VideoWork | TrickWork | LabWork | TestWork | SortWork | FeedWork | LiveWork | StepWork | MachineWork | CutWork | SquashWork | HuntWork | StageWork | TalkWork | HomesWork | StripsWork | SpellWork | CompareWork | SpaceWork;
export type MakerType = MakerSpec["type"];

interface Maker {
  work: Schema;
  goal: Schema;
  /** What else the widget needs, besides `start` and `goals`. */
  props: Record<string, Schema>;
  meets: (work: never, goal: never, spec: never) => boolean;
}
export const MAKERS: Record<MakerType, Maker> = {
  typing: { work: TYPE_WORK, goal: TYPE_GOAL, props: {}, meets: typed },
  "photo-editor": { work: PHOTO_WORK, goal: PHOTO_GOAL, props: { ...SCENE, tools: s.arr(s.str(PHOTO_TOOLS), 1) }, meets: photoIs },
  "stop-motion": { work: FILM_WORK, goal: FILM_GOAL, props: { toy: s.str(ICON_NAMES) }, meets: filmIs },
  "sound-editor": { work: SOUND_WORK, goal: SOUND_GOAL, props: {}, meets: soundIs },
  "shape-drawing": { work: DRAW_WORK, goal: DRAW_GOAL, props: { tools: s.arr(s.str(DRAW_TOOLS), 1) }, meets: drawingIs },
  punctuate: { work: SENTENCE_WORK, goal: SENTENCE_GOAL, props: { pens: s.arr(s.str(PEN), 1, 8), means: s.opt(s.arr(s.obj({ text: s.arr(s.text(), 1), pictures: s.arr(s.str(ICON_NAMES), 1, 5), says: s.text() }), 1, 4)) }, meets: sentenceIs },
  "word-swap": { work: SWAP_WORK, goal: SWAP_GOAL, props: SWAP_PROPS, meets: swapIs },
  "sentence-train": { work: TRAIN_WORK, goal: TRAIN_GOAL, props: TRAIN_PROPS, meets: trainIs },
  "word-machine": { work: MACHINE_WORK, goal: MACHINE_GOAL, props: MACHINE_PROPS, meets: machineIs },
  "word-cut": { work: CUT_WORK, goal: CUT_GOAL, props: CUT_PROPS, meets: cutIs },
  "word-squash": { work: SQUASH_WORK, goal: SQUASH_GOAL, props: SQUASH_PROPS, meets: squashIs },
  "clue-hunt": { work: HUNT_WORK, goal: HUNT_GOAL, props: HUNT_PROPS, meets: huntIs },
  "on-stage": { work: STAGE_WORK, goal: STAGE_GOAL, props: STAGE_PROPS, meets: stageIs },
  conversation: { work: TALK_WORK, goal: TALK_GOAL, props: TALK_PROPS, meets: talkIs },
  "word-homes": { work: HOMES_WORK, goal: HOMES_GOAL, props: HOMES_PROPS, meets: homesAre },
  "cut-stick": { work: STRIPS_WORK, goal: STRIPS_GOAL, props: STRIPS_PROPS, meets: stripsAre },
  "spell-shop": { work: SPELL_WORK, goal: SPELL_GOAL, props: SPELL_PROPS, meets: spellingIs },
  "fold-and-cut": { work: FOLD_WORK, goal: FOLD_GOAL, props: FOLD_PROPS, meets: foldIs },
  "pattern-maker": { work: PATTERN_WORK, goal: PATTERN_GOAL, props: PATTERN_PROPS, meets: patternIs },
  "time-machine": { work: TIME_WORK, goal: TIME_GOAL, props: TIME_PROPS, meets: timeIs },
  "number-machine": { work: NUMBER_WORK, goal: NUMBER_GOAL, props: NUMBER_PROPS, meets: numberIs },
  "pack-it": { work: PACK_WORK, goal: PACK_GOAL, props: PACK_PROPS, meets: packIs },
  "try-device": { work: DEVICE_WORK, goal: DEVICE_GOAL, props: DEVICE_PROPS, meets: devicesAre },
  "guess-number": { work: GUESS_WORK, goal: GUESS_GOAL, props: GUESS_PROPS, meets: guessIs },
  "true-size": { work: SIZE_WORK, goal: SIZE_GOAL, props: SIZE_PROPS, meets: sizeIs },
  "hide-and-seek": { work: HIDE_WORK, goal: HIDE_GOAL, props: HIDE_PROPS, meets: hideIs },
  "side-by-side": { work: COMPARE_WORK, goal: COMPARE_GOAL, props: COMPARE_PROPS, meets: comparedIs },
  "pretend-screen": { work: PRETEND_WORK, goal: PRETEND_GOAL, props: PRETEND_PROPS, meets: pretendIs },
  "network-build": { work: NET_WORK, goal: NET_GOAL, props: NET_PROPS, meets: netIs },
  "search-engine": { work: FIND_WORK, goal: FIND_GOAL, props: FIND_PROPS, meets: findIs },
  "video-editor": { work: VIDEO_WORK, goal: VIDEO_GOAL, props: VIDEO_PROPS, meets: videoIs },
  "photo-tricks": { work: TRICK_WORK, goal: TRICK_GOAL, props: TRICK_PROPS, meets: trickIs },
  "material-lab": { work: LAB_WORK, goal: LAB_GOAL, props: LAB_PROPS, meets: labIs },
  "test-bench": { work: TEST_WORK, goal: TEST_GOAL, props: TEST_PROPS, meets: testIs },
  "sorting-game": { work: SORT_WORK, goal: SORT_GOAL, props: SORT_PROPS, meets: sortIs },
  "food-web": { work: FEED_WORK, goal: FEED_GOAL, props: FEED_PROPS, meets: feedIs },
  "living-lab": { work: STEP_WORK, goal: STEP_GOAL, props: STEP_PROPS, meets: stepsAre },
  "space-lab": { work: SPACE_WORK, goal: SPACE_GOAL, props: SPACE_PROPS, meets: spaceIs },
  "who-survives": { work: LIVE_WORK, goal: LIVE_GOAL, props: LIVE_PROPS, meets: liveIs },
  pegboard: { work: PEG_WORK, goal: PEG_GOAL, props: PEG_PROPS, meets: pegIs },
  "lucky-dip": { work: CHANCE_WORK, goal: CHANCE_GOAL, props: CHANCE_PROPS, meets: chanceIs },
  "shape-moves": { work: MOVE_WORK, goal: MOVE_GOAL, props: MOVE_PROPS, meets: moveIs },
  "balance-scale": { work: BALANCE_WORK, goal: BALANCE_GOAL, props: BALANCE_PROPS, meets: balanceIs },
  website: { work: SITE_WORK, goal: SITE_GOAL, props: SITE_PROPS, meets: siteIs },
};

/** The first goal this work doesn't meet; `{}` when it isn't work of this kind at all. */
export function unmetGoal(spec: MakerSpec, work: unknown): { key?: string } | undefined {
  const { work: schema, meets } = MAKERS[spec.type];
  if (check(schema, work, "work").length) return {};
  return (spec.goals as { key?: string }[]).find((g) => !meets(work as never, g as never, spec as never));
}

/** What is wrong with a maker's answer, for the content check. */
export function madeProblems(spec: MakerSpec, answer: unknown): string[] {
  const bad = check(MAKERS[spec.type].work, answer, "answer");
  if (bad.length) return bad;
  const missing = unmetGoal(spec, answer);
  const out = missing ? [`the answer doesn't meet the goal ${JSON.stringify(missing)}`] : [];
  if (!unmetGoal(spec, spec.start)) out.push(`the start already meets every goal`);
  if (spec.type === "typing" && /[^a-zA-Z \n]/.test((answer as TypeWork).text)) out.push(`the keyboard has only letters, space and enter`);
  if (spec.type === "photo-editor") {
    const uses: Partial<Record<PhotoTool, keyof PhotoWork>> = { still: "still", close: "close", shutter: "taken", turn: "turn", crop: "cut", smaller: "small" };
    const now = answer as PhotoWork;
    for (const [tool, k] of Object.entries(uses)) if (JSON.stringify(now[k]) !== JSON.stringify(spec.start[k]) && !spec.tools.includes(tool as PhotoTool)) out.push(`the answer needs the tool "${tool}"`);
    if ((now.light ?? 0) !== (spec.start.light ?? 0) && !spec.tools.some((t) => t === "light" || t === "lamp")) out.push(`the answer needs the tool "light" or "lamp"`);
  }
  if (spec.type === "website") out.push(...siteProblems(spec.start, spec.words, spec.pictures), ...siteProblems(answer as SiteWork, spec.words, spec.pictures, spec.start));
  if (spec.type === "pegboard") out.push(...pegProblems(spec, answer as PegWork));
  if (spec.type === "lucky-dip") out.push(...chanceProblems(spec, answer as ChanceWork));
  if (spec.type === "shape-moves") out.push(...moveProblems(spec, answer as MoveWork));
  if (spec.type === "balance-scale") out.push(...balanceProblems(spec, answer as BalanceWork));
  if (spec.type === "sentence-train") out.push(...trainProblems(spec, answer as TrainWork));
  if (spec.type === "word-machine") out.push(...machineProblems(spec, answer as MachineWork));
  if (spec.type === "word-cut") out.push(...cutProblems(spec, answer as CutWork));
  if (spec.type === "word-squash") out.push(...squashProblems(spec, answer as SquashWork));
  if (spec.type === "clue-hunt") out.push(...huntProblems(spec, answer as HuntWork));
  if (spec.type === "on-stage") out.push(...stageProblems(spec, answer as StageWork));
  if (spec.type === "conversation") out.push(...talkProblems(spec, answer as TalkWork));
  if (spec.type === "word-homes") out.push(...homesProblems(spec, answer as HomesWork));
  if (spec.type === "cut-stick") out.push(...stripsProblems(spec, answer as StripsWork));
  if (spec.type === "spell-shop") out.push(...spellProblems(spec, answer as SpellWork));
  if (spec.type === "fold-and-cut") out.push(...foldProblems(spec, answer as FoldWork));
  if (spec.type === "pattern-maker") out.push(...patternProblems(spec, answer as PatternWork));
  if (spec.type === "time-machine") out.push(...timeProblems(spec, answer as TimeWork));
  if (spec.type === "number-machine") out.push(...numberProblems(spec, answer as NumberWork));
  if (spec.type === "pack-it") out.push(...packProblems(spec, answer as PackWork));
  if (spec.type === "try-device") out.push(...deviceProblems(spec, answer as DeviceWork));
  if (spec.type === "guess-number") out.push(...guessProblems(spec, answer as GuessWork));
  if (spec.type === "true-size") out.push(...sizeProblems(spec, answer as SizeWork));
  if (spec.type === "hide-and-seek") out.push(...hideProblems(spec, answer as HideWork));
  if (spec.type === "side-by-side") out.push(...compareProblems(spec, answer as CompareWork));
  if (spec.type === "pretend-screen") out.push(...pretendProblems(spec, answer as PretendWork));
  if (spec.type === "network-build") out.push(...netProblems(spec, answer as NetWork));
  if (spec.type === "search-engine") out.push(...findProblems(spec, answer as FindWork));
  if (spec.type === "video-editor") out.push(...videoProblems(spec, answer as VideoWork));
  if (spec.type === "photo-tricks") out.push(...trickProblems(spec, answer as TrickWork));
  if (spec.type === "material-lab") out.push(...labProblems(spec, answer as LabWork));
  if (spec.type === "test-bench") out.push(...testProblems(spec, answer as TestWork));
  if (spec.type === "sorting-game") out.push(...sortProblems(spec, answer as SortWork));
  if (spec.type === "food-web") out.push(...feedProblems(spec, answer as FeedWork));
  if (spec.type === "living-lab") out.push(...stepProblems(spec, answer as StepWork));
  if (spec.type === "space-lab") out.push(...spaceProblems(spec, answer as SpaceWork));
  if (spec.type === "who-survives") out.push(...liveProblems(spec, answer as LiveWork));
  if (spec.type === "word-swap") out.push(...swapProblems(spec, answer as SwapWork));
  if (spec.type === "punctuate") {
    const [from, to] = [spec.start.text, (answer as SentenceWork).text];
    if (lettersOf(from) !== lettersOf(to)) out.push(`the answer has other letters than the start`);
    const count = (text: string, p: Pen) => (p === "capital" ? text.replace(/[^A-Z]/g, "") : p === "gap" || p === "close" ? String(wordsOf(text).length) : text.replace(p === "–" || p === "-" ? new RegExp(`[^${p}]`, "g") : new RegExp(`[^\\${p}]`, "g"), ""));
    for (const p of PEN) if (p !== "gap" && p !== "close" && p !== "-" && p !== "unhyphen" && count(from, p) !== count(to, p) && !spec.pens.includes(p)) out.push(`the answer needs the pen "${p}"`);
    const hyphens = count(to, "-").length - count(from, "-").length;
    if (hyphens && !spec.pens.includes(hyphens > 0 ? "-" : "unhyphen")) out.push(`the answer needs the pen "${hyphens > 0 ? "-" : "unhyphen"}"`);
    for (const m of spec.means ?? []) for (const t of m.text) if (lettersOf(t) !== lettersOf(from)) out.push(`"${t}" has other letters than the start`);
  }
  if (spec.type === "shape-drawing") {
    const known = new Set([...spec.start.shapes, ...(answer as DrawWork).shapes].map((x) => x.id));
    for (const { over, on, above, level, same, grouped, kept, right, colours } of spec.goals)
      for (const id of [over, on, above, level, same, grouped, kept, right && [right.shape], Object.keys(colours ?? {})].flat()) if (id && !known.has(id)) out.push(`there is no shape "${id}"`);
  }
  return out;
}
