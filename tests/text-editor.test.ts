// The text editor's pages (src/core/doc) and the steps of a lesson done together.
import { defaultCheck, takesStart, widgetProblems } from "../src/core/content/schemas";
import type { Answer, WidgetSpec, YourTurn } from "../src/core/content/types";
import { addLine, type Doc, erase, type Look, makePlain, meets, moveLine, places, readDoc, resize, retype, styleWords, toggleMark, unmetGoal } from "../src/core/doc/doc";
import { answersEqual } from "../src/core/grader/grade";
import { reactionKey } from "../src/ui/Together";

const POSTER = readDoc(["Cake sale", "Today at 3", { picture: "birthday-cake" }]);
const at = (line: number, ...words: number[]) => words.map((word) => ({ line, word }));
const text = (d: Doc) => d.map((l) => ("words" in l ? l.words.map((w) => w.t).join(" ") : `[${l.picture}]`));
const word = (d: Doc, line: number, i: number) => (d[line] as { words: Look[] }).words[i];

describe("editing a page", () => {
  it("reads plain lines, styled lines and lines of parts", () => {
    expect(readDoc([{ t: "Big day", size: "big" }, { words: ["Come", { t: "on Friday", bold: true }] }])).toEqual([
      { words: [{ t: "Big", size: "big" }, { t: "day", size: "big" }] },
      { words: [{ t: "Come" }, { t: "on", bold: true }, { t: "Friday", bold: true }] },
    ]);
    expect(readDoc(POSTER)).toEqual(POSTER);
    expect(places(POSTER)).toHaveLength(6);
  });
  it("turns a mark on for all the picked words, and off only when they all have it", () => {
    const one = toggleMark(POSTER, at(0, 0), "bold");
    const both = toggleMark(one, at(0, 0, 1), "bold");
    expect([word(both, 0, 0).bold, word(both, 0, 1).bold]).toEqual([true, true]);
    expect(word(toggleMark(both, at(0, 0, 1), "bold"), 0, 0).bold).toBe(false);
    expect(word(both, 1, 0).bold).toBeUndefined();
  });
  it("stops at the smallest and biggest size", () => {
    let d = POSTER;
    for (let i = 0; i < 5; i++) d = resize(d, at(0, 0), 1);
    expect(word(d, 0, 0).size).toBe("huge");
    for (let i = 0; i < 9; i++) d = resize(d, at(0, 0), -1);
    expect(word(d, 0, 0).size).toBe("small");
    expect(makePlain(d, at(0, 0))).toEqual(POSTER);
  });
  it("deletes words, whole lines and pictures", () => {
    expect(text(erase(POSTER, at(1, 0)))).toEqual(["Cake sale", "at 3", "[birthday-cake]"]);
    expect(text(erase(POSTER, [...at(0, 0, 1), ...at(2, 0)]))).toEqual(["Today at 3"]);
  });
  it("moves lines and adds them", () => {
    expect(text(moveLine(POSTER, 1, -1))).toEqual(["Today at 3", "Cake sale", "[birthday-cake]"]);
    expect(moveLine(POSTER, 0, -1)).toBe(POSTER);
    expect(text(addLine(POSTER, 0, { picture: "star" }))[1]).toBe("[star]");
  });
  it("keeps the look of words that stay when a line is typed again", () => {
    const d = retype(toggleMark(POSTER, at(1, 0), "bold"), 1, "Today in the hall at 3");
    expect(text(d)[1]).toBe("Today in the hall at 3");
    expect((d[1] as { words: Look[] }).words.map((w) => !!w.bold)).toEqual([true, false, false, false, false, false]);
    expect(text(retype(POSTER, 0, "  "))).toEqual(["Today at 3", "[birthday-cake]"]);
  });
});

