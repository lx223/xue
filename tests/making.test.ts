import { DEVICES, type DeviceProps, DEVICE_NAMES, deviceProblems, doneBy, jobOf, STUFF_NAMES, tryNote } from "../src/core/making/devices";
import { guessIs, guessNote, guessProblems, isFound, left, mostGuesses } from "../src/core/making/guessing";
import { hopsOf, worthOf } from "../src/core/making/hops";
import { columns, madeNote, numberProblems, type NumberProps, turnOf } from "../src/core/making/number-machine";
import { allFound, packIs, packNote, packProblems, pairsFound, verdict } from "../src/core/making/packing";
import { beside, readSize, saySize, sizeIs, sizeNote, sizeProblems, type SizeProps } from "../src/core/making/true-size";
import { describe, expect, it } from "vitest";
import { columnsOf, comparedIs, compareProblems, type CompareProps, type CompareWork, digitAt, firstDifference, fits, isFair, levels, truth } from "../src/core/making/comparing";
import { canWrite, rub, send, sentenceFor, spellProblems, type SpellProps, spellingIs, write } from "../src/core/making/spelling";
import { firstTrouble, missing, sheetOf, stick, stripsAre, stripsProblems, type StripsProps, whyFirst } from "../src/core/making/strips";
import { homesAre, homesProblems, type HomesProps, putHome } from "../src/core/making/homes";
import { fairTests, RIG_NAMES, RIGS, type RigName, rigOf, runTest, type Settings, testIs, testProblems, type TestWork, turnDial } from "../src/core/making/experiment";
import { addShape, copyShape, type DrawnShape, drawingIs, type DrawWork, groupUp, moveShapes, toBack, toFront, withGroup } from "../src/core/making/drawing";
import { filmIs, type FilmWork, jumps, moveToy, shoot, takeOut } from "../src/core/making/film";
import { madeProblems, type MakerSpec, unmetGoal } from "../src/core/making/making";
import { cutSide, lighten, type PhotoWork, type Scene, spoilerGone, subjectWhole, turnPhoto } from "../src/core/making/photo";
import { allOf, cutOut, setMusic, soundIs, type SoundWork, split, trim } from "../src/core/making/sound";
import { rubOut, type, typed } from "../src/core/making/typing";
import { mark, type Pen, putInside, sentenceIs, takeApostrophe, wordsOf, wordText } from "../src/core/making/punctuation";
import { makeRng } from "../src/core/util/rng";
import { act, balanceIs, balanceProblems, type BalanceProps, putOn, SIDES, sideSays, signOf, takeOff, tips } from "../src/core/making/balance";
import { type NetProps, netIs, netProblems, packetsOf, toggleLink, wayFrom } from "../src/core/making/network";
import { canCrawl, type FindProps, findIs, findProblems, indexOf, results } from "../src/core/making/searching";
import { canSay, reactionTo, stageIs, type StageProps, stageProblems } from "../src/core/making/acting";
import { fitsNow, pickIn, talkIs, talkProblems, type TalkProps } from "../src/core/making/talking";
import { type HuntProps, huntIs, huntPieces, huntProblems, isRight, markWith } from "../src/core/making/hunting";
import { dishNow, labIs, type LabProps, labProblems } from "../src/core/making/materials";
import { belongs, canSort, hoopOf, sortIs, sortNow, sortProblems, type SortProps } from "../src/core/making/sorting";
import { canLive, KINDS, liveIs, liveNow, liveProblems, type LiveProps } from "../src/core/making/evolving";
import { BODY_TESTS } from "../src/core/making/body-tests";
import type { Rig } from "../src/core/making/experiment";
import { CYCLE_TESTS } from "../src/core/making/cycle-tests";
import { PAST_TESTS } from "../src/core/making/past-tests";
import { type SceneName, SCENES, type SceneProps, stepProblems, stepsAre, stepsNow } from "../src/core/making/living";
import { canFeed, chainNow, feedIs, feedProblems, type FeedProps, LIVES, webNow } from "../src/core/making/feeding";
import { equal, type FoldGoal, foldIs, foldProblems, type FoldProps, type FoldWork, matches, type PaperName, parts } from "../src/core/making/folding";
import { patternIs, patternNow, patternProblems, type PatternProps, unitOf } from "../src/core/making/patterns";
import { clockWords, digits, go, seasonOf, timeIs, timeNow, timeProblems, type TimeProps } from "../src/core/making/time-travel";
import { hideIs, hideNow, hideProblems, type HideProps } from "../src/core/making/hiding";
import { factsOf, FLATS } from "../src/core/making/shapes";
import { answers, ASKS, finds, LOOKS, THINGS } from "../src/core/making/things";
import { cutStrip, paintOut, pasteIn, relight, thinksNow, trickIs, trickProblems, type TrickProps } from "../src/core/making/tricks";
import { addClip, dropClip, lengthOf, moveClip, secondsOf, trimClip, videoIs, videoProblems, type VideoProps } from "../src/core/making/video";
import { actsNow, doAct, goBack, markRow, pretendIs, pretendProblems, type PretendProps, rowsNow } from "../src/core/making/pretend";
import {
  cutIs, cutProblems, type CutProps, cutsOf, inWindow, machineIs, machineProblems, type MachineProps, pop, roll, snip, squashIs, squashProblems, squashText,
} from "../src/core/making/words";
import { couple, shunt, trainIs, trainProblems, type TrainProps, trainText, uncouple } from "../src/core/making/train";
import { change, chanceIs, chanceProblems, likely, sum, tryIt } from "../src/core/making/chance";
import { type Dot, type Move, moveIs, moveProblems, type MoveProps, type MoveWork, placeOf, tell } from "../src/core/making/moving";
import { angleOf, area, describe as says, isShape, meeting, type Peg, pegIs, pegProblems, perimeter, shapeFacts } from "../src/core/making/pegboard";
import { sceneOf, sceneProblems } from "../src/core/making/scenes";
import { swapIs, swapProblems, swapText } from "../src/core/making/swapping";
import { addRow, follow, giveCredit, linksFrom, reachable, removeRow, siteIs, type SiteWork } from "../src/core/making/website";

describe("typing", () => {
  it("adds letters at the end and rubs out the last one", () => {
    const w = rubOut(type(type({ text: "ca" }, "t"), "s"));
    expect(w.text).toBe("cat");
    expect(rubOut({ text: "" }).text).toBe("");
  });
  it("minds capitals, unless told not to", () => {
    expect(typed({ text: "pip" }, { text: "Pip" })).toBe(false);
    expect(typed({ text: "PIP" }, { text: "pip", anyCase: true })).toBe(true);
  });
});

describe("photos", () => {
  const scene: Scene = { subject: "dog", spoiler: { what: "thumb", at: "top left" } };
  const good: PhotoWork = { taken: true, still: true, close: true };

  it("comes the right way up after four turns, and is never too bright to go back", () => {
    let w = good;
    for (let i = 0; i < 4; i++) w = turnPhoto(w);
    expect(w.turn).toBe(0);
    expect(lighten(lighten(lighten(good, 1), 1), 1).light).toBe(2);
  });
  it("loses the thumb with two strips off either side of its corner, and only there", () => {
    const twice = (side: "top" | "left" | "right") => cutSide(cutSide(good, side), side);
    expect(spoilerGone(twice("top"), scene)).toBe(true);
    expect(spoilerGone(twice("left"), scene)).toBe(true);
    expect(spoilerGone(twice("right"), scene)).toBe(false);
    expect(spoilerGone(cutSide(good, "top"), scene)).toBe(false);
    expect(subjectWhole(cutSide(twice("top"), "top"))).toBe(false);
  });
  it("cuts the side the child sees, when the photo is sideways", () => {
    expect(cutSide(turnPhoto(good), "top").cut).toEqual([0, 0, 0, 1]); // its left edge is at the top now
  });
});

describe("stop-motion", () => {
  const film = (...at: number[]): FilmWork => ({ frames: at.map((x) => ({ at: x })), at: at.at(-1)! });
  it("remembers where the toy was in each photo", () => {
    const w = shoot(moveToy(shoot({ frames: [], at: 0 }), 5));
    expect(w).toEqual(film(0, 5));
    expect(jumps(film(0, 5, 35))).toEqual([5, 30]);
  });
  it("tells smooth from jumpy, and a toy that stopped", () => {
    expect(filmIs(film(0, 5, 10), { smooth: 10, moving: true, frames: 3 })).toBe(true);
    expect(filmIs(film(0, 5, 35), { smooth: 10 })).toBe(false);
    expect(filmIs(film(0, 5, 35), { jumpy: 20 })).toBe(true);
    expect(filmIs(film(0, 5, 5), { moving: true })).toBe(false);
  });
  it("must be watched again after a change, and the toy goes back when the last photo is taken out", () => {
    const w = takeOut({ ...film(0, 5, 60), played: true }, 2);
    expect(w).toEqual(film(0, 5));
  });
});

describe("a recording", () => {
  const w: SoundWork = { pieces: [["…", "Hello!", "cough", "Bye!"]] };
  it("is split, trimmed and cut", () => {
    const cut = cutOut(split(split(trim(w, 0, "start"), 0, 1), 1, 1), 1);
    expect(cut.pieces).toEqual([["Hello!"], ["Bye!"]]);
    expect(allOf(cut)).toEqual(["Hello!", "Bye!"]);
    expect(split(w, 0, 0)).toEqual(w);
  });
  it("keeps its music track only if it has one", () => {
    expect("music" in trim(w, 0, "end")).toBe(false);
    expect(setMusic({ ...w, music: 3 }, 9).music).toBe(3);
  });
  it("is marked by what is heard, in order", () => {
    expect(soundIs(w, { keeps: ["Hello!", "Bye!"] })).toBe(true);
    expect(soundIs(w, { keeps: ["Bye!", "Hello!"] })).toBe(false);
    expect(soundIs(w, { without: ["cough"] })).toBe(false);
    expect(soundIs({ ...w, music: 3 }, { music: [1, 2] })).toBe(false);
  });
});

describe("a drawing", () => {
  const shape = (id: string, x: number, y: number, size = 20): DrawnShape => ({ id, kind: "square", x, y, size, colour: "red" });
  const start: DrawWork = { shapes: [shape("eye", 40, 40, 8), shape("head", 40, 40, 40)] };
  it("has layers", () => {
    expect(drawingIs(start, { over: ["eye", "head"] }, { start })).toBe(false);
    expect(drawingIs(toBack(start, ["head"]), { over: ["eye", "head"] }, { start })).toBe(true);
    expect(toFront(start, ["eye"])).toEqual(toBack(start, ["head"]));
  });
  it("moves a group as one, and stops it all at the edge", () => {
    const grouped = groupUp(start, ["eye", "head"]);
    expect(withGroup(grouped, "eye")).toEqual(["eye", "head"]);
    const moved = moveShapes(grouped, ["eye", "head"], 90, 0);
    expect(moved.shapes.map((x) => x.x)).toEqual([100, 100]);
    expect(drawingIs(moved, { kept: ["eye", "head"], grouped: ["eye", "head"] }, { start })).toBe(true);
    expect(drawingIs(moveShapes(start, ["eye"], 20, 0), { kept: ["eye", "head"] }, { start })).toBe(false);
  });
  it("gives new shapes names of their own", () => {
    const w = copyShape(addShape(start, "square"), "head");
    expect(w.shapes.map((x) => x.id)).toEqual(["eye", "head", "square 1", "square 2"]);
    expect(w.shapes[3].size).toBe(40);
  });
});

describe("a website", () => {
  const site: SiteWork = { at: "Home", pages: [{ title: "Home", rows: [{ link: "Quiz", to: "Quiz" }] }, { title: "Quiz", rows: [] }, { title: "Food", rows: [{ link: "Click here", to: "Home" }] }] };
  it("knows which pages can be found, and where people get stuck", () => {
    expect(reachable(site, "Home")).toEqual(["Home", "Quiz"]);
    expect(siteIs(site, { found: true }, {})).toBe(false);
    expect(siteIs(site, { home: true }, {})).toBe(false);
    expect(siteIs(site, { clear: true }, {})).toBe(false);
    const quiz = follow(site, "Quiz");
    expect(quiz.been).toEqual(["Quiz"]);
    const mended = addRow(addRow(quiz, { link: "Home", to: "Home" }), { link: "Food", to: "Food" });
    expect(linksFrom(mended, "Quiz")).toEqual(["Home", "Food"]);
    expect(siteIs(mended, { found: true, home: true }, {})).toBe(true);
  });
  it("uses only pictures it may, and names who made them", () => {
    const pictures = [{ icon: "owl", by: "Ana", licence: "CC BY" }, { icon: "cat", by: "Leo", licence: "all rights reserved" }] as const;
    const spec = { pictures: [...pictures] };
    const owl = addRow(site, { picture: "owl" });
    expect(siteIs(owl, { allowed: true, picture: "Home" }, spec)).toBe(true);
    expect(siteIs(owl, { credit: true }, spec)).toBe(false);
    expect(siteIs(giveCredit(owl, 1), { credit: true }, spec)).toBe(true);
    expect(siteIs(addRow(site, { picture: "cat" }), { allowed: true }, spec)).toBe(false);
    expect(removeRow(owl, 1)).toEqual(site);
  });
});

describe("a sentence to mend", () => {
  const on = (text: string) => ({ text });
  it("puts marks on a word, in the right order, and takes them off again", () => {
    const said = mark(mark(on("Stop said Pip."), 0, "”"), 0, "!");
    expect(mark(said, 0, "“")).toEqual(on("“Stop!” said Pip."));
    expect(mark(said, 0, "!")).toEqual(on("Stop” said Pip."));
    expect(mark(on("Ben (my dog, ran."), 2, ")")).toEqual(on("Ben (my dog), ran."));
    expect(mark(on("He ran."), 1, "?")).toEqual(on("He ran?"));
    expect(mark(mark(on("Ben ran"), 0, "–"), 1, ".")).toEqual(on("Ben – ran."));
    expect(mark(on("“i am.”"), 0, "capital")).toEqual(on("“I am.”"));
  });
  it("opens and closes gaps, with a hyphen or without", () => {
    expect(putInside(on("Mydog is wet."), 0, 2, " ")).toEqual(on("My dog is wet."));
    expect(mark(on("I s ee you."), 1, "close")).toEqual(on("I see you."));
    const shark = mark(on("A man eating shark."), 1, "-");
    expect(shark).toEqual(on("A man-eating shark."));
    expect(mark(shark, 1, "unhyphen")).toEqual(on("A man eating shark."));
    expect(mark(mark(on("A ten year old girl."), 1, "-"), 1, "-")).toEqual(on("A ten-year-old girl."));
    expect(mark(on("The end."), 1, "close")).toEqual(on("The end."));
  });
  it("puts an apostrophe between letters or at the end", () => {
    expect(putInside(on("The dogs' bed."), 2, 1, "'")).toEqual(on("The dogs' b'ed."));
    expect(putInside(on("The dogs bed."), 1, 4, "'")).toEqual(on("The dogs' bed."));
    expect(takeApostrophe(on("We did'nt."), 1)).toEqual(on("We didnt."));
  });
  it("reads back every sentence just as it is written", () => {
    for (const text of ["“Who's there?” asked Mei.", "The dogs' bed (a big one) – brown – is full!", "Mum said, “It's late.”"]) expect(wordsOf(text).map(wordText).join(" ")).toBe(text);
  });
  it("knows what is still missing", () => {
    const w = on("In June, leo went to Wales");
    expect(sentenceIs(w, { capitals: ["june", "wales"], small: ["to"], on: [{ word: "June", mark: "," }], word: "leo", words: 6 })).toBe(true);
    for (const goal of [{ capitals: ["leo"] }, { small: ["wales"] }, { ends: "." }, { word: "Leo" }, { words: 7 }, { text: ["In June, Leo went to Wales."] }]) expect(sentenceIs(w, goal)).toBe(false);
  });
});

describe("the little theatre", () => {
  const scene = { base: { who: "cat", to: "bed", where: "on" }, does: [{ on: { where: "on" }, under: { where: "under", says: "Peep!" } }, { huge: { size: "huge" } }] } as const satisfies Parameters<typeof sceneProblems>[0];
  it("plays the words that are in the sentence now", () => {
    expect(sceneOf(scene, ["under", "tiny"])).toEqual({ who: "cat", to: "bed", where: "under", says: "Peep!" });
    expect(sceneOf(scene, ["on", "huge"])).toEqual({ who: "cat", to: "bed", where: "on", size: "huge" });
  });
  it("finds a scene that can't be played", () => {
    expect(sceneProblems(scene, [["on", "under"], ["tiny", "huge"]])).toEqual([]);
    expect(sceneProblems(scene, [["on", "below"]])).toEqual(["the scene has 2 places, and the writing has 1", `the scene has "under" in place 0, which isn't a choice there`]);
    expect(sceneProblems({ base: { where: "in", time: [] }, does: [] }, [])).toEqual(["the scene says where, but not where from: it needs a `to`"]);
    expect(sceneProblems({ base: { time: [{ icon: "cat", at: 4, until: 2 }] }, does: [] }, [])).toEqual(["a moment ends before it begins"]);
    expect(sceneProblems({ base: { sky: "night" }, does: [] }, [])).toEqual(["there is nobody on the stage"]);
  });
});

