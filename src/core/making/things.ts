// Things that can be sorted, what a child can find out about each of them, and the questions that sort them.
// Every question is about something that can be found out: `of` is what to look at, and `is` is what makes the answer yes.
import type { IconName } from "../content/icon-names";
import { factsOf, FLATS, SOLIDS } from "./shapes";

/** Ways to find something out. `label` is on the button; what isn't there can be seen just by looking at the picture, or can only be asked. */
export const LOOKS = {
  skin: {
    label: "🔍 Look at its skin",
    says: { fur: "It has fur or hair.", bare: "Smooth skin, with just a few hairs.", feathers: "It has feathers.", dry: "It has dry, scaly skin.", wet: "It has wet, slippery scales.", damp: "It has smooth, damp skin.", hard: "It's hard on the outside, like armour.", soft: "It has a soft, squashy body." },
  },
  bones: { label: "🩻 X-ray it", says: { yes: "I can see a backbone!", no: "No backbone. There are no bones at all!" } },
  legs: { label: "Count its legs", says: { "0": "It has no legs.", "2": "It has two legs.", "4": "It has four legs.", "6": "It has six legs.", "8": "It has eight legs.", "10": "It has ten legs, if you count the claws.", many: "It has fourteen legs!" } },
  body: { label: "Look at its body", says: { three: "Its body has three parts.", two: "Its body has two parts.", shell: "It has a hard shell with joints in it.", soft: "It has a soft body, with no joints.", rings: "Its body is made of lots of rings." } },
  breathes: { label: "See how it breathes", says: { lungs: "It breathes air, with lungs.", gills: "It breathes in water, with gills.", both: "Gills when it's young. Then lungs when it's grown up.", holes: "It breathes through tiny holes in its sides.", skin: "It breathes through its damp skin." } },
  young: { label: "See its young", says: { milk: "It feeds its babies milk.", shells: "It lays eggs with hard shells.", land: "It lays eggs on land.", jelly: "It lays eggs in water. They look like jelly.", tiny: "It lays lots of tiny eggs." } },
  food: { label: "See how it feeds", says: { light: "It makes its own food, using light.", plants: "It eats plants, and no animals.", animals: "It eats other animals.", both: "It eats plants, and it eats animals.", soaks: "It soaks up food from dead things.", none: "It doesn't feed at all." } },
  time: { label: "⏳ Wait a few weeks", says: { grew: "It has grown!", same: "It hasn't grown at all.", rots: "It hasn't grown. It's starting to rot." } },
  past: { label: "🕰 Look into its past", says: { living: "It's growing right now.", once: "It was part of something alive.", never: "It was never alive." } },
  warm: { label: "🌡 Take its temperature", says: { warm: "It makes its own heat. It's warm-blooded.", cold: "It's as warm as the place it's in. It's cold-blooded." } },
  lives: { label: "👣 Follow it home", says: { garden: "It lives in a garden.", pond: "It lives in a pond, or next to one.", wood: "It lives in a wood.", arctic: "It lives in the icy Arctic.", desert: "It lives in a hot, dry desert.", sea: "It lives in the sea.", grass: "It lives in hot, dry grassland.", forest: "It lives in a warm, wet rainforest." } },
  spot: { label: "👣 See where it goes", says: { damp: "It hides under the log, where it's dark and damp.", sunny: "It's out in the sun, visiting the flowers." } },
  winter: { label: "❄️ Wait until winter", says: { drops: "All its leaves have fallen off.", keeps: "It still has all its leaves." } },
  seeds: { label: "See how it makes more", says: { flowers: "It has flowers. They make seeds, inside fruits.", cones: "It has no flowers. Its seeds grow in cones.", spores: "No flowers, and no seeds. It makes spores, as fine as dust.", young: "It has young. It never makes seeds." } },
  squash: { label: "Squash it", says: { soft: "It squashes. It's soft!", hard: "It doesn't squash. It's hard!" } },
  touch: { label: "Stroke it", says: { rough: "It feels rough.", smooth: "It feels smooth." } },
  shine: { label: "🔦 Shine a light on it", says: { shiny: "It shines!", dull: "It doesn't shine. It's dull." } },
  through: { label: "Look through it", says: { clear: "I can see right through it!", not: "I can't see through it." } },
  bend: { label: "Bend it", says: { bends: "It bends!", stiff: "It won't bend. It's stiff." } },
  roll: { label: "Give it a push", says: { rolls: "It rolls away!", slides: "It slides, and stops." } },
  scratch: { label: "Scratch it", says: { nail: "My fingernail makes a mark!", steel: "My fingernail does nothing. A steel nail makes a mark.", never: "Even a steel nail makes no mark!" } },
  drip: { label: "💧 Drip water on it", says: { soaks: "The water soaks in.", stays: "The water stays on top." } },
  edge: { label: "👆 Trace round it", says: { straight: "Straight sides, with corners.", curved: "It's curved. My finger goes round and round!" } },
  joins: { label: "🐞 Walk round it", says: { yes: "All the way round! It's closed.", no: "Stop! There's a gap. It's open." } },
  sides: { label: "Count its sides", says: { "0": "No straight sides. It's just a curve.", half: "1 straight side, and a curve.", "3": "3 straight sides.", "4": "4 straight sides.", "5": "5 straight sides.", "6": "6 straight sides.", "8": "8 straight sides." } },
  corners: { label: "📐 Check its corners", says: { none: "It has no square corners.", some: "Some corners are square corners, but not all.", all: "All its corners are square corners." } },
  equal: { label: "📏 Measure its sides", says: { yes: "All its sides are the same length.", some: "Some sides are the same length, but not all.", no: "Its sides are all different lengths.", none: "It's curved. There are no straight sides to measure." } },
  room: { label: "💧 Try to fill it", says: { flat: "It's flat. There's no room inside.", space: "There's room inside. It takes up space!" } },
  stack: { label: "🧱 Put one on top", says: { yes: "It stays! It's sitting on a flat face.", no: "Oops! It falls off." } },
  surface: { label: "✋ Feel it", says: { flat: "Every face is flat.", curved: "It's curved all over.", both: "One part is curved, and one part is flat." } },
  print: { label: "🎨 Print with it", says: { square: "It prints a square.", rectangle: "It prints a rectangle.", circle: "It prints a circle.", nothing: "It has no flat face. It just makes a smudge.", "square-triangle": "Its base prints a square. Its sides print triangles.", "triangle-rectangle": "Its ends print triangles. Its sides print rectangles.", "hexagon-rectangle": "Its ends print hexagons. Its sides print rectangles." } },
  faces: { label: "Count its flat faces", says: { "0": "No flat faces.", "1": "1 flat face.", "2": "2 flat faces.", "5": "5 faces.", "6": "6 faces.", "8": "8 faces." } },
  edges: { label: "Count its edges", says: { "0": "No edges.", "8": "8 edges.", "9": "9 edges.", "12": "12 edges.", "18": "18 edges." } },
  vertices: { label: "Count its vertices", says: { "0": "No vertices.", "5": "5 vertices.", "6": "6 vertices.", "8": "8 vertices.", "12": "12 vertices." } },
  close: { label: "🔍 Look closely", says: { crystals: "I can see crystals, locked together.", grains: "I can see lots of tiny grains, stuck together.", sheets: "It's smooth, in thin, flat sheets.", powder: "It's white and powdery." } },
} satisfies Record<string, { label: string; says: Record<string, string> }>;
export type LookName = keyof typeof LOOKS;
export const LOOK_NAMES = Object.keys(LOOKS) as LookName[];

