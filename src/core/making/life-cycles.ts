// More places for the living lab: lives that go round, from an egg or a seed to a grown-up that starts it all again. See living.ts.
import type { Scene } from "./living";

const LAY = "🥚 Lay eggs";
const HATCH = "🐣 Hatch";
const WINGS = "🪽 Grow wings";

export const CYCLES = {
  butterfly: {
    start: "egg",
    hint: "A tiny egg on a leaf. What happens first?",
    acts: {
      hatch: { label: HATCH, not: [["!egg", "It came out of its egg long ago."]], then: [["", "!egg caterpillar", "Out wriggles a tiny caterpillar, and it's hungry!"]] },
      eat: { label: "🍃 Eat leaves", not: [["egg", "An egg can't eat!"], ["chrysalis", "It doesn't eat in there. It's busy changing."], ["butterfly", "A butterfly can't chew. It sips nectar through a straw!"], ["big", "It's full up, and as big as it can get."]], then: [["", "big", "Munch, munch! It grows and grows."]] },
      chrysalis: { label: "🌿 Make a chrysalis", not: [["egg", "It's still an egg. It has to hatch first."], ["chrysalis", "It's in there now."], ["butterfly", "It has done that already."], ["!big", "It's too small! It needs lots of food first."]], then: [["", "!caterpillar !big chrysalis", "It hangs up, inside a hard case. Its whole body is changing!"]] },
      wings: { label: WINGS, not: [["egg", "There's no butterfly in there yet!"], ["caterpillar", "It tries and tries. No wings! Its whole body has to change first."], ["butterfly", "It has four lovely wings already."]], then: [["", "!chrysalis butterfly", "Out it climbs. It dries its new wings, and flies!"]] },
      lay: { label: LAY, not: [["!butterfly", "Only a grown-up butterfly can lay eggs."]], then: [["", "!butterfly egg round", "She lays her eggs on a leaf. And round it goes again!"]] },
    },
  },
  frog: {
    start: "spawn",
    hint: "Frogspawn! Each dot in the jelly is an egg.",
    acts: {
      hatch: { label: HATCH, not: [["!spawn", "It has hatched already."]], then: [["", "!spawn tadpole gills tail", "A tadpole wriggles out! It has a tail, and gills to breathe in water."]] },
      legs: { label: "🦵 Grow legs", not: [["spawn", "It's only a dot in the jelly. It has to hatch first."], ["!tadpole", "It has four legs already."]], then: [["", "!tadpole froglet", "Back legs first, and then front legs. Now it's a froglet!"]] },
      lungs: { label: "🫁 Grow lungs", not: [["spawn", "It's only a dot in the jelly. It has to hatch first."], ["tadpole", "Not yet. It lives under the water. Legs come first."], ["!gills", "It has lungs already."]], then: [["", "!gills lungs", "Lungs take the place of its gills. Now it can breathe air!"]] },
      tail: { label: "✨ Lose the tail", not: [["spawn", "It's only a dot in the jelly. It has to hatch first."], ["tadpole", "It needs its tail to swim! It has no legs yet."], ["!tail", "The tail has gone already."]], then: [["", "!tail", "The tail shrinks away, bit by bit. It doesn't drop off!"]] },
      hop: { label: "🌱 Hop onto land", not: [["spawn", "It's only a dot in the jelly! It has no legs and no lungs."], ["frog", "It's on land already."], ["tadpole", "It has no legs! It can only swim."], ["gills", "It can't breathe out here! It still has gills."], ["tail", "That long tail gets in the way."]], then: [["", "!froglet frog", "Hop! It's a frog, out on land at last."]] },
      lay: { label: LAY, not: [["!frog", "Only a grown-up frog can lay eggs."]], then: [["", "!frog !lungs spawn round", "She goes back to the pond, and lays her frogspawn. Round it goes!"]] },
    },
  },
  grasshopper: {
    start: "egg",
    hint: "A grasshopper's egg, in the ground. What happens first?",
    acts: {
      hatch: { label: HATCH, not: [["!egg", "It came out of its egg long ago."]], then: [["", "!egg nymph", "Out hops a nymph! It looks like a tiny grasshopper with no wings."]] },
      shed: { label: "👕 Shed its skin", not: [["egg", "It's still an egg. It has to hatch first."], ["adult", "It has finished growing."], ["big", "It's big enough now. Next time, it gets its wings!"]], then: [["", "big", "Its skin is too tight, so out it climbs, a bit bigger."]] },
      chrysalis: { label: "🌿 Make a chrysalis", not: [["egg", "It's still an egg. It has to hatch first."], ["adult", "It's a grown-up now, and it never needed one!"], ["", "It never makes one! It looks like a grasshopper already."]], then: [] },
      wings: { label: WINGS, not: [["egg", "It's still an egg. It has to hatch first."], ["adult", "It has its wings already."], ["!big", "It's too small! It has to grow and shed its skin first."]], then: [["", "!nymph !big adult", "One last new skin, and this time it has wings!"]] },
      lay: { label: LAY, not: [["!adult", "Only a grown-up grasshopper can lay eggs."]], then: [["", "!adult egg round", "She lays her eggs in the ground. And round it goes again!"]] },
    },
  },
  hen: {
    start: "cell",
    hint: "Inside a hen there's an egg cell, and it's tiny!",
    acts: {
      join: { label: "🔬 Join a sperm cell", not: [["joined", "They've joined already."], ["egg", "Too late! There's a hard shell round it now."], ["!cell", "That happens inside a hen, before the egg is laid."]], then: [["", "joined", "The two cells join. That's the very first cell of a chick!"]] },
      lay: { label: "🥚 Lay the egg", not: [["egg", "It's laid already."], ["chick", "A chick can't lay eggs. It has to grow up first."]], then: [["cell", "!cell egg", "Plop! There's an egg, with a hard shell round it."], ["", "!hen egg joined round", "She lays an egg of her own. And round it goes!"]] },
      warm: { label: "🪹 Keep it warm", not: [["!egg", "There's no egg to sit on."], ["ready", "It's been warm for long enough. Tap, tap! What's that?"], ["empty", "It's been warm for weeks. There's no chick in there!"]], then: [["joined", "ready", "Three weeks go by. A chick has grown inside!"], ["", "empty", "Three weeks go by. No chick is growing in there!"]] },
      hatch: { label: HATCH, not: [["!egg", "There's no egg here."], ["empty", "Nothing hatches. This egg cell never joined with a sperm cell."], ["!ready", "Not yet! A chick has to grow in there first, all cosy and warm."]], then: [["", "!egg !joined !ready chick", "Crack! Out comes a fluffy chick."]] },
      grow: { label: "🌾 Eat and grow", not: [["cell", "An egg cell can't eat!"], ["egg", "An egg can't eat!"], ["hen", "She's fully grown already."]], then: [["", "!chick hen", "It eats and eats, and grows big feathers. Now she's a hen!"]] },
    },
  },
  person: {
    start: "baby",
    hint: "Hello, baby! What can you do?",
    acts: {
      years: {
        label: "⏳ Let years go by",
        not: [["old", "Older adults keep changing too, very slowly."]],
        then: [
          ["baby", "!baby toddler", "Now it's a toddler, who says new words every day!"],
          ["toddler", "!toddler child", "Now it's a child, off to school!"],
          ["child", "!child teen", "Now it's a teenager. Teenagers grow fast!"],
          ["teen", "!teen adult", "Now it's an adult. Adults have stopped getting taller."],
          ["", "!adult old", "Grey hair and a few wrinkles! Bodies keep changing, very slowly."],
        ],
      },
      younger: { label: "🍼 Be a baby again", not: [["baby", "This is a baby now!"], ["", "Time only goes one way. Nobody turns back into a baby!"]], then: [] },
      walk: { label: "👣 Walk", not: [["baby", "Wobble, wobble, bump! Those legs aren't strong enough yet."]], then: [["toddler", "walks", "One step, two steps, three!"], ["", "walks", "Easy! Off we go."]] },
      read: { label: "📖 Read a book", not: [["baby", "Chew, chew! That's not how you read a book."], ["toddler", "The pictures are fun. But the words are still a puzzle."]], then: [["", "reads", "Every word, all alone! What a good story."]] },
      drive: { label: "🚗 Drive a car", not: [["teen", "Not yet! You have to be 17 to learn."], ["!adult !old", "No way! You have to be 17 to learn."]], then: [["", "drives", "Seat belt on, and off we go!"]] },
    },
  },
  flower: {
    start: "seed",
    hint: "An apple seed, in the ground.",
    acts: {
      sprout: { label: "🌧️ Rain and warmth", not: [["!seed", "It has sprouted already."]], then: [["", "!seed sprout", "A tiny root pokes out, and then a shoot!"]] },
      grow: { label: "☀️ Sun on its leaves", not: [["seed", "It's under the ground. It has no leaves yet!"], ["!sprout", "It's a big tree already."]], then: [["", "!sprout tree", "A few years go by, and it's an apple tree!"]] },
      bloom: { label: "🌸 Open a flower", not: [["seed", "A seed can't do that! It has to grow first."], ["sprout", "It's much too small. It has to grow first."], ["!tree", "The flower has opened already."]], then: [["", "!tree flower", "The petals open. They're bright, and there's sweet nectar inside!"]] },
      frost: { label: "❄️ Send a frost", not: [["frozen", "Brr! The petals have gone already."], ["pollen", "You're too late. The pollen has got there!"], ["!flower", "There are no petals to spoil."]], then: [["", "!dusty frozen", "Brr! All the petals turn brown and drop off."]] },
      bee: { label: "🐝 Fly to a flower", not: [["!flower", "The bee flies past. There's no flower here."], ["frozen", "The bee flies past. No petals, and no nectar!"], ["pollen", "This flower has its pollen already."]], then: [["dusty", "!dusty pollen", "Some of the yellow dust rubs off on the sticky top!"], ["", "dusty", "A sip of nectar! Yellow dust sticks to the bee's fur."]] },
      join: { label: "🔬 Grow a tiny tube", not: [["!flower", "There's no flower here."], ["!pollen", "There's no pollen on the sticky top."], ["joined", "The two cells have joined already."]], then: [["", "joined", "A tube grows down from the pollen. Two tiny cells join!"]] },
      fruit: { label: "🍎 Swell into a fruit", not: [["fruit", "It's a fruit already."], ["frozen", "Nothing swells. No bee came, so there's no pollen!"], ["!flower", "There's no flower here."], ["!pollen", "Nothing swells. This flower has had no pollen!"], ["!joined", "Nothing swells. The pollen is still up at the top!"]], then: [["", "!flower !pollen !joined fruit", "The bottom of the flower swells up, with seeds inside!"]] },
      spread: { label: "🐦 Let a bird eat it", not: [["!fruit", "There's no fruit here, so there are no seeds."]], then: [["", "!fruit seed round", "The bird drops the seeds, far away. And round it goes!"]] },
    },
  },
  cone: {
    start: "shut",
    hint: "Little pollen cones, and a big green seed cone.",
    acts: {
      bee: { label: "🐝 Call a bee", not: [["", "The bee flies past. A cone has no petals and no nectar!"]], then: [] },
      wind: { label: "💨 Let the wind blow", not: [["gone", "All the seeds have flown away."], ["seeds shut", "The cone is shut tight. The seeds can't get out!"], ["pollen !seeds", "There's pollen on the big cone already. Now it takes time."]], then: [["open", "gone !seeds", "Whee! Seeds with wings spin away on the wind."], ["", "pollen", "A yellow cloud! The wind blows pollen onto the big cone."]] },
      wait: { label: "⏳ Wait two years", not: [["gone", "All the seeds have flown away."], ["seeds", "The seeds are ripe already."], ["!pollen", "It stays empty. No pollen, so no seeds!"]], then: [["", "seeds", "Slowly, seeds grow on the scales. Each one has a wing."]] },
      dry: { label: "☀️ Dry day", not: [["open", "It's wide open already."], ["!seeds", "It stays shut. It isn't ripe yet."]], then: [["", "!shut open", "The scales dry out, and the cone opens up!"]] },
      wet: { label: "🌧️ Wet day", not: [["shut", "It's shut tight already."]], then: [["", "!open shut", "The scales get wet, and close up tight."]] },
    },
  },
} satisfies Record<string, Scene>;