describe("swapping words", () => {
  const spec = { parts: ["The ", ["big", ""], " dog ", ["went", "ran"], ". ", ["It rained. ", ""], "He barked."], start: { picked: ["big", "went", "It rained. "] } };
  it("reads well when words are taken out", () => {
    expect(swapText(spec.parts, spec.start)).toBe("The big dog went. It rained. He barked.");
    expect(swapText(spec.parts, { picked: ["", "ran", ""] })).toBe("The dog ran. He barked.");
    expect(swapText(["Stop", [" now", ""], "!"], { picked: [""] })).toBe("Stop!");
  });
  it("knows which words are right, how many are new, and how long it is", () => {
    const w = { picked: ["", "ran", "It rained. "] };
    expect(swapIs(w, { are: [{ place: 1, words: ["ran", "flew"] }], changed: 2, atMost: 7 }, spec)).toBe(true);
    for (const goal of [{ are: [{ place: 2, words: [""] }] }, { changed: 3 }, { atMost: 6 }]) expect(swapIs(w, goal, spec)).toBe(false);
  });
  it("finds words that the child can't choose", () => {
    expect(swapProblems({ ...spec, goals: [{ are: [{ place: 1, words: ["flew"] }] }] }, { picked: ["big", "sat", ""] })).toEqual([`the answer has "sat" in place 1, which isn't a choice there`, `"flew" isn't a choice in place 1`]);
  });
});

describe("a pegboard", () => {
  const square: Peg[] = [[1, 1], [4, 1], [4, 4], [1, 4]];
  const facts = (at: Peg[], pegs?: "triangles") => shapeFacts(at, pegs);
  it("names four-sided shapes, turned or not", () => {
    const name = (...at: Peg[]) => facts(at).names[0];
    expect(facts(square).names).toEqual(["square", "rectangle", "rhombus", "parallelogram", "quadrilateral"]);
    expect(name([3, 0], [5, 2], [3, 4], [1, 2])).toBe("square");
    expect(name([1, 1], [5, 1], [5, 3], [1, 3])).toBe("rectangle");
    expect(name([3, 0], [4, 2], [3, 4], [2, 2])).toBe("rhombus");
    expect(name([2, 1], [5, 1], [4, 4], [1, 4])).toBe("parallelogram");
    expect(name([1, 1], [4, 1], [6, 4], [1, 4])).toBe("trapezium");
    expect(name([3, 0], [5, 2], [3, 5], [1, 2])).toBe("kite");
    expect(name([0, 0], [4, 1], [5, 5], [1, 3])).toBe("quadrilateral");
  });
  it("names triangles by sides and by angles, whichever way round they go", () => {
    const f = facts([[1, 4], [5, 4], [1, 0]]);
    expect([f.sides, f.corners]).toEqual(["isosceles", ["right", "acute", "acute"]]);
    expect(facts([[1, 0], [5, 4], [1, 4]]).corners).toEqual(["acute", "acute", "right"]);
    expect(facts([[0, 4], [6, 4], [3, 3]]).corners[2]).toBe("obtuse");
    expect(facts([[1, 4], [5, 4], [3, 0]], "triangles")).toMatchObject({ sides: "equilateral", regular: true, corners: ["acute", "acute", "acute"] });
  });
  it("counts lines of symmetry", () => {
    const lines = (at: Peg[], pegs?: "triangles") => facts(at, pegs).symmetry.length;
    expect(lines(square)).toBe(4);
    expect(lines([[1, 1], [5, 1], [5, 3], [1, 3]])).toBe(2);
    expect(lines([[2, 1], [5, 1], [4, 4], [1, 4]])).toBe(0);
    expect(lines([[1, 2], [3, 0], [5, 2], [5, 5], [1, 5]])).toBe(1);
    expect(lines([[2, 0], [4, 0], [5, 2], [4, 4], [2, 4], [1, 2]], "triangles")).toBe(6);
  });
  it("won't call a tangle a shape", () => {
    expect(isShape(square)).toBe(true);
    expect(isShape([[1, 1], [4, 4], [4, 1], [1, 4]])).toBe(false);
    expect(isShape([[1, 1], [2, 1], [4, 1], [1, 4]])).toBe(false);
    expect(pegIs({ at: [[1, 1], [4, 4], [4, 1], [1, 4]] }, { right: 0 }, { figure: "shape" })).toBe(false);
  });
  it("measures angles all the way round", () => {
    const from = (a: Peg) => angleOf([a, [3, 2], [6, 2]]);
    expect(from([5, 0])).toEqual({ kind: "acute", degrees: 45 });
    expect(from([3, 0])).toEqual({ kind: "right", degrees: 90 });
    expect(from([1, 0])).toEqual({ kind: "obtuse", degrees: 135 });
    expect(from([0, 2])).toEqual({ kind: "straight", degrees: 180 });
    expect(from([3, 5])).toEqual({ kind: "reflex", degrees: 270 });
  });
  it("knows how two lines meet, and how big a shape is", () => {
    expect(meeting([[0, 1], [4, 3], [4, 4], [6, 5]])).toBe("parallel");
    expect(meeting([[0, 3], [6, 1], [2, 1], [3, 4]])).toBe("perpendicular");
    expect(meeting([[0, 1], [3, 2], [0, 4], [3, 3]])).toBe("neither");
    const cut: Peg[] = [[1, 1], [5, 1], [5, 4], [4, 4], [4, 5], [1, 5]];
    expect([area(cut), perimeter(cut), perimeter([[1, 4], [5, 4], [3, 1]])]).toEqual([15, 16, undefined]);
  });
  it("says what it sees, and finds mistakes in a lesson", () => {
    expect(says({ at: square }, { figure: "shape", says: ["name", "symmetry"] })).toEqual(["Square", "4 lines of symmetry"]);
    expect(says({ at: [[3, 5], [3, 2], [6, 2]] }, { figure: "angle", says: ["angle", "degrees"] })).toEqual(["Reflex, 270°"]);
    expect(pegProblems({ figure: "shape", start: { at: square }, goals: [{ pairs: 1 }], fixed: [0] }, { at: [[0, 1], [4, 1], [4, 4], [1, 4]] })).toEqual(["the answer moves corner 0, which is fixed"]);
  });
});

describe("a lucky dip", () => {
  const bag = { in: { red: 3, blue: 1 } };
  it("says how likely a colour is", () => {
    expect((["red", "blue", "green"] as const).map((c) => likely(bag, c))).toEqual(["likely", "unlikely", "impossible"]);
    expect(likely({ in: { red: 2, blue: 1, green: 1 } }, "red")).toBe("an even chance");
    expect(likely({ in: { red: 2 } }, "red")).toBe("certain");
    expect(likely({ in: {} }, "red")).toBeUndefined();
  });
  it("marks what is in the bag, and never what luck brought", () => {
    expect(chanceIs(bag, { of: "red", chance: [3, 4] })).toBe(true);
    expect(chanceIs({ in: { red: 6, blue: 2 } }, { of: "red", chance: [3, 4], total: 8 })).toBe(true);
    expect(chanceIs(bag, { of: "red", chance: [1, 3] })).toBe(false);
    expect(chanceIs({ in: {} }, { of: "red", chance: [0, 1] })).toBe(false);
    expect(chanceIs(bag, { more: ["red", "blue"] })).toBe(true);
    expect(chanceIs(bag, { more: ["blue", "red"] })).toBe(false);
    expect(chanceIs({ in: { red: 2, blue: 2 } }, { same: ["red", "blue"] })).toBe(true);
    expect(chanceIs({ in: {} }, { same: ["red", "blue"] })).toBe(false);
    expect(chanceIs(bag, { tried: 10 })).toBe(false);
    expect(chanceIs({ ...bag, got: { red: 10 } }, { tried: 10 })).toBe(true);
    expect(chanceIs({ ...bag, got: { red: 10 } }, { seen: "blue" })).toBe(false);
  });
  it("is fair, and starts counting again when the bag is changed", () => {
    const { work } = tryIt(bag, 10_000, makeRng(1));
    expect(sum(work.got)).toBe(10_000);
    expect(work.got!.red! / 10_000).toBeCloseTo(0.75, 1);
    expect(change(work, "blue", 1)).toEqual({ in: { red: 3, blue: 2 } });
    expect(change(work, "green", -1)).toBe(work);
    expect(change({ in: { red: 10 } }, "blue", 1)).toEqual({ in: { red: 10 } });
  });
  it("finds mistakes in a lesson", () => {
    const spec = { colours: ["red", "blue"] as ["red", "blue"], start: bag, goals: [{ seen: "blue" as const }] };
    expect(chanceProblems({ ...spec, tries: [1] }, { ...bag, got: { blue: 1 } })).toEqual([]);
    expect(chanceProblems(spec, { ...bag, got: { blue: 1 } })).toHaveLength(1);
    expect(chanceProblems({ ...spec, tries: [1], fixed: true }, { in: { red: 1 }, got: { blue: 1 } })).toHaveLength(3);
  });
});

describe("slides, turns and flips", () => {
  const flag: Dot[] = [[0, 0], [0, 4], [2, 4], [2, 2], [1, 2], [1, 0]];
  const spec: MoveProps = { grid: { x: [-6, 6], y: [-6, 6] }, shape: flag, can: ["slide", "turn", "flip"] };
  const after = (moves: Move[], more: Partial<MoveProps> = {}) => placeOf({ moves }, { ...spec, ...more });
  it("moves every corner", () => {
    expect(after(["right", "right", "down"])[0]).toEqual([2, -1]);
    expect(after(["clockwise"], { pin: [0, 0] })[1]).toEqual([4, 0]);
    expect(after(["anticlockwise"], { pin: [0, 0] })[1]).toEqual([-4, 0]);
    expect(after(["across"], { mirror: { x: -1 } })[2]).toEqual([-4, 4]);
    expect(after(["over"], { mirror: { y: 0 } })[2]).toEqual([2, -4]);
  });
  it("turns and flips on the spot without a point or a mirror", () => {
    expect(after(["across"])[0]).toEqual([2, 0]);
    expect(after(["clockwise", "clockwise", "clockwise", "clockwise"])).toEqual(flag);
    expect(after(["clockwise", "clockwise"])).toEqual(after(["across", "over"]));
  });
  it("tells a flip from a turn, and knows where a picture's top is", () => {
    const flipped = after(["across"]);
    for (const n of [0, 1, 2, 3]) expect(moveIs({ moves: Array<Move>(n).fill("clockwise") }, { at: flipped }, spec)).toBe(false);
    const box: MoveProps = { ...spec, shape: [[0, 2], [2, 2], [2, 0], [0, 0]] };
    const turned = placeOf({ moves: ["clockwise"] }, box);
    expect(moveIs({ moves: [] }, { at: turned }, box)).toBe(true); // a plain square looks the same
    expect(moveIs({ moves: [] }, { at: turned }, { ...box, picture: "fish" })).toBe(false);
  });
  it("counts steps and turns, and says them", () => {
    const work: MoveWork = { moves: ["right", "right", "up", "clockwise", "clockwise", "across"] };
    expect(tell(work)).toEqual(["2 right, 1 up", "2 quarter turns clockwise", "flipped left to right"]);
    expect(tell({ moves: ["right", "left"] })).toEqual([]);
    expect(moveIs(work, { atMost: 3, turned: 2 }, spec)).toBe(true);
    expect(moveIs(work, { atMost: 2 }, spec)).toBe(false);
    expect(moveIs({ moves: ["anticlockwise"] }, { turned: 3 }, spec)).toBe(false);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { ...spec, can: ["slide" as const], start: { moves: [] }, goals: [{ atMost: 1 }] };
    expect(moveProblems(lesson, { moves: ["right"] })).toEqual([]);
    expect(moveProblems(lesson, { moves: ["across"] })).toHaveLength(1);
    expect(moveProblems(lesson, { moves: Array<Move>(5).fill("right") })).toEqual(["the answer leaves the grid at move 5"]);
    expect(moveProblems({ ...lesson, can: ["turn"], shape: [[0, 0], [0, 3], [2, 0]] }, { moves: ["clockwise"] })).toHaveLength(1);
  });
});

describe("a balance scale", () => {
  const sums: BalanceProps = { things: [{ id: "8", weighs: 8 }, { id: "7", weighs: 7 }, { id: "9", weighs: 9 }, { id: "one", weighs: 1, many: true }, { id: "ten", weighs: 10, many: true }], shelf: ["one", "ten"], fixed: "left" };
  const start = { left: { 8: 1, 7: 1 }, right: { 9: 1 } };
  const says = (spec: BalanceProps, w: typeof start | { left: object; right: object }) => `${sideSays(spec, "left", w as never)} ${signOf(spec, w as never)} ${sideSays(spec, "right", w as never)}`;
  it("tips to the heavier side, and says so in signs", () => {
    expect(says(sums, start)).toBe("8 + 7 > 9 + ?");
    expect(says(sums, { ...start, right: { 9: 1, one: 5, ten: 1 } })).toBe("8 + 7 < 9 + 15");
    expect(says(sums, { ...start, right: { 9: 1, one: 6 } })).toBe("8 + 7 = 9 + 6");
    expect(says({ things: [{ id: "6", weighs: 6 }, { id: "3", weighs: 3, many: true }], shelf: ["3"] }, { left: { 6: 4 }, right: { 3: 8 } })).toBe("6 × 4 = 3 × 8");
  });
  it("moves what there is only one of, and leaves the fixed side alone", () => {
    const spec: BalanceProps = { things: [{ id: "brick", weighs: 8, picture: "brick" }, { id: "cube", weighs: 1, cube: true, many: true }], shelf: ["brick", "cube"] };
    const work = putOn(spec, { left: {}, right: {} }, "brick", "left");
    expect(putOn(spec, work, "brick", "right")).toEqual({ left: {}, right: { brick: 1 } });
    expect(putOn(spec, putOn(spec, work, "cube", "right"), "cube", "right").right).toEqual({ cube: 2 });
    expect(takeOff({ left: { cube: 2, brick: 1 }, right: {} }, "cube", "left").left).toEqual({ cube: 1, brick: 1 });
    expect(putOn(sums, start, "one", "left")).toBe(start);
  });
  const solving = (n: number, more: Partial<BalanceProps> = {}): BalanceProps => ({ things: [{ id: "n", weighs: n, letter: "n" }, { id: "one", weighs: 1 }], solve: ["take", "add", "share", "times"], ...more });
  it("stays level when both sides change, and tips when one does", () => {
    const spec = solving(5);
    const eq = { left: { n: 3, one: 4 }, right: { one: 19 } };
    expect(says(spec, eq)).toBe("3n + 4 = 19");
    expect(act(spec, eq, "share", 3, SIDES)).toBeUndefined(); // 4 won't share into 3
    expect(tips(spec, act(spec, eq, "take", 4, ["left"])!)).toBeLessThan(0);
    const next = act(spec, eq, "take", 4, SIDES)!;
    expect(says(spec, next)).toBe("3n = 15");
    expect(balanceIs(next, { alone: true }, spec)).toBe(false);
    expect(balanceIs(act(spec, next, "share", 3, SIDES)!, { alone: true }, spec)).toBe(true);
  });
  it("knows take aways and shared letters", () => {
    const less = { left: { n: 1, one: -6 }, right: { one: 10 } };
    expect(says(solving(16), less)).toBe("n − 6 = 10");
    expect(says(solving(16), act(solving(16), less, "add", 6, SIDES)!)).toBe("n = 16");
    const from = { left: { one: 20, n: -1 }, right: { one: 12 } };
    expect(says(solving(8), from)).toBe("20 − n = 12");
    expect(says(solving(8), act(solving(8), from, "add", "letter", SIDES)!)).toBe("20 = n + 12");
    const cut = solving(72, { cut: 6 });
    const shared = { left: { n: 1 }, right: { one: 12 } };
    expect(says(cut, shared)).toBe("n ÷ 6 = 12");
    expect(balanceIs(shared, { alone: true }, cut)).toBe(false);
    expect(balanceIs(act(cut, shared, "times", 6, SIDES)!, { alone: true }, cut)).toBe(true);
  });
  it("marks a scale by its goals", () => {
    const empty = { left: {}, right: {} };
    expect(balanceIs(empty, { level: true }, sums)).toBe(false);
    expect(balanceIs(start, { sign: ">" }, sums)).toBe(true);
    expect(balanceIs({ left: { 8: 1 }, right: { 7: 1 } }, { apart: ["7", "8"] }, sums)).toBe(true);
    expect(balanceIs({ left: { 8: 1 }, right: { 7: 1, one: 1 } }, { apart: ["7", "8"] }, sums)).toBe(false);
    expect(balanceIs({ left: { one: 5, ten: 1 }, right: { 8: 1, 7: 1 } }, { reads: ["8 + 7 = 15"] }, { ...sums, fixed: undefined })).toBe(true);
    expect(balanceIs({ ...start, right: { 9: 1, one: 6 } }, { most: 5 }, sums)).toBe(false);
  });
  it("finds mistakes in a lesson", () => {
    const spec = { ...sums, start, goals: [{ level: true }] };
    expect(balanceProblems(spec, { ...start, right: { 9: 1, one: 6 } })).toEqual([]);
    expect(balanceProblems(spec, { left: { 8: 1, 7: 1, one: 1 }, right: { ten: 1, one: 6 } })).toHaveLength(2); // the left is fixed, and the 9 stays on
    expect(balanceProblems({ ...solving(5), start: { left: { n: 1 }, right: { one: 5 } }, goals: [{ alone: true }] }, { left: { n: 1 }, right: { one: 6 } })).toHaveLength(1);
  });
});

