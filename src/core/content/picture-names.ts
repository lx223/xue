// Names of the early-years picture set and its colours (drawings: src/visuals/pictures.tsx).
// Kept in core so pack schemas and types don't depend on the renderer.

/** Everyday technology (drawings: src/visuals/pictures-tech.tsx). */
export const TECH_PICTURE_NAMES = [
  "tablet", "laptop", "phone", "desktop", "keyboard", "mouse", "camera", "printer", "robot", "headphones",
  "microphone", "speaker", "television", "washer", "microwave", "remote", "trafficlight", "till", "torch", "padlock",
  "envelope", "folder", "router", "server", "calculator",
] as const;
export type TechPictureName = (typeof TECH_PICTURE_NAMES)[number];

export const PICTURE_NAMES = [
  "apple", "banana", "pear", "orange", "strawberry", "cherry", "grapes", "carrot", "cake", "cookie",
  "egg", "sweet", "cat", "dog", "fish", "bird", "duck", "frog", "ladybird", "bee",
  "rabbit", "snail", "teddy", "ball", "kite", "block", "drum", "balloon", "car", "bus",
  "boat", "train", "plane", "bike", "rocket", "cup", "sock", "shoe", "hat", "book",
  "pencil", "spoon", "key", "clock", "door", "window", "sandwich", "plate", "tin", "dice",
  "box", "partyhat", "icecream", "table", "chair", "bed", "jug", "bottle", "bucket", "bowl",
  "flower", "leaf", "tree", "sun", "cloud", "raindrop", "snowflake", "umbrella", "snowman", "counter",
  "cube", "circle", "square", "triangle", "rectangle", "oval", "star", "heart",
  "hoop", // round 9: a sorting hoop seen from above (colour + texture; put pictures inside with picture_scene)
  ...TECH_PICTURE_NAMES,
] as const;
export type PictureName = (typeof PICTURE_NAMES)[number];

/** Colours always come with a texture and can be named in words, so colour is never the only cue. */
export const COLOUR_NAMES = ["red", "blue", "yellow", "green", "orange", "purple", "pink", "brown", "black", "white"] as const;
export type ColourName = (typeof COLOUR_NAMES)[number];
