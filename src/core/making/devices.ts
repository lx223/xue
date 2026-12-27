// Try the device: give a device something, and see what comes out. A child finds out what needs power, which device does which
// job, and what the input and the output are, by trying. What each thing does with what is written down once, here.
import type { IconName } from "../content/icon-names";
import type { PictureName } from "../content/picture-names";
import { s } from "../schema";

export type Face = { icon: IconName } | { pic: PictureName } | { text: string };
interface Stuff {
  name: string;
  face: Face;
}
/** What goes in. */
export const STUFF = {
  power: { name: "power", face: { icon: "high-voltage" } },
  start: { name: "press start", face: { icon: "index-pointing-up" } },
  cake: { name: "a cake", face: { icon: "birthday-cake" } },
  socks: { name: "muddy socks", face: { icon: "socks" } },
  dark: { name: "a dark room", face: { icon: "night-with-stars" } },
  photo: { name: "a photo", face: { icon: "sunrise" } },
  song: { name: "a saved song", face: { icon: "musical-note" } },
  letter: { name: "press P", face: { text: "P" } },
  push: { name: "push it along", face: { icon: "right-arrow" } },
  singing: { name: "singing", face: { icon: "microphone" } },
  packet: { name: "a packet", face: { icon: "package" } },
  arm: { name: "a sore arm", face: { icon: "flexed-biceps" } },
  late: { name: "a late train", face: { icon: "train" } },
  sum: { name: "2 + 3", face: { text: "2 + 3" } },
  press: { name: "a press", face: { icon: "index-pointing-up" } },
  noise: { name: "a noisy class", face: { icon: "loudspeaker" } },
  sunshine: { name: "sunshine", face: { icon: "sun" } },
  pond: { name: "a cold pond", face: { icon: "frog" } },
} satisfies Record<string, Stuff>;
export type StuffName = keyof typeof STUFF;
export const STUFF_NAMES = Object.keys(STUFF) as StuffName[];

