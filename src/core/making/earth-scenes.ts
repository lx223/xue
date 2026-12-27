// More places for the living lab: how rocks, fossils, land and soil are made, one step at a time. See living.ts.
import type { Scene } from "./living";

const ROCKS = ["melted", "igneous", "bits", "sedimentary", "metamorphic"];
/** The rock is this now, and nothing else. */
const turn = (to: string) => `${ROCKS.filter((x) => x !== to).map((x) => `!${x}`).join(" ")} ${to}`;
const AGES = "⌛ Millions of years";
const WEAR = "🌧️ Wear the rock away";

export const EARTH = {
  rock: {
    start: "melted",
    hint: "Deep down, rock is so hot that it has melted!",
    acts: {
      cool: { label: "❄️ Cool it down", not: [["!melted", "It's cold and hard already."]], then: [["", turn("igneous"), "It goes hard, and crystals grow in it. Granite was made like this!"]] },
      crumble: { label: "🌧️ Rain, ice and wind", not: [["melted", "Hiss! It's much too hot. The rain turns to steam."], ["bits", "It's in tiny bits already."]], then: [["", turn("bits"), "Very, very slowly, it crumbles into sand and mud."]] },
      layers: { label: "🧱 Pile up and squash", not: [["melted", "It's hot and runny. You need loose bits to make layers."], ["!bits", "It's solid rock. You need loose bits to make layers."]], then: [["", turn("sedimentary"), "Layer on layer, squashed until they stick. Sandstone was made like this!"]] },
      bake: { label: "🔥 Heat and squeeze", not: [["melted", "It has melted already!"], ["bits", "These are loose bits. They have to become a rock first."], ["metamorphic", "It has changed already. Any hotter, and it will melt!"]], then: [["", turn("metamorphic"), "It gets very hot, but it doesn't melt. It changes into a new rock!"]] },
      melt: { label: "🌋 Melt it", not: [["melted", "It has melted already!"]], then: [["", turn("melted"), "It gets so hot that it's runny again!"]] },
    },
  },
  fossil: {
    start: "alive",
    hint: "A fish swims in the sea, millions of years ago.",
    acts: {
      sink: { label: "🐟 It dies and sinks", not: [["!alive", "It's at the bottom already."]], then: [["", "!alive floor", "Down it goes, to the bottom of the sea."]] },
      week: { label: "📅 Wait a week", not: [["alive", "It's still swimming about."], ["gone", "There's nothing left!"], ["buried", "A week is much too short. It's still only a bone in the mud."], ["!floor", "A week is nothing to a rock!"]], then: [["", "!floor gone", "Crabs eat it, and the waves scatter its bones. Nothing is left!"]] },
      mud: { label: "🟤 Cover it in mud", not: [["alive", "Swish! It swims away from the mud."], ["gone", "There's nothing left to cover."], ["!floor", "It's covered already."]], then: [["", "!floor buried", "Mud and sand cover it, so nothing can eat it. The soft parts rot."]] },
      ages: { label: AGES, not: [["alive", "No fish lives that long!"], ["gone", "There's nothing left!"], ["found", "It has waited long enough!"], ["stone", "It's a fossil already, deep in the rock."]], then: [["floor", "!floor gone", "Nothing covered it, so it was eaten and washed away long ago."], ["", "!buried stone", "The mud turns to rock. Minerals take the place of the bones."]] },
      lift: { label: "⛰️ Push the land up", not: [["!stone", "There's no rock under here to push up yet."], ["high", "It's high up already."]], then: [["", "high", "Very slowly, the sea floor is pushed up. Now it's a hill!"]] },
      wear: { label: WEAR, not: [["found", "You can see it already!"], ["!stone", "There's no rock here to wear away."]], then: [["", "!stone found", "Bit by bit, the rock wears away. Look, a fossil!"]] },
    },
  },
  footprint: {
    start: "mud",
    hint: "Soft wet mud, millions of years ago.",
    acts: {
      step: { label: "🦖 A dinosaur walks by", not: [["!mud", "It has walked by already."]], then: [["", "!mud print", "Squelch! It leaves a deep footprint."]] },
      wave: { label: "🌊 A big wave", not: [["mud", "Splash! It's only wet mud."], ["gone", "The footprint has gone already."], ["!print", "It's covered up. The wave can't reach it."]], then: [["dry", "dry", "The mud is baked hard, so the footprint stays!"], ["", "!print gone", "Oh no! The wave washes the footprint away."]] },
      sun: { label: "☀️ Bake it in the sun", not: [["mud", "Nobody has walked here yet."], ["gone", "The footprint has gone."], ["dry", "It's hard already."]], then: [["", "dry", "The mud dries out, and goes hard."]] },
      cover: { label: "🟤 Cover it in sand", not: [["mud", "Nobody has walked here yet."], ["gone", "The footprint has gone."], ["!print", "It's covered already."], ["!dry", "It's still soft! The sand squashes it flat."]], then: [["", "!print buried", "Sand fills the footprint, layer on layer."]] },
      ages: { label: AGES, not: [["mud", "Nobody has walked here yet."], ["gone", "There's nothing left!"], ["!buried", "Nothing is covering it, so it would wear away."]], then: [["", "!buried stone", "The mud and the sand turn to rock."]] },
      wear: { label: WEAR, not: [["found", "You can see it already!"], ["!stone", "There's no rock here to wear away."]], then: [["", "!stone found", "Bit by bit, the rock wears away. A footprint, in stone!"]] },
    },
  },
  mountain: {
    start: "solid",
    hint: "A mountain of solid rock, with one tiny crack.",
    acts: {
      day: { label: "👀 Watch all day", not: [["", "You watch until bedtime. Nothing seems to change!"]], then: [] },
      rain: { label: "🌧️ Rain", not: [["wet", "The crack is full of water already."], ["!solid", "Splash! The rock has broken already."]], then: [["", "wet", "Water runs into the crack."]] },
      freeze: { label: "❄️ Freezing nights", not: [["!solid", "The rock has broken already."], ["!wet", "Brr! But the crack is dry, so nothing happens."]], then: [["wide", "!solid !wet !wide loose", "Crack! After many winters, the rock breaks into pieces."], ["", "!wet wide", "The water turns to ice. Ice takes up more room, and pushes the crack wider!"]] },
      river: { label: "🌊 A river", not: [["solid", "It rushes past. The rock is too big to move!"], ["!loose", "It has carried all the bits away already."]], then: [["", "!loose carried", "The river rolls the pieces along. They bump, and get smaller and rounder."]] },
      slow: { label: "🏖️ The river slows", not: [["!carried", "It isn't carrying any bits yet."]], then: [["", "!carried dropped", "It can't carry them now, so it drops them. A new beach!"]] },
      volcano: { label: "🌋 A volcano", not: [["hill", "Boom! It has made a new hill already."]], then: [["", "hill", "Boom! In one day, there's a new hill of ash and lava."]] },
    },
  },
  soil: {
    start: "rock",
    hint: "Bare rock. Nothing can grow here!",
    acts: {
      crumble: { label: "🌧️ Rain, ice and wind", not: [["bits", "There are lots of tiny bits already."]], then: [["", "!rock bits", "Very slowly, the rock crumbles into stones, sand and clay."]] },
      leaves: { label: "🍂 Leaves fall", not: [["litter", "There's a thick pile of leaves already."]], then: [["", "litter", "Down they come! Dead leaves cover the ground."]] },
      rot: { label: "🪱 Worms and time", not: [["!litter", "There's nothing here for the worms to eat."], ["!bits", "Worms can't live in solid rock!"]], then: [["", "!litter humus", "The leaves rot, and the worms mix them in. Dark, crumbly soil!"]] },
      plant: { label: "🌱 Plant a seed", not: [["plant", "It's growing well already."], ["!bits", "The roots can't push into solid rock!"], ["!humus", "It sprouts, but it stays small and pale. It needs richer soil."]], then: [["", "plant", "The roots push down, and up it grows!"]] },
    },
  },
} satisfies Record<string, Scene>;
