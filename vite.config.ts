/// <reference types="vitest/config" />
import { existsSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { offline } from "./src/offline/plugin.ts";

export default defineConfig(({ mode }) => ({
  // Relative URLs, so the build works at any address: github.io/xue/, a custom domain or a local preview.
  base: "./",
  plugins: [react(), offline()],
  // __APP_VERSION__ says which release a problem was reported from (src/analytics). GitHub Actions sets the commit.
  define: {
    __APP_VERSION__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? "local"),
    // The tests stand in for the voice files.
    __NATURAL_VOICE__: mode === "e2e" || mode === "test" || existsSync("public/voice/phonon-31m-v1/model.q8.gguf"),
  },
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
  // The browser tests run with the headers that the service worker gives the page (src/offline/sw.ts), so that they would
  // notice something being blocked. e2e/offline.spec.ts covers the worker itself.
  preview: { headers: mode === "e2e" ? { "cross-origin-opener-policy": "same-origin", "cross-origin-embedder-policy": "require-corp" } : {} },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
}));
