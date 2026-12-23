// Vite plugin: writes sw.js, the service worker (sw.ts) with the list of this release's files in front of it.
/// <reference types="node" />
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Plugin, type Rolldown, transformWithOxc } from "vite";
import { parseId } from "../core/curriculum/ids.ts";

const WORKER = join(import.meta.dirname, "sw.ts");

/** "MA.Y2" for a file of lessons (src/content/packs) or of the curriculum (src/curriculum/data), which hold one subject and year each. */
function lessonsIn(chunk: Rolldown.OutputChunk): string | undefined {
  const source = chunk.moduleIds.find((id) => /[\\/](content[\\/]packs|curriculum[\\/]data)[\\/].+\.json$/.test(id));
  if (!source) return undefined;
  const json = JSON.parse(readFileSync(source, "utf8")) as { unit?: string; subject?: string; year?: string };
  const { subject, year } = (json.unit && parseId(json.unit)) || json;
  if (!subject || !year) throw new Error(`Which subject and year is ${source} for?`);
  return `${subject}.${year}`;
}

const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 8);

export function offline(): Plugin {
  return {
    name: "pip-offline",
    apply: "build",
    enforce: "post",
    generateBundle: {
      order: "post",
      async handler(_, bundle) {
        const pictures = JSON.stringify(
          Object.fromEntries(
            ["icon.svg", ...readdirSync("public/icons").map((f) => `icons/${f}`)]
              .filter((f) => f.endsWith(".svg"))
              .map((f) => [f, readFileSync(join("public", f), "utf8")]),
          ),
        );
        const picturesFile = `assets/pictures-${hash(pictures)}.json`;
        this.emitFile({ type: "asset", fileName: picturesFile, source: pictures });

        // Everything index.html leads to, however late it loads. Pages of their own (voice-trial.html) are left out.
        const app = new Set<string>();
        const lessons: Record<string, string[]> = {};
        const visit = (name: string) => {
          const chunk = bundle[name];
          if (app.has(name) || chunk?.type !== "chunk") return;
          const key = lessonsIn(chunk);
          if (key) {
            const files = (lessons[key] ??= []);
            if (!files.includes(name)) files.push(name);
            return;
          }
          app.add(name);
          chunk.viteMetadata?.importedCss.forEach((f) => app.add(f));
          // Every browser with service workers reads woff2. A .wasm file is megabytes, so it is kept only once it is used.
          chunk.viteMetadata?.importedAssets.forEach((f) => /\.(woff|wasm)$/.test(f) || app.add(f));
          [...chunk.imports, ...chunk.dynamicImports].forEach(visit);
        };
        const start = Object.values(bundle).find((f) => f.type === "chunk" && f.facadeModuleId?.endsWith("/index.html"));
        const page = bundle["index.html"];
        if (!start || page?.type !== "asset") throw new Error("index.html isn't in the build");
        visit(start.fileName);

        // The page names its release, so that it can tell whether a worker belongs to a newer one.
        const id = hash(String(page.source) + picturesFile);
        page.source = String(page.source).replace("<head>", `<head>\n    <meta name="release" content="${id}" />`);
        const release = {
          id,
          page: page.source,
          app: [...app].sort(),
          pictures: picturesFile,
          lessons,
          files: Object.keys(bundle).filter((f) => f.startsWith("assets/")).concat(picturesFile).sort(),
        };
        const { code } = await transformWithOxc(readFileSync(WORKER, "utf8"), WORKER);
        this.emitFile({ type: "asset", fileName: "sw.js", source: `const RELEASE = ${JSON.stringify(release)};\n${code}` });
      },
    },
  };
}
