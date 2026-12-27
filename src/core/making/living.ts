// Inside a living thing, or deep in the Earth: a place where the child does one step at a time, and sees what each one changes. Every step can be tried. One that
// can't work yet says why, and changes nothing.
import { s } from "../schema";
import { EARTH } from "./earth-scenes";
import { CYCLES } from "./life-cycles";

interface Act {
  /** On the button. */
  label: string;
  /** Why it can't be done now. The first that fits is said. A reason fits when all of its words are so; `!` before a word means that it isn't. */
  not?: [when: string, why: string][];
  /** What becomes so, and (with `!`) what no longer is. The first that fits is what happens. */
  then: [when: string, change: string, says: string][];
}
export interface Scene {
  /** What is so at the start. */
  start: string;
  acts: Record<string, Act>;
  hint: string;
}

/** From one stop of the food's journey to the next, with what must be done at the stop before. */
const DOWN = ["plate", "mouth", "tube", "stomach", "small", "large", "out"];
const down = (to: string, label: string, not: [string, string][], says: string): Act => {
  const i = DOWN.indexOf(to);
  const far: [string, string][] = DOWN.filter((_, k) => k !== i - 1).map((at, k) => [`at:${at}`, at === to ? "The food is there already." : DOWN.indexOf(at) > i ? "Food only goes one way. It can't go back!" : k < 6 && at === "mouth" && to === "stomach" ? "Not so fast! There's a tube between the mouth and the stomach." : "There's no way straight there from here. It has to go through something else first."]);
  return { label, not: [...far, ...not], then: [["", `!at:${DOWN[i - 1]} at:${to}`, says]] };
};
const busy = (at: string, not: string, done: string, already: string): [string, string][] => [[`!at:${at}`, not], [done, already]];

const HOME: [string, string] = ["!at:heart", "No tube goes straight there! All the blood goes back to the heart first."];
const TIRED: [string, string] = ["!oxygen", "This side of the heart only pumps to the lungs. The blood needs oxygen first!"];
const drop = "!at:heart !oxygen co2 ";

export const SCENES = {
  sandwich: {
    start: "at:plate",
    hint: "Where does the food go first?",
    acts: {
      mouth: down("mouth", "Mouth", [], "In it goes! It's in big lumps."),
      chew: { label: "🦷 Chew it", not: busy("mouth", "There are no teeth here!", "mush", "It's chewed already."), then: [["", "mush", "Teeth chop it up, and spit makes it soft."]] },
      tube: down("tube", "Oesophagus", [["!mush", "Ouch! It's too big to swallow. Chew it first."]], "Gulp! It gets squeezed down a stretchy tube."),
      stomach: down("stomach", "Stomach", [], "Splash! It's in a stretchy bag."),
      churn: { label: "🌀 Churn it", not: busy("stomach", "Only the stomach can churn food.", "soup", "It's like soup already."), then: [["", "soup", "The stomach squeezes it, with strong juices. Now it's like soup."]] },
      small: down("small", "Small intestine", [["!soup", "It isn't ready. The stomach has to churn it first."]], "It's a long, coiled tube. It goes on for metres!"),
      soak: { label: "🩸 Soak up goodness", not: busy("small", "Hardly any goodness gets through these walls!", "goodness", "The goodness is in the blood already."), then: [["", "goodness", "The goodness goes through the walls, into the blood!"]] },
      large: down("large", "Large intestine", [["!goodness", "Wait! All the goodness is still in there. Soak it up first."]], "Only the leftovers are here now. They're very wet."),
      dry: { label: "💧 Take back water", not: busy("large", "That's a job for the large intestine.", "water", "The water has gone back already."), then: [["", "water", "The water goes back into the blood. What's left is waste."]] },
      out: down("out", "Toilet", [["!water", "Too runny! The body wants its water back first."]], "Plop! That's the end of the journey."),
    },
  },
  blood: {
    start: "at:heart co2",
    hint: "The heart is pumping! Where does the blood go?",
    acts: {
      heart: { label: "Heart", not: [["at:heart", "The blood is in the heart now. Where will it pump it?"]], then: [["at:lungs", "!at:lungs at:heart", "Back to the heart, full of oxygen. Now it can go anywhere in the body!"], ["", "!at:muscles !at:gut !at:kidneys !at:brain at:heart", "Back to the heart. Its oxygen is used up."]] },
      lungs: { label: "Lungs", not: [["at:lungs", "The blood is there already."], HOME, ["oxygen", "This side of the heart pumps to the body. The blood has its oxygen already!"]], then: [["", "!at:heart at:lungs oxygen !co2 aired", "It drops off carbon dioxide, and picks up oxygen!"]] },
      muscles: { label: "Leg muscles", not: [["at:muscles", "The blood is there already."], HOME, TIRED], then: [["sugar", `${drop}at:muscles !sugar waste run fuelled`, "Oxygen and sugar for the muscles! They can work hard now."], ["", `${drop}at:muscles waste run`, "The muscles take the oxygen. They give back carbon dioxide and waste."]] },
      brain: { label: "Brain", not: [["at:brain", "The blood is there already."], HOME, TIRED], then: [["sugar", `${drop}at:brain !sugar waste think thinking`, "Oxygen and sugar for the brain! Now it can think."], ["", `${drop}at:brain waste think`, "The brain takes the oxygen. It never stops needing it!"]] },
      gut: { label: "Small intestine", not: [["at:gut", "The blood is there already."], HOME, TIRED], then: [["", `${drop}at:gut sugar`, "It picks up sugar and other goodness from your lunch!"]] },
      kidneys: { label: "Kidneys", not: [["at:kidneys", "The blood is there already."], HOME, TIRED], then: [["waste", `${drop}at:kidneys !waste clean`, "The kidneys clean the waste out of the blood. It turns into wee!"], ["", `${drop}at:kidneys clean`, "The kidneys check the blood. There's hardly any waste in it."]] },
    },
  },
  ...CYCLES,
  ...EARTH,
} satisfies Record<string, Scene>;
export type SceneName = keyof typeof SCENES;
export const sceneOf = (spec: { scene: SceneName }): Scene => SCENES[spec.scene];

