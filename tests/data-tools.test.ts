// The spreadsheet (src/core/sheet) and the database (src/core/database): what they work out and show, and how they are marked.
import { defaultCheck, widgetProblems } from "../src/core/content/schemas";
import type { Answer, WidgetSpec } from "../src/core/content/types";
import { type DataWork, meets, shown, sortBy, type Table, valuesOf } from "../src/core/database/database";
import { answersEqual } from "../src/core/grader/grade";
import { type Cells, OOPS, uses, valueAt } from "../src/core/sheet/sheet";

const SHOP: Cells = [
  ["Item", "Price"],
  ["pen", "2"],
  ["book", "5"],
  ["total", "=B2+B3"],
];
const worksOut = (formula: string) => valueAt([...SHOP, ["x", formula]], "B5");

describe("a spreadsheet", () => {
  it("works out sums, in the right order", () => {
    expect(["=B2+B3", "=B2*B3-1", "=1+2*3", "=(1+2)*3", "=B3/B2", "=-B2+10", "=10-3-2", "=0.1+0.2"].map(worksOut)).toEqual([7, 9, 7, 9, 2.5, 8, 5, 0.3]);
  });
  it("adds a block with SUM, and passes over words and empty cells", () => {
    expect(worksOut("=SUM(B2:B4)")).toBe(14);
    expect(worksOut("=SUM(A1:B3)")).toBe(7);
    expect(worksOut("=SUM(B2)")).toBe(2);
    expect(uses("=SUM(B2:B4)+A1")).toEqual(["B2", "B3", "B4", "A1"]);
  });
  it("says when a formula makes no sense, and never goes round for ever", () => {
    for (const f of ["=", "=B2+", "=A2+1", "=Z9", "=B2 B3", "=B5", "=1/0", "=SUM(B2", "=hello"]) expect(worksOut(f), f).toBe(OOPS);
    expect(valueAt([["=B1", "=A1"]], "A1")).toBe(OOPS);
  });
  it("leaves words and numbers alone", () => {
    expect([worksOut("cat"), worksOut("-3"), worksOut("1.5"), worksOut("")]).toEqual(["cat", -3, 1.5, undefined]);
  });

  const empty = SHOP.map((r, i) => (i === 3 ? ["total", ""] : r));
  const spec: WidgetSpec = {
    type: "spreadsheet",
    start: { cells: empty },
    edit: ["B4"],
    goals: [{ cell: "B4", shows: 7 }, { cell: "B4", formula: true, key: "typed" }, { cell: "B4", when: { B2: "9", B3: "1" }, shows: 10 }],
  };
  const withTotal = (raw: string): Answer => ({ cells: empty.map((r, i) => (i === 3 ? ["total", raw] : r)) });
  it("any formula that works is right, and a typed answer isn't", () => {
    const right = withTotal("=B2+B3");
    for (const ok of ["=B2+B3", "=B3+B2", "=SUM(B2:B3)"]) expect(answersEqual(right, withTotal(ok), defaultCheck(spec)), ok).toBe(true);
    for (const no of ["7", "=7", "=B2+5", "=2+B3", "", "=B2"]) expect(answersEqual(right, withTotal(no), defaultCheck(spec)), no).toBe(false);
    for (const odd of ["x", 3, [], {}] as Answer[]) expect(answersEqual(right, odd, defaultCheck(spec))).toBe(false);
  });
  it("content check catches what can't happen", () => {
    expect(widgetProblems(spec, "w", withTotal("=B2+B3"))).toEqual([]);
    expect(widgetProblems(spec, "w", withTotal("7")).join()).toMatch(/doesn't meet the goal/);
    expect(widgetProblems({ ...spec, edit: ["B2"] }, "w", withTotal("=B2+B3")).join()).toMatch(/changes B4, which the child can't/);
    expect(widgetProblems({ ...spec, goals: [{ cell: "D9", shows: 7 }] }, "w", withTotal("=B2+B3")).join()).toMatch(/no cell D9/);
  });
});

const PETS: Table = {
  fields: ["Name", "Animal", "Age"],
  records: [
    ["Biscuit", "dog", 4],
    ["Pickle", "rabbit", 2],
    ["Shadow", "cat", 10],
    ["Midge", "dog", 1],
  ],
};
const names = (w: DataWork) => shown(PETS, w).map((r) => r[0]);

describe("a database", () => {
  it("sorts numbers as numbers, and back again the other way", () => {
    const once = sortBy({}, "Age");
    expect(names(once)).toEqual(["Midge", "Pickle", "Biscuit", "Shadow"]);
    expect(names(sortBy(once, "Age"))).toEqual(["Shadow", "Biscuit", "Pickle", "Midge"]);
    expect(names(sortBy(once, "Name"))).toEqual(["Biscuit", "Midge", "Pickle", "Shadow"]);
    expect(valuesOf(PETS, "Age")).toEqual([1, 2, 4, 10]);
  });
  it("filters hide records, and must all be true together", () => {
    const dogs = { field: "Animal", op: "=", value: "dog" } as const;
    expect(names({ filters: [dogs] })).toEqual(["Biscuit", "Midge"]);
    expect(names({ filters: [dogs, { field: "Age", op: "<", value: 4 }] })).toEqual(["Midge"]);
    expect(names({ filters: [{ field: "Age", op: ">", value: 4 }] })).toEqual(["Shadow"]);
    expect(names({ filters: [] })).toHaveLength(4);
  });
  it("each kind of goal", () => {
    const w: DataWork = { sort: { field: "Age" }, filters: [], added: [["Rex", "Dog ", 3]], record: "Pickle" };
    for (const g of [{ sorted: "Age" }, { filters: 0 }, { top: ["Midge", "Pickle", "Rex"] }, { record: "Pickle" }, { added: { Animal: "dog", Age: 3 } }]) expect(meets(PETS, w, g), JSON.stringify(g)).toBe(true);
    for (const g of [{ sorted: "Name" }, { filters: 1 }, { shows: ["Midge"] }, { top: ["Rex"] }, { record: "Midge" }, { field: "Age" }, { added: { Age: 4 } }]) expect(meets(PETS, w, g), JSON.stringify(g)).toBe(false);
  });

  const spec: WidgetSpec = { type: "database", ...PETS, can: ["filter"], goals: [{ shows: ["Biscuit", "Midge"] }] };
  const right: Answer = { filters: [{ field: "Animal", op: "=", value: "dog" }] };
  it("grades by what it shows, and refuses anything else", () => {
    expect(answersEqual(right, right, defaultCheck(spec))).toBe(true);
    for (const odd of ["x", 3, [], {}, { filters: [] }] as Answer[]) expect(answersEqual(right, odd, defaultCheck(spec))).toBe(false);
  });
  it("content check catches what can't happen", () => {
    expect(widgetProblems(spec, "w", right)).toEqual([]);
    expect(widgetProblems({ ...spec, can: ["sort"] }, "w", right).join()).toMatch(/needs "filter"/);
    expect(widgetProblems({ ...spec, can: ["sort", "filter", "point"] }, "w", right).join()).toMatch(/one of the two/);
    expect(widgetProblems(spec, "w", { filters: [{ field: "Animal", op: "=", value: "cow" }] }).join()).toMatch(/can't choose the filter/);
    expect(widgetProblems({ ...spec, records: [...PETS.records, ["Rex", "dog", "3"]] }, "w", right).join()).toMatch(/mixes numbers and words/);
  });
});
