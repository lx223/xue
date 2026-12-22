import type { ContentPack } from "../content/types";
import { isBuiltWidget, normaliseWidget } from "../content/schemas";
import type { Rng } from "../util/rng";
import { generate } from "./registry";
import type { Item } from "./types";

let seq = 0;

export interface SelectOptions {
  band?: number; // default band for specs that don't set one (the knowledge point's difficulty_band)
  /** Band for the i-th item of this selection (stage progression); wins over `band`. Specs with a fixed band keep it. */
  bandFor?: (i: number) => number;
  canRender?: (widgetType: string) => boolean; // defaults to "has a built widget"
  /** Questions already asked this session: not asked again while the pack has others to ask. Added to here. */
  asked?: Set<string>;
}

/** Tries at finding a question that hasn't been asked before one is asked again. */
const FRESH_TRIES = 12;

/** Make one item from a pack spec, with widget names normalised to the SPEC vocabulary. */
export function makeItem(pack: ContentPack, specIndex: number, rng: Rng, opts: SelectOptions = {}, position = 0): Item {
  const spec = pack.items[specIndex];
  const band = spec.band ?? opts.bandFor?.(position) ?? opts.band;
  const item = generate(spec.generator, { rng, unit: pack.unit, params: spec.params ?? {}, seq: seq++, band });
  item.widget = normaliseWidget(item.widget);
  return item;
}

/**
 * Pick n fresh items for a unit, cycling through the pack's item specs so representations are mixed.
 * Avoids repeating a question within one selection (a small bank may run out, and then it does), and skips items whose widget isn't built.
 */
export function selectItems(pack: ContentPack, n: number, rng: Rng, avoid: Set<string> = new Set(), opts: SelectOptions = {}): Item[] {
  const canRender = opts.canRender ?? isBuiltWidget;
  let order = rng.shuffle(pack.items.map((_, i) => i));
  const out: Item[] = [];
  let repeats = 0; // for this place in the selection: each one moves on to the next spec
  for (let k = 0; out.length < n && k < n * (FRESH_TRIES + 10) && order.length; k++) {
    const specIndex = order[(out.length + repeats) % order.length];
    let item: Item;
    try {
      item = makeItem(pack, specIndex, rng, opts, out.length);
    } catch {
      order = order.filter((x) => x !== specIndex); // a template that can't generate never crashes a session
      continue;
    }
    if (!canRender(item.widget.type)) {
      order = order.filter((x) => x !== specIndex); // this spec needs a widget we don't have yet
      continue;
    }
    const key = item.key ?? `${item.kind}|${item.prompt}|${JSON.stringify(item.widget)}`;
    if ((avoid.has(key) || opts.asked?.has(key)) && repeats++ < FRESH_TRIES) continue;
    repeats = 0;
    avoid.add(key);
    opts.asked?.add(key);
    out.push(item);
  }
  return out;
}
