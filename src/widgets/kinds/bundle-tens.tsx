import { BundleWidget } from "../BundleWidget";
import { defineWidget } from "../types";

export const widget = defineWidget("bundle-tens", ({ spec, onAnswer }) => (
  <BundleWidget count={spec.count} ask={spec.ask} onSubmit={onAnswer} />
));
