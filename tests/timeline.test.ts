import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SCENE_DEFS } from "../src/scenes/registry";
import { SceneStill } from "../src/scenes/ScenePlayer";
import { springAt } from "../src/scenes/timeline";

describe("springAt", () => {
  it("waits at 0, overshoots when lightly damped, and settles at exactly 1", () => {
    expect(springAt(-5, { damping: 8 })).toBe(0);
    expect(springAt(0, { damping: 8 })).toBe(0);
    const path = Array.from({ length: 300 }, (_, f) => springAt(f / 2, { damping: 8 }));
    expect(Math.max(...path)).toBeGreaterThan(1.05);
    expect(path.at(-1)).toBe(1);
  });
  it("moves between whole frames, so playback is smooth on 60 Hz screens", () => {
    const [a, b, c] = [5, 5.5, 6].map((f) => springAt(f, { damping: 14 }));
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
  });
});

describe("SceneStill", () => {
  const draw = (frame: number) =>
    renderToStaticMarkup(h(SceneStill, { scene: "Exchange", props: { tens: 4, ones: 2 }, shape: "star", frames: 150, frame }));
  it("draws the moment it is given", () => {
    expect(draw(0)).toContain("4 tens and 2 ones");
    expect(draw(150)).toContain("3 tens and 12 ones");
  });
  it("shows a placeholder for a scene that doesn't exist", () => {
    expect(SCENE_DEFS.Nope).toBeUndefined();
    expect(renderToStaticMarkup(h(SceneStill, { scene: "Nope", props: {}, shape: "star", frames: 30, frame: 0 }))).toContain("scene not available");
  });
});