interface Job {
  /** What the device does with it: the process. */
  does: string;
  out: Face;
  /** The name of what comes out. */
  gives: string;
  note: string;
}
interface Device {
  name: string;
  face: Face;
  jobs: Partial<Record<StuffName, Job>>;
  /** What happens with anything else, if there is something better to say. */
  oops?: Partial<Record<StuffName, string>>;
}
const on = (gives: string, out: Face, note: string): { power: Job } => ({ power: { does: "wakes up", out, gives, note } });
const program = (out: Face, gives: string, note: string): Job => ({ does: "follows its program", out, gives, note });
const plain = (name: string, face: Face): Device => ({ name, face, jobs: {} });
/** What can be tried. A thing with no jobs is there to be found out: it needs no power and follows no program. */
export const DEVICES = {
  television: { name: "television", face: { pic: "television" }, jobs: on("a film", { icon: "popcorn" }, "The television comes on. It's a film!") },
  tablet: { name: "tablet", face: { pic: "tablet" }, jobs: on("a game", { icon: "video-game" }, "The tablet wakes up!") },
  lamp: { name: "lamp", face: { icon: "light-bulb" }, jobs: on("light", { icon: "glowing-star" }, "The lamp lights up!") },
  robot: { name: "robot", face: { pic: "robot" }, jobs: { ...on("a wave", { icon: "waving-hand" }, "The robot wakes up and waves!"), start: program({ icon: "waving-hand" }, "a dance", "Step left, step right, wave! It follows its program.") } },
  washer: {
    name: "washing machine",
    face: { pic: "washer" },
    jobs: {
      ...on("a spin", { icon: "bubbles" }, "The washing machine goes round and round!"),
      start: program({ icon: "bubbles" }, "clean clothes", "Fill, wash, rinse, spin! It follows its program."),
      socks: { does: "washes", out: { icon: "bubbles" }, gives: "clean socks", note: "Splash, spin! The socks are clean." },
    },
    oops: { cake: "Oh no! Now the cake is soup." },
  },
  microwave: { name: "microwave", face: { pic: "microwave" }, jobs: { ...on("hot soup", { icon: "steaming-bowl" }, "The microwave hums. Hot soup!"), start: program({ icon: "steaming-bowl" }, "hot soup", "Heat for 2 minutes, then beep! It follows its program.") }, oops: { socks: "Hot, muddy socks! That's not washing." } },
  lights: { name: "traffic lights", face: { pic: "trafficlight" }, jobs: { start: program({ icon: "vertical-traffic-light" }, "red, amber, green", "Red, red and amber, green, amber, and round again! It follows its program.") } },
  camera: { name: "camera", face: { pic: "camera" }, jobs: { ...on("a photo", { icon: "sunrise" }, "Click! The camera is on."), cake: { does: "takes a photo", out: { icon: "birthday-cake" }, gives: "a photo of the cake", note: "Click! A photo of the cake." } }, oops: { socks: "Click! A photo of muddy socks. They're still muddy.", dark: "Click! The photo is all black." } },
  printer: {
    name: "printer",
    face: { pic: "printer" },
    jobs: { photo: { does: "prints", out: { icon: "sunrise" }, gives: "a photo on paper", note: "Whirr! The photo comes out on paper." } },
    oops: { socks: "Crunch! The printer is full of mud. It can't wash.", dark: "The printer prints a black page. It's still dark!", cake: "Squash! The printer can't print with cake in it." },
  },
  torch: { name: "torch", face: { pic: "torch" }, jobs: { ...on("light", { icon: "glowing-star" }, "Click! The torch shines."), dark: { does: "shines", out: { icon: "light-bulb" }, gives: "light", note: "Click! Now you can see in the dark." } }, oops: { socks: "Now you can see the mud. It's still there!" } },
  keyboard: { name: "keyboard", face: { pic: "keyboard" }, jobs: { letter: { does: "types", out: { text: "P" }, gives: "a letter on the screen", note: "Tap! A letter P is on the screen." } }, oops: { push: "You push the keyboard. The pointer stays still.", song: "Tap, tap. No music." } },
  mouse: { name: "mouse", face: { pic: "mouse" }, jobs: { push: { does: "moves the pointer", out: { icon: "right-arrow" }, gives: "the pointer moves", note: "Whoosh! The pointer moves on the screen." } }, oops: { letter: "Click! But no letter comes.", song: "Click, click. No music." } },
  speaker: { name: "speaker", face: { pic: "speaker" }, jobs: { song: { does: "plays", out: { icon: "musical-notes" }, gives: "sound", note: "La la la! The speaker plays the song." } }, oops: { letter: "You tap the speaker. No letter comes." } },
  screen: { name: "screen", face: { pic: "desktop" }, jobs: { photo: { does: "shows", out: { icon: "sunrise" }, gives: "a photo to see", note: "The photo lights up on the screen!" } }, oops: { letter: "You say P to the screen. Nothing!", song: "The screen shows the song's name. But no sound!", push: "You push the screen. Only a finger mark!" } },
  microphone: { name: "microphone", face: { pic: "microphone" }, jobs: { singing: { does: "listens", out: { icon: "musical-notes" }, gives: "a recording", note: "The microphone picks up the singing, and the computer saves it." } }, oops: { song: "The microphone only listens. No sound comes out.", letter: "You say P. It's a sound, not a letter." } },
  scanner: { name: "shop till", face: { pic: "till" }, jobs: { packet: { does: "finds the price", out: { text: "£2" }, gives: "the price", note: "Beep! The till reads the lines on the packet. £2, please." } }, oops: { arm: "Beep? An arm has no price!", late: "The till can't find a price for a train." } },
  xray: { name: "X-ray machine", face: { icon: "x-ray" }, jobs: { arm: { does: "looks inside", out: { icon: "bone" }, gives: "a picture of the bone", note: "Bzz! The doctor sees the bone. It isn't broken." } }, oops: { packet: "It sees the biscuits inside, but not the price.", late: "The train doesn't fit!" } },
  board: { name: "station screen", face: { pic: "television" }, jobs: { late: { does: "tells everyone", out: { text: "10:15" }, gives: "the new time", note: "Ding dong! The train now comes at 10:15." } }, oops: { arm: "The screen only knows about trains.", packet: "The screen only knows about trains." } },
  calculator: { name: "calculator", face: { pic: "calculator" }, jobs: { sum: { does: "adds", out: { text: "5" }, gives: "the answer", note: "In goes 2 + 3. It adds. Out comes 5!" } }, oops: { singing: "The calculator only takes numbers and signs." } },
  doorbell: { name: "doorbell", face: { icon: "bell" }, jobs: { press: { does: "joins the circuit", out: { icon: "musical-notes" }, gives: "a ring", note: "In goes a press. Out comes a ring!" } } },
  soundsensor: { name: "sound sensor", face: { pic: "speaker" }, jobs: { noise: { does: "measures sound", out: { text: "80 dB" }, gives: "how loud it is", note: "80 decibels! What a noisy class." } }, oops: { sunshine: "It's quiet: 30 decibels. It can't tell how bright it is.", pond: "Plop! It hears a frog, but not the cold." } },
  lightsensor: { name: "light sensor", face: { icon: "light-bulb" }, jobs: { sunshine: { does: "measures light", out: { text: "bright" }, gives: "how bright it is", note: "Very bright! The sun is out." } }, oops: { noise: "It sees the lights are on. It can't hear a thing.", pond: "It's dark in the pond. But how cold is it?" } },
  heatsensor: { name: "heat sensor", face: { icon: "thermometer" }, jobs: { pond: { does: "measures heat", out: { text: "4 °C" }, gives: "how cold it is", note: "4 °C. Brrr!" } }, oops: { noise: "20 °C. It's warm, but is it noisy? It can't tell.", sunshine: "25 °C. It's warm, but it can't tell how bright it is." } },
  spoon: plain("spoon", { icon: "spoon" }),
  book: plain("book", { icon: "open-book" }),
  teddy: plain("teddy", { icon: "teddy-bear" }),
  ball: plain("ball", { icon: "soccer-ball" }),
  chair: plain("wooden chair", { icon: "chair" }),
} satisfies Record<string, Device>;
export type DeviceName = keyof typeof DEVICES;
export const DEVICE_NAMES = Object.keys(DEVICES) as DeviceName[];
const deviceOf = (d: DeviceName): Device => DEVICES[d];

