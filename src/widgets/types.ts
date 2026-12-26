import type { Answer, WidgetSpec } from "../core/content/types";

export interface WidgetProps<S = WidgetSpec> {
  spec: S;
  onAnswer: (a: Answer) => void;
  /** What the child has made so far, each time it changes. Optional: lets Pip react as soon as a step done together is right. */
  onWork?: (a: Answer) => void;
  /** Called when the widget can't be used (placeholder). Items then don't count either way. */
  onSkip?: (reason: string) => void;
}

/**
 * A widget implementation for one SPEC interaction type. Files in ./kinds/ export `widget` and are
 * discovered by ./registry.ts. The file name is the type with ":" → "-" (other:bundle-tens → other-bundle-tens.tsx).
 */
export interface WidgetDef<S = WidgetSpec> {
  type: string;
  Component: React.FC<WidgetProps<S>>;
}

export const defineWidget = <T extends WidgetSpec["type"]>(
  type: T,
  Component: React.FC<WidgetProps<Extract<WidgetSpec, { type: T }>>>,
): WidgetDef => ({ type, Component: Component as unknown as React.FC<WidgetProps> });
