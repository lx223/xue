import type { Theme, ThemeId } from "../core/content/types";

export const THEMES: Record<ThemeId, Theme> = {
  marbles: { id: "marbles", label: "Marbles", item: "marble", items: "marbles", setting: "my marble run", shape: "marble" },
  dinosaurs: { id: "dinosaurs", label: "Dinosaurs", item: "dino bone", items: "dino bones", setting: "the dino museum", shape: "bone" },
  football: { id: "football", label: "Football", item: "football", items: "footballs", setting: "the football pitch", shape: "ball" },
  space: { id: "space", label: "Space", item: "star", items: "stars", setting: "my space station", shape: "star" },
  unicorns: { id: "unicorns", label: "Unicorns", item: "gem", items: "gems", setting: "the unicorn castle", shape: "gem" },
};

export const DEFAULT_THEME: ThemeId = "dinosaurs";
