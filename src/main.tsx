import { lazy, type ReactNode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/andika/latin-400.css"; // downloaded only by a page that uses it (.clear-letters)
import "@fontsource/andika/latin-700.css";
import { App, LoadFailed } from "./ui/App";
import { services } from "./ui/services";
import "./widgets/widgets.css"; // imported here, not only by the lazy widgets, so the cascade order below stays fixed
import "./ui/styles.css";
import "./ui/grownups.css";
import "./ui/time/time.css";
import "./ui/pin/pin.css";
import "./ui/cheer/cheer.css";
import "./ui/touch.css"; // phone and tablet rules override the rest
import "./ui/choose/choose.css";
import "./ui/piano/piano.css";
import "./ui/dress/dress.css";
import "./ui/tables/tables.css"; // after touch.css: times tables has its own phone and tablet layouts

const Gallery = lazy(() => import("./widgets/Gallery").then((m) => ({ default: m.Gallery })));
const StoryboardPage = lazy(() => import("./ui/Storyboard").then((m) => ({ default: m.StoryboardPage })));

// No StrictMode: the session generator must run exactly once per session.
// ?gallery opens the widget gallery (try every widget with a demo item).
// ?storyboard=<unit>[,<unit>] shows a pack's episode beats as stills (for reviewers).
const params = new URLSearchParams(location.search);
const gallery = params.has("gallery");
const storyboard = params.get("storyboard");
const root = createRoot(document.getElementById("root")!);
const show = (app: ReactNode) => root.render(<Suspense fallback={<p>Loading…</p>}>{app}</Suspense>);
if (storyboard) show(<StoryboardPage units={storyboard.split(",")} />);
else if (gallery) show(<Gallery />);
else
  services.openLog().then(
    () => show(<App />),
    (e: unknown) => {
      // Without the older progress, Pip would treat the child as new.
      console.error("Could not open the saved progress", e);
      show(<LoadFailed what="open your progress" />);
    },
  );
