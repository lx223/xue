// Is it true? Answer: "true" | "false".
import { Button } from "@ui-sdk/react/button";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("true-false", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    <VisualView visual={spec.show} />
    {spec.statement && <p className="widget-statement">{spec.statement}</p>}
    <div className="choices">
      <Button className="btn btn-choice tf-true" onClick={() => onAnswer("true")}>
        ✓ True
      </Button>
      <Button className="btn btn-choice tf-false" onClick={() => onAnswer("false")}>
        ✗ False
      </Button>
    </div>
  </div>
));
