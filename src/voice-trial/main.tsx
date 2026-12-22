// voice-trial.html: a page for grown-ups to try Phonon, a voice that runs in the browser, before Pip uses it.
// The app doesn't import or link to anything here.
import { createRoot } from "react-dom/client";
import "../ui/styles.css";
import "./trial.css";
import { VoiceTrial } from "./VoiceTrial";

createRoot(document.getElementById("root")!).render(<VoiceTrial />);