interface Ask {
  ask: string;
  yes: string;
  no: string;
  /** Its name as a box to sort things into. */
  box?: string;
  of: string;
  is: string[];
}
const is = (of: string, values: string, ask: string, yes: string, no: string, box?: string): Ask => ({ ask, yes, no, box, of, is: values.split(" ") });
/** `like` is a trap: people would give different answers, so it doesn't sort anything. */
export const ASKS: Record<string, Ask> = {
  like: is("like", "", "Do I like it?", "I like it", "I don't"),
  alive: is("alive", "living", "Is it alive?", "alive", "not alive", "Living"),
  lifeless: is("alive", "never dead", "Is it not alive?", "not alive", "alive", "Not living"),
  dead: is("alive", "dead", "Was it alive once?", "alive once", "never alive", "Alive once"),
  never: is("alive", "never", "Was it never alive?", "never alive", "alive, or was once", "Never alive"),
  animal: is("life", "animal", "Is it an animal?", "an animal", "not an animal", "Animals"),
  plant: is("life", "plant", "Is it a plant?", "a plant", "not a plant", "Plants"),
  fungus: is("life", "fungus", "Is it a fungus?", "a fungus", "not a fungus", "Fungi"),
  microbe: is("life", "microbe", "Is it too small to see?", "too small", "not too small", "Bacteria"),
  backbone: is("bones", "yes", "Has it got a backbone?", "a backbone", "no backbone", "Backbone"),
  spineless: is("bones", "no", "Has it got no backbone?", "no backbone", "a backbone", "No backbone"),
  mammal: is("group", "mammal", "Is it a mammal?", "a mammal", "not a mammal", "Mammals"),
  bird: is("group", "bird", "Is it a bird?", "a bird", "not a bird", "Birds"),
  reptile: is("group", "reptile", "Is it a reptile?", "a reptile", "not a reptile", "Reptiles"),
  amphibian: is("group", "amphibian", "Is it an amphibian?", "an amphibian", "not an amphibian", "Amphibians"),
  fish: is("group", "fish", "Is it a fish?", "a fish", "not a fish", "Fish"),
  insect: is("group", "insect", "Is it an insect?", "an insect", "not an insect", "Insects"),
  arachnid: is("group", "arachnid", "Is it an arachnid?", "an arachnid", "not an arachnid", "Arachnids"),
  crustacean: is("group", "crustacean", "Is it a crustacean?", "a crustacean", "not a crustacean", "Crustaceans"),
  mollusc: is("group", "mollusc", "Is it a mollusc?", "a mollusc", "not a mollusc", "Molluscs"),
  fur: is("skin", "fur bare", "Has it got fur or hair?", "fur or hair", "no hair"),
  feathers: is("skin", "feathers", "Has it got feathers?", "feathers", "no feathers"),
  damp: is("skin", "damp", "Is its skin damp?", "damp skin", "not damp"),
  scales: is("skin", "dry wet", "Has it got scales?", "scales", "no scales"),
  legs: is("legs", "2 4 6 8 10 many", "Has it got legs?", "legs", "no legs"),
  four: is("legs", "4", "Has it got four legs?", "four legs", "not four"),
  six: is("legs", "6", "Has it got six legs?", "six legs", "not six"),
  wings: is("wings", "yes", "Has it got wings?", "wings", "no wings"),
  flies: is("flies", "yes", "Can it fly?", "flies", "can't fly"),
  water: is("home", "water", "Does it live in water?", "in water", "on land"),
  milk: is("young", "milk", "Does it feed its babies milk?", "milk", "no milk"),
  gills: is("breathes", "gills", "Does it breathe with gills?", "gills", "no gills"),
  eight: is("legs", "8", "Has it got eight legs?", "eight legs", "not eight"),
  warm: is("warm", "warm", "Is it warm-blooded?", "warm-blooded", "cold-blooded"),
  shell: is("shell", "yes", "Has it got a shell?", "a shell", "no shell"),
  herbivore: is("food", "plants", "Does it eat plants, and no animals?", "only plants", "not only plants", "Herbivores"),
  carnivore: is("food", "animals", "Does it eat only animals?", "only animals", "not only animals", "Carnivores"),
  omnivore: is("food", "both", "Does it eat plants and animals?", "both", "not both", "Omnivores"),
  light: is("food", "light", "Does it make its own food?", "makes food", "doesn't", "Makes its own food"),
  eats: is("food", "plants animals both", "Does it eat?", "eats", "doesn't eat", "Has to eat"),
  grows: is("time", "grew", "Does it grow?", "grows", "doesn't grow"),
  moves: is("moves", "yes", "Does it move about?", "moves about", "stays put"),
  garden: is("lives", "garden", "Does it live in a garden?", "in a garden", "somewhere else", "Garden"),
  pond: is("lives", "pond", "Does it live by a pond?", "by a pond", "somewhere else", "Pond"),
  woodland: is("lives", "wood", "Does it live in a wood?", "in a wood", "somewhere else", "Wood"),
  arctic: is("lives", "arctic", "Does it live in the Arctic?", "in the Arctic", "somewhere else", "Arctic"),
  desert: is("lives", "desert", "Does it live in a desert?", "in a desert", "somewhere else", "Desert"),
  sea: is("lives", "sea", "Does it live in the sea?", "in the sea", "somewhere else", "Sea"),
  rainforest: is("lives", "forest", "Does it live in a rainforest?", "in a rainforest", "somewhere else", "Rainforest"),
  hides: is("spot", "damp", "Does it hide under logs?", "under logs", "not there", "Under a log"),
  suns: is("spot", "sunny", "Is it often out in the sun?", "in the sun", "in the dark", "In the sun"),
  deciduous: is("winter", "drops", "Do its leaves fall in autumn?", "leaves fall", "leaves stay", "Deciduous"),
  evergreen: is("winter", "keeps", "Is it green all winter?", "green all winter", "bare in winter", "Evergreen"),
  flowers: is("seeds", "flowers", "Does it have flowers?", "flowers", "no flowers", "Flowers"),
  cones: is("seeds", "cones", "Does it have cones?", "cones", "no cones", "Cones"),
  spores: is("seeds", "spores", "Does it make spores?", "spores", "seeds", "Spores"),
  seeded: is("seeds", "flowers cones", "Does it make seeds?", "seeds", "no seeds", "Seeds"),
  needles: is("leaf", "needles", "Are its leaves needles?", "needles", "not needles"),
  tree: is("plant", "tree", "Is it a tree?", "a tree", "not a tree", "Trees"),
  red: is("colour", "red", "Is it red?", "red", "not red", "Red"),
  green: is("colour", "green", "Is it green?", "green", "not green", "Green"),
  yellow: is("colour", "yellow", "Is it yellow?", "yellow", "not yellow", "Yellow"),
  grey: is("colour", "grey", "Is it grey?", "grey", "not grey", "Grey"),
  brown: is("colour", "brown", "Is it brown?", "brown", "not brown", "Brown"),
  round: is("shape", "round", "Is it round?", "round", "not round", "Round"),
  corners: is("shape", "corners", "Has it got corners?", "corners", "no corners", "Corners"),
  sphere: is("solid", "sphere", "Is it a sphere?", "a sphere", "not a sphere", "Spheres"),
  cylinder: is("solid", "cylinder", "Is it a cylinder?", "a cylinder", "not a cylinder", "Cylinders"),
  cuboid: is("solid", "cuboid cube", "Is it a cuboid?", "a cuboid", "not a cuboid", "Cuboids"),
  cube: is("solid", "cube", "Is it a cube?", "a cube", "not a cube", "Cubes"),
  "long-cuboid": is("solid", "cuboid", "Is it a cuboid, but not a cube?", "a cuboid", "not that", "Cuboids"),
  cone: is("solid", "cone", "Is it a cone?", "a cone", "not a cone", "Cones"),
  pyramid: is("solid", "pyramid", "Is it a pyramid?", "a pyramid", "not a pyramid", "Pyramids"),
  prism: is("solid", "prism hexagonal-prism", "Is it a prism?", "a prism", "not a prism", "Prisms"),
  stacks: is("stack", "yes", "Does it stack?", "stacks", "doesn't stack", "Stacks"),
  topples: is("stack", "no", "Does it fall off?", "falls off", "stays", "Falls off"),
  slides: is("roll", "slides", "Does it slide?", "slides", "rolls", "Slides"),
  "all-flat": is("surface", "flat", "Are all its faces flat?", "flat faces only", "a curved part", "All flat"),
  "flat-face": is("surface", "flat both", "Has it got a flat face?", "a flat face", "no flat face"),
  curvy: is("surface", "curved both", "Has it got a curved surface?", "a curved surface", "no curved surface", "Has a curve"),
  "curve-only": is("surface", "curved", "Is it curved all over?", "curved all over", "not all over", "Curved all over"),
  "flat-and-curved": is("surface", "both", "Is it curved and flat?", "curved and flat", "just one of them", "Curved and flat"),
  "prints-circle": is("print", "circle", "Does it print a circle?", "prints a circle", "no circle", "Prints a circle"),
  "prints-square": is("print", "square square-triangle", "Does it print a square?", "prints a square", "no square", "Prints a square"),
  "prints-rectangle": is("print", "rectangle triangle-rectangle hexagon-rectangle", "Does it print a rectangle?", "prints a rectangle", "no rectangle", "Prints a rectangle"),
  "prints-triangle": is("print", "square-triangle triangle-rectangle", "Does it print a triangle?", "prints a triangle", "no triangle", "Prints a triangle"),
  "prints-nothing": is("print", "nothing", "Does it just make a smudge?", "makes a smudge", "prints a shape", "Just a smudge"),
  "five-faces": is("faces", "5", "Has it got 5 faces?", "5 faces", "not 5", "5 faces"),
  "six-faces": is("faces", "6", "Has it got 6 faces?", "6 faces", "not 6", "6 faces"),
  "eight-vertices": is("vertices", "8", "Has it got 8 vertices?", "8 vertices", "not 8", "8 vertices"),
  "six-vertices": is("vertices", "6", "Has it got 6 vertices?", "6 vertices", "not 6", "6 vertices"),
  flat: is("room", "flat", "Is it flat?", "flat", "not flat", "Flat: only area"),
  solid: is("room", "space", "Does it take up space?", "has volume", "no volume", "Has volume"),
  "flat-thing": is("room", "flat", "Is it flat?", "flat", "not flat", "Flat shape"),
  "solid-thing": is("room", "space", "Is it a solid?", "a solid", "flat", "Solid shape"),
  "curved-edge": is("edge", "curved", "Is it curved?", "curved", "not curved", "Curved"),
  "straight-sided": is("edge", "straight", "Has it got only straight sides?", "straight sides", "not only straight", "Straight sides"),
  "circle-shape": is("sides", "0", "Has it got no straight sides?", "no straight sides", "straight sides", "Circles"),
  "three-sides": is("sides", "3", "Has it got 3 sides?", "3 sides", "not 3 sides", "Triangles"),
  "four-sides": is("sides", "4", "Has it got 4 sides?", "4 sides", "not 4 sides", "4 sides"),
  "five-sides": is("sides", "5", "Has it got 5 sides?", "5 sides", "not 5 sides", "Pentagons"),
  "six-sides": is("sides", "6", "Has it got 6 sides?", "6 sides", "not 6 sides", "Hexagons"),
  "eight-sides": is("sides", "8", "Has it got 8 sides?", "8 sides", "not 8 sides", "Octagons"),
  square: is("flat", "square", "Is it a square?", "a square", "not a square", "Squares"),
  oblong: is("flat", "oblong", "Is it long, with 4 square corners?", "a long rectangle", "not that", "Long rectangles"),
  "all-square-corners": is("corners", "all", "Are all its corners square corners?", "all square corners", "not all"),
  "right-angle": is("corners", "some all", "Has it got a right angle?", "right angle", "no right angle"),
  "equal-sides": is("equal", "yes", "Are all its sides the same length?", "equal sides", "not all equal"),
  closed: is("joins", "yes", "Does it join up?", "joins up", "a gap", "Closed"),
  open: is("joins", "no", "Is there a gap?", "a gap", "joins up", "Open"),
  rolls: is("roll", "rolls", "Does it roll?", "rolls", "doesn't roll", "Rolls"),
  food: is("use", "food", "Is it food?", "food", "not food", "Food"),
  soft: is("squash", "soft", "Is it soft?", "soft", "hard", "Soft"),
  hard: is("squash", "hard", "Is it hard?", "hard", "soft", "Hard"),
  rough: is("touch", "rough", "Is it rough?", "rough", "smooth", "Rough"),
  smooth: is("touch", "smooth", "Is it smooth?", "smooth", "rough", "Smooth"),
  shiny: is("shine", "shiny", "Is it shiny?", "shiny", "dull", "Shiny"),
  clear: is("through", "clear", "Can you see through it?", "see-through", "not see-through", "See-through"),
  opaque: is("through", "not", "Does it hide what's behind it?", "hides it", "see-through", "Not see-through"),
  bends: is("bend", "bends", "Does it bend?", "bends", "stiff", "Bendy"),
  stiff: is("bend", "stiff", "Is it stiff?", "stiff", "bendy", "Stiff"),
  metal: is("made", "metal", "Is it made of metal?", "metal", "not metal", "Metal"),
  glass: is("made", "glass", "Is it made of glass?", "glass", "not glass", "Glass"),
  wood: is("made", "wood", "Is it made of wood?", "wood", "not wood", "Wood"),
  fabric: is("made", "fabric", "Is it made of fabric?", "fabric", "not fabric", "Fabric"),
  stripes: is("pattern", "stripy", "Has it got stripes?", "stripes", "no stripes", "Stripy"),
  spots: is("pattern", "spotty", "Has it got spots?", "spots", "no spots", "Spotty"),
  plain: is("pattern", "plain", "Is it plain?", "plain", "not plain", "Plain"),
  jagged: is("shape", "jagged", "Has it got sharp corners?", "sharp corners", "smooth and round", "Sharp corners"),
  scratches: is("scratch", "nail", "Can a fingernail scratch it?", "scratches", "doesn't", "A fingernail marks it"),
  steel: is("scratch", "steel", "Does it take steel to scratch it?", "needs steel", "doesn't", "Only steel marks it"),
  tough: is("scratch", "never", "Is it too hard to scratch?", "too hard", "scratches", "Nothing marks it"),
  sheets: is("close", "sheets", "Is it in flat sheets?", "flat sheets", "no sheets", "Flat sheets"),
  soaks: is("drip", "soaks", "Does water soak in?", "soaks in", "stays on top", "Permeable"),
  waterproof: is("drip", "stays", "Does water stay on top?", "stays on top", "soaks in", "Impermeable"),
  crystals: is("close", "crystals", "Has it got crystals?", "crystals", "no crystals", "Crystals"),
  grains: is("close", "grains powder", "Is it made of grains?", "grains", "no grains", "Grains"),
};

