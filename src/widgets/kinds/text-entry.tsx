// Type a word or short answer (device keyboard). Graded with text normalisation (case, spaces, hyphens).
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("text-entry", ({ spec, onAnswer }) => {
  const [v, setV] = useState("");
  return (
    <div className="widget-choice">
      <VisualView visual={spec.show} />
      <form
        className="text-entry"
        onSubmit={(e) => {
          e.preventDefault();
          if (v.trim()) onAnswer(v);
        }}
      >
        <input
          className="answer-box text-input"
          value={v}
          maxLength={spec.maxLength ?? 80}
          placeholder={spec.placeholder ?? "Type here"}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="your answer"
          onChange={(e) => setV(e.target.value)}
        />
        <Button className="btn btn-go" type="submit" disabled={!v.trim()}>
          Check ✓
        </Button>
      </form>
    </div>
  );
});
