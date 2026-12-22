/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative URLs, so the build works at any address: github.io/xue/, a custom domain or a local preview.
  base: "./",
  plugins: [react()],
  // phonon-tts loads its own worker and WebAssembly files, by their place in the package.
  worker: { format: "es" },
  optimizeDeps: { exclude: ["phonon-tts"] },
  build: {
    rolldownOptions: {
      // The app, and a page for grown-ups to try a new voice for Pip (src/voice-trial).
      input: ["index.html", "voice-trial.html"],
      output: {
        // Lesson packs: one file per subject and year (packs/MA/Y2/*.json → packs-MA-Y2), not one per knowledge point.
        codeSplitting: {
          groups: [
            {
              test: /[\\/]content[\\/]packs[\\/]/,
              name: (id: string) => `packs-${/packs[\\/](.+)[\\/][^\\/]+$/.exec(id)?.[1].replace(/[\\/]/g, "-") ?? "other"}`,
            },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
