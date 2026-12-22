// Shown for an interaction type that has no widget yet. Lets the child move on without faking an answer.
import { Button } from "@ui-sdk/react/button";
import type { WidgetProps } from "./types";

export function Placeholder({ spec, onSkip, onAnswer }: WidgetProps<{ type: string }>) {
  return (
    <div className="widget-placeholder" data-widget-type={spec.type}>
      <p>This activity ({spec.type}) is coming soon!</p>
      <Button className="btn btn-soft" onClick={() => (onSkip ? onSkip(`no widget for ${spec.type}`) : onAnswer("__skipped__"))}>
        Skip ▶
      </Button>
    </div>
  );
}