describe("a network", () => {
  const at: [number, number] = [0, 0];
  const send = { id: "pic", from: "a", to: "b", icon: "cat" as const, text: "Send it", says: "Here.", packets: 4 };
  const net: NetProps = {
    parts: [
      { id: "a", name: "Ana", icon: "laptop", at },
      { id: "b", name: "Ben", icon: "laptop", at },
      { id: "c", name: "Cy", icon: "laptop", at },
      ...["r", "t", "u"].map((id) => ({ id, name: id, icon: "satellite-antenna" as const, at, passes: true })),
    ],
    broken: ["a-b"],
    sends: [send],
  };
  it("joins two parts and takes the cable away again", () => {
    const one = toggleLink(net, { links: [], sent: ["pic"] }, "r", "a");
    expect(one).toEqual({ links: ["a-r"] }); // what was sent is forgotten
    expect(toggleLink(net, one, "a", "r").links).toEqual([]);
    expect(toggleLink(net, one, "a", "b")).toBe(one); // broken
  });
  it("goes the shortest way, and only through what passes things on", () => {
    expect(wayFrom(net, ["a-c", "b-c"], "a", "b")).toBeUndefined();
    expect(wayFrom(net, ["a-c", "b-c", "a-t", "t-u", "b-u"], "a", "b")).toEqual(["a", "t", "u", "b"]);
    expect(wayFrom(net, ["a-t", "t-u", "b-u", "a-r", "b-r"], "a", "b")).toEqual(["a", "r", "b"]);
  });
  it("shares packets out between separate ways, and sends lost ones again", () => {
    const two = { links: ["a-t", "t-u", "b-u", "a-r", "b-r"] };
    const got = packetsOf(net, two, send);
    expect(got.map((p) => p.n)).toEqual([2, 1, 4, 3]);
    expect(packetsOf({ ...net, loses: "b-r" }, two, send).map((p) => p.n)).toEqual([1, 3, 2, 4]);
    expect(packetsOf(net, { links: ["a-r"] }, send)).toEqual([]);
  });
  it("marks what is joined, safe, sent and put together", () => {
    const one = { links: ["a-r", "b-r"] };
    const two = { links: [...one.links, "a-t", "b-t"], sent: ["pic"], order: [1, 2, 3, 4] };
    expect(netIs(one, { joined: [["a", "b"]], apart: [["a", "c"]], through: [["a", "b", "r"]], most: 2 }, net)).toBe(true);
    expect(netIs(one, { safe: [["a", "b"]] }, net)).toBe(false);
    expect(netIs(two, { safe: [["a", "b"]], sent: ["pic"], whole: true }, net)).toBe(true);
    expect(netIs({ ...two, order: [2, 1, 3, 4] }, { whole: true }, net)).toBe(false);
    expect(netIs(two, { all: true }, net)).toBe(false);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { ...net, start: { links: [] }, goals: [{ sent: ["pic"] }] };
    expect(netProblems(lesson, { links: ["a-r", "b-r"], sent: ["pic"] })).toEqual([]);
    expect(netProblems(lesson, { links: ["r-a", "a-b"], sent: ["pic"] })).toHaveLength(2); // the wrong way round, and broken
    expect(netProblems(lesson, { links: ["a-r"], sent: ["pic"] })).toEqual(['the answer sends "pic", which can\'t get there']);
  });
});

describe("a search engine", () => {
  const web: FindProps = {
    words: ["fox", "food", "old"],
    pages: [
      { id: "a", title: "Foxes", text: "Food for a fox", links: ["b"], year: 2020 },
      { id: "b", title: "Shop", text: "Fox fox fox fox", links: ["a"], year: 2026 },
      { id: "c", title: "Secret", text: "An old fox", links: ["a"] },
      { id: "d", title: "Buy!", text: "Shoes", ad: true },
    ],
  };
  const ids = (spec: FindProps, words: string[], more = {}) => results(spec, { words, ...more }).map((p) => p.id);
  it("finds pages with every word, and puts adverts first", () => {
    expect(ids(web, [])).toEqual([]);
    expect(ids(web, ["fox", "food"])).toEqual(["d", "a"]);
    expect(ids(web, ["fox", "food", "old"])).toEqual(["d"]);
  });
  it("puts them in order by what counts", () => {
    const spec: FindProps = { ...web, counting: ["title", "links", "new", "often"] };
    expect(ids(spec, ["fox"], { counts: ["often"] })[1]).toBe("b");
    expect(ids(spec, ["fox"], { counts: ["links"] })[1]).toBe("a");
    expect(ids(spec, ["fox"], { counts: ["new"] })[1]).toBe("b");
  });
  it("finds only what the crawler has been to, along the links", () => {
    const spec: FindProps = { ...web, crawl: "a" };
    expect(canCrawl(spec, [])).toEqual(["a"]);
    expect(canCrawl(spec, ["a"])).toEqual(["b"]);
    expect(canCrawl(spec, ["a", "b"])).toEqual([]); // nothing links to c
    expect(ids(spec, ["fox"], { been: ["a"] })).toEqual(["d", "a"]);
    expect(indexOf(spec, ["a", "b"])).toEqual([{ word: "fox", pages: ["a", "b"] }, { word: "food", pages: ["a"] }]);
  });
  it("marks a search, and finds mistakes in a lesson", () => {
    expect(findIs({ words: ["fox", "food"] }, { top: "a", without: ["b"], most: 1, mostWords: 2 }, web)).toBe(true);
    expect(findIs({ words: ["fox"] }, { finds: ["a", "b"], most: 2 }, web)).toBe(false);
    expect(findProblems({ ...web, start: { words: [] }, goals: [{ top: "a" }] }, { words: ["fox"] })).toEqual([]);
    expect(findProblems({ ...web, crawl: "a", start: { words: [] }, goals: [{ top: "x" }] }, { words: ["cat"], been: ["a", "c"] })).toHaveLength(3);
  });
});

describe("a video", () => {
  const video: VideoProps = {
    clips: [
      { id: "p", name: "the park", icon: "duck", place: "park", shot: "long", secs: 3 },
      { id: "d", name: "a duck", icon: "duck", place: "park", shot: "close", secs: 5, oops: { at: "end", secs: 2 } },
    ],
    titles: ["Ducks"],
    sounds: [{ id: "voice", text: "Voice-over", icon: "microphone", says: "Look!" }],
  };
  const film = [{ clip: "p" }, { clip: "d" }];
  it("puts clips in, moves them and takes them out, and forgets that it was watched", () => {
    const one = addClip({ film: [], played: true }, "d");
    expect(one).toEqual({ film: [{ clip: "d" }] });
    const two = moveClip(addClip(one, "p"), 1, -1);
    expect(two.film).toEqual(film);
    expect(dropClip(two, 0).film).toEqual([{ clip: "d" }]);
  });
  it("cuts a second off an end, but never the last one", () => {
    let w = trimClip(video, { film }, 1, 1);
    expect(w.film[1].cut).toEqual([0, 1]);
    expect(secondsOf(video, w.film[1]).map((x) => x.oops)).toEqual([false, false, false, true]);
    expect(lengthOf(video, w)).toBe(7);
    for (let i = 0; i < 9; i++) w = trimClip(video, w, 1, 0);
    expect(lengthOf(video, w)).toBe(4);
  });
  it("marks the order, the length, what was cut, the title and the sound", () => {
    const cut = (start: number, end: number) => ({ film: [{ clip: "p" }, { clip: "d", cut: [start, end] }] });
    expect(videoIs({ film }, { film: ["p", "d"], has: ["d"], first: "p", last: "d", most: 8, least: 8 }, video)).toBe(true);
    expect(videoIs({ film }, { film: ["d", "p"] }, video)).toBe(false);
    expect(videoIs({ film }, { without: ["d"] }, video)).toBe(false);
    expect(videoIs({ film }, { clean: true }, video)).toBe(false);
    expect(videoIs(cut(0, 2), { clean: true, whole: true, most: 6 }, video)).toBe(true);
    expect(videoIs(cut(1, 2), { whole: true }, video)).toBe(false);
    expect(videoIs({ film, title: "Ducks", sound: "voice", played: true }, { title: true, sound: "voice", played: true }, video)).toBe(true);
    expect(videoIs({ film }, { title: true }, video)).toBe(false);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { ...video, start: { film: [{ clip: "d", cut: [0, 1] }] }, goals: [{ clean: true }] };
    expect(videoProblems(lesson, { film: [{ clip: "d", cut: [0, 2] }] })).toEqual([]);
    expect(videoProblems(lesson, { film: [{ clip: "d" }], title: "Cats", sound: "music" })).toHaveLength(3); // uncut, no such title, no such sound
  });
});

describe("a photo that tricks people", () => {
  const photo: TrickProps = {
    place: "park",
    things: [
      { id: "food", name: "a sandwich", icon: "sandwich", at: [50, 70], size: 30 },
      { id: "ant", name: "an ant", icon: "ant", at: [160, 70], size: 20 },
    ],
    extras: [{ id: "cup", name: "a trophy", icon: "trophy", at: [90, 70], size: 20 }],
    tools: ["crop", "paint", "light"],
    thinks: [{ if: { unseen: ["ant"], seen: ["food"] }, says: "Perfect!" }, { says: "Ants!" }],
  };
  it("hides things by cropping, and somebody believes it", () => {
    let w = {};
    expect(thinksNow(photo, w)).toBe("Ants!");
    for (let i = 0; i < 2; i++) w = cutStrip(w, 1);
    expect(trickIs(w, { unseen: ["ant"], seen: ["food"], honest: true }, photo)).toBe(true);
    expect(thinksNow(photo, w)).toBe("Perfect!");
    for (let i = 0; i < 9; i++) w = cutStrip(w, 1);
    expect(w).toEqual({ cut: [0, 6] }); // some of it always stays
  });
  it("paints things out, adds others and changes the light", () => {
    const w = pasteIn(paintOut({}, "ant"), "cup");
    expect(trickIs(w, { seen: ["cup", "food"], unseen: ["ant"], honest: false }, photo)).toBe(true);
    expect(paintOut(w, "cup").added).toEqual([]);
    expect(trickIs(relight(relight({ light: -1 }, 1), 1), { light: 1 }, photo)).toBe(true);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { ...photo, start: {}, goals: [{ unseen: ["ant"] }] };
    expect(trickProblems(lesson, { cut: [0, 3] })).toEqual([]);
    expect(trickProblems(lesson, { cut: [0, 6] })).toEqual(['the answer cuts through "food"']);
    expect(trickProblems(lesson, { gone: ["cup"], label: true })).toHaveLength(2); // it isn't one of the things, and there is no label tool
  });
});

describe("a lab bench", () => {
  const bench = (pot: string[], more: Partial<LabProps> = {}): LabProps => ({ pot, tools: ["hot", "cold", "stir", "sieve", "filter", "magnet", "lid", "balloon", "wait", "light"], temps: [-10, 0, 20, 40, 60, 80, 100], ...more });
  const after = (spec: LabProps, did: string) => dishNow(spec, { did: did.split(" ").filter(Boolean) });
  it("melts, boils, condenses and freezes at the real temperatures", () => {
    const ice = bench(["water"], { temp: -10 });
    expect(after(ice, "").forms.water).toBe("solid");
    expect(after(ice, "hot")).toMatchObject({ temp: 0, forms: { water: "solid" }, note: expect.stringContaining("starting to melt") });
    expect(after(ice, "hot hot").forms.water).toBe("liquid");
    expect(after(ice, "hot hot cold").forms.water).toBe("liquid"); // just at 0 °C it stays as it was
    const boiled = after(ice, "hot hot hot hot hot hot");
    expect([boiled.pot, boiled.air]).toEqual([[], ["water"]]);
    expect(after(ice, "lid hot hot hot hot hot hot cold").forms.water).toBe("liquid");
    expect(after(bench(["chocolate", "wax"]), "hot").forms).toEqual({ chocolate: "liquid", wax: "solid" });
  });
  it("dissolves only what is soluble, and gives it back when the water goes", () => {
    const sea = bench(["water", "salt", "sand"]);
    expect(after(sea, "stir").forms).toMatchObject({ salt: "dissolved", sand: "solid" });
    expect(after(sea, "stir filter")).toMatchObject({ pot: ["water", "salt"], tray: ["sand"] });
    expect(after(sea, "stir filter wait").pot).toContain("water");
    expect(after(sea, "stir filter wait wait")).toMatchObject({ pot: ["salt"], forms: { salt: "solid" }, note: expect.stringContaining("left behind") });
    expect(after(sea, "stir lid hot hot hot hot").forms).toMatchObject({ water: "gas", salt: "solid" });
    expect(after(bench(["salt"]), "stir").forms.salt).toBe("solid"); // no water
  });
  it("sieves by size, and picks up iron and steel", () => {
    expect(after(bench(["peas", "flour"]), "sieve")).toMatchObject({ pot: ["flour"], tray: ["peas"] });
    expect(after(bench(["sand", "filings"]), "sieve").tray).toEqual([]);
    expect(after(bench(["sand", "filings"]), "magnet")).toMatchObject({ pot: ["sand"], tray: ["filings"] });
    expect(after(bench(["peas", "flour"]), "filter").tray).toEqual([]); // nothing to drip through
  });
  it("makes new materials that don't go back", () => {
    expect(after(bench(["egg", "butter"]), "hot hot hot cold cold cold")).toMatchObject({ pot: ["cooked-egg", "butter"], forms: { butter: "solid" } });
    expect(after(bench(["wood", "gravel"]), "light")).toMatchObject({ pot: ["gravel", "ash"], air: ["smoke"] });
    const fizz = bench(["vinegar"], { shelf: ["bicarbonate"] });
    expect(after(fizz, "+bicarbonate")).toMatchObject({ pot: ["new-liquid"], air: ["carbon-dioxide"] });
    expect(after(fizz, "balloon +bicarbonate")).toMatchObject({ air: [], forms: { "carbon-dioxide": "gas" } });
    expect(after(bench(["water"], { shelf: ["bicarbonate"] }), "+bicarbonate stir").air).toEqual([]);
  });
  it("marks what is there now, what it was, and how long it took", () => {
    const wet = bench(["water"], { temp: 20 });
    const did = (x: string) => ({ did: x.split(" ") });
    expect(labIs(did("cold cold hot hot"), { been: ["water:solid"], never: ["water:gas"], form: { water: "liquid" }, temp: 20 }, wet)).toBe(true);
    expect(labIs(did("wait wait"), { air: ["water"], pot: [], days: 2, waited: 2, tried: 2 }, wet)).toBe(true);
    expect(labIs(did("wait wait"), { days: 1 }, wet)).toBe(false);
    expect(labIs(did("lid wait wait wait"), { form: { water: "liquid" }, waited: 3 }, wet)).toBe(true);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { ...bench(["water"], { shelf: ["salt"], tools: ["stir"] }), start: { did: [] }, goals: [{ form: { salt: "dissolved" as const } }] };
    expect(labProblems(lesson, { did: ["+salt", "stir"] })).toEqual([]);
    expect(labProblems(lesson, { did: ["+salt", "+salt", "+sand", "wait"] })).toHaveLength(3); // twice, not on the shelf, not a tool
    expect(labProblems({ ...lesson, start: { did: ["stir"] } }, { did: ["+salt", "stir"] })).toHaveLength(1);
  });
});

