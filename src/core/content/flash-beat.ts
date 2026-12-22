// A beat whose your-turn flashes a picture must not show that picture first while the beat plays —
// the child would simply count it. Its scene shows an empty "?" box instead; everything else is kept.
import type { Beat } from "./types";

export const FLASH_PLACEHOLDER = { kind: "pictures", sequence: [null] } as const;

export function playProps(beat: Beat): Beat["props"] {
  const show = (beat.yourTurn?.widget as { show?: { kind?: string } } | undefined)?.show;
  const props = beat.props as Record<string, unknown> | undefined;
  if (show?.kind !== "flash" || !props || !("visual" in props)) return beat.props;
  return { ...props, visual: FLASH_PLACEHOLDER } as Beat["props"];
}
