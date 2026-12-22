// Generator registry: every module in ./generators/ that exports `generators: GeneratorDef[]`.
// Adding a generator = adding a file (or an entry to an existing file). Nothing else to register.
import type { Generator, GeneratorDef, GeneratorInput, Item } from "./types";

const modules = import.meta.glob<GeneratorDef[]>("./generators/*.ts", { eager: true, import: "generators" });

export const GENERATOR_DEFS: Record<string, GeneratorDef> = {};
for (const [file, defs] of Object.entries(modules)) {
  for (const d of defs ?? []) {
    if (GENERATOR_DEFS[d.name]) throw new Error(`generator "${d.name}" defined twice (${file})`);
    GENERATOR_DEFS[d.name] = d;
  }
}

export const GENERATORS: Record<string, Generator> = Object.fromEntries(
  Object.values(GENERATOR_DEFS).map((d) => [d.name, d.generate]),
);

export function generate(name: string, input: GeneratorInput): Item {
  const g = GENERATOR_DEFS[name];
  if (!g) throw new Error(`Unknown generator ${name}`);
  return g.generate(input);
}