describe("a test bench", () => {
  const set = { surface: "carpet", push: "medium", load: "empty" };
  const roll = (...changes: Settings[]) => changes.reduce<TestWork>((w, c) => runTest(Object.entries(c).reduce((x, [d, to]) => turnDial(x, d, to), w)), { set, tests: [] });
  const read = (rig: RigName, x: Settings) => rigOf({ rig }).read(x).map((r) => r.value);
  it("has a true result for every way to set up every test", () => {
    for (const rig of RIG_NAMES) {
      const { dials, most, says } = rigOf({ rig });
      const all = Object.entries(dials).reduce<Settings[]>((sets, [d, { options }]) => sets.flatMap((x) => Object.keys(options).map((o) => ({ ...x, [d]: o }))), [{}]);
      for (const x of all) {
        expect(says(x), `${rig} ${JSON.stringify(x)}`).toMatch(/[.!]$/);
        for (const value of read(rig, x)) expect(value >= 0 && value <= most, `${rig} ${JSON.stringify(x)}: ${value}`).toBe(true);
      }
    }
    expect(read("fall", { left: "ball", right: "apple", air: "air" })).toEqual([1, 1]);
    expect(read("fall", { left: "feather", right: "ball", air: "none" })).toEqual([1, 1]);
    expect(read("lever", { pivot: "load", push: "10" })[0]).toBeGreaterThan(0);
    expect(read("lever", { pivot: "hand", push: "30" })).toEqual([0]);
    expect(read("gears", { teeth: "12" })).toEqual([2]);
    expect(read("bell", { through: "none" })).toEqual([0]);
  });
  it("knows a fair test: only one thing changes", () => {
    expect(fairTests(roll({ surface: "ice" }, { surface: "wood" }, { surface: "ice" }).tests, "surface")).toBe(2);
    expect(fairTests(roll({ surface: "ice" }, { surface: "wood", push: "big" }).tests, "surface")).toBe(1);
  });
  it("marks the tests that were done, and what the last one read", () => {
    const w = roll({}, { surface: "ice" });
    expect(testIs(w, { tested: [{ surface: "carpet" }, { surface: "ice" }], last: { surface: "ice" }, reads: { least: 3, most: 4 } }, { rig: "roll" })).toBe(true);
    expect(testIs(w, { last: { surface: "carpet" } }, { rig: "roll" })).toBe(false);
    expect(testIs({ set, tests: [] }, {}, { rig: "roll" })).toBe(false);
    expect(testIs(roll({}, {}), { same: { times: 2 } }, { rig: "roll" })).toBe(true);
    expect(testIs(w, { same: { times: 2 } }, { rig: "roll" })).toBe(false);
    expect(testIs(roll({}, {}, { surface: "ice" }), { same: { times: 2, of: { surface: "ice" } } }, { rig: "roll" })).toBe(false);
  });
  it("gives one odd result when a spinner is dropped again and again", () => {
    const drops = [0, 1, 2, 3, 4].map((before) => rigOf({ rig: "spinner" }).read({ wings: "short" }, before)[0].value);
    expect(drops).toEqual([2, 2.1, 3.6, 2.1, 1.9]);
    const last = { set: { wings: "short" }, tests: [{ wings: "short" }, { wings: "long" }, { wings: "short" }, { wings: "short" }] };
    expect(testIs(last, { reads: { least: 3.6 } }, { rig: "spinner" })).toBe(true);
  });
  it("grows each plant best in its own kind of place", () => {
    const grown = (change: Settings) => read("plant", { kind: "bean", light: "sun", water: "lots", pot: "one", soil: "soil", when: "weeks", ...change })[0];
    expect([grown({}), grown({ light: "dark" }), grown({ water: "none" }), grown({ when: "day" })]).toEqual([10, 2, 0, 5]);
    expect([grown({ kind: "cactus" }), grown({ kind: "cactus", water: "little" })]).toEqual([1, 10]);
    expect([grown({ kind: "fern" }), grown({ kind: "fern", light: "shade" })]).toEqual([3, 10]);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { rig: "roll" as const, stuck: ["push"], start: { set, tests: [] }, goals: [{ last: { surface: "ice" } }] };
    expect(testProblems(lesson, roll({ surface: "ice" }))).toEqual([]);
    expect(testProblems({ ...lesson, goals: [{ last: { surface: "sand" } }, { fair: { dial: "colour", tests: 2 } }] }, roll({}))).toHaveLength(2);
    expect(testProblems(lesson, roll({ push: "big" })).length).toBeGreaterThan(0);
  });
});

describe("sorting games", () => {
  it("has words for everything that can be found out", () => {
    for (const [id, { facts }] of Object.entries(THINGS)) for (const look of Object.keys(LOOKS)) if (facts[look]) expect(finds(id, look), `${id} ${look}`).toBeTruthy();
    for (const [q, { of, is }] of Object.entries(ASKS)) if (q !== "like") expect(Object.values(THINGS).some(({ facts }) => is.includes(facts[of])), q).toBe(true);
  });
  it("knows its animals", () => {
    expect(["whale", "bat", "hedgehog", "file-2"].every((t) => answers(t, "mammal") && answers(t, "milk"))).toBe(true);
    expect(["snake", "tortoise", "trout", "frog", "penguin"].every((t) => answers(t, "backbone"))).toBe(true);
    expect(["snail", "crab", "octopus", "spider", "worm"].some((t) => answers(t, "backbone"))).toBe(false);
    expect(answers("robin", "like")).toBeUndefined();
  });

  const boxes: SortProps = { game: "boxes", things: ["bat", "owl"], asks: ["mammal", "bird"], looks: ["skin"] };
  it("puts things in boxes, and takes the last place that was picked", () => {
    const did = ["bat>bird", "owl>bird"];
    expect(sortIs({ did }, { placed: true }, boxes)).toBe(false);
    expect(sortIs({ did: [...did, "bat>mammal"] }, { placed: true }, boxes)).toBe(true);
    expect(sortNow(boxes, { did: ["bat?skin"] }).note).toBe("It has fur or hair.");
    expect(sortIs({ did: ["bat?skin"] }, { looked: ["bat"] }, boxes)).toBe(true);
    expect(sortIs({ did: ["bat?skin"] }, { looked: ["owl?skin"] }, boxes)).toBe(false);
  });
  it("puts what fits both rules in the middle of the hoops", () => {
    expect(["duck", "eagle", "dolphin", "horse"].map((t) => hoopOf(t, ["flies", "water"]))).toEqual(["ab", "a", "b", "out"]);
  });

  const tree: SortProps = { game: "tree", things: ["duck", "bee", "frog", "worm"], asks: ["alive", "like", "wings", "feathers", "legs"] };
  it("splits a group only with a question that some say yes to, and some no", () => {
    expect(sortNow(tree, { did: [":alive"] })).toMatchObject({ tree: {}, note: "They all say yes! So that doesn't sort them." });
    expect(sortNow(tree, { did: [":like"] }).tree).toEqual({});
    expect(sortNow(tree, { did: [":wings"] }).at).toEqual({ duck: "y", bee: "y", frog: "n", worm: "n" });
    expect(sortIs({ did: [":wings"] }, { even: true }, tree)).toBe(true);
    expect(sortIs({ did: [":feathers"] }, { even: true }, tree)).toBe(false);
    expect(sortIs({ did: [":wings", "y:feathers", "n:legs"] }, { alone: true }, tree)).toBe(true);
    expect(sortNow(tree, { did: [":wings", "y:feathers", ":legs"] }).tree).toEqual({ "": "legs" });
  });
  it("lets a thing go the wrong way down a key", () => {
    const key: SortProps = { game: "key", things: ["ant"], asks: [], key: { "": "backbone", n: "six" }, ends: { y: "a vertebrate", ny: "ant", nn: "snail" } };
    expect(sortIs({ did: ["ant:n", "ant:y"] }, { placed: true }, key)).toBe(true);
    expect(sortIs({ did: ["ant:y"] }, { placed: true }, key)).toBe(false);
    const now = sortNow(key, { did: ["ant:n"] });
    expect(belongs(key, now, "ant")).toBe(false);
    expect(canSort(key, now, "ant:y")).toBe(true);
    expect(canSort(key, sortNow(key, { did: ["ant:y"] }), "ant:y")).toBe(false);
  });

  const rule: SortProps = { game: "rule", things: ["key", "jar", "coin", "teddy"], asks: ["shiny", "metal"], secret: "metal" };
  it("answers a wrong guess with something that doesn't fit", () => {
    const now = sortNow(rule, { did: ["key", "coin", "=shiny"] });
    expect(now.solved).toBeUndefined();
    expect(now.at.jar).toBe("out");
    expect(now.note).toBe("It could have been! But look: the jar stayed out.");
    expect(sortNow(rule, { did: ["jar", "=shiny"] }).note).toContain("It can't be that.");
    expect(sortIs({ did: ["key", "jar", "=metal"] }, { solved: 1, fed: 2 }, rule)).toBe(true);
    expect(sortIs({ did: ["=metal"] }, { solved: true, fed: 2 }, rule)).toBe(false);
  });
  it("finds who is hiding, and counts the questions", () => {
    const who: SortProps = { game: "who", things: ["dog", "rose", "snail", "robot"], asks: ["alive", "animal", "legs", "like"], secret: "snail" };
    expect(sortNow(who, { did: ["=alive"] }).left).toEqual(["dog", "rose", "snail"]);
    expect(sortNow(who, { did: ["=like"] }).left).toHaveLength(4);
    expect(sortNow(who, { did: ["=animal", "=legs"] }).solved).toBe("snail");
    expect(sortIs({ did: ["=alive", "=animal", "=legs"] }, { solved: 2 }, who)).toBe(false);
  });

  it("says what is wrong with a game", () => {
    const start = { did: [] };
    expect(sortProblems({ ...boxes, things: ["bat", "trout"], start, goals: [] }, { did: ["bat>fish"] })).toEqual(['"trout" doesn\'t belong in just one box', '"bat>fish" can\'t be done']);
    expect(sortProblems({ ...rule, things: ["key", "coin"], start, goals: [] }, start)).toEqual(['"shiny" can\'t be told from the rule']);
    expect(sortProblems({ ...tree, things: ["duck", "book"], asks: ["feathers"], start, goals: [] }, start)).toEqual(['"book" has no answer to "feathers"']);
  });
});

describe("food chains and food webs", () => {
  it("knows something to eat, and a picture, for everything that lives there", () => {
    for (const [id, { eats, from }] of Object.entries(LIVES)) {
      expect(THINGS[id], id).toBeDefined();
      for (const food of [...eats, ...(from ?? [])]) expect(LIVES[food], `${id}: ${food}`).toBeDefined();
    }
  });

  const chain: FeedProps = { game: "chain", lives: ["fox", "grass", "rabbit"] };
  const right = ["0:grass", "1:rabbit", "2:fox", "sun"];
  it("starts the food in a plant, and sends it the way the arrows point", () => {
    expect(chainNow(chain, { did: right })).toMatchObject({ fed: ["grass", "rabbit", "fox"], note: "The food got all the way along!" });
    expect(chainNow(chain, { did: ["0:grass", "1:fox", "2:rabbit", "sun"] })).toMatchObject({ fed: ["grass"], note: "The food stops! A fox doesn't eat grass." });
    expect(chainNow(chain, { did: ["0:fox", "1:rabbit", "sun"] }).note).toBe("Nothing here can make food from sunlight!");
    expect(chainNow(chain, { did: ["flip:1", ...right] })).toMatchObject({ fed: ["grass", "rabbit"], note: "The fox got nothing. No arrow brings it any food." });
    const back = ["0:fox", "1:rabbit", "2:grass", "flip:0", "flip:1", "sun"];
    expect(feedIs({ did: back }, { fed: true }, chain)).toBe(true);
  });
  it("wants the sun after the last change, and every place filled", () => {
    expect(feedIs({ did: right }, { fed: true }, chain)).toBe(true);
    expect(feedIs({ did: right.slice(0, -1) }, { fed: true }, chain)).toBe(false);
    expect(feedIs({ did: ["0:grass", "1:rabbit", "sun"] }, { fed: true }, chain)).toBe(false);
    expect(feedIs({ did: ["0:grass", "1:rabbit", "sun"] }, { fed: ["rabbit"] }, chain)).toBe(true);
    expect(feedIs({ did: ["0:fox", "sun"] }, { hungry: "fox" }, chain)).toBe(true);
  });

  const field: FeedProps = { game: "web", lives: ["grass", "wheat", "rabbit", "mouse", "fox", "oak", "owl"], drought: true };
  const last = (did: string[]) => webNow(field, { did }).counts.at(-1)!;
  it("stays as it is until somebody changes it", () => {
    for (const lives of [field.lives, ["pondweed", "tadpole", "trout", "otter"], ["apple-tree", "bee", "apples", "blackbird"]]) {
      const { counts, note } = webNow({ game: "web", lives }, { did: ["year", "year", "year"] });
      expect(counts[3]).toEqual(counts[0]);
      expect(note).toBe("Nothing changed this year.");
    }
  });
  it("lets one change go through the whole web", () => {
    expect(feedIs({ did: ["-fox", "year", "year", "year"] }, { more: ["rabbit"], fewer: ["grass"], took: ["fox"], years: 3 }, field)).toBe(true);
    expect(last(["-rabbit", "year"]).mouse).toBeLessThan(LIVES.mouse.usual);
    expect(last(["-oak", "year"]).owl).toBe(0);
    expect(last(["dry", "year", "year", "year", "year"])).toMatchObject({ grass: 0, rabbit: 0, oak: 0 });
    const garden: FeedProps = { game: "web", lives: ["apple-tree", "bee", "apples", "blackbird"] };
    expect(feedIs({ did: ["-bee", "year", "year", "year"] }, { gone: ["apples"], fewer: ["blackbird"] }, garden)).toBe(true);
  });
  it("brings nothing back that has nobody left to have young, until the child does", () => {
    expect(last(["-rabbit", "year", "year"]).rabbit).toBe(0);
    expect(last(["-rabbit", "year", "+rabbit", "year"]).rabbit).toBeGreaterThan(0);
    expect(canFeed(field, { did: ["-rabbit"] }, "-rabbit")).toBe(false);
    expect(feedIs({ did: ["-rabbit", "+rabbit"] }, { all: true }, field)).toBe(false);
    expect(feedIs({ did: ["-rabbit", "+rabbit", "year"] }, { all: true }, field)).toBe(true);
  });

  it("says what is wrong with one", () => {
    const start = { did: [] };
    expect(feedProblems({ ...chain, start, goals: [{ fed: ["owl"] }] }, { did: ["0:grass", "flip:0", "sun"] })).toEqual(['"owl" doesn\'t live here', '"flip:0" can\'t be done']);
    expect(feedProblems({ ...chain, places: 4, start, goals: [] }, start)).toEqual(["there are more places than living things"]);
    expect(feedProblems({ game: "web", lives: ["grass", "owl"], start, goals: [] }, { did: ["dry"] })).toEqual(['"owl" has nothing to eat here', '"dry" can\'t be done']);
  });
});

describe("experiments on habitats", () => {
  it("has just one best way to live in each place", () => {
    const { dials, read } = RIGS.beast;
    for (const place of ["arctic", "desert"]) {
      const sets = Object.keys(dials.coat.options).flatMap((coat) => Object.keys(dials.feet.options).flatMap((feet) => Object.keys(dials.colour.options).map((colour) => ({ place, coat, feet, colour }))));
      expect(sets.filter((set) => read(set)[0].value === 3)).toHaveLength(1);
    }
  });
  it("has a home for every plant, and a food for every beak", () => {
    for (const plant of Object.keys(RIGS.grower.dials.plant.options)) expect(Object.keys(RIGS.grower.dials.place.options).filter((place) => RIGS.grower.read({ plant, place })[0].value === 10), plant).toHaveLength(1);
    for (const beak of Object.keys(RIGS.beak.dials.beak.options)) expect(Object.keys(RIGS.beak.dials.food.options).filter((food) => RIGS.beak.read({ beak, food })[0].value > 5), beak).toHaveLength(1);
  });
});

