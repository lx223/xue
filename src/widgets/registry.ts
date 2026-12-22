// Widget registry: every ./kinds/*.tsx exporting `widget`. Types without a component get the Placeholder.
import type { WidgetDef } from "./types";

const modules = import.meta.glob<WidgetDef>("./kinds/*.tsx", { eager: true, import: "widget" });

export const fileNameFor = (type: string) => type.replace(/:/g, "-");

export const WIDGETS: Record<string, WidgetDef> = {};
for (const [file, def] of Object.entries(modules)) {
  if (!def) continue;
  const base = file.split("/").pop()!.replace(/\.tsx$/, "");
  if (base !== fileNameFor(def.type)) throw new Error(`widget file ${file} should be named ${fileNameFor(def.type)}.tsx`);
  WIDGETS[def.type] = def;
}

export const canRender = (type: string) => type in WIDGETS;