export interface Thing {
  name: string;
  /** Its picture. Without one it is a mystery: a file with a question mark on it. */
  icon?: IconName;
  /** What is true of it, by what to look at. */
  facts: Record<string, string>;
  /** Better words than the usual ones for something that can be found out. */
  says?: Partial<Record<LookName, string>>;
}
const facts = (text: string) => Object.fromEntries(text.split(" ").map((x) => x.split(":")));
const CREATURE = "made:living plant:not seeds:young alive:living life:animal warm:cold colour:other use:not time:grew past:living moves:yes wings:no flies:no shell:no home:land";
const KINDS: Record<string, string> = {
  mammal: `${CREATURE} group:mammal warm:warm bones:yes skin:fur breathes:lungs young:milk legs:4`,
  bird: `${CREATURE} group:bird warm:warm bones:yes skin:feathers breathes:lungs young:shells legs:2 wings:yes flies:yes`,
  reptile: `${CREATURE} group:reptile bones:yes skin:dry breathes:lungs young:land legs:4`,
  amphibian: `${CREATURE} group:amphibian bones:yes skin:damp breathes:both young:jelly legs:4 food:animals home:water`,
  fish: `${CREATURE} group:fish bones:yes skin:wet breathes:gills young:tiny legs:0 home:water`,
  insect: `${CREATURE} group:insect bones:no skin:hard breathes:holes young:tiny legs:6 body:three`,
  arachnid: `${CREATURE} group:arachnid bones:no skin:hard breathes:holes young:tiny legs:8 body:two food:animals`,
  crustacean: `${CREATURE} group:crustacean bones:no skin:hard breathes:gills young:tiny legs:10 body:shell home:water shell:yes food:both`,
  mollusc: `${CREATURE} group:mollusc bones:no skin:soft breathes:gills young:tiny legs:0 body:soft`,
  plant: "made:living colour:other alive:living life:plant time:grew past:living moves:no wings:no flies:no food:light seeds:flowers legs:0 bones:no use:not",
  object: "legs:0 colour:other shape:other use:not alive:never life:none time:same food:none moves:no wings:no flies:no",
};
const thing = (name: string, icon: IconName | undefined, kind: keyof typeof KINDS, more: string, says?: Thing["says"]): Thing => ({ name, icon, facts: facts(`${KINDS[kind]} ${more}`.trim()), says });
const FLIER = "wings:yes flies:yes";