describe("who survives", () => {
  const wood: LiveProps = { kind: "beetles", place: "bark", also: "leaves", first: 8, calm: true };
  const years = (n: number) => Array.from({ length: n }, () => ["hard", "young"]).flat();
  it("lets those that are hard to see have more young", () => {
    expect(liveNow(wood, { did: years(4) }).firsts).toEqual([8, 6, 2, 0, 0]);
    expect(liveIs({ did: years(4) }, { born: 4, most: "brown", gone: "green" }, wood)).toBe(true);
    expect(liveIs({ did: years(4).slice(0, -1) }, { most: "brown" }, wood)).toBe(false);
    expect(liveNow({ ...wood, place: "leaves" }, { did: years(3) }).firsts.at(-1)).toBe(12);
  });
  it("can turn every group one way or the other, or leaves it as it is where nothing suits better", () => {
    for (const [kind, { places, sorts }] of Object.entries(KINDS) as [LiveProps["kind"], { places: Record<string, { fits?: string }>; sorts: object }][])
      for (const [place, { fits }] of Object.entries(places)) {
        const { firsts } = liveNow({ kind, place, first: 6 }, { did: years(5) });
        expect(firsts.at(-1), `${kind} ${place}`).toBe(fits === undefined ? 6 : fits === Object.keys(sorts)[0] ? 12 : 0);
      }
  });
  it("changes nothing without the birds", () => {
    expect(liveIs({ did: ["easy", "young", "easy", "young"] }, { same: true, born: 2 }, wood)).toBe(true);
    expect(liveIs({ did: years(1) }, { same: true, born: 1 }, wood)).toBe(false);
  });
  it("lets the child catch six, and no more until they have had young", () => {
    const caught = ["tap:0", "tap:1", "tap:2", "tap:3", "tap:4", "tap:5"];
    expect(canLive(wood, { did: ["tap:0"] }, "tap:0")).toBe(false);
    expect(canLive(wood, { did: ["tap:0"] }, "easy")).toBe(false);
    expect(canLive(wood, { did: caught.slice(1) }, "young")).toBe(false);
    expect(canLive(wood, { did: caught }, "tap:6")).toBe(false);
    expect(canLive(wood, { did: caught }, "young")).toBe(true);
    expect(liveIs({ did: [...caught, "young"] }, { caught: 6, born: 1 }, wood)).toBe(true);
    expect(liveNow(wood, { did: ["tap:0", "tap:1", "hard"] }).spots.filter(Boolean)).toHaveLength(6);
    expect(canLive({ ...wood, kind: "bears", place: "ice" }, { did: [] }, "tap:0")).toBe(false);
  });
  it("says what is wrong with one", () => {
    const start = { did: [] };
    expect(liveProblems({ ...wood, first: 5, start, goals: [{ most: "red" }] }, { did: ["young"] })).toEqual(['there are no "red" beetles', "an odd number can't have young in pairs", '"young" can\'t be done']);
    expect(liveProblems({ ...wood, place: "ice", start, goals: [] }, start)).toEqual(['beetles don\'t live in "ice"']);
  });
});

describe("inside a body", () => {
  const WAY = ["mouth", "chew", "tube", "stomach", "churn", "small", "soak", "large", "dry", "out"];
  const food: SceneProps = { scene: "sandwich" };
  const blood: SceneProps = { scene: "blood" };

  it("lets food through only when each stop has done its job", () => {
    expect(stepsNow(food, { did: WAY })).toMatchObject({ worked: WAY, stuck: false, note: "Plop! That's the end of the journey." });
    for (let i = 1; i < WAY.length - 1; i++) {
      const now = stepsNow(food, { did: WAY.filter((_, k) => k !== i) });
      expect(now.worked, WAY[i]).toEqual(WAY.slice(0, i));
      expect(now.stuck, WAY[i]).toBe(true);
    }
    expect(stepsNow(food, { did: ["mouth", "stomach"] }).note).toBe("Not so fast! There's a tube between the mouth and the stomach.");
    expect(stepsNow(food, { did: ["mouth", "chew", "tube", "mouth"] }).note).toBe("Food only goes one way. It can't go back!");
  });

  it("sends blood through the heart, and for oxygen before each delivery", () => {
    expect(stepsNow(blood, { did: ["muscles"] })).toMatchObject({ worked: [], stuck: true });
    expect(stepsNow(blood, { did: ["lungs", "muscles"] }).note).toContain("back to the heart first");
    const trip = ["lungs", "heart", "gut", "heart", "lungs", "heart", "muscles"];
    const now = stepsNow(blood, { did: trip });
    expect(now.worked).toEqual(trip);
    expect(now.was).toContain("fuelled");
    expect([...now.so].sort()).toEqual(["aired", "at:muscles", "co2", "fuelled", "run", "waste"]);
    expect(stepsNow(blood, { did: [...trip, "heart", "lungs", "heart", "kidneys"] }).so).not.toContain("waste");
  });

  it("checks what is so, what was so, what was tried and how many steps it took", () => {
    const did = ["lungs", "muscles", "heart", "brain"];
    expect(stepsAre({ did }, { so: ["at:brain"], was: ["oxygen"], tried: ["muscles"], within: 3 }, blood)).toBe(true);
    expect(stepsAre({ did }, { so: ["oxygen"] }, blood)).toBe(false);
    expect(stepsAre({ did }, { was: ["run"] }, blood)).toBe(false);
    expect(stepsAre({ did }, { within: 2 }, blood)).toBe(false);
  });

  it("finds mistakes in a lesson", () => {
    const at = { ...blood, start: { did: [] } };
    expect(stepProblems({ ...at, goals: [{ so: ["soup"] }] }, { did: [] })).toEqual(['nothing in "blood" makes "soup" so']);
    expect(stepProblems({ ...at, goals: [{ so: ["oxygen"] }] }, { did: ["liver"] })).toEqual(['"blood" has no step "liver"']);
    expect(stepProblems({ ...at, only: ["heart"], goals: [{ so: ["oxygen"] }] }, { did: ["lungs"] })).toEqual(['there is no button for "lungs"']);
  });

  it("has experiments about bodies that turn out as they do in life", () => {
    const read = (rig: keyof typeof BODY_TESTS, set: Record<string, string>) => (BODY_TESTS[rig] as Rig).read(set)[0].value;
    expect(read("arm", { biceps: "pull", triceps: "relax" })).toBe(100);
    expect(read("arm", { biceps: "relax", triceps: "pull" })).toBe(0);
    const pulse = (move: string, wait: string, heart: string) => read("pulse", { move, wait, heart });
    expect(pulse("rest", "0", "usual")).toBeLessThan(pulse("walk", "0", "usual"));
    expect(pulse("walk", "0", "usual")).toBeLessThan(pulse("run", "0", "usual"));
    expect(pulse("run", "5", "usual")).toBeLessThan(pulse("run", "1", "usual"));
    expect(pulse("rest", "0", "fit")).toBeLessThan(pulse("rest", "0", "usual"));
    for (const [tooth, food] of [["incisor", "slice"], ["canine", "tear"], ["molar", "grind"]])
      for (const other of ["incisor", "canine", "molar"]) if (other !== tooth) expect(read("teeth", { tooth, food })).toBeGreaterThan(read("teeth", { tooth: other, food }));
    expect(read("plate", { starch: "some", protein: "some", veg: "lots", milk: "some" })).toBe(4);
    expect(read("plate", { starch: "lots", protein: "none", veg: "none", milk: "none" })).toBe(1);
  });
});

describe("lives that go round", () => {
  const ROUND: Partial<Record<SceneName, string>> = {
    butterfly: "hatch eat chrysalis wings lay",
    frog: "hatch legs lungs tail hop lay",
    grasshopper: "hatch shed wings lay",
    hen: "join lay warm hatch grow lay",
    flower: "sprout grow bloom bee bee join fruit spread",
  };
  const now = (scene: SceneName, did: string) => stepsNow({ scene }, { did: did.split(" ") });

  it("go all the way round, twice, and no step can be left out", () => {
    for (const [scene, way] of Object.entries(ROUND) as [SceneName, string][]) {
      const steps = way.split(" ");
      expect(now(scene, way)).toMatchObject({ worked: steps, stuck: false });
      expect(now(scene, way).so, scene).toContain("round");
      const again = scene === "hen" ? steps.slice(2) : steps; // the new egg was joined already
      expect(now(scene, [...steps, ...again].join(" ")).worked, scene).toEqual([...steps, ...again]);
      if (scene === "hen") continue; // an egg that never joined can be laid
      for (let i = 0; i < steps.length - 1; i++) expect(now(scene, steps.filter((_, k) => k !== i).join(" ")).so, `${scene} without ${steps[i]}`).not.toContain("round");
    }
  });

  it("say why a step can't work yet", () => {
    expect(now("butterfly", "hatch wings").note).toContain("No wings!");
    expect(now("grasshopper", "hatch chrysalis")).toMatchObject({ stuck: true, worked: ["hatch"] });
    expect(now("frog", "hop").note).toContain("no legs and no lungs");
    expect(now("person", "years younger").note).toContain("Time only goes one way");
    expect(now("person", "years years drive").stuck).toBe(true);
    expect(now("person", "years years years years drive").so).toContain("drives");
  });

  it("need both cells for a chick, and a bee for an apple", () => {
    expect(now("hen", "lay warm hatch").note).toBe("Nothing hatches. This egg cell never joined with a sperm cell.");
    expect(now("hen", "join lay warm hatch").so).toContain("chick");
    expect(now("flower", "sprout grow bloom frost bee fruit").worked).toEqual(["sprout", "grow", "bloom", "frost"]);
    expect(now("flower", "sprout grow bloom bee fruit").note).toBe("Nothing swells. This flower has had no pollen!");
  });

  it("open a pine cone on a dry day, and let the wind do the rest", () => {
    expect(now("cone", "bee").stuck).toBe(true);
    expect(now("cone", "wind wait wind").note).toContain("shut tight");
    expect(now("cone", "wind wait dry wet wind").so).not.toContain("gone");
    expect(now("cone", "wind wait dry wind").so).toContain("gone");
  });

  it("have experiments that turn out as they do in life", () => {
    const read = (rig: keyof typeof CYCLE_TESTS, set: Record<string, string>) => (CYCLE_TESTS[rig] as Rig).read(set)[0].value;
    for (const near of ["none", "other"]) expect(read("copies", { from: "runner", near, wait: "10" })).toBe(3);
    expect(read("snip", { gone: "stamens", count: "dust" })).toBe(0);
    expect(read("snip", { gone: "carpel", count: "dust" })).toBe(read("snip", { gone: "none", count: "dust" }));
    expect(read("snip", { gone: "carpel", count: "seeds" })).toBe(0);
    expect(read("pollen", { flower: "grass", by: "wind" })).toBeGreaterThan(read("pollen", { flower: "grass", by: "bee" }));
    for (const animal of ["elephant", "blackbird", "butterfly", "frog"]) expect(read("brood", { animal, count: "grown" })).toBeLessThanOrEqual(read("brood", { animal, count: "born" }));
  });
});

describe("rocks, fossils and families", () => {
  const now = (scene: SceneName, did: string) => stepsNow({ scene }, { did: did.split(" ") });
  const ROCKS = ["melted", "igneous", "bits", "sedimentary", "metamorphic"];

  it("a rock is only ever one kind at a time, whatever is done to it", () => {
    const acts = Object.keys(SCENES.rock.acts);
    for (const a of acts) for (const b of acts) for (const c of acts) for (const d of acts) expect(ROCKS.filter((x) => now("rock", `${a} ${b} ${c} ${d}`).so.has(x))).toHaveLength(1);
    expect(now("rock", "cool layers").note).toBe("It's solid rock. You need loose bits to make layers.");
    expect(now("rock", "cool crumble layers bake").so).toContain("metamorphic");
  });

  it("only what is covered in time becomes a fossil", () => {
    expect(now("fossil", "sink mud ages wear").so).toContain("found");
    expect(now("fossil", "sink ages").so).toContain("gone");
    expect(now("fossil", "sink week mud").note).toBe("There's nothing left to cover.");
    expect(now("fossil", "sink mud week ages").so).toContain("stone");
    expect(now("footprint", "step sun wave cover ages wear").so).toContain("found");
    expect(now("footprint", "step wave").so).toContain("gone");
    expect(now("footprint", "step cover").stuck).toBe(true);
  });

  it("ice breaks a mountain only when there's water in the crack", () => {
    expect(now("mountain", "freeze freeze freeze").worked).toEqual([]);
    expect(now("mountain", "rain freeze freeze").stuck).toBe(true);
    expect(now("mountain", "rain freeze rain freeze river slow").so).toContain("dropped");
    expect(now("soil", "crumble plant").note).toContain("needs richer soil");
    expect(now("soil", "crumble leaves rot plant").so).toContain("plant");
  });

  it("parents pass on what is in their instructions, and nothing else", () => {
    const read = (rig: keyof typeof PAST_TESTS, set: Record<string, string>) => (PAST_TESTS[rig] as Rig).read(set)[0].value;
    const cross = (one: string, two: string) => read("cross", { one, two });
    expect([cross("red", "white"), cross("hidden", "hidden"), cross("hidden", "white"), cross("white", "white")]).toEqual([0, 1, 2, 4]);
    for (const a of ["red", "hidden", "white"]) for (const b of ["red", "hidden", "white"]) expect(cross(a, b)).toBe(cross(b, a));
    expect(["coat", "legs", "whistle", "nick"].map((what) => read("passed", { what }))).toEqual([4, 4, 0, 0]);
    const ages = ["A", "B", "C", "D"].map((dig) => read("strata", { dig }));
    expect(ages).toEqual([...ages].sort((a, b) => a - b));
  });
});

describe("a word machine", () => {
  const spec: MachineProps & { start: { tiles: string[]; made: string[] } } = {
    columns: [["c", "h"], ["a", "o"], ["t"], ["", "e"]],
    words: { cat: { pictures: ["cat"] }, hat: {}, cot: {}, hot: {}, hate: { word: "hate" }, cote: { wrong: true, says: "It's spelt coat." } },
    start: { tiles: ["c", "a", "t", ""], made: [] },
  };
  it("counts each new word once, and only words", () => {
    let work = roll(spec, spec.start, 1, "o");
    work = roll(spec, work, 3, "e"); // cote
    expect(inWindow(spec, work)).toMatchObject({ word: "cote", known: true, wrong: true });
    work = roll(spec, work, 0, "h"); // hote
    expect(inWindow(spec, work).known).toBe(false);
    work = roll(spec, roll(spec, work, 3, ""), 0, "c"); // hot, cot again
    expect(work).toEqual({ tiles: ["c", "o", "t", ""], made: ["cot", "hot"] });
    work = roll(spec, work, 1, "a"); // back to the start, which doesn't count
    expect(machineIs(work, { made: 2, through: ["hot"], word: ["cat"] }, spec)).toBe(true);
    expect(machineIs(work, { made: 3 }, spec)).toBe(false);
    expect(machineIs(work, { through: ["hat"] }, spec)).toBe(false);
  });
  it("finds mistakes in a lesson", () => {
    const answer = { tiles: ["h", "a", "t", ""], made: ["hat"] };
    expect(machineProblems({ ...spec, goals: [{ word: ["hat"] }] }, answer)).toEqual([]);
    expect(machineProblems({ ...spec, goals: [{ word: ["dog"] }] }, { ...answer, made: [] })).toHaveLength(2);
    expect(machineProblems({ ...spec, words: { ...spec.words, dog: {}, cate: { wrong: true } }, line: "no gap", goals: [] }, { tiles: ["h"], made: ["cote"] })).toHaveLength(5);
  });
});

describe("scissors for a word", () => {
  const spec: CutProps = { word: "unkind", by: "parts" };
  it("cuts between any two letters, and glues again", () => {
    let work = snip(spec, { pieces: ["unkind"] }, 4);
    work = snip(spec, work, 2);
    expect(work).toEqual({ pieces: ["un", "ki", "nd"] });
    expect(cutsOf(work)).toEqual([2, 4]);
    expect(snip(spec, work, 4)).toEqual({ pieces: ["un", "kind"] });
  });
  it("marks the pieces, one piece, or how many", () => {
    expect(cutIs({ pieces: ["un", "kind"] }, { pieces: [["un", "kind"]], has: ["un"], count: 2 })).toBe(true);
    expect(cutIs({ pieces: ["unk", "ind"] }, { count: 2 })).toBe(true);
    expect(cutIs({ pieces: ["unk", "ind"] }, { has: ["un"] })).toBe(false);
    expect(cutProblems({ ...spec, start: { pieces: ["unkind"] }, goals: [{ pieces: [["un", "kin"]], has: ["re"] }] }, { pieces: ["un", "kind"] })).toHaveLength(2);
  });
});

describe("a word squasher", () => {
  const says = (words: string, ...out: number[]) => squashText({ words }, { out });
  it("puts one apostrophe where the letters were", () => {
    expect(says("do not")).toBe("do not");
    expect(says("do not", 4)).toBe("don't");
    expect(says("they will", 5, 6)).toBe("they'll");
    expect(says("I would", 2, 3, 4, 5)).toBe("I'd");
    expect(says("do not", 1, 4)).toBe("d'n't");
  });
  it("puts all the letters behind an apostrophe back", () => {
    expect(pop({ out: [5, 6] }, [5, 6])).toEqual({ out: [] });
    expect(squashIs(pop({ out: [] }, [4]), { says: ["don't"] }, { words: "do not" })).toBe(true);
    expect(squashProblems({ words: "dont", start: { out: [] }, goals: [] }, { out: [9] })).toHaveLength(2);
  });
});

