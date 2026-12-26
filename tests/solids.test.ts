// Solids, nets and cube models: what children turn, fold and fill.
import { describe, expect, it } from "vitest";
import { widgetProblems } from "../src/core/content/schemas";
import { SHAPE_FACTS } from "../src/core/content/shape-facts";
import { boxVolume, packed, scooped, unscooped, type Box } from "../src/core/solids/cubes";
import { camera, middle, type V3 } from "../src/core/solids/geometry";
import { foldNet, foldsInto, gridNet, NET_NAMES, netFor, oppositeLetter, overlaps } from "../src/core/solids/nets";
import type { WidgetSpec } from "../src/core/content/types";
import { countOf, PARTS, SOLID_NAMES, solidFor } from "../src/core/solids/solids";

const places = (ps: V3[]) => new Set(ps.map((p) => p.map((x) => Math.round(x * 1000) + 0).join())).size;

describe("solids", () => {
  it.each(SOLID_NAMES)("%s has the faces, edges and vertices we teach", (name) => {
    const taught = name === "pentagonal-prism" ? { faces: 7, edges: 15, vertices: 10 } : SHAPE_FACTS[name];
    expect(Object.fromEntries(PARTS.map((p) => [p, countOf(name, p)]))).toMatchObject({ faces: taught.faces, edges: taught.edges, vertices: taught.vertices });
  });

  it.each(SOLID_NAMES)("%s: every face can be seen from somewhere, and never all at once", (name) => {
    const { pieces, faces, radius } = solidFor(name);
    const all = new Set<number>();
    for (let round = 0; round < 360; round += 30)
      for (const up of [-60, 0, 60]) {
        const eye = camera({ round, up }, radius);
        const seen = new Set(pieces.filter((p) => eye.sees(p.corners)).map((p) => p.face));
        if (name !== "cone") expect(seen.size).toBeLessThan(faces); // from below, a cone shows both
        seen.forEach((f) => all.add(f));
      }
    expect(all.size).toBe(faces);
  });

  it("fits the picture from every side", () => {
    for (const name of SOLID_NAMES) {
      const { pieces, radius } = solidFor(name);
      for (const round of [0, 40, 200])
        for (const up of [-80, 10, 80]) {
          const { see } = camera({ round, up }, radius);
          for (const p of pieces.flatMap((x) => x.corners).map(see)) expect(Math.hypot(p.x, p.y)).toBeLessThan(100.5);
        }
    }
  });
});

describe("nets", () => {
  it.each(NET_NAMES)("the %s net closes up with no gaps", (name) => {
    const net = netFor(name);
    const flat = foldNet(net, 0);
    const shut = foldNet(net, 1);
    expect(flat.flat().every((p) => Math.abs(p[1]) < 1e-9)).toBe(true);
    if (name === "cylinder") {
      expect(places(shut.flat())).toBe(48); // 24 round each end
      return;
    }
    expect(places(shut.flat())).toBe(countOf(name, "vertices"));
    expect(net.length).toBe(countOf(name, "faces"));
    expect(Math.min(...shut.flat().map((p) => p[1]))).toBeGreaterThan(-1e-9); // it folds up, not down
  });

  it("knows the 11 nets of a cube among the 35 ways to join 6 squares", () => {
    type Cells = [number, number][];
    const shapeKey = (cells: Cells) => {
      const all = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const t = cells.map(([r, c]): [number, number] => {
          let [a, b] = k & 4 ? [r, -c] : [r, c];
          for (let i = 0; i < (k & 3); i++) [a, b] = [b, -a];
          return [a, b];
        });
        const [r0, c0] = [Math.min(...t.map((x) => x[0])), Math.min(...t.map((x) => x[1]))];
        return JSON.stringify(t.map(([r, c]) => [r - r0, c - c0]).sort((p, q) => p[0] - q[0] || p[1] - q[1]));
      });
      return all.sort()[0];
    };
    let shapes = new Set([shapeKey([[0, 0]])]);
    for (let n = 1; n < 6; n++) {
      const next = new Set<string>();
      for (const s of shapes) {
        const cells = JSON.parse(s) as Cells;
        for (const [r, c] of cells)
          for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!cells.some(([a, b]) => a === r + dr && b === c + dc)) next.add(shapeKey([...cells, [r + dr, c + dc]]));
      }
      shapes = next;
    }
    const rows = [...shapes].map((s) => {
      const cells = JSON.parse(s) as Cells;
      return Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => (cells.some(([a, b]) => a === r && b === c) ? "#" : ".")).join(""));
    });
    expect(rows.length).toBe(35);
    expect(rows.filter((r) => foldsInto(r) === "cube").length).toBe(11);
    expect(rows.filter((r) => foldsInto(r) === "overlap").length).toBe(24);
  });

  it("says what is wrong with other shapes", () => {
    expect(foldsInto(["####", ".#.."])).toBe("too few");
    expect(foldsInto(["####", "##.#"])).toBe("too many");
    expect(foldsInto(["###.#", ".#.#."])).toBe("apart");
    expect(overlaps(gridNet(["###", "###"])).size).toBeGreaterThan(0);
  });

  it("finds opposite faces", () => {
    const cross = [".A..", "BCDE", ".F.."];
    expect(["A", "B", "C"].map((l) => oppositeLetter(cross, l))).toEqual(["F", "D", "E"]);
    expect(oppositeLetter(cross, "Z")).toBeUndefined();
  });

  it("keeps the first square on the table", () => {
    const net = gridNet([".A..", "BCDE", ".F.."]);
    expect(net[0].letter).toBe("C");
    expect(middle(foldNet(net, 1)[0])).toEqual([0, 0, 0]);
  });
});

