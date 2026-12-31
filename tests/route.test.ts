import { HOME, linkOf, parentOf, type Route, routeOf } from "../src/ui/route";

const SCREENS: [string, Route][] = [
  ["", HOME],
  ["#/choose/EN", { at: "choose", place: "EN" }],
  ["#/choose/EN.WR", { at: "choose", place: "EN.WR" }],
  ["#/lesson", { at: "session" }],
  ["#/learn/EN", { at: "session", activity: { kind: "subject", subject: "EN" } }],
  ["#/lesson/MA.Y2.NPV.2.k4", { at: "session", activity: { kind: "lesson", unit: "MA.Y2.NPV.2.k4" } }],
  ["#/practice/MA.Y2.NPV.2.k4", { at: "session", activity: { kind: "practice", unit: "MA.Y2.NPV.2.k4" } }],
  ["#/topic-check/MA.NPV", { at: "session", activity: { kind: "topic_check", topic: "MA.NPV" } }],
  ["#/finale/MA.Y2.tens-and-ones", { at: "session", activity: { kind: "finale", journey: "MA.Y2.tens-and-ones" } }],
  ["#/choose/ST.Y2.penguin-in-the-post", { at: "choose", place: "ST.Y2.penguin-in-the-post" }],
  ["#/story/ST.Y2.penguin-in-the-post", { at: "session", activity: { kind: "story", storyline: "ST.Y2.penguin-in-the-post" } }],
  ["#/finale/ST.Y2.penguin-in-the-post", { at: "session", activity: { kind: "finale", journey: "ST.Y2.penguin-in-the-post" } }],
  ["#/times-tables", { at: "tables" }],
  ["#/times-tables/7", { at: "tables", round: { kind: "table", table: 7 } }],
  ["#/times-tables/mix", { at: "tables", round: { kind: "mix" } }],
  ["#/piano", { at: "piano", place: { kind: "home" } }],
  ["#/piano/instrument", { at: "piano", place: { kind: "choose" } }],
  ["#/piano/lesson/middle-c", { at: "piano", place: { kind: "lesson", lesson: "middle-c" } }],
  ["#/piano/song/ode-to-joy", { at: "piano", place: { kind: "song", song: "ode-to-joy" } }],
  ["#/dress-up", { at: "dress" }],
  ["#/can-do/MA", { at: "can-do", subject: "MA" }],
  ["#/grown-ups", { at: "parent", tab: "progress" }],
  ["#/grown-ups/settings", { at: "parent", tab: "settings" }],
];

test.each(SCREENS)("%s is a link to a screen and back", (link, route) => {
  expect(linkOf(route)).toBe(link);
  expect(routeOf(link)).toEqual(route);
});

test.each([
  ["#/nowhere", ""],
  ["#/%", ""],
  ["#top", ""],
  ["#/choose", ""], // the subjects, before they were on the home screen
  ["#/practice", ""],
  ["#/can-do", ""],
  ["#/times-tables/77", "#/times-tables"],
  ["#/piano/lesson", "#/piano"],
  ["#/grown-ups/secrets", "#/grown-ups"],
])("%s, which makes no sense, leads somewhere that does", (link, to) => {
  expect(linkOf(routeOf(link))).toBe(to);
});

test("closing screens opened by a link always ends up at home", () => {
  for (const [link, start] of SCREENS) {
    let route = start;
    for (let i = 0; i < 5 && route.at !== "home"; i++) route = parentOf(route);
    expect(route, link).toEqual(HOME);
  }
  expect(parentOf(routeOf("#/lesson/EN.Y1.WR.1.k1"))).toEqual({ at: "choose", place: "EN" });
  for (const link of ["#/story/ST.Y1.treasure-map", "#/finale/ST.Y1.treasure-map"]) expect(parentOf(routeOf(link))).toEqual(routeOf("#/choose/ST.Y1.treasure-map"));
  expect(parentOf(routeOf("#/choose/ST.Y1.treasure-map"))).toEqual(HOME);
});