describe("a pretend screen", () => {
  const spec: PretendProps = {
    app: "chat",
    mark: "ring",
    rows: [{ id: "mean", t: "You're rubbish!", as: "them" }, { t: "Hello" }],
    acts: [
      { id: "save", text: "Save it", says: "Saved.", unless: ["block"] },
      { id: "block", text: "Block", says: "Gone.", hides: ["mean"], adds: [{ t: "Blocked", as: "small" }] },
      { id: "show", text: "Show it", says: "They can help.", if: ["save", "mean"] },
    ],
  };
  const can = (did: string[], marks?: string[]) => actsNow(spec, { did, marks }).map((a) => a.id);
  it("offers what can be done now", () => {
    expect(can([])).toEqual(["save", "block"]);
    expect(can(["block"])).toEqual([]); // it is too late to save it
    expect(can(["save"])).toEqual(["block"]);
    expect(can(["save"], ["mean"])).toEqual(["block", "show"]);
  });
  it("changes what is on the screen, and changes it back", () => {
    const after = doAct({ did: [] }, "block");
    expect(rowsNow(spec, after).map((r) => r.t)).toEqual(["Hello", "Blocked"]);
    expect(rowsNow(spec, goBack(after))).toEqual(spec.rows);
    expect(markRow(markRow({ did: [] }, "mean"), "mean").marks).toEqual([]);
  });
  it("marks what was done", () => {
    const work = { did: ["save", "block"], marks: ["mean"] };
    expect(pretendIs(work, { did: ["save", "mean"], without: ["show"], order: ["save", "block"], marks: ["mean"] })).toBe(true);
    expect(pretendIs(work, { order: ["block", "save"] })).toBe(false);
    expect(pretendIs(work, { one: ["show", "save"] })).toBe(true);
    expect(pretendIs(work, { one: ["show", "save"], least: 2 })).toBe(false);
    expect(pretendIs({ did: [] }, { marks: ["mean"] })).toBe(false);
  });
  it("finds mistakes in a lesson", () => {
    expect(pretendProblems({ ...spec, goals: [{ did: ["block"] }] }, { did: ["save", "block"] })).toEqual([]);
    expect(pretendProblems({ ...spec, goals: [{ did: ["run"] }] }, { did: ["block", "save"], marks: ["x"] })).toHaveLength(3);
    expect(pretendProblems({ app: "plain", rows: spec.rows, goals: [] }, { did: [], marks: ["mean"] })).toHaveLength(2);
  });
});

describe("a sentence train", () => {
  const spec: TrainProps = {
    trucks: [
      { id: "fox", text: "a fox", job: "who" },
      { id: "is", text: "is", job: "does" },
      { id: "here", text: "here", job: "what" },
      { id: "night", text: "at night", job: "when" },
      { id: "wood", text: "in the wood", job: "where" },
      { id: "when", text: "when", job: "join" },
      { id: "but", text: "but", job: "join", comma: true },
      { id: "sleep", text: "we sleep", job: "idea" },
      { id: "wake", text: "it wakes", job: "idea" },
    ],
    asks: ["is"],
  };
  const says = (...trucks: string[]) => trainText(spec, { trucks });
  it("moves the capital, the commas and the end mark with the trucks", () => {
    expect(says("fox", "is", "here")).toBe("A fox is here.");
    expect(says("is", "fox", "here")).toBe("Is a fox here?");
    expect(says("night", "fox", "is", "here")).toBe("At night, a fox is here.");
    expect(says("night", "wood", "fox", "is", "here")).toBe("At night, in the wood, a fox is here.");
    expect(says("fox", "is", "here", "night")).toBe("A fox is here at night.");
    expect(says("night")).toBe("At night.");
    expect(says("when", "wake", "sleep")).toBe("When it wakes, we sleep.");
    expect(says("sleep", "when", "wake")).toBe("We sleep when it wakes.");
    expect(says("sleep", "but", "wake")).toBe("We sleep, but it wakes.");
  });
  it("puts a joining word between two parts, in place of the old one", () => {
    const two = { trucks: ["sleep", "wake"] };
    expect(couple(spec, two, "but").trucks).toEqual(["sleep", "but", "wake"]);
    expect(couple(spec, couple(spec, two, "but"), "when").trucks).toEqual(["sleep", "when", "wake"]);
    expect(couple(spec, two, "fox").trucks).toEqual(["sleep", "wake", "fox"]);
    expect(couple(spec, two, "fox", 1).trucks).toEqual(["sleep", "fox", "wake"]);
    expect(couple(spec, two, "wake")).toBe(two);
    expect(shunt({ trucks: ["fox", "is", "here"] }, "here", 0).trucks).toEqual(["here", "fox", "is"]);
    expect(uncouple(two, "wake").trucks).toEqual(["sleep"]);
  });
  it("marks a sentence word for word, or by the jobs in it", () => {
    const work = { trucks: ["night", "fox", "is"] };
    expect(trainIs(work, { says: ["At night, a fox is."] }, spec)).toBe(true);
    expect(trainIs(work, { says: ["A fox is at night."] }, spec)).toBe(false);
    expect(trainIs(work, { jobs: [["who", "does"], ["when", "who", "does"]] }, spec)).toBe(true);
    expect(trainIs(work, { jobs: [["who", "does", "when"]] }, spec)).toBe(false);
    expect(trainIs(work, { first: ["when", "where"], has: ["fox"], without: ["here"], most: 3, least: 3 }, spec)).toBe(true);
    expect(trainIs(work, { without: ["when"] }, spec)).toBe(false);
    expect(trainIs({ trucks: [] }, { says: ["A fox is here."] }, spec)).toBe(false);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { ...spec, start: { trucks: ["fox"] }, goals: [{ has: ["is"] }] };
    expect(trainProblems(lesson, { trucks: ["fox", "is"] })).toEqual([]);
    expect(trainProblems({ ...lesson, goals: [{ has: ["was"] }] }, { trucks: ["fox", "fox", "cat"] })).toHaveLength(3);
    expect(trainProblems({ ...lesson, trucks: spec.trucks.map((x) => ({ ...x, stuck: x.id === "fox" })) }, { trucks: ["is"] })).toHaveLength(1);
  });
});

describe("the reading detective", () => {
  const spec: HuntProps = {
    text: '"Hello!" said Sam. Sam ran {to the door} and back.\nIt was dark.',
    pens: [{ name: "a clue" }, { name: "a place" }],
    clues: [{ mark: "Sam ran" }, { mark: "to the door", pen: "a place" }],
    traps: [{ mark: "It was dark.", says: "That's the weather." }],
    ideas: [{ name: "happy" }, { name: "sad", no: "No tears!" }],
    need: 1,
  };
  const marks = { "Sam ran": "a clue", "to the door": "a place" };
  it("cuts a text into sentences, and into the words in brackets", () => {
    const { pieces, units } = huntPieces(spec.text);
    expect(units).toEqual(['"Hello!"', "said Sam.", "Sam ran", "to the door", "and back.", "It was dark."]);
    expect(pieces.map((p) => p.text).join("")).toBe(spec.text.replace(/[{}]/g, ""));
  });
  it("leaves the comma after marked words out", () => {
    expect(huntPieces("{First}, find a pen. {Next}, draw.").units).toEqual(["First", "find a pen.", "Next", "draw."]);
  });
  it("marks a piece, changes its pen, and rubs it out", () => {
    const one = markWith({ marks: {} }, "Sam ran", "a place");
    expect(isRight(spec, one, "Sam ran")).toBe(false);
    const two = markWith(one, "Sam ran", "a clue");
    expect(isRight(spec, two, "Sam ran")).toBe(true);
    expect(markWith(two, "Sam ran", "a clue")).toEqual({ marks: {} });
  });
  it("counts right marks, and minds wrong ones only when asked", () => {
    const messy = { marks: { ...marks, "It was dark.": "a clue" }, idea: "happy" };
    expect(huntIs(messy, { found: 2, idea: "happy", marks: ["to the door"] }, spec)).toBe(true);
    expect(huntIs(messy, { clean: true }, spec)).toBe(false);
    expect(huntIs({ marks }, { clean: true }, spec)).toBe(true);
    expect(huntIs({ marks }, { found: 2, pen: "a place" }, spec)).toBe(false);
    expect(huntIs({ marks }, { idea: "happy" }, spec)).toBe(false);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { ...spec, start: { marks: {} }, goals: [{ found: 1, idea: "happy" }] };
    expect(huntProblems(lesson, { marks, idea: "happy" })).toEqual([]);
    expect(huntProblems(lesson, { marks: {}, idea: "happy" })).toHaveLength(1);
    expect(huntProblems({ ...lesson, need: 3, goals: [{ idea: "sad" }] }, { marks: { Sam: "a pen" } })).toHaveLength(5);
  });
});

describe("marking and checking what was made", () => {
  const spec: MakerSpec = { type: "typing", start: { text: "" }, goals: [{ text: "Sam", key: "sam" }] };
  it("names the goal that isn't met, and refuses another kind of answer", () => {
    expect(unmetGoal(spec, { text: "sam" })?.key).toBe("sam");
    expect(unmetGoal(spec, { text: "Sam" })).toBeUndefined();
    for (const x of [undefined, null, 3, "Sam", { frames: [] }]) expect(unmetGoal(spec, x)).toEqual({});
  });
  it("finds mistakes in a lesson", () => {
    expect(madeProblems(spec, { text: "Sam" })).toEqual([]);
    expect(madeProblems({ ...spec, start: { text: "Sam" } }, { text: "Sam" })).toEqual(["the start already meets every goal"]);
    expect(madeProblems({ ...spec, goals: [{ text: "3 cats" }] }, { text: "3 cats" })[0]).toContain("only letters");
    expect(madeProblems({ type: "photo-editor", subject: "dog", start: { taken: true, turn: 1 }, tools: ["crop"], goals: [{ turn: 0 }] }, { taken: true, turn: 0 })).toEqual([`the answer needs the tool "turn"`]);
    const home = { at: "Home", pages: [{ title: "Home", rows: [] }, { title: "Shop", rows: [] }] };
    const withLink = { at: "Home", pages: [{ title: "Home", rows: [{ link: "Shop", to: "Shops" }] }, home.pages[1]] };
    expect(madeProblems({ type: "website", address: "a.example", start: home, words: ["Our shop"], goals: [{ link: { from: "Home", to: "Shops" } }] }, withLink)).toEqual([`a link goes to "Shops", which isn't a page`, `the child can't choose the link words "Shop"`]);
    const hyphen = (from: string, to: string, pens: Pen[]) => madeProblems({ type: "punctuate", start: { text: from }, pens, goals: [{ text: [to] }] }, { text: to });
    expect(hyphen("It's well known", "It's well-known", ["."])).toEqual([`the answer needs the pen "-"`]);
    expect(hyphen("It's well-known", "It's well known", ["-"])).toEqual([`the answer needs the pen "unhyphen"`]);
    expect(hyphen("It's well-known", "It's well known", ["unhyphen"])).toEqual([]);
  });
});

describe("the stage", () => {
  const spec: StageProps = {
    moods: ["scared", "happy"],
    moments: [
      { who: "mouse", line: "Shh!", want: { volume: ["whisper"], mood: ["scared"] }, no: { loud: "Now the cat knows!" }, yes: "Phew!" },
      { who: "mouse", words: ["Run!", "I like cheese."], want: { words: ["Run!"] }, no: { "I like cheese.": "Not now!" } },
    ],
  };
  const [shh, run] = spec.moments;
  it("says what doesn't work about a line, the first thing first", () => {
    expect(canSay(shh, { volume: "loud" })).toBe(false);
    expect(reactionTo(shh, { volume: "loud", mood: "happy" })).toBe("Now the cat knows!");
    expect(reactionTo(shh, { volume: "normal", mood: "happy" })).toBe("That was louder than a whisper.");
    expect(reactionTo(shh, { volume: "whisper", mood: "happy" })).toBe("Hmm. Would they sound happy here?");
    expect(reactionTo(shh, { volume: "whisper", mood: "scared" })).toBe("Phew!");
    expect(reactionTo(run, { words: "Run!" })).toBe("That works!");
  });
  it("wants every line right, or the lines that a goal names", () => {
    const half = { said: [{}, { words: "Run!" }] };
    expect(stageIs(half, {}, spec)).toBe(false);
    expect(stageIs(half, { right: [1] }, spec)).toBe(true);
    expect(stageIs({ said: [{ volume: "whisper", mood: "scared" }, { words: "Run!" }] }, {}, spec)).toBe(true);
  });
  it("finds mistakes in a lesson", () => {
    const answer = { said: [{ volume: "whisper", mood: "scared" }, { words: "Run!" }] };
    const lesson = { ...spec, start: { said: [{}, {}] }, goals: [{}] };
    expect(stageProblems(lesson, answer)).toEqual([]);
    const bad = { ...lesson, goals: [{ right: [4] }], moments: [{ ...shh, want: { mood: ["proud"] } }, { ...run, no: {} }] };
    // "proud" isn't a choice, nor is "loud"; nothing is said about the cheese; there is no line 4; an answer is missing
    expect(stageProblems(bad, { said: [{}] })).toHaveLength(5);
  });
});