describe("cubes", () => {
  const box: Box = [4, 2, 3];
  it("fills a box by cubes, rows and layers", () => {
    expect(boxVolume(box)).toBe(24);
    expect([scooped(box, 0, "cube"), scooped(box, 1, "row"), scooped(box, 4, "layer"), scooped(box, 23, "layer")]).toEqual([1, 4, 8, 24]);
    expect([unscooped(box, 24, "layer"), unscooped(box, 9, "layer"), unscooped(box, 0, "cube")]).toEqual([16, 8, 0]);
    expect(packed(box, 9).at(-1)).toEqual({ col: 0, row: 0, layer: 1 });
  });
});

describe("the content check", () => {
  const says = (spec: WidgetSpec, answer: string | number) => widgetProblems(spec, "w", answer).join();
  it("accepts activities that can be done", () => {
    expect(says({ type: "solid-count", solid: "cube", part: "edges" }, 12)).toBe("");
    expect(says({ type: "net-fold", net: "cylinder" }, "folded")).toBe("");
    expect(says({ type: "net-fold", net: [".A..", "BCDE", ".F.."], opposite: "B" }, "D")).toBe("");
    expect(says({ type: "net-build", squares: ["####", "#..."] }, "cube")).toBe("");
    expect(says({ type: "cube-fill", box: [4, 2, 3], start: 8, scoops: ["layer"] }, 24)).toBe("");
  });
  it("catches an answer that can't be right, or can't be made", () => {
    expect(says({ type: "solid-count", solid: "cube", part: "edges" }, 8)).toMatch(/has 12 edges/);
    expect(says({ type: "solid-count", solid: "cylinder", part: "vertices" }, 0)).toMatch(/no vertices to tap/);
    expect(says({ type: "net-fold", net: "cube", start: "folded" }, "folded")).toMatch(/starts at the answer/);
    expect(says({ type: "net-fold", net: ["ABC", "DEF"], opposite: "A" }, "F")).toMatch(/overlap/);
    expect(says({ type: "net-fold", net: [".A..", "BCDE", ".F.."], opposite: "B" }, "C")).toMatch(/D is opposite B/);
    expect(says({ type: "net-build", squares: ["#...", "####", "#..."] }, "cube")).toMatch(/already/);
    expect(says({ type: "cube-fill", box: [4, 2, 3] }, 25)).toMatch(/what the box holds/);
    expect(says({ type: "cube-fill", box: [4, 2, 3], scoops: ["layer"] }, 12)).toMatch(/can't be made/);
  });
});
