// The parts Settings is built from: a section, a row in it, the "Saved" mark, and text that saves itself.
import { FieldLabel } from "@ui-sdk/react/field";
import { type ReactNode, useEffect, useRef, useState } from "react";

export function Section({ title, about, children }: { title: string; about?: string; children: ReactNode }) {
  return (
    <section className="set-section">
      <div className="set-heading">
        <h2>{title}</h2>
        {about && <p className="gu-fine">{about}</p>}
      </div>
      <div className="gu-card set-rows">{children}</div>
    </section>
  );
}

interface RowProps {
  label: string;
  /** What it does, under its name. */
  about?: ReactNode;
  /** The label of the setting that has just been saved. */
  saved?: string | null;
  /** The control, or a button that opens `more`. */
  children: ReactNode;
  /** Under the row, across its whole width. */
  more?: ReactNode;
}

/** One setting: its name, what it does, and a control that has a label of its own. */
export function Row({ label, about, saved, children, more }: RowProps) {
  return (
    <div className="set-row">
      <Row.Label saved={saved}>{label}</Row.Label>
      <div className="set-control">{children}</div>
      {about && <Row.About>{about}</Row.About>}
      {more && <div className="set-more">{more}</div>}
    </div>
  );
}

/** `field`: the name belongs to the one control in a UI SDK Field, so tapping it works that control. */
Row.Label = function RowLabel({ children, saved, field }: { children: string; saved?: string | null; field?: boolean }) {
  return (
    <div className="set-label">
      {field ? <FieldLabel>{children}</FieldLabel> : children}
      {saved === children && (
        <span className="set-saved" aria-hidden="true">
          ✓ Saved
        </span>
      )}
    </div>
  );
};

Row.About = function RowAbout({ children, warn }: { children: ReactNode; warn?: boolean }) {
  return <p className={warn ? "set-about gu-warn" : "set-about"}>{children}</p>;
};

const SHOWN = 2500;

/** Which setting says that it was saved, for a moment. */
export function useSavedMark() {
  const [now, setNow] = useState<{ row: string } | null>(null); // an object, so that a second change starts the wait again
  useEffect(() => {
    if (!now) return;
    const t = setTimeout(() => setNow(null), SHOWN);
    return () => clearTimeout(t);
  }, [now]);
  return { saved: now?.row ?? null, mark: (row: string) => setNow({ row }) };
}

const TYPING = 600;

/**
 * Text that saves itself: when typing pauses, on leaving the box, and on leaving the page. Left empty, it goes back to
 * what was saved, unless `canBeEmpty`.
 */
export function useDraft(saved: string, save: (text: string) => void, canBeEmpty = false) {
  const [draft, setDraft] = useState(saved);
  const waiting = useRef<{ text: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const latest = useRef(save);
  latest.current = save;

  const settle = () => {
    if (!waiting.current) return;
    const { text, timer } = waiting.current;
    clearTimeout(timer);
    waiting.current = null;
    latest.current(text);
  };
  useEffect(() => settle, []);

  const change = (value: string) => {
    setDraft(value);
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = null;
    const text = value.trim();
    if (text !== saved && (text || canBeEmpty)) waiting.current = { text, timer: setTimeout(settle, TYPING) };
  };
  return {
    empty: !draft.trim(),
    input: {
      value: draft,
      onValueChange: change,
      onBlur: () => {
        settle();
        setDraft(draft.trim() || (canBeEmpty ? "" : saved));
      },
    },
  };
}