describe("homes for words", () => {
  const ladder: HomesProps = { look: "ladder", ends: ["a little", "a lot"], words: [{ text: "soaked", at: [1] }, { text: "damp", at: [0] }] };
  const boxes: HomesProps = { look: "boxes", homes: [{ name: "fruit" }, { name: "tools" }], words: [{ text: "pear", at: [0] }, { text: "plum", at: [0] }, { text: "sock", at: [] }] };
  it("has room for one word on a rung, and for many in a box", () => {
    expect(putHome(ladder, { in: [0, -1] }, 1, 0)).toEqual({ in: [-1, 0] });
    expect(putHome(ladder, { in: [0, 1] }, 0, 1)).toEqual({ in: [1, 0] });
    expect(putHome(ladder, { in: [0, 1] }, 0, -1)).toEqual({ in: [-1, 1] });
    expect(putHome(boxes, { in: [0, -1, -1] }, 1, 0)).toEqual({ in: [0, 0, -1] });
  });
  it("knows when every word is home, and one that belongs nowhere stays out", () => {
    expect(homesAre({ in: [1, 0] }, {}, ladder)).toBe(true);
    expect(homesAre({ in: [0, 1] }, {}, ladder)).toBe(false);
    expect(homesAre({ in: [0, 0, -1] }, {}, boxes)).toBe(true);
    expect(homesAre({ in: [0, 0, 1] }, {}, boxes)).toBe(false);
    expect(homesAre({ in: [0, -1, 1] }, { words: [0] }, boxes)).toBe(true);
  });
  it("finds mistakes in a lesson", () => {
    expect(homesProblems({ ...ladder, start: { in: [-1, -1] }, goals: [{}] }, { in: [1, 0] })).toEqual([]);
    expect(homesProblems({ ...boxes, start: { in: [-1, -1, -1] }, goals: [{}] }, { in: [0, 0, -1] })).toEqual([]);
    // no ends, two words on one rung, and no word 5
    expect(homesProblems({ ...ladder, ends: undefined, start: { in: [-1, -1] }, goals: [{ words: [5] }] }, { in: [1, 1] })).toHaveLength(3);
    // no home 2, the start is a word short
    expect(homesProblems({ ...boxes, words: [...boxes.words.slice(0, 2), { text: "saw", at: [2] }], start: { in: [-1, -1] }, goals: [{}] }, { in: [0, 0, 1] })).toHaveLength(2);
  });
});
describe("cut and stick", () => {
  const story: StripsProps = { look: "page", strips: [{ text: "It grew.", after: [1], why: "What grew?" }, { text: "Sam planted a seed." }, { text: "The sun shone." }, { text: "Buy soap.", on: -1, no: "That's a shopping list!" }] };
  const shelf: StripsProps = { look: "shelf", strips: [{ text: "ship" }, { text: "shape" }, { text: "shop" }] };
  const pages: StripsProps = { look: "shelf", sheets: [{ name: "hand to hero", guides: ["hand", "hero"] }, { name: "hide to hut", guides: ["hide", "hut"] }], strips: [{ text: "heat" }, { text: "hill" }, { text: "jam", on: -1 }] };
  it("takes any order that makes sense, and says what doesn't", () => {
    expect(stripsAre({ on: [[1, 0, 2]] }, {}, story)).toBe(true);
    expect(stripsAre({ on: [[2, 1, 0]] }, {}, story)).toBe(true);
    expect(stripsAre({ on: [[0, 1, 2]] }, {}, story)).toBe(false);
    expect(stripsAre({ on: [[1, 0]] }, {}, story)).toBe(false);
    expect(stripsAre({ on: [[1, 0]] }, { strips: [0, 1] }, story)).toBe(true);
    expect(missing(story, { on: [[1, 0]] })).toEqual([2]);
    expect(firstTrouble(story, { on: [[2, 0, 1]] })).toEqual({ strip: 0, says: "What grew?" });
    expect(firstTrouble(story, { on: [[1, 3, 0]] })).toEqual({ strip: 3, says: "That's a shopping list!" });
  });
  it("sticks a strip at a place, moves it and takes it off", () => {
    expect(stick({ on: [[0, 1]] }, 2, 0, 1)).toEqual({ on: [[0, 2, 1]] });
    expect(stick({ on: [[0, 1], []] }, 0, 1)).toEqual({ on: [[1], [0]] });
    expect(stick({ on: [[0, 1]] }, 0, -1)).toEqual({ on: [[1]] });
  });
  it("knows the alphabet, and a dictionary's guide words", () => {
    expect(stripsAre({ on: [[1, 0, 2]] }, {}, shelf)).toBe(true);
    expect(firstTrouble(shelf, { on: [[0, 1, 2]] })).toEqual({ strip: 1, says: 'Both start with S, H. Then A comes before I, so "shape" goes first.' });
    expect(whyFirst("sea", "seal")).toBe('They match until "sea" stops. The shorter one goes first.');
    expect([0, 1, 2].map((i) => sheetOf(pages, i))).toEqual([0, 1, -1]);
    expect(firstTrouble(pages, { on: [[1], []] })?.says).toBe('"hill" comes after "hero", the last word on this page. Turn on!');
    expect(stripsAre({ on: [[0], [1]] }, {}, pages)).toBe(true);
  });
  it("finds mistakes in a lesson", () => {
    expect(stripsProblems({ ...story, start: { on: [[]] }, goals: [{}] }, { on: [[1, 0, 2]] })).toEqual([]);
    // no why, no strip 7, and a strip that is stuck on twice
    expect(stripsProblems({ look: "page", strips: [{ text: "a" }, { text: "b", after: [0] }], start: { on: [[]] }, goals: [{ strips: [7] }] }, { on: [[0, 0]] })).toHaveLength(3);
  });
});
describe("a conversation", () => {
  const spec: TalkProps = {
    people: [{ picture: "boy", name: "Ravi" }],
    board: ["Clues"],
    turns: [
      { heard: [{ who: 0, text: "I saw a fox!" }], replies: [{ text: "Where?", pin: { on: 0, text: "the shed" } }, { text: "When?" }, { text: "I like jam.", back: "Oh." }], fits: ["Where?", "When?"], need: 2 },
      { heard: [{ who: 0, text: "Sit, then wave." }], replies: [{ text: "Wave", back: "Not yet!" }, { text: "Sit" }], fits: ["Sit", "Wave"], order: true, does: true },
    ],
  };
  const [ask, act] = spec.turns;
  it("takes replies that fit in any order, and things to do only in order", () => {
    expect(fitsNow(ask, ["When?"], "Where?")).toBe(true);
    expect(fitsNow(ask, [], "I like jam.")).toBe(false);
    expect(fitsNow(act, [], "Wave")).toBe(false);
    expect(fitsNow(act, ["Sit"], "Wave")).toBe(true);
    expect(talkIs({ said: [["When?", "Where?"], ["Sit", "Wave"]] }, {}, spec)).toBe(true);
    expect(talkIs({ said: [["When?", "Where?"], ["Wave", "Sit"]] }, {}, spec)).toBe(false);
    expect(talkIs({ said: [["When?", "Where?"], []] }, { turns: [0] }, spec)).toBe(true);
    expect(talkIs({ said: [["When?"], []] }, { turns: [0] }, spec)).toBe(false);
  });
  it("lets a choice be changed in a question", () => {
    expect(pickIn(ask, ["When?"], "When?")).toEqual([]);
    expect(pickIn(ask, ["When?", "Where?"], "I like jam.")).toEqual(["When?", "Where?"]);
    expect(pickIn(act, ["Wave", "Sit"], "Wave")).toEqual([]);
    expect(pickIn({ ...ask, need: undefined }, ["When?"], "Where?")).toEqual(["Where?"]);
  });
  it("finds mistakes in a lesson", () => {
    const lesson = { ...spec, start: { said: [[], []] }, goals: [{}] };
    const answer = { said: [["Where?", "When?"], ["Sit", "Wave"]] };
    expect(talkProblems(lesson, answer)).toEqual([]);
    const bad = { ...lesson, board: undefined, goals: [{ turns: [3] }], turns: [{ ...ask, replies: ask.replies.map(({ back: _, ...r }) => ({ ...r, by: 2 })) }, { ...act, fits: ["Sit", "Jump"] }] };
    // nobody answers the jam; there is no third person (three times), no board, no jumping and no turn 3; an answer is missing
    expect(talkProblems(bad, { said: [[]] })).toHaveLength(8);
  });
});