export const THINGS: Record<string, Thing> = {
  dog: thing("dog", "dog", "mammal", "food:both"),
  cat: thing("cat", "cat", "mammal", "food:animals"),
  rabbit: thing("rabbit", "rabbit", "mammal", "food:plants"),
  mouse: thing("mouse", "mouse", "mammal", "food:both"),
  cow: thing("cow", "cow", "mammal", "food:plants"),
  horse: thing("horse", "horse", "mammal", "food:plants"),
  sheep: thing("sheep", "sheep", "mammal", "food:plants"),
  elephant: thing("elephant", "elephant", "mammal", "food:plants skin:bare"),
  lion: thing("lion", "lion", "mammal", "food:animals lives:grass"),
  fox: thing("fox", "fox", "mammal", "food:both"),
  badger: thing("badger", "badger", "mammal", "food:both lives:wood"),
  bear: thing("brown bear", "bear", "mammal", "food:both"),
  hedgehog: thing("hedgehog", "hedgehog", "mammal", "food:both", { skin: "It has fur. Its spikes are stiff hairs!" }),
  bat: thing("bat", "bat", "mammal", `food:animals legs:2 ${FLIER}`, { food: "It eats insects." }),
  whale: thing("whale", "whale", "mammal", "food:animals legs:0 skin:bare home:water lives:sea", { breathes: "It comes up for air. It has lungs!" }),
  dolphin: thing("dolphin", "dolphin", "mammal", "food:animals legs:0 skin:bare home:water", { breathes: "It comes up for air. It has lungs!" }),
  robin: thing("robin", "bird", "bird", "food:both"),
  owl: thing("owl", "owl", "bird", "food:animals lives:wood"),
  eagle: thing("eagle", "eagle", "bird", "food:animals"),
  duck: thing("duck", "duck", "bird", "food:both home:water lives:pond"),
  hen: thing("hen", "chicken", "bird", "food:both"),
  penguin: thing("penguin", "penguin", "bird", "food:animals flies:no", { food: "It eats fish." }),
  snake: thing("snake", "snake", "reptile", "food:animals legs:0"),
  lizard: thing("lizard", "lizard", "reptile", "food:animals", { food: "It eats insects." }),
  tortoise: thing("tortoise", "turtle", "reptile", "food:plants shell:yes"),
  crocodile: thing("crocodile", "crocodile", "reptile", "food:animals"),
  frog: thing("frog", "frog", "amphibian", "colour:green lives:pond", { food: "It eats insects and worms." }),
  goldfish: thing("fish", "tropical-fish", "fish", "food:both"),
  trout: thing("trout", "fish", "fish", "food:animals"),
  shark: thing("shark", "shark", "fish", "food:animals", { skin: "It has rough skin, with tiny scales.", young: "It has pups. It gives them no milk." }),
  bee: thing("bee", "honeybee", "insect", `food:plants ${FLIER} spot:sunny`, { food: "It drinks nectar from flowers." }),
  ant: thing("ant", "ant", "insect", "food:both"),
  butterfly: thing("butterfly", "butterfly", "insect", `food:plants ${FLIER} spot:sunny`, { food: "It drinks nectar from flowers." }),
  ladybird: thing("ladybird", "lady-beetle", "insect", `food:animals colour:red ${FLIER} lives:garden spot:sunny`, { food: "It eats tiny insects." }),
  fly: thing("fly", "fly", "insect", `food:both ${FLIER}`),
  spider: thing("spider", "spider", "arachnid", ""),
  scorpion: thing("scorpion", "scorpion", "arachnid", "lives:desert"),
  crab: thing("crab", "crab", "crustacean", "lives:sea"),
  lobster: thing("lobster", "lobster", "crustacean", ""),
  prawn: thing("prawn", "shrimp", "crustacean", ""),
  snail: thing("snail", "snail", "mollusc", "food:plants shell:yes breathes:lungs spot:damp", { legs: "It has no legs. It slides along on one slimy foot.", breathes: "It breathes air, through a hole in its side." }),
  octopus: thing("octopus", "octopus", "mollusc", "food:animals home:water lives:sea", { legs: "It has no legs. It has eight arms!" }),
  squid: thing("squid", "squid", "mollusc", "food:animals home:water", { legs: "It has no legs. It has arms!" }),
  worm: { name: "worm", icon: "worm", facts: facts(`${CREATURE} group:worm bones:no skin:soft breathes:skin young:tiny legs:0 body:rings food:plants spot:damp`), says: { food: "It eats dead leaves." } },

  daisy: thing("daisy", "daisy", "plant", "plant:flower leaf:flat lives:garden"),
  sunflower: thing("sunflower", "sunflower", "plant", "plant:flower leaf:flat colour:yellow", { time: "It has grown! And it turned to the light." }),
  tulip: thing("tulip", "tulip", "plant", "plant:flower leaf:flat"),
  rose: thing("rose", "rose", "plant", "plant:flower leaf:flat colour:red"),
  oak: thing("oak tree", "deciduous-tree", "plant", "plant:tree leaf:flat winter:drops lives:wood", { seeds: "It has tiny green flowers, and seeds inside acorns.", time: "It has grown, just a little." }),
  pine: thing("pine tree", "evergreen-tree", "plant", "plant:tree leaf:needles seeds:cones winter:keeps", { winter: "It's still green! Its leaves are needles.", time: "It has grown, just a little." }),
  cactus: thing("cactus", "cactus", "plant", "plant:flower leaf:spines winter:keeps lives:desert", { time: "It has grown, just a little." }),
  maple: thing("maple tree", "maple-leaf", "plant", "plant:tree leaf:flat winter:drops"),
  "apple-tree": thing("apple tree", undefined, "plant", "plant:tree leaf:flat winter:drops"),
  "holly-bush": thing("holly bush", undefined, "plant", "plant:bush leaf:flat winter:keeps", { winter: "It's still green! It has red berries, too." }),
  fern: thing("fern", undefined, "plant", "plant:fern leaf:flat seeds:spores"),
  moss: thing("moss", undefined, "plant", "plant:moss leaf:flat seeds:spores"),
  mushroom: { name: "mushroom", icon: "brown-mushroom", facts: facts("plant:not alive:living life:fungus time:grew past:living moves:no food:soaks seeds:spores legs:0 bones:no") },
  mould: { name: "mould", icon: "petri-dish", facts: facts("plant:not alive:living life:fungus time:grew past:living moves:no food:soaks seeds:spores legs:0 bones:no") },
  bacteria: { name: "bacteria", icon: "microbe", facts: facts("plant:not alive:living life:microbe time:grew past:living food:soaks legs:0 bones:no"), says: { time: "One has split into two, and into four!", food: "It soaks up food from what's around it." } },

  // the rest are for food chains
  grass: thing("grass", undefined, "plant", "plant:grass leaf:flat"),
  wheat: thing("wheat", "sheaf-of-rice", "plant", "plant:grass leaf:flat"),
  lettuce: thing("lettuce", "leafy-green", "plant", "plant:flower leaf:flat colour:green lives:garden"),
  carrot: thing("carrot", "carrot", "plant", "plant:flower leaf:flat"),
  pondweed: thing("pondweed", undefined, "plant", "plant:flower leaf:flat lives:pond"),
  seaweed: { name: "seaweed", facts: facts("alive:living time:grew food:light moves:no lives:sea") },
  apples: { name: "apple", icon: "red-apple", facts: facts("colour:red shape:round use:food") },
  milk: { name: "milk", icon: "glass-of-milk", facts: facts("use:food") },
  egg: { name: "egg", icon: "egg", facts: facts("use:food") },
  flour: { name: "flour", facts: facts("use:food") },
  bread: { name: "bread", icon: "bread", facts: facts("use:food") },
  acorns: { name: "acorn", icon: "chestnut", facts: facts("colour:brown") },
  berries: { name: "berry", icon: "blueberries", facts: facts("use:food") },
  zebra: thing("zebra", "zebra", "mammal", "food:plants lives:grass"),
  camel: thing("camel", "camel", "mammal", "food:plants lives:desert"),
  monkey: thing("monkey", "monkey", "mammal", "food:both lives:forest"),
  woodlouse: { name: "woodlouse", facts: facts(`${CREATURE} group:crustacean bones:no skin:hard breathes:gills legs:many food:plants spot:damp`), says: { food: "It eats dead leaves and old wood." } },
  dragonfly: thing("dragonfly", undefined, "insect", `food:animals lives:pond ${FLIER}`),
  lily: thing("water lily", "lotus", "plant", "plant:flower leaf:flat lives:pond"),
  squirrel: thing("squirrel", "chipmunk", "mammal", "food:both lives:wood"),
  otter: thing("otter", "otter", "mammal", "food:animals home:water"),
  seal: thing("seal", "seal", "mammal", "food:animals home:water lives:arctic"),
  "polar-bear": thing("polar bear", "polar-bear", "mammal", "food:animals lives:arctic"),
  child: thing("child", "child", "mammal", "food:both legs:2"),
  hawk: thing("hawk", "eagle", "bird", "food:animals"),
  blackbird: thing("blackbird", "blackbird", "bird", "food:both lives:garden"),
  caterpillar: thing("caterpillar", "bug", "insect", "food:plants", { skin: "It has soft skin." }),
  tadpole: thing("tadpole", undefined, "amphibian", "food:plants legs:0 lives:pond"),

  car: thing("car", "automobile", "object", "moves:yes made:metal squash:hard past:never", { food: "It needs petrol or a battery. But it never eats, and never grows.", past: "It was made in a factory." }),
  robot: thing("robot", "robot", "object", "moves:yes made:metal squash:hard past:never", { food: "It needs a battery. But it never eats.", past: "It was made in a factory." }),
  fire: thing("fire", "fire", "object", "moves:yes past:never", { food: "It uses up wood. But it can't feed itself.", time: "It has burnt out! It left no baby fires.", past: "It was just wood and heat." }),
  cloud: thing("cloud", "cloud", "object", "moves:yes past:never", { time: "It has rained, and it's gone.", past: "It was water in the air." }),
  bicycle: thing("bicycle", "bicycle", "object", "made:metal squash:hard past:never", { past: "It was made in a factory." }),
  teddy: thing("teddy", "teddy-bear", "object", "made:fabric squash:soft bend:bends shine:dull through:not touch:smooth colour:brown past:never", { past: "It was sewn, in a workshop." }),
  log: thing("log", "wood", "object", "alive:dead made:wood squash:hard bend:stiff shine:dull through:not touch:rough time:rots past:once roll:rolls", { past: "It was part of a tree." }),
  leaf: thing("fallen leaf", "fallen-leaf", "object", "alive:dead time:rots past:once bend:bends", { past: "It grew on a tree." }),
  bone: thing("bone", "bone", "object", "alive:dead past:once squash:hard", { past: "It was inside an animal." }),
  feather: thing("feather", "feather", "object", "alive:dead made:feather past:once squash:soft bend:bends shine:dull through:not touch:smooth", { past: "It grew on a bird." }),
  chair: thing("wooden chair", "chair", "object", "alive:dead made:wood squash:hard bend:stiff shine:dull through:not touch:smooth past:once", { past: "The wood was part of a tree." }),
  stone: thing("stone", "rock", "object", "alive:never made:rock squash:hard bend:stiff shine:dull through:not touch:rough past:never colour:grey", { past: "It came from a mountain." }),
  spoon: thing("spoon", "spoon", "object", "made:metal squash:hard bend:stiff shine:shiny through:not touch:smooth past:never", { past: "It was made from metal, out of the ground." }),
  key: thing("key", "key", "object", "made:metal squash:hard bend:stiff shine:shiny through:not touch:smooth past:never"),
  hammer: thing("hammer", "hammer", "object", "made:metal squash:hard bend:stiff shine:shiny through:not past:never"),
  coin: thing("coin", "coin", "object", "made:metal squash:hard bend:stiff shine:shiny through:not shape:round past:never"),
  bell: thing("bell", "bell", "object", "made:metal squash:hard shine:shiny through:not touch:smooth past:never"),
  jar: thing("jar", "jar", "object", "made:glass squash:hard bend:stiff shine:shiny through:clear touch:smooth past:never"),
  window: thing("window", "window", "object", "made:glass squash:hard bend:stiff shine:shiny through:clear touch:smooth shape:corners past:never"),
  tumbler: thing("glass", "tumbler-glass", "object", "made:glass squash:hard bend:stiff shine:shiny through:clear touch:smooth past:never"),
  goggles: thing("goggles", "goggles", "object", "made:plastic squash:hard shine:shiny through:clear past:never"),
  scarf: thing("scarf", "scarf", "object", "made:fabric squash:soft bend:bends shine:dull through:not past:never colour:red"),
  sponge: thing("sponge", "sponge", "object", "made:plastic squash:soft bend:bends shine:dull through:not past:never touch:rough"),
  brick: thing("brick", "brick", "object", "made:clay squash:hard bend:stiff shine:dull through:not touch:rough shape:corners solid:cuboid roll:slides past:never"),
  mirror: thing("mirror", "mirror", "object", "made:glass squash:hard bend:stiff shine:shiny through:not touch:smooth past:never", { through: "I can only see me! I can't see through it." }),
  ruler: thing("ruler", "straight-ruler", "object", "made:wood squash:hard bend:stiff shine:dull through:not touch:smooth past:once"),
  string: thing("ball of wool", "yarn", "object", "squash:soft bend:bends shine:dull through:not shape:round"),
  "shopping-bag": thing("shopping bag", undefined, "object", "made:plastic squash:soft bend:bends touch:smooth"),

  ball: thing("ball", "soccer-ball", "object", "shape:round solid:sphere roll:rolls use:not"),
  orange: thing("orange", "tangerine", "object", "shape:round solid:sphere roll:rolls use:food"),
  globe: thing("globe", "globe-showing-europe-africa", "object", "shape:round solid:sphere roll:rolls use:not"),
  book: thing("book", "blue-book", "object", "made:paper shape:corners solid:cuboid roll:slides use:not through:not touch:smooth"),
  gift: thing("present", "wrapped-gift", "object", "shape:corners solid:cube roll:slides use:not"),
  letter: thing("letter", "envelope", "object", "shape:corners use:not"),
  box: thing("box", "package", "object", "shape:corners solid:cuboid roll:slides use:not"),
  dice: thing("dice", "game-die", "object", "shape:corners solid:cube roll:slides use:not", { roll: "It tumbles, and stops." }),
  soap: thing("soap", "soap", "object", "shape:corners solid:cuboid roll:slides use:not"),
  tin: thing("tin", "canned-food", "object", "solid:cylinder roll:rolls use:food made:metal"),
  battery: thing("battery", "battery", "object", "solid:cylinder roll:rolls use:not"),
  candle: thing("candle", "candle", "object", "solid:cylinder roll:rolls use:not"),
  drum: thing("drum", "drum", "object", "solid:cylinder roll:rolls use:not"),

  "party-hat": thing("party hat", undefined, "object", "solid:cone use:not"),
  "traffic-cone": thing("traffic cone", undefined, "object", "solid:cone use:not"),
  tent: thing("tent", undefined, "object", "solid:prism use:not"),
  "chocolate-box": thing("chocolate box", undefined, "object", "solid:prism use:food"),
  "stone-pyramid": thing("old pyramid", undefined, "object", "solid:pyramid use:not"),
  "ice-cube": thing("ice cube", "ice", "object", "solid:cube use:not"),

  apple: thing("apple", "red-apple", "object", "colour:red use:food shape:round"),
  tomato: thing("tomato", "tomato", "object", "colour:red use:food shape:round"),
  strawberry: thing("strawberry", "strawberry", "object", "colour:red use:food"),
  "fire-engine": thing("fire engine", "fire-engine", "object", "colour:red use:not"),
  heart: thing("heart", "red-heart", "object", "colour:red use:not"),
  lemon: thing("lemon", "lemon", "object", "colour:yellow use:food"),
  banana: thing("banana", "banana", "object", "colour:yellow use:food"),
  cheese: thing("cheese", "cheese-wedge", "object", "colour:yellow use:food"),
  cucumber: thing("cucumber", "cucumber", "object", "colour:green use:food"),
  pear: thing("pear", "pear", "object", "colour:green use:food"),
  peas: thing("pea pod", "pea-pod", "object", "colour:green use:food"),
  clover: thing("clover", "four-leaf-clover", "object", "colour:green use:not"),

  granite: thing("granite", undefined, "object", "close:crystals scratch:never drip:stays made:rock"),
  sandstone: thing("sandstone", undefined, "object", "close:grains scratch:steel drip:soaks made:rock"),
  slate: thing("slate", undefined, "object", "close:sheets scratch:steel drip:stays made:rock"),
  chalk: thing("chalk", undefined, "object", "close:powder scratch:nail drip:soaks made:rock"),
  marble: thing("marble", undefined, "object", "close:crystals scratch:steel drip:stays made:rock"),
  basalt: thing("basalt", undefined, "object", "close:crystals scratch:never drip:stays made:rock", { close: "I can see crystals. But they're very, very small." }),
};
/** Mystery files: the clues, and no picture. */
const FILES: Record<string, Thing> = {
  "file-1": thing("animal 1", undefined, "reptile", "food:animals legs:0"),
  "file-2": thing("animal 2", undefined, "mammal", "food:animals", { young: "It lays eggs. Then it feeds its babies milk!", skin: "It has thick fur. And it has a beak!" }),
  "file-3": thing("animal 3", undefined, "fish", "food:plants"),
  "file-4": thing("animal 4", undefined, "amphibian", "", { skin: "It has smooth, damp skin, and a long tail." }),
  "file-5": thing("animal 5", undefined, "mammal", "food:animals legs:2 wings:yes flies:yes", { skin: "It has fur. And its wings are made of skin!" }),
  "file-6": thing("animal 6", undefined, "bird", "food:animals flies:no", { legs: "It has two short legs, and its wings are flippers!" }),
};
Object.assign(THINGS, FILES);