describe("marking a page", () => {
  const bold = styleWords(POSTER, "cake sale", { bold: true });
  it("asks that the words have the look, wherever they are and however they are typed", () => {
    expect(meets(bold, { words: "Cake sale", look: { bold: true } })).toBe(true);
    expect(meets(styleWords(POSTER, "Cake", { bold: true }), { words: "Cake sale", look: { bold: true } })).toBe(false);
    expect(meets(bold, { words: "cake sale!", look: { italic: true } })).toBe(false);
    expect(meets(bold, { look: { bold: true } })).toBe(true);
  });
  it("`only` fails a page where everything changed", () => {
    const all = styleWords(bold, "Today at 3", { bold: true });
    expect(meets(bold, { words: "Cake sale", look: { bold: true }, only: true })).toBe(true);
    expect(meets(all, { words: "Cake sale", look: { bold: true }, only: true })).toBe(false);
  });
  it("counts bigger than big as big", () => {
    expect(meets(styleWords(POSTER, "Cake sale", { size: "huge" }), { words: "Cake sale", look: { size: "big" } })).toBe(true);
    expect(meets(POSTER, { words: "Cake sale", look: { size: "big" } })).toBe(false);
  });
  it("looks for titles, pictures, new words and colours", () => {
    expect(meets(moveLine(POSTER, 1, -1), { top: "Cake sale" })).toBe(false);
    expect(meets(POSTER, { picture: "birthday-cake" })).toBe(true);
    expect(meets(POSTER, { picture: "dog" })).toBe(false);
    expect(meets(POSTER, { wrote: 1 }, POSTER)).toBe(false);
    expect(meets(retype(POSTER, 0, "Book fair"), { wrote: 2 }, POSTER)).toBe(true);
    const rainbow = styleWords(styleWords(POSTER, "Cake", { colour: "red" }), "sale", { colour: "yellow" });
    expect(meets(rainbow, { colours: 2 })).toBe(false);
    expect(meets(rainbow, { readable: true })).toBe(false);
    expect(meets(POSTER, { readable: true, colours: 1 })).toBe(true);
  });
  it("names the first goal that isn't met", () => {
    expect(unmetGoal(POSTER, [{ words: "Cake sale" }, { look: { bold: true }, key: "no_bold" }])?.key).toBe("no_bold");
  });
});

describe("the text-editor widget", () => {
  const spec: WidgetSpec = { type: "text-editor", start: ["Cake sale"], goals: [{ words: "Cake sale", key: "lost" }, { words: "sale", look: { bold: true } }], tools: ["bold", "delete"] };
  const right: Answer = [{ words: ["Cake", { t: "sale", bold: true }] }];
  it("grades by the goals, and refuses anything that isn't a page", () => {
    const check = defaultCheck(spec);
    expect(answersEqual(right, [{ t: "Cake sale", bold: true }], check)).toBe(true);
    expect(answersEqual(right, ["Cake sale"], check)).toBe(false);
    for (const odd of ["x", 3, [], [["a", "b"]]] as Answer[]) expect(answersEqual(right, odd, check)).toBe(false);
  });
  it("content check catches an answer, a start or a tool that can't be right", () => {
    expect(widgetProblems(spec, "w", right)).toEqual([]);
    expect(widgetProblems(spec, "w", ["Cake sale"]).join()).toMatch(/doesn't meet the goal/);
    expect(widgetProblems({ ...spec, start: [{ t: "Cake sale", bold: true }] }, "w", right).join()).toMatch(/already meets/);
    expect(widgetProblems({ ...spec, tools: ["delete"] }, "w", right).join()).toMatch(/needs the tool "bold"/);
    expect(widgetProblems({ ...spec, tools: ["bold", "picture"] }, "w", right).join()).toMatch(/picture tool/);
  });
  it("a missed goal picks its own reaction", () => {
    const yt: YourTurn = { widget: spec, answer: right, together: true, react: { correct: "Yes", other: "Pick sale", lost: "The words are gone" } };
    expect(reactionKey(yt, right)).toEqual({ key: "correct", correct: true });
    expect(reactionKey(yt, ["Cake"]).key).toBe("lost");
    expect(reactionKey(yt, ["Cake sale"]).key).toBe("other");
  });
  it("only widgets with a start can carry work from step to step", () => {
    expect(["text-editor", "code-build", "base-10-build", "table-fill", "label-diagram"].map(takesStart)).toEqual([true, true, true, true, true]);
    expect(takesStart("single-choice")).toBe(false);
  });
});