describe("the spelling shop", () => {
  const spec: SpellProps = {
    orders: [{ word: "pear", clue: "I ate a __." }, { word: "night", clue: "Owls wake at __." }],
    keys: ["p", "ear", "air", "n", "igh", "ite", "t", "k"],
    sent: { pair: { says: "Two socks!", pictures: ["socks"] } },
  };
  it("sends back what was written, and says how much of it was right", () => {
    expect(send(spec, { wrote: [["p", "ear"], []] }, 0)).toMatchObject({ right: true, text: "pear" });
    expect(send(spec, { wrote: [["p", "air"], []] }, 0)).toMatchObject({ right: false, text: "Two socks!", pictures: ["socks"], good: 1 });
    expect(send(spec, { wrote: [[], ["n", "ite"]] }, 1)).toMatchObject({ right: false, good: 2, text: expect.stringContaining("first 2 letters are right") });
    expect(send(spec, { wrote: [[], ["n", "igh"]] }, 1).text).toContain("missing at the end");
    expect(send(spec, { wrote: [[], ["n", "igh", "t", "t"]] }, 1).text).toContain("something extra");
    expect(send(spec, { wrote: [[], ["k", "n"]] }, 1).text).toContain("How does the word start?");
  });
  it("writes at the end or in the place of a tile, and rubs out", () => {
    const w = write(write({ wrote: [[], []] }, 0, "p"), 0, "air");
    expect(write(w, 0, "ear", 1).wrote[0]).toEqual(["p", "ear"]);
    expect(rub(w, 0).wrote[0]).toEqual(["p"]);
    expect(rub(w, 0, 0).wrote[0]).toEqual(["air"]);
    expect(spellingIs({ wrote: [["p", "ear"], []] }, { orders: [0] }, spec)).toBe(true);
    expect(spellingIs({ wrote: [["p", "ear"], []] }, {}, spec)).toBe(false);
  });
  it("reads out the sentence with the word in it", () => {
    expect(sentenceFor(spec, 0)).toBe("I ate a pear.");
    expect(sentenceFor({ ...spec, line: "A __ at __." }, 0)).toBe("A pear at night.");
  });
  it("finds words that can't be written, and hints that give the spelling away", () => {
    expect(canWrite("night", spec.keys)).toBe(true);
    const start = { wrote: [[], []] };
    const answer = { wrote: [["p", "ear"], ["n", "igh", "t"]] };
    expect(spellProblems({ ...spec, start, goals: [{}] }, answer)).toEqual([]);
    const bad = { ...spec, orders: [{ word: "pears", clue: "No gap." }, { word: "night", tricky: "n[igh]t" }], start, goals: [{}] };
    expect(spellProblems(bad, answer).join(" ")).toMatch(/can't be written.*needs one gap.*needs a clue or a picture.*give the spelling away/);
  });
});

describe("two things side by side", () => {
  const ribbons: CompareProps = { look: { kind: "lengths", long: [6, 5] } };
  const goals = [{ fair: true, key: "fair" }, { pick: true }] as const;
  const wrong = (spec: CompareProps, start: CompareWork, answer: CompareWork) => compareProblems({ ...spec, start, goals: [...goals] }, answer);
  it("can only be compared when they start together", () => {
    expect(isFair(ribbons, { at: [0, 3] })).toBe(false);
    expect(isFair(ribbons, { at: [2, 2] })).toBe(true);
    expect(comparedIs({ at: [0, 3], pick: "a" }, goals[0], ribbons)).toBe(false); // a guess isn't enough
    expect(comparedIs({ at: [0, 0], pick: "a" }, goals[1], ribbons)).toBe(true);
    expect(truth({ ...ribbons, words: ["A is shorter", "B is shorter"], less: true })).toBe("b");
  });
  it("joins every one that can have a partner", () => {
    const rows: CompareProps = { look: { kind: "rows", count: [5, 4], pictures: ["egg", "bone"] } };
    expect(isFair(rows, { pairs: 3 })).toBe(false);
    expect(isFair(rows, { pairs: 4 })).toBe(true);
  });
  it("pours a full jug into the other: some is left, or there is room for more", () => {
    const look = { kind: "jugs" as const, size: [[2, 8], [8, 4]] as [[number, number], [number, number]] };
    expect(levels({ look }, "a")).toEqual([0, 0.5]);
    expect(levels({ look }, "b")).toEqual([1, 0.5]);
    expect(truth({ look })).toBe("b");
  });
  it("lines up places, and finds the first one that is different", () => {
    expect(columnsOf(["0.48", "10.6"])).toEqual([1, 0, -1, -2]);
    expect([digitAt("0.48", 0), digitAt("0.48", -2), digitAt("0.48", 1)]).toEqual(["0", "8", ""]);
    expect(firstDifference(["6098", "6120"])).toBe(2);
    expect(firstDifference(["0.5", "0.50"])).toBeUndefined(); // nothing on the end is worth nothing
    expect([fits(["2.5", "2.09"], 0, 1), fits(["2.5", "2.09"], 0, 2), fits(["2.5", "2.09"], 0, -1)]).toEqual([true, false, false]);
    const spec: CompareProps = { look: { kind: "places", numbers: ["2.5", "2.09"] } };
    expect(isFair(spec, { at: [1, 0], col: -1 })).toBe(false);
    expect(isFair(spec, { at: [0, 0], col: -1 })).toBe(true);
  });
  it("wants bars cut as the fraction says", () => {
    const spec: CompareProps = { look: { kind: "bars", make: ["1 3/4", "2/3"], cuts: [2, 3, 4] } };
    expect(isFair(spec, { bars: [{ cut: 4, on: 7 }, { cut: 3, on: 2 }] })).toBe(true);
    expect(isFair(spec, { bars: [{ cut: 4, on: 3 }, { cut: 3, on: 2 }] })).toBe(false);
  });
  it("finds what is wrong in a lesson", () => {
    expect(wrong(ribbons, { at: [0, 3] }, { at: [0, 0], pick: "a" })).toEqual([]);
    expect(wrong(ribbons, { at: [0, 3] }, { at: [0, 0], pick: "b" })).toEqual(["the answer says b, but it is a"]);
    expect(wrong({ ...ribbons, less: true }, { at: [0, 3] }, { at: [0, 0], pick: "b" })).toEqual(["signs always say which is greater, so `less` needs words"]);
    expect(wrong({ ...ribbons, names: ["Red", "Red"] }, { at: [0, 3] }, { at: [0, 0], pick: "a" })[0]).toContain('both are called "Red"');
    expect(wrong({ look: { kind: "bars", make: ["1/2", "1/5"], cuts: [2, 3] } }, {}, { pick: "a" })).toEqual(['"1/5" needs a bar cut into 5']);
  });
});

describe("shapes to sort", () => {
  it("knows a square on its corner, and a square that is only nearly joined up", () => {
    expect(factsOf(FLATS["square-tilted"])).toMatchObject({ sides: "4", corners: "all", equal: "yes" });
    expect(factsOf(FLATS.rhombus)).toMatchObject({ corners: "none", equal: "yes" });
    expect(factsOf(FLATS["triangle-right"])).toMatchObject({ sides: "3", corners: "some" });
    expect(factsOf(FLATS["open-square"]).joins).toBe("no");
    for (const name of ["pentagon", "hexagon", "octagon"]) expect(factsOf(FLATS[name]).equal, name).toBe("yes"); // near enough: they are drawn with whole numbers
    expect(answers("square-tilted", "square")).toBe(true);
    expect(answers("rectangle-tilted", "oblong")).toBe(true);
  });
  it("gives a real thing what its solid does", () => {
    expect(finds("party-hat", "print")).toBe("It prints a circle.");
    expect(answers("tin", "stacks")).toBe(true);
    expect(answers("dice", "prints-square")).toBe(true);
    expect(finds("dice", "roll")).toBe("It tumbles, and stops."); // its own words
  });
});

describe("folding and cutting", () => {
  const up = { turn: 0, at: 0 };
  it("knows every line of symmetry, and nothing else", () => {
    const found = (name: PaperName) => [0, 1, 2, 3].filter((turn) => matches(name, { turn, at: 0 }));
    expect(found("square")).toEqual([0, 1, 2, 3]);
    expect(found("rectangle")).toEqual([0, 2]);
    expect(found("slanted shape")).toEqual([]);
    expect(found("arrow")).toEqual([2]);
    for (const name of ["butterfly", "heart", "tree", "house", "leaf", "triangle"] as const) expect(found(name), name).toEqual([0]);
    for (const name of ["house with one window", "flag", "cup", "mitten"] as const) for (const turn of [0, 1, 2, 3]) for (const at of [-2, -1, 0, 1, 2]) expect(matches(name, { turn, at }), name).toBe(false);
  });
  it("cuts equal parts, or parts that are not", () => {
    expect(equal(parts("cake", [up]))).toBe(true);
    expect(equal(parts("cake", [{ turn: 0, at: 1 }]))).toBe(false);
    expect(parts("pizza", [up, { turn: 2, at: 0 }])).toHaveLength(4);
    expect(equal(parts("rectangle", [-2, 0, 2].map((at) => ({ turn: 0, at }))))).toBe(true);
    expect(equal(parts("slanted shape", [up]))).toBe(true); // equal, but it doesn't fold
  });
  it("wants different folds, and a fold that is still there", () => {
    const spec: FoldProps = { paper: "square", by: "fold" };
    expect(foldIs({ line: up, folds: [up, up] }, { found: 2 }, spec)).toBe(false);
    expect(foldIs({ line: up, folds: [up, { turn: 2, at: 0 }] }, { found: 2 }, spec)).toBe(true);
    expect(foldIs({ line: up, folds: [{ turn: 0, at: 1 }] }, { wonky: true }, spec)).toBe(false); // the line was moved, so it's flat again
  });
  it("finds what is wrong in a lesson", () => {
    const wrong = (spec: FoldProps, answer: FoldWork, goal: FoldGoal) => foldProblems({ ...spec, start: { line: up }, goals: [goal] }, answer);
    expect(wrong({ paper: "heart", by: "cut" }, { line: up, cuts: [up] }, { parts: 2 })).toEqual(["the heart can only be folded"]);
    expect(wrong({ paper: "cake", by: "cut" }, { line: up, cuts: [up], on: [0] }, { on: 1 })).toEqual(["a goal has coloured parts, so it needs `colour`"]);
    expect(wrong({ paper: "cake", by: "cut" }, { line: up }, { found: 1 })).toEqual(["a goal can't be reached by cutting"]);
  });
});

describe("hide and seek", () => {
  const who = { icon: "cat", name: "Mittens" } as const;
  it("goes on to the next clue only when the spot is right", () => {
    const spec: HideProps = { place: "box", who, by: "put", clues: ["behind the box", "outside the box"] };
    expect(hideNow(spec, { did: ["front"] })).toMatchObject({ turn: 0, ok: false, note: "Oh! That's in front of the box." });
    expect(hideNow(spec, { did: ["front", "behind"] })).toMatchObject({ turn: 1, ok: true });
    expect(hideIs({ did: ["behind", "left"] }, { done: true }, spec)).toBe(true); // next to it is outside it too
  });
  it("looks where the child says", () => {
    const spec: HideProps = { place: "shelves", who, by: "tell", clues: ["bottom"], words: ["at the top", "at the bottom"] };
    expect(hideNow(spec, { did: ["at the top"] }).note).toBe("At the top? Nobody's there!");
    expect(hideIs({ did: ["at the top", "at the bottom"] }, { done: true }, spec)).toBe(true);
  });
  it("finds what is wrong in a lesson", () => {
    const start = { did: [] };
    expect(hideProblems({ place: "table", who, by: "put", clues: ["inside the box"], start, goals: [{ done: true }] }, start)).toEqual(['there is no "inside the box" with the table']);
    expect(hideProblems({ place: "row", who, by: "tell", clues: ["left"], words: ["in the middle", "on the right"], start, goals: [{ done: true }] }, start)).toEqual(['nothing in `words` is true of "left"']);
  });
});

describe("patterns", () => {
  const row = ["star", "circle", "circle", "star", "circle", null] as PatternProps["row"];
  const carpet: PatternProps = { by: "lay", on: "carpet", row, tray: ["star", "circle", "moon"] };
  it("finds the part that repeats, once it is there twice", () => {
    expect(unitOf(["red", "blue", "red", "blue", "red"])).toBe(2);
    expect(unitOf(["red", "blue", "blue", "red", "blue"])).toBeUndefined(); // seen only once and a bit
    expect(unitOf(row)).toBeUndefined();
  });
  it("wants the row to go on, not just to be full", () => {
    expect(patternIs({ laid: ["circle"] }, { repeats: true }, carpet)).toBe(true);
    expect(patternIs({ laid: ["star"] }, { repeats: true }, carpet)).toBe(false);
    expect(patternNow(carpet, { laid: ["star"] })).toMatchObject({ ok: false });
    const own: PatternProps = { ...carpet, row: [null, null, null, null] };
    expect(patternIs({ laid: ["star", "star", "star", "star"] }, { repeats: true }, own)).toBe(false); // one tile is not a pattern
    expect(patternIs({ laid: ["star", "moon", "star", "moon"] }, { repeats: 2 }, own)).toBe(true);
  });
  it("wants the smallest stamp that fits, and says where another goes wrong", () => {
    const wall: PatternProps = { by: "stamp", on: "wall", row: ["red", "blue", "red", "blue", "red", "blue", "red", "blue"] };
    expect(patternIs({ laid: [], did: [3, 2] }, { fits: true }, wall)).toBe(true);
    expect(patternIs({ laid: [], did: [4] }, { fits: true }, wall)).toBe(false);
    expect(patternNow(wall, { laid: [], did: [4] }).note).toContain("smaller stamp");
    expect(patternNow(wall, { laid: [], did: [3] }).note).toBe("It doesn't fit! The stamp says red, but there's a blue.");
  });
  it("rejects gaps that can be filled in two ways, and a row that never repeats", () => {
    const start = { laid: [] };
    expect(patternProblems({ ...carpet, start, goals: [{ repeats: true }] }, { laid: ["circle"] })).toEqual([]);
    expect(patternProblems({ ...carpet, row: ["star", null, null, null], start, goals: [{ repeats: true }] }, { laid: ["moon", "star", "moon"] })).toContain("the gaps can be filled in more than one way");
    expect(patternProblems({ by: "stamp", on: "wall", row: ["red", "blue", "blue", "green"], start, goals: [{ fits: true }] }, { laid: [], did: [2] })).toContain("the row doesn't repeat, so no stamp fits");
  });
});

describe("true size", () => {
  const bug: SizeProps = { things: [{ thing: "ladybird", of: "long", sizes: ["7 mm", "7 cm", "7 m"] }] };
  const spec = (things: SizeProps["things"], set = [0]) => sizeProblems({ things, start: { set: [-1] }, goals: [{ right: true }] }, { set });
  it("reads sizes and says them", () => {
    expect(readSize("1,500 m")?.value).toBe(1_500_000);
    expect(readSize("−18 °C")?.value).toBe(-18);
    expect(readSize("7 bananas")).toBeUndefined();
    expect(["1 mm", "7 mm", "−5 °C", "6 feet"].map(saySize)).toEqual(["1 millimetre", "7 millimetres", "minus 5 degrees Celsius", "6 feet"]);
  });
  it("shows what a size is like, without the thing itself", () => {
    expect(bug.things[0].sizes.map((t) => beside("ladybird", t).say)).toEqual(["as long as 7 grains of sand", "as long as 7 finger ends", "as long as 2 cars"]);
    expect(beside("car", "4 m").say).toBe("as long as 4 big steps");
    expect(beside("door", "2 mm").say).toBe("as tall as 2 grains of sand");
    expect(beside("bath", "100 ml").say).toBe("as much as 2 egg cups");
    expect(beside("bathwater", "80 °C").say).toBe("hot enough to burn you");
    expect(sizeNote({ thing: "cat", of: "heavy", sizes: [] }, "9 miles")).toBe("Miles measure how long something is!");
  });
  it("only calls a size right if it can be true", () => {
    expect([0, 1, 2, -1].map((n) => sizeIs({ set: [n] }, { right: true }, bug))).toEqual([true, false, false, false]);
    expect(sizeIs({ set: [2] }, { try: { item: 0, size: "7 m" } }, bug)).toBe(true);
  });
  it("finds things that can't be answered", () => {
    expect(spec(bug.things)).toEqual([]);
    expect(spec([{ thing: "ladybird", of: "long", sizes: ["7 mm", "8 mm"] }]).join()).toContain("exactly one size must be true");
    expect(spec([{ thing: "ladybird", of: "hot", sizes: ["7 °C", "8 °C"] }]).join()).toContain("add it to REAL");
    expect(spec([{ thing: "ladybird", of: "long", sizes: ["7 mm", "8 steps"] }]).join()).toContain("isn't a size");
  });
});
describe("counting two purses", () => {
  const look = { kind: "coins" as const, piles: [[10, 10], [5, 2, 2, 1, 1]] as [number[], number[]] };
  it("is fair when every coin is counted", () => {
    expect(isFair({ look }, { counted: [[0, 1], [0, 1, 2, 3]] })).toBe(false);
    expect(isFair({ look }, { counted: [[1, 0], [0, 1, 2, 3, 4]] })).toBe(true);
    expect(isFair({ look: { ...look, piles: [[10, 10], 15] } }, { counted: [[0, 1], []] })).toBe(true);
    expect(truth({ look })).toBe("a");
  });
  it("says what is wrong", () => {
    const bad = compareProblems({ look: { ...look, piles: [[3], 15] }, start: {}, goals: [{ fair: true }] }, { counted: [[0, 0], []], pick: "b" }).join();
    expect(bad).toContain("no such coin");
    expect(bad).toContain("counted twice");
    expect(bad).toContain("money needs words");
  });
});
describe("sums as hops", () => {
  it("does × and ÷ before + and −", () => {
    expect(["4 + 6 × 3", "3 × 4", "12 ÷ 3", "20 − 12 ÷ 3", "5,000 − 2,013", "0.5 + 0.25"].map((t) => worthOf(t))).toEqual([22, 12, 4, 16, 2987, 0.75]);
    expect(hopsOf("3 × 4")).toEqual([{ from: 0, to: 12, label: "3 × 4", arcs: 3 }]);
    expect(hopsOf("20 − 2 × 5")?.map((h) => [h.label, h.arcs, h.to])).toEqual([["20", 1, 20], ["− 2 × 5", 2, 10]]);
    expect(hopsOf("14 ? 6")).toBeUndefined();
    expect(worthOf("14 ? 6", "−")).toBe(8);
    expect(["14 −", "a + 2", "3+4"].map((t) => hopsOf(t))).toEqual([undefined, undefined, undefined]);
  });
  const same = { kind: "hops" as const, sums: ["14 ? 6", "8"] as [string, string], signs: ["+" as const, "−" as const] };
  it("is fair when every hop is made, and level when both land on one place", () => {
    expect(isFair({ look: same }, { hops: [2, 1], sign: "+" })).toBe(true);
    expect(isFair({ look: same }, { hops: [1, 1], sign: "+" })).toBe(false);
    expect(comparedIs({ hops: [2, 1], sign: "+" }, { level: true }, { look: same })).toBe(false);
    expect(comparedIs({ hops: [2, 1], sign: "−" }, { fair: true, level: true }, { look: same })).toBe(true);
    expect(truth({ look: { kind: "hops", sums: ["500 − 199", "500 − 210"] } })).toBe("a");
  });
  it("says what is wrong", () => {
    const bad = (sums: [string, string], more = {}) => compareProblems({ look: { kind: "hops", sums, ...more }, start: {}, goals: [{ fair: true }, { pick: true }] }, { pick: "a" }).join();
    expect(bad(["3+4", "2"])).toContain("a space on each side");
    expect(bad(["3 − 4", "2"])).toContain("below zero");
    expect(bad(["2 ? 2", "4"], { signs: ["+", "×"] })).toContain("exactly one sign");
  });
});
describe("the number machine", () => {
  const ducks: NumberProps = { shows: "things", thing: { icon: "duck", one: "duck", many: "ducks" }, keys: [0, 1, 2, 3], rounds: [{ say: "Make two ducks.", make: 2 }, { say: "Make no ducks.", make: 0 }] };
  it("goes on when the right number comes out", () => {
    expect([[1], [1, 2], [1, 2, 3], [2, 0]].map((did) => turnOf(ducks, did))).toEqual([0, 1, 1, 2]);
    expect(madeNote(ducks, [1]).note).toBe("That's 1 duck.");
    expect(madeNote(ducks, [2]).aloud).toBe("Yes! two ducks.");
  });
  it("knows what each digit is worth", () => {
    expect(columns(408).map((c) => c.worth)).toEqual([400, 0, 8]);
    const tens: NumberProps = { shows: "blocks", rounds: [{ say: "Put a 6 in the tens place.", digit: 6, place: "tens" }] };
    expect([[61], [610], [6]].map((did) => turnOf(tens, did))).toEqual([1, 0, 0]);
    expect(madeNote(tens, [610]).note).toBe("The 6 is in the hundreds place.");
    expect(madeNote(tens, [12]).note).toBe("There's no 6 in 12.");
  });
  it("finds a round that can't be done", () => {
    const start = { did: [] };
    expect(numberProblems({ ...ducks, start }, { did: [2, 0] })).toEqual([]);
    expect(numberProblems({ ...ducks, rounds: [{ say: "Make five.", make: 5 }], start }, { did: [] }).join()).toContain("no key for 5");
  });
});
describe("packing in rows", () => {
  it("says what is left over", () => {
    expect([[13, 6], [12, 6], [9, 3], [5, 6], [7, 7]].map(([n, by]) => packNote({ n, by }))).toEqual(["2 rows of 6, and 1 left over.", "2 rows of 6. None left over!", "3 rows of 3. A square!", "5 can't fill one row of 6!", "1 row of 7. None left over!"]);
  });
  it("counts 2 rows of 6 and 6 rows of 2 as one find", () => {
    const did = [6, 5, 2, 1].map((by) => ({ n: 12, by }));
    expect(pairsFound(12, did)).toEqual([[1, 12], [2, 6]]);
    expect(allFound(12, did)).toBe(false);
    expect(allFound(12, [...did, { n: 12, by: 4 }])).toBe(true);
  });
  it("knows primes, squares and what fits", () => {
    expect([1, 2, 9, 51, 59].map((n) => verdict({ numbers: [n], about: "prime" }, n))).toEqual([2, 0, 1, 1, 0]);
    expect([9, 12].map((n) => verdict({ numbers: [n], about: "square" }, n))).toEqual([0, 1]);
    expect(packIs({ did: [], said: [0, 1] }, { said: true }, { numbers: [8, 9], by: 2 })).toBe(true);
  });
  it("finds what can't be done", () => {
    const spec = { numbers: [12], rows: [5, 7], start: { did: [] } };
    expect(packProblems({ ...spec, goals: [{ found: true }] }, { did: [] }).join()).toContain("can't be chosen");
    expect(packProblems({ numbers: [12], about: "fits", start: { did: [] }, goals: [{ said: true }] }, { did: [] }).join()).toContain("needs `by`");
  });
});
describe("the time machine", () => {
  const week: TimeProps = { trip: "week", foggy: true, stops: [{ say: "Go to tomorrow.", at: 0 }] };
  const day: TimeProps = { trip: "day", step: 15, clocks: ["face"], stops: [{ say: "Go to quarter past 5.", at: 1035 }, { say: "Go to quarter to 5.", at: 1005 }] };
  it("goes round from the end to the start, both ways", () => {
    expect(go("week", 6, 1)).toBe(0);
    expect(go("year", 0, -1)).toBe(11);
    expect(go("day", 30, -60)).toBe(1410);
  });
  it("knows the seasons of the months, and what each clock shows", () => {
    expect([11, 0, 1, 2, 5, 8, 10].map(seasonOf)).toEqual([3, 3, 3, 0, 1, 2, 2]);
    expect([0, 45, 720, 1185].map((at) => digits(at, "ampm"))).toEqual(["12:00 a.m.", "12:45 a.m.", "12:00 p.m.", "7:45 p.m."]);
    expect([0, 1185].map((at) => digits(at, "24"))).toEqual(["00:00", "19:45"]);
    expect([705, 765, 1050].map((at) => clockWords(at))).toEqual(["quarter to 12", "quarter to 1", "half past 5"]);
  });
  it("says where a wrong stop is, and which of two times is earlier", () => {
    expect(timeNow(week, { at: 5, did: [5] })).toMatchObject({ ok: false, note: "Oh! It's Saturday. It's the weekend! Pip goes to the park." });
    expect(timeIs({ at: 0, did: [5, 0] }, { done: true }, week)).toBe(true);
    expect(timeNow(day, { at: 1005, did: [1035, 1005] }).note).toBe("Yes! It's quarter to 5. That's earlier than quarter past 5.");
  });
  it("rejects a stop that the steps never reach", () => {
    const goals = [{ done: true as const }];
    expect(timeProblems({ ...day, start: { at: 960, did: [] }, goals }, { at: 1005, did: [1035, 1005] })).toEqual([]);
    expect(timeProblems({ ...day, start: { at: 970, did: [] }, goals }, { at: 1005, did: [1035, 1005] })).toContain("5:15 can't be reached from 4:10");
    expect(timeProblems({ ...week, step: 5, start: { at: 6, did: [] }, goals }, { at: 0, did: [0] })).toContain("a day needs `clocks` and `step`, and nothing else has them");
  });
});

describe("try the device", () => {
  const spec: DeviceProps = { things: ["socks", "cake"], devices: ["printer", "washer", "camera"], rounds: [{ say: "Wash the socks.", give: "socks" }, { say: "Take a photo.", use: "camera" }] };
  it("does its job, or says why not", () => {
    expect(tryNote({ give: "socks", use: "washer" })).toContain("clean");
    expect(tryNote({ give: "socks", use: "printer" })).toContain("can't wash");
    expect(tryNote({ give: "power", use: "spoon" })).toBe("Nothing happens. A spoon doesn't need power.");
    expect(tryNote({ give: "late", use: "calculator" })).toBe("Nothing happens. That's not a job for the calculator.");
  });
  it("counts rounds in turn, and never the same go twice", () => {
    expect(doneBy(spec, [{ give: "cake", use: "camera" }, { give: "socks", use: "printer" }])).toHaveLength(0);
    expect(doneBy(spec, [{ give: "socks", use: "washer" }, { give: "cake", use: "camera" }])).toHaveLength(2);
    const power: DeviceProps = { things: ["power"], devices: ["lamp", "robot", "spoon"], rounds: [{ say: "Wake one.", give: "power" }, { say: "Wake another.", give: "power" }] };
    const lamp = { give: "power", use: "lamp" } as const;
    expect(doneBy(power, [lamp, lamp])).toHaveLength(1);
    expect(doneBy(power, [lamp, { give: "power", use: "robot" }])).toHaveLength(2);
  });
  it("everything that can go in has a device for it, and no reply is said for a job that works", () => {
    for (const give of STUFF_NAMES) expect(DEVICE_NAMES.some((use) => jobOf({ give, use })), give).toBe(true);
    for (const use of DEVICE_NAMES) for (const give of Object.keys((DEVICES[use] as { oops?: object }).oops ?? {})) expect(jobOf({ give: give as "cake", use }), `${give} ${use}`).toBeUndefined();
  });
  it("finds problems", () => {
    const start = { did: [] };
    expect(deviceProblems({ ...spec, start }, { did: [{ give: "socks", use: "washer" }] })).toEqual([]);
    expect(deviceProblems({ ...spec, devices: ["printer", "camera"], start }, start)).toEqual([`"Wash the socks." can't be done with these`]);
    expect(deviceProblems({ things: ["sum"], devices: ["calculator"], rounds: [{ say: "Go.", give: "sum" }], start }, { did: [{ give: "sum", use: "washer" }] })).toHaveLength(2);
  });
});

describe("guess my number", () => {
  const spec = { to: 100, secrets: [37, 80, 1] };
  it("says too big or too small, and what is left", () => {
    expect(guessNote(spec, { game: 0, guesses: [50] })).toBe("50 is too big. Now it's 1 to 49.");
    expect(left(spec, { game: 0, guesses: [50, 25, 70] })).toEqual([26, 49]);
    expect(guessNote(spec, { game: 0, guesses: [36, 38] })).toContain("It can only be 37!");
    expect(isFound(spec, { game: 1, guesses: [80] })).toBe(true); // the next game has the next number
  });
  it("halving always finds it in 7", () => {
    for (let n = 1; n <= 100; n++) {
      const work = { game: 0, guesses: [] as number[] };
      const mine = { to: 100, secrets: [n] };
      while (!isFound(mine, work)) {
        const [a, b] = left(mine, work);
        work.guesses.push(Math.floor((a + b) / 2));
      }
      expect(work.guesses.length).toBeLessThanOrEqual(mostGuesses(100));
      expect(guessIs(work, { within: 7 }, mine)).toBe(true);
    }
  });
  it("finds problems", () => {
    const start = { game: 0, guesses: [] };
    expect(guessProblems({ ...spec, start, goals: [{ within: 7 }] }, start)).toEqual([]);
    expect(guessProblems({ to: 100, secrets: [5], start, goals: [{ within: 5 }] }, start)).toHaveLength(2);
  });
});
