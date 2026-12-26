import { describe, expect, it } from "vitest";
import { close, type DeskWork, isDeskWork, isSaved, meets, MINE, MOST_STAMPS, moveTo, openFile, rename, save, stamp, unmetGoal } from "../src/core/files/files";

const desk: DeskWork = { files: [{ id: "bee", name: "work", picture: ["honeybee"] }, { id: "rocket", name: "work 2", picture: ["rocket"] }] };

describe("files and folders", () => {
  it("remembers which files were opened, and which is open now", () => {
    const w = openFile(close(openFile(desk, "bee")), "rocket");
    expect(meets(w, { open: "rocket" })).toBe(true);
    expect(meets(w, { open: "bee" })).toBe(false);
    expect(meets(w, { opened: ["bee", "rocket"] })).toBe(true);
    expect(meets(close(w), { closed: true })).toBe(true);
  });

  it("renames a file and files it away, and leaves the others alone", () => {
    const w = moveTo(rename(desk, "rocket", "rocket picture"), "rocket", "Photos");
    expect(w.files).toEqual([desk.files[0], { id: "rocket", name: "rocket picture", picture: ["rocket"], folder: "Photos" }]);
    expect(unmetGoal(w, [{ named: { rocket: "rocket picture" } }, { filed: { rocket: "Photos" } }])).toBeUndefined();
    expect(unmetGoal(w, [{ filed: { bee: "Photos" }, key: "bee" }])?.key).toBe("bee");
  });
});

describe("a page to make a picture on", () => {
  const drawn = stamp(stamp({ files: [], page: [] }, "cat"), "sun");

  it("is lost when it is closed without saving", () => {
    const w = close(drawn);
    expect(w).toEqual({ files: [], lost: true });
    expect(meets(w, { saved: false, lost: true, closed: true })).toBe(true);
  });

  it("is kept when it is saved, and still there when it is opened again", () => {
    const w = close(save(drawn, "my picture"));
    expect(w.lost).toBeUndefined();
    expect(meets(w, { saved: true, closed: true, named: { [MINE]: "my picture" } })).toBe(true);
    expect(openFile(w, MINE).page).toEqual(["cat", "sun"]);
  });

  it("loses only what was added since the last save", () => {
    const again = stamp(openFile(close(save(drawn, "my picture")), MINE), "tulip");
    expect(isSaved(again)).toBe(false);
    expect(close(again)).toMatchObject({ files: [{ picture: ["cat", "sun"] }], lost: true });
    expect(save(again, "my picture").files).toHaveLength(1);
  });

  it("closes an empty page without a fuss, and has room for only so many pictures", () => {
    expect(close({ files: [], page: [] })).toEqual({ files: [] });
    let w = drawn;
    for (let i = 0; i < 10; i++) w = stamp(w, "cat");
    expect(w.page).toHaveLength(MOST_STAMPS);
  });
});

it("knows a desk from other answers", () => {
  expect(isDeskWork(desk)).toBe(true);
  for (const x of [undefined, null, "a", 3, {}, { files: [1] }, { cells: [["1"]] }]) expect(isDeskWork(x)).toBe(false);
});
