// Early-years visuals: counted pictures, picture scenes, a balance, fingers, and a brief "flash" for subitising.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";
import type { MoreVisual, Visual } from "../core/content/types";
import { BalanceSVG, FingersSVG, PictureSceneSVG, PicturesSVG, type PictureSet } from "./pictures";

type V<K extends MoreVisual["kind"]> = Extract<MoreVisual, { kind: K }>;

export function picturesSets(v: V<"pictures">): PictureSet[] | undefined {
  if (v.sequence) return undefined;
  return v.sets ?? (v.pic ? [{ pic: v.pic, count: v.count ?? 0, colour: v.colour, crossed: v.crossed }] : []);
}

export function PicturesView({ v }: { v: V<"pictures"> }) {
  return (
    <div className={`visual v-pictures ${v.sequence ? "v-sequence" : ""} ${v.size && v.size !== "medium" ? `v-pictures-${v.size}` : ""}`}>
      <PicturesSVG sets={picturesSets(v)} items={v.sequence} layout={v.layout} seed={v.seed} named={v.named} label={v.label} hoop={v.hoop} />
    </div>
  );
}

export const PictureSceneView = ({ v }: { v: V<"picture_scene"> }) => (
  <div className="visual v-picture-scene">
    <PictureSceneSVG items={v.items} w={v.w} h={v.h} ground={v.ground} label={v.label} />
  </div>
);

export const BalanceView = ({ v }: { v: V<"balance"> }) => (
  <div className="visual v-balance">
    <BalanceSVG left={v.left} right={v.right} down={v.down} label={v.label} />
  </div>
);

export const FingersView = ({ v }: { v: V<"fingers"> }) => (
  <div className="visual v-fingers">
    <FingersSVG n={v.n} />
  </div>
);

/**
 * Show the visual for `ms`, then hide it. With start "tap" (default) the child taps "Look!" when ready, so the
 * timer never runs while Pip is still talking. `again` lets them look once more.
 */
export function FlashView({ v, render }: { v: V<"flash">; render: (x: Visual) => React.ReactNode }) {
  const [phase, setPhase] = useState<"ready" | "showing" | "hidden">(v.start === "auto" ? "showing" : "ready");
  const [looks, setLooks] = useState(0);
  useEffect(() => {
    if (phase !== "showing") return;
    const t = setTimeout(() => setPhase("hidden"), v.ms);
    return () => clearTimeout(t);
  }, [phase, v.ms]);
  const look = () => {
    setLooks((n) => n + 1);
    setPhase("showing");
  };
  return (
    <div className={`v-flash v-flash-${phase}`} data-looks={looks}>
      {phase === "showing" ? (
        render(v.visual)
      ) : (
        <div className="v-flash-cover">
          {phase === "ready" || (v.again && phase === "hidden") ? (
            <Button className="btn btn-go v-flash-look" onClick={look}>
              <span aria-hidden="true" className="v-flash-eye" /> {phase === "ready" ? "Look!" : "Look again"}
            </Button>
          ) : (
            <span className="v-flash-gone" aria-label="the picture has gone">
              ?
            </span>
          )}
        </div>
      )}
    </div>
  );
}
