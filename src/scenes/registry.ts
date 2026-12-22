// Scene registry: every module in ./library/ exporting `scenes: SceneDef[]`. Add a file, nothing else.
import { MissingScene, type SceneDef } from "./common";

const modules = import.meta.glob<SceneDef[]>("./library/*.tsx", { eager: true, import: "scenes" });

export const SCENE_DEFS: Record<string, SceneDef> = {};
for (const [file, defs] of Object.entries(modules)) {
  for (const d of defs ?? []) {
    if (SCENE_DEFS[d.name]) throw new Error(`scene "${d.name}" defined twice (${file})`);
    SCENE_DEFS[d.name] = d;
  }
}

export const sceneComponent = (name: string) => SCENE_DEFS[name]?.component ?? MissingScene;
export { FPS, SCENE_H, SCENE_W } from "./common";
