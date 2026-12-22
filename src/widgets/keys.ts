// Physical-keyboard support for widgets (laptops, tablets with keyboards, switch/keyboard users).
import { useEffect, useRef } from "react";

export const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
};

/** Window-level key handler while mounted (physical keyboards on laptops/tablets), ignored while typing in a field. */
export function useKeys(handler: (e: KeyboardEvent) => void, active = true) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    const h = (e: KeyboardEvent) => {
      const onButton = (e.target as HTMLElement | null)?.closest?.("button, [role=button], [role=checkbox]");
      if (onButton && (e.key === "Enter" || e.key === " ")) return; // the focused control handles its own activation
      if (!isTyping(e) && !e.metaKey && !e.ctrlKey && !e.altKey) ref.current(e);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [active]);
}

