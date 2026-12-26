// One entry point: render any WidgetSpec (by SPEC interaction type) and report the child's answer.
// `level` scales the styling: "primary" (default) = big, rounded tablet targets for young children;
// "secondary" = calmer, denser styling for Year 7+ (targets stay ≥ 44px).
import type { Answer, LegacyWidgetSpec, WidgetSpec } from "../core/content/types";
import { normaliseWidget } from "../core/content/schemas";
import { AutoRead } from "../visuals/auto-read";
import { SpeakTiles } from "./CardFace";
import { Placeholder } from "./Placeholder";
import { WIDGETS } from "./registry";
import "./widgets.css";

export type WidgetLevel = "primary" | "secondary";

/** Year 7 and above get the secondary styling. Knowledge-point ids look like "MA.Y8.ALG.2.k1". */
export function levelForUnit(unitId: string | undefined): WidgetLevel {
  const m = /^[A-Z]{2}\.Y(\d+)\./.exec(unitId ?? "");
  return m && Number(m[1]) >= 7 ? "secondary" : "primary";
}

/** Children learning to read see letters drawn the way they are taught to write them (widgets.css). */
export const letterClass = (unitId: string | undefined) => (/^EN\.(R|Y1|Y2)\./.test(unitId ?? "") ? "clear-letters" : "");

export function Widget({
  spec,
  onAnswer,
  onWork,
  onSkip,
  level = "primary",
}: {
  spec: WidgetSpec | LegacyWidgetSpec;
  onAnswer: (a: Answer) => void;
  onWork?: (a: Answer) => void;
  onSkip?: (reason: string) => void;
  level?: WidgetLevel;
}) {
  const s = normaliseWidget(spec) as WidgetSpec;
  const def = WIDGETS[s.type];
  return (
    <div className="wroot" data-level={level} data-widget={s.type}>
      <SpeakTiles.Provider value={level === "primary"}>
        <AutoRead.Provider value={true}>
          {def ? <def.Component spec={s} onAnswer={onAnswer} onWork={onWork} onSkip={onSkip} /> : <Placeholder spec={s} onAnswer={onAnswer} onSkip={onSkip} />}
        </AutoRead.Provider>
      </SpeakTiles.Provider>
    </div>
  );
}
