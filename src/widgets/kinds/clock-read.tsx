// Read the time on a clock: type it (hours : minutes) or pick an option. Answer: {h, m} or an option value.
import { ClockView } from "../../visuals/clock";
import { VisualView } from "../../visuals/views";
import { Choices, TimeEntry } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("clock-read", ({ spec, onAnswer }) => {
  const clock = <ClockView h={spec.time.h} m={spec.time.m} style={spec.style} hour24={spec.hour24} ampm={spec.ampm} numerals={spec.numerals} ticks={spec.ticks} />;
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      {spec.options ? (
        <>
          {clock}
          <Choices options={spec.options} onPick={onAnswer} readOptions={spec.readOptions} />
        </>
      ) : (
        <div className="widget-split">
          {clock}
          <TimeEntry hour24={spec.hour24} onSubmit={onAnswer} />
        </div>
      )}
    </div>
  );
});
