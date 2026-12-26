// A solid, or a model made of cubes, that the child can turn while they answer a question about it.
import { useState } from "react";
import { cubesOf, type Plan, sizeOf } from "../core/solids/cubes";
import { type SolidName, solidFor, solidWords } from "../core/solids/solids";
import { cubePieces, solidPieces } from "./pieces";
import { Turn3D, useGlide } from "./Turn3D";

export interface SolidVisualSpec {
  /** One of these two. */
  solid?: SolidName;
  plan?: Plan;
  /** Cube models: a button that lifts the layers apart. */
  lift?: boolean;
}

export function SolidVisual({ solid, plan, lift }: SolidVisualSpec) {
  return <div className="solid-visual">{plan ? <Model plan={plan} lift={lift} /> : <OneSolid name={solid ?? "cube"} />}</div>;
}

function OneSolid({ name }: { name: SolidName }) {
  const solid = solidFor(name);
  return <Turn3D pieces={solidPieces(solid)} radius={solid.radius} from={{ round: 28, up: 22 }} label={`${solidWords(name)}, to turn round`} />;
}

const GAP = 0.9;
function Model({ plan, lift }: { plan: Plan; lift?: boolean }) {
  const [apart, setApart] = useState(false);
  const gap = useGlide(apart ? GAP : 0, 500);
  const [w, d, h] = sizeOf(plan);
  const tall = h + gap * (h - 1);
  return (
    <>
      <Turn3D pieces={cubePieces(cubesOf(plan), gap)} radius={Math.hypot(w, d, tall) / 2} about={[w / 2, tall / 2, d / 2]} from={{ round: 28, up: 26 }} between={[4, 85]} label="a model made of cubes, to turn round" />
      {lift && h > 1 && (
        <button type="button" className="btn btn-soft lift-layers" aria-pressed={apart} onClick={() => setApart(!apart)}>
          {apart ? "Put the layers back" : "Lift the layers"}
        </button>
      )}
    </>
  );
}