/** Rocks to look at: grey-stripy-round, brown-plain-jagged and so on. */
export const ROCK_LOOKS = { colour: ["grey", "brown", "white"], pattern: ["plain", "stripy", "spotty"], shape: ["round", "jagged"] } as const;
/** The ids of those rocks. A rock's name leaves out its shape, for the child to see. */
export const ROCKS = new Set<string>();
for (const colour of ROCK_LOOKS.colour)
  for (const pattern of ROCK_LOOKS.pattern)
    for (const shape of ROCK_LOOKS.shape) {
      const id = `${colour}-${pattern}-${shape}`;
      THINGS[id] = thing(`${colour} ${pattern} rock`, undefined, "object", `colour:${colour} pattern:${pattern} shape:${shape} made:rock squash:hard`);
      ROCKS.add(id);
    }

/** Flat shapes, and solids. A real thing in the shape of a solid does what that solid does, unless it says otherwise. */
for (const [id, flat] of Object.entries(FLATS)) {
  const found = factsOf(flat);
  const kind = found.sides === "4" && found.corners === "all" ? { flat: found.equal === "yes" ? "square" : "oblong" } : { flat: "other" };
  THINGS[id] = { name: flat.name, facts: { ...found, ...kind } };
}
for (const [id, { facts: own }] of Object.entries(SOLIDS)) {
  THINGS[id] = { name: id.replace("-", " "), facts: { solid: id, room: "space", ...facts(own) } };
  for (const t of Object.values(THINGS)) if (t.facts.solid === id) t.facts = { ...THINGS[id].facts, ...t.facts };
}
THINGS.cylinder.says = { stack: "It stays, when I stand it on its flat end." };
THINGS.cone.says = { roll: "It rolls round in a circle!" };

export const THING_NAMES = Object.keys(THINGS);
export const ASK_NAMES = Object.keys(ASKS);

/** Yes or no; undefined if it can't be told, or if people would say different things. */
export function answers(id: string, ask: string): boolean | undefined {
  const { of, is: yes } = ASKS[ask];
  const fact = THINGS[id].facts[of];
  return fact === undefined ? undefined : yes.includes(fact);
}
/** What is found out by looking at something in this way. */
export function finds(id: string, look: string): string | undefined {
  const { facts: f, says } = THINGS[id];
  const usual: Record<string, string> = LOOKS[look as LookName].says;
  return f[look] === undefined ? undefined : (says?.[look as LookName] ?? usual[f[look]]);
}
