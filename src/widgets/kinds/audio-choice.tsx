// Listen, then answer: the browser reads `say` aloud (speech synthesis, en-GB voice; replay any time).
// Answer by tapping an option (options may have their own speaker), typing, or the number pad.
import { Button } from "@ui-sdk/react/button";
import { useEffect } from "react";
import { speak } from "../../ui/speech";
import { AudioButton } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { optionName, RespondArea } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("audio-choice", ({ spec, onAnswer }) => {
  useEffect(() => {
    if (spec.autoplay !== false) void speak(spec.say);
  }, [spec.say, spec.autoplay]);
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <AudioButton say={spec.say} label="Listen again" big />
      {spec.options ? (
        <div className="choices">
          {spec.options.map((o) => (
            <div key={o.value} className="w-audio-option">
              <Button
                className={`btn btn-choice ${o.visual ? "has-visual" : ""} ${o.label === undefined && o.visual ? "picture-only" : ""}`}
                aria-label={o.label === undefined || o.alt ? optionName(o) : undefined}
                onClick={() => onAnswer(o.value)}
              >
                {o.visual && <VisualView visual={o.visual} />}
                {o.label !== undefined && <span>{o.label}</span>}
              </Button>
              {o.say && <AudioButton say={o.say} label="Hear it" />}
            </div>
          ))}
        </div>
      ) : (
        <RespondArea spec={spec} onAnswer={onAnswer} />
      )}
    </div>
  );
});
