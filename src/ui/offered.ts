// What children are offered. The rest of Pip is only hidden: its lessons, progress and tests are all still there, and to bring
// something back, change it here. The stories mix all four subjects, so they come back with computing.
import { SUBJECTS } from "../core/curriculum/ids";
import { UI_CHECKS } from "./checks";

const OFFERED = { subjects: ["MA", "EN", "SC"], piano: false };

/** Browser tests of what is hidden set this, so that it goes on working. Compiled out of the real build. */
const everything = () => UI_CHECKS && !!(globalThis as { __offerEverything?: boolean }).__offerEverything;

/** Subject codes, in teaching order. */
export const offeredSubjects = () => Object.keys(SUBJECTS).filter((s) => everything() || OFFERED.subjects.includes(s));
export const pianoOffered = () => everything() || OFFERED.piano;
