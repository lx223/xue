// Deterministic layouts shared by scenes and widgets.
import { makeRng } from "../core/util/rng";

export interface Pt {
  x: number;
  y: number;
}

/** Loosely scattered positions inside a box: a jittered grid, stable for a given count + seed. */
export function looseLayout(count: number, box: { x: number; y: number; w: number; h: number }, s: number, seed = 1): Pt[] {
  const cols = Math.max(1, Math.ceil(Math.sqrt((count * box.w) / box.h)));
  const rows = Math.ceil(count / cols);
  const cw = box.w / cols;
  const ch = box.h / rows;
  const rng = makeRng(seed * 7919 + count);
  const cells = rng.shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, count);
  return cells.map((c) => {
    const col = c % cols;
    const row = Math.floor(c / cols);
    const jx = (cw - s) * 0.5 * (rng.next() - 0.5);
    const jy = (ch - s) * 0.5 * (rng.next() - 0.5);
    return { x: box.x + col * cw + (cw - s) / 2 + jx, y: box.y + row * ch + (ch - s) / 2 + jy };
  });
}

/** Where tens sticks and ones go when laid out tidily, e.g. under a place value chart. */
export function tidyLayout(tens: number, ones: number, origin: Pt, s: number, onesCols = 2) {
  const gap = s * 0.5;
  const sticks: Pt[] = Array.from({ length: tens }, (_, i) => ({ x: origin.x + i * (s + gap), y: origin.y }));
  const onesX = origin.x + tens * (s + gap) + (tens ? s : 0);
  const onesPts: Pt[] = Array.from({ length: ones }, (_, i) => ({
    x: onesX + (i % onesCols) * (s + gap * 0.4),
    y: origin.y + Math.floor(i / onesCols) * (s + gap * 0.4),
  }));
  return { sticks, ones: onesPts, width: onesX - origin.x + Math.min(ones, onesCols) * (s + gap * 0.4) };
}

/** Convert a pointer event to SVG user coordinates (respects viewBox scaling). */
export function svgPoint(svg: SVGSVGElement, e: { clientX: number; clientY: number }) {
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}