export interface TryRound {
  /** What Pip wants: "Wash the muddy socks." It is read aloud. */
  say: string;
  /** What has to go in, or which device has to be used, or both. */
  give?: StuffName;
  use?: DeviceName;
}
export interface DeviceProps {
  things: StuffName[];
  devices: DeviceName[];
  /** Write input, process and output over the three boxes. */
  labels?: true;
  rounds: TryRound[];
}
export interface Go {
  give: StuffName;
  use: DeviceName;
}
export interface DeviceWork {
  /** Everything that was tried, in order. */
  did: Go[];
}
export interface DeviceGoal {
  /** This many rounds are done, or all of them. */
  done: number | true;
  key?: string;
}
export const jobOf = (g: Go): Job | undefined => deviceOf(g.use).jobs[g.give];
/** What is seen when it is tried. */
export function tryNote(g: Go): string {
  const { name, jobs, oops } = deviceOf(g.use);
  const job = jobs[g.give];
  if (job) return job.note;
  if (oops?.[g.give]) return oops[g.give]!;
  if (g.give === "power") return `Nothing happens. A ${name} doesn't need power.`;
  if (g.give === "start") return `Nothing happens. A ${name} has no program.`;
  return `Nothing happens. That's not a job for the ${name}.`;
}
/** Which goes did what a round asked for. The same go doesn't count twice. */
export function doneBy({ rounds }: DeviceProps, did: Go[]): Go[] {
  const used: Go[] = [];
  for (const g of did) {
    const r = rounds[used.length];
    if (r && jobOf(g) && (!r.give || r.give === g.give) && (!r.use || r.use === g.use) && !used.some((u) => u.give === g.give && u.use === g.use)) used.push(g);
  }
  return used;
}
export const devicesAre = (work: DeviceWork, g: DeviceGoal, spec: DeviceProps) => doneBy(spec, work.did).length >= (g.done === true ? spec.rounds.length : g.done);
export function deviceProblems(spec: DeviceProps & { start: DeviceWork }, answer: DeviceWork): string[] {
  const out: string[] = [];
  const { things, devices, rounds } = spec;
  if (new Set(things).size < things.length || new Set(devices).size < devices.length) out.push("something is there twice");
  for (const g of [...spec.start.did, ...answer.did]) if (!things.includes(g.give) || !devices.includes(g.use)) out.push(`${g.give} and ${g.use} can't be tried here`);
  for (const r of rounds) {
    if (!r.give && !r.use) out.push(`"${r.say}" needs \`give\` or \`use\``);
    else if (!things.some((give) => devices.some((use) => jobOf({ give, use }) && (!r.give || r.give === give) && (!r.use || r.use === use)))) out.push(`"${r.say}" can't be done with these`);
  }
  const ways = things.flatMap((give) => devices.map((use) => ({ give, use })));
  if (ways.every(jobOf)) out.push("everything works, so there is nothing to find out");
  return out;
}
const GO = s.obj({ give: s.str(STUFF_NAMES), use: s.str(DEVICE_NAMES) });
export const DEVICE_WORK = s.obj({ did: s.arr(GO, 0, 40) });
export const DEVICE_GOAL = s.obj({ done: s.union(s.lit(true), s.int(1, 6)), key: s.opt(s.text()) });
export const DEVICE_PROPS = {
  things: s.arr(s.str(STUFF_NAMES), 1, 4),
  devices: s.arr(s.str(DEVICE_NAMES), 2, 6),
  labels: s.opt(s.lit(true)),
  rounds: s.arr(s.obj({ say: s.text(), give: s.opt(s.str(STUFF_NAMES)), use: s.opt(s.str(DEVICE_NAMES)) }), 1, 6),
};
