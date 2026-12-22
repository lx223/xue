import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { Gallery } from "./widgets/Gallery";
import { StoryboardPage } from "./ui/Storyboard";
import "./ui/styles.css";
import "./ui/grownups.css";
import "./ui/tables/tables.css";

// No StrictMode: the session generator must run exactly once per session.
// ?gallery opens the widget gallery (try every widget with a demo item).
// ?storyboard=<unit>[,<unit>] shows a pack's episode beats as stills (for reviewers).
const params = new URLSearchParams(location.search);
const gallery = params.has("gallery");
const storyboard = params.get("storyboard");
createRoot(document.getElementById("root")!).render(
  storyboard ? <StoryboardPage units={storyboard.split(",")} /> : gallery ? <Gallery /> : <App />,
);
