// Type an exact answer in the form the question asks for: a fraction (stacked boxes), a mixed number, a ratio
// a : b (: c), standard form a × 10^e, or a surd k√r. Answers: {n, d}, {w, n, d}, [a, b], {a, e}, {k, r}.
// Graded by value, plus the form: lowest terms, whole number taken out, 1 ≤ a < 10, square-free r.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import type { Answer, ExactFormat } from "../../core/content/types";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

/** A typed box → a number ("−3" and "-3" both work; "" → undefined). */
export function readBox(text: string, opts: { decimal?: boolean; negative?: boolean } = {}): number | undefined {
  const t = text.trim().replace(/[−–]/g, "-");
  const re = opts.decimal ? /^-?(\d+\.?\d*|\.\d+)$/ : /^-?\d+$/;
  if (!re.test(t)) return undefined;
  const v = Number(t);
  return !opts.negative && v < 0 ? undefined : v;
}


/** The typed boxes → the answer, or undefined while incomplete. Empty whole part = 0; empty k = 1 (√5). */
export function exactAnswer(format: ExactFormat, v: Record<string, string>, parts = 2): Answer | undefined {
  const box = (k: string, o: { decimal?: boolean; negative?: boolean } = {}) => readBox(v[k] ?? "", o);
  switch (format) {
    case "fraction": {
      const n = box("n", { negative: true });
      const d = box("d");
      return n === undefined || !d ? undefined : { n, d };
    }
    case "mixed": {
      const w = (v.w ?? "").trim() === "" ? 0 : box("w", { negative: true });
      const n = box("n");
      const d = box("d");
      return w === undefined || n === undefined || !d ? undefined : { w, n, d };
    }
    case "ratio": {
      const xs = Array.from({ length: parts }, (_, i) => box(`p${i}`, { decimal: true }));
      return xs.every((x): x is number => x !== undefined && x > 0) ? xs : undefined;
    }
    case "standard": {
      const a = box("a", { decimal: true, negative: true });
      const e = box("e", { negative: true });
      return a === undefined || e === undefined ? undefined : { a, e };
    }
    case "surd": {
      const k = (v.k ?? "").trim() === "" ? 1 : (v.k ?? "").trim().replace(/[−–]/g, "-") === "-" ? -1 : box("k", { negative: true });
      const r = box("r");
      return k === undefined || r === undefined ? undefined : { k, r };
    }
  }
}

export const widget = defineWidget("exact-entry", ({ spec, onAnswer }) => {
  const parts = spec.parts ?? 2;
  const [v, setV] = useState<Record<string, string>>({});
  const answer = exactAnswer(spec.format, v, parts);
  const box = (k: string, label: string, cls = "", wide = false) => (
    <input
      key={k}
      className={`answer-box w-exact-box ${cls}`}
      value={v[k] ?? ""}
      inputMode={k === "d" || k === "r" || k.startsWith("p") ? "decimal" : "text"}
      autoComplete="off"
      spellCheck={false}
      size={wide ? 5 : 3}
      aria-label={label}
      onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value.replace(/[^\d.\-−]/g, "").slice(0, 9) }))}
    />
  );
  const fraction = (
    <span className="w-exact-frac">
      {box("n", "numerator")}
      <span className="w-exact-bar" aria-hidden="true" />
      {box("d", "denominator")}
    </span>
  );
  let body: React.ReactNode;
  switch (spec.format) {
    case "fraction":
      body = fraction;
      break;
    case "mixed":
      body = (
        <>
          {box("w", "whole number", "w-exact-whole")}
          {fraction}
        </>
      );
      break;
    case "ratio":
      body = Array.from({ length: parts }, (_, i) => (
        <span key={i} className="w-exact-part">
          {i > 0 && (
            <span className="w-exact-colon" aria-hidden="true">
              :
            </span>
          )}
          <span className="w-exact-named">
            {spec.names && <span className="w-exact-name">{spec.names[i]}</span>}
            {box(`p${i}`, spec.names ? spec.names[i] : `part ${i + 1}`, "", true)}
          </span>
        </span>
      ));
      break;
    case "standard":
      body = (
        <>
          {box("a", "number between 1 and 10", "", true)}
          <span className="w-exact-op">× 10</span>
          <sup className="w-exact-sup">{box("e", "power of ten", "w-exact-small")}</sup>
        </>
      );
      break;
    case "surd":
      body = (
        <>
          {box("k", "number in front of the root (blank for 1)")}
          <span className="w-exact-root" aria-hidden="true">
            √
          </span>
          <span className="w-exact-radicand">{box("r", "number under the root")}</span>
        </>
      );
      break;
  }
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <form
        className="w-exact"
        onSubmit={(e) => {
          e.preventDefault();
          if (answer !== undefined) onAnswer(answer);
        }}
      >
        <div className={`w-exact-line w-exact-${spec.format}`}>
          {spec.prefix && <span className="w-exact-prefix">{spec.prefix}</span>}
          {body}
          {spec.unit && <span className="w-exact-unit">{spec.unit}</span>}
        </div>
        <Button className="btn btn-go" type="submit" disabled={answer === undefined}>
          Check ✓
        </Button>
      </form>
    </div>
  );
});