export interface SceneProps {
  scene: SceneName;
  /** The only steps there are buttons for; all of them, if left out. */
  only?: string[];
}
/** The steps that were tried, in order. */
export interface StepWork {
  did: string[];
}
export interface StepNow {
  /** What is so now. */
  so: Set<string>;
  /** What was ever so. */
  was: Set<string>;
  /** The steps that worked. */
  worked: string[];
  note: string;
  /** The last step couldn't be done. */
  stuck: boolean;
}
const fits = (so: Set<string>, when: string) => when.split(" ").every((x) => !x || (x[0] === "!" ? !so.has(x.slice(1)) : so.has(x)));

export function stepsNow(spec: SceneProps, { did }: StepWork): StepNow {
  const { start, acts, hint } = sceneOf(spec);
  const now: StepNow = { so: new Set(start.split(" ")), was: new Set(start.split(" ")), worked: [], note: hint, stuck: false };
  for (const d of did) {
    const { not = [], then } = acts[d];
    const why = not.find(([when]) => fits(now.so, when));
    now.stuck = !!why;
    if (why) now.note = why[1];
    else {
      const [, change, says] = then.find(([when]) => fits(now.so, when))!;
      for (const x of change.split(" ")) {
        if (x[0] === "!") now.so.delete(x.slice(1));
        else now.so.add(x).size && now.was.add(x);
      }
      now.worked.push(d);
      now.note = says;
    }
  }
  return now;
}
export const actsOf = (spec: SceneProps) => spec.only ?? Object.keys(sceneOf(spec).acts);

/** Every filled-in part has to be so. */
export interface StepGoal {
  /** These are so now. */
  so?: string[];
  /** These were so at some time. */
  was?: string[];
  /** These steps were tried, whether they worked or not. */
  tried?: string[];
  /** It took at most this many steps that worked. */
  within?: number;
  key?: string;
}
export function stepsAre(w: StepWork, g: StepGoal, spec: SceneProps): boolean {
  const { so, was, worked } = stepsNow(spec, w);
  return (g.so ?? []).every((x) => so.has(x)) && (g.was ?? []).every((x) => was.has(x)) && (g.tried ?? []).every((x) => w.did.includes(x)) && (!g.within || worked.length <= g.within);
}

/** What is wrong with a scene in a lesson. */
export function stepProblems(spec: SceneProps & { start: StepWork; goals: StepGoal[] }, answer: StepWork): string[] {
  const out: string[] = [];
  const { acts, start } = sceneOf(spec);
  const known = new Set([...start.split(" "), ...Object.values(acts).flatMap((a) => a.then.flatMap(([, change]) => change.replaceAll("!", "").split(" ")))]);
  for (const id of [...actsOf(spec), ...spec.start.did, ...answer.did, ...spec.goals.flatMap((g) => g.tried ?? [])]) if (!acts[id]) out.push(`"${spec.scene}" has no step "${id}"`);
  if (out.length) return out;
  for (const x of spec.goals.flatMap((g) => [...(g.so ?? []), ...(g.was ?? [])])) if (!known.has(x)) out.push(`nothing in "${spec.scene}" makes "${x}" so`);
  for (const id of answer.did.slice(spec.start.did.length)) if (!actsOf(spec).includes(id)) out.push(`there is no button for "${id}"`);
  return out;
}

export const STEP_WORK = s.obj({ did: s.arr(s.text(), 0, 60) });
export const STEP_GOAL = s.obj({ so: s.opt(s.arr(s.text(), 1)), was: s.opt(s.arr(s.text(), 1)), tried: s.opt(s.arr(s.text(), 1)), within: s.opt(s.int(1, 30)), key: s.opt(s.text()) });
export const STEP_PROPS = { scene: s.str(Object.keys(SCENES) as SceneName[]), only: s.opt(s.arr(s.text(), 1)) };
