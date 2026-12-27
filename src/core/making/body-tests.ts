// More tests for the bench: how a body works, and what keeps it well. The numbers are chosen to be clear.
import type { Rig } from "./experiment";

const PULSE: Record<string, number> = { rest: 76, walk: 96, ball: 124, run: 142 };
const FITS: Record<string, { best: string; well: string }> = {
  incisor: { best: "slice", well: "Snip! It slices a neat bite, like scissors." },
  canine: { best: "tear", well: "It holds on tight, and tears the meat." },
  molar: { best: "grind", well: "Crunch! It's as flat and bumpy as a millstone." },
};
const TRIES: Record<string, Record<string, string>> = {
  incisor: { tear: "It's too flat and thin to grip this.", grind: "It cuts the seeds in two. But it can't crush them." },
  canine: { slice: "It pokes a hole in the apple. That's not a bite!", grind: "The seeds roll away from the sharp point." },
  molar: { slice: "It's too wide to slice. It just squashes the apple.", tear: "It's too flat to grip. The meat slips out." },
};
const GERMS: Record<string, number> = { nothing: 100, rinse: 70, quick: 40, long: 4 };
const SENSES: Record<string, { sense: string; says: string }> = {
  music: { sense: "ears", says: "La la la! Your ears hear the music." },
  rainbow: { sense: "eyes", says: "Red, yellow, blue! Your eyes see the colours." },
  flower: { sense: "nose", says: "Mmm! Your nose smells the flower." },
  lemon: { sense: "tongue", says: "Ooh, sour! Your tongue tastes the lemon." },
  ice: { sense: "skin", says: "Brr! Your skin feels the cold." },
};
const MISSES: Record<string, string> = { ears: "Your ears hear nothing.", eyes: "Your eyes can't tell you that.", nose: "Sniff, sniff. Your nose can't tell you that.", tongue: "Your tongue can't tell you that.", skin: "Your skin can't tell you that." };
const LEAKS: Record<string, Record<string, [value: number, says: string]>> = {
  thick: { heart: [9, "The wall stretches with each push, and it holds!"], back: [6, "It works, but it's thicker than it needs to be."], share: [0, "The wall is much too thick. No oxygen gets out!"] },
  thin: { heart: [2, "Splat! The push is too strong for this wall."], back: [9, "A gentle push, so a thinner wall will do. Valves stop it from slipping back."], share: [1, "Hardly any oxygen gets through this wall."] },
  one: { heart: [0, "Splat! It bursts at once."], back: [1, "It's far too narrow. Only a trickle gets through."], share: [9, "Oxygen slips through the wall, to the muscle!"] },
};

const YES = { yes: "yes", no: "no" };

export const BODY_TESTS = {
  pet: {
    dials: { who: { name: "The pet", options: { rabbit: "a rabbit", goldfish: "a goldfish" } }, food: { name: "Food", options: YES }, water: { name: "Water", options: YES }, air: { name: "Fresh air", options: YES } },
    measures: "Things it needs that it has",
    most: 3,
    read: ({ food, water, air }) => [{ value: [food, water, air].filter((x) => x === "yes").length, unit: "" }],
    says: ({ who, food, water, air }) => {
      if (air === "no") return who === "goldfish" ? "It can't breathe! Its gills take oxygen from fresh water." : "Quick, let some air in! It can't breathe.";
      if (water === "no") return who === "goldfish" ? "A fish can't live without water! Put some in, quick." : "It's very thirsty.";
      return food === "no" ? "It's hungry! It has no energy to play." : "It has all that it needs. It's happy and well!";
    },
  },
  sense: {
    dials: {
      thing: { name: "What is it?", options: { music: "music", rainbow: "a rainbow", flower: "a flower's smell", lemon: "the taste of lemon", ice: "how cold ice is" } },
      part: { name: "Use your", options: { eyes: "eyes", ears: "ears", nose: "nose", tongue: "tongue", skin: "skin" } },
    },
    measures: "What happened",
    most: 1,
    read: ({ thing, part }) => [{ value: SENSES[thing].sense === part ? 1 : 0, unit: "" }],
    says: ({ thing, part }) => (SENSES[thing].sense === part ? SENSES[thing].says : MISSES[part]),
  },
  pulse: {
    dials: { move: { name: "First", options: { rest: "stand still", walk: "walk", ball: "bounce a ball", run: "run fast" } }, wait: { name: "Then rest for", options: { 0: "no time", 1: "1 minute", 5: "5 minutes" } }, heart: { name: "The heart is", options: { usual: "not very fit", fit: "very fit" } } },
    measures: "Heartbeats in 1 minute",
    most: 150,
    read: ({ move, wait, heart }) => {
      const still = heart === "fit" ? 60 : PULSE.rest;
      const up = (PULSE[move] - PULSE.rest) * (heart === "fit" ? 0.8 : 1);
      return [{ value: Math.round(still + up * (wait === "0" ? 1 : wait === "1" ? 0.5 : 0)), unit: "" }];
    },
    says: ({ move, wait, heart }) => (move === "rest" ? (heart === "fit" ? "Slow and strong. Each beat pumps lots of blood." : "Boom, boom. A nice steady beat.") : wait === "0" ? "Boom-boom-boom! It beats fast, and you puff." : wait === "1" ? "It's slowing down. The muscles still need extra oxygen." : "It's back to where it was."),
  },
  arm: {
    dials: { biceps: { name: "The muscle on top", options: { pull: "pulls", relax: "relaxes" } }, triceps: { name: "The muscle underneath", options: { pull: "pulls", relax: "relaxes" } } },
    measures: "How far the arm bends",
    most: 100,
    read: ({ biceps, triceps }) => [{ value: biceps === triceps ? (biceps === "pull" ? 50 : 20) : biceps === "pull" ? 100 : 0, unit: "" }],
    says: ({ biceps, triceps }) => (biceps === triceps ? (biceps === "pull" ? "They both pull! The arm is stiff, and it shakes." : "Nobody is pulling. The arm just hangs.") : biceps === "pull" ? "The biceps gets short and fat. It pulls the arm up!" : "The triceps pulls. The arm goes straight!"),
  },
  bones: {
    dials: { gone: { name: "Take away", options: { none: "nothing", skull: "the skull", ribs: "the ribs", all: "all the bones" } }, test: { name: "Then", options: { stand: "stand up", head: "head a ball", hug: "have a big hug" } } },
    measures: "What happened",
    most: 1,
    read: ({ gone, test }) => [{ value: gone === "all" || (gone === "skull" && test === "head") || (gone === "ribs" && test === "hug") ? 0 : 1, unit: "" }],
    says: ({ gone, test }) => {
      if (gone === "all") return test === "stand" ? "Flop! There's nothing to hold you up." : "You're a floppy heap on the floor!";
      if (gone === "skull" && test === "head") return "Ouch! There's nothing round your brain.";
      if (gone === "ribs" && test === "hug") return "Ooh! There's nothing round your heart and lungs.";
      return test === "stand" ? "Up you get! Your backbone holds you up." : test === "head" ? "Bonk! Your skull is like a helmet." : "Squeeze! Your ribs are like a cage. Your heart is safe.";
    },
  },
  teeth: {
    dials: { tooth: { name: "The tooth", options: { incisor: "flat and sharp", canine: "long and pointed", molar: "wide and bumpy" } }, food: { name: "The job", options: { slice: "bite an apple", tear: "tear some meat", grind: "crush some seeds" } } },
    measures: "How well it works",
    most: 10,
    read: ({ tooth, food }) => [{ value: FITS[tooth].best === food ? 9 : 2, unit: "" }],
    says: ({ tooth, food }) => (FITS[tooth].best === food ? FITS[tooth].well : TRIES[tooth][food]),
  },
  germs: {
    dials: { wash: { name: "Wash your hands", options: { nothing: "not at all", rinse: "with water", quick: "with soap, for 5 seconds", long: "with soap, for 20 seconds" } } },
    measures: "Germs left",
    most: 100,
    read: ({ wash }) => [{ value: GERMS[wash], unit: "" }],
    says: ({ wash }) => (wash === "nothing" ? "The hands look clean. But they're covered in germs!" : wash === "rinse" ? "Water alone leaves lots of germs behind." : wash === "quick" ? "Better! But there are still germs between the fingers." : "Nearly all gone! Soap needs time to work."),
  },
  plate: {
    dials: {
      starch: { name: "Pasta or bread", options: { none: "none", some: "some", lots: "lots" } },
      protein: { name: "Beans or fish", options: { none: "none", some: "some", lots: "lots" } },
      veg: { name: "Fruit and veg", options: { none: "none", some: "some", lots: "lots" } },
      milk: { name: "Milk or yoghurt", options: { none: "none", some: "some" } },
    },
    measures: "Jobs that get done, out of 4",
    most: 4,
    read: (set) => [{ value: 4 - lacks(set).length, unit: "" }],
    says: (set) => lacks(set)[0] ?? (set.veg !== "lots" || set.protein === "lots" ? "Every job gets done! Even better with lots of fruit and veg, and just some beans or fish." : "A balanced plate! Every job gets done."),
  },
  vessel: {
    dials: { wall: { name: "The wall of the tube", options: { thick: "thick and stretchy", thin: "thinner, with valves", one: "thinner than a hair" } }, job: { name: "The job", options: { heart: "carry blood out of the heart", back: "carry blood back to the heart", share: "let oxygen out to a muscle" } } },
    measures: "How well it works",
    most: 10,
    read: ({ wall, job }) => [{ value: LEAKS[wall][job][0], unit: "" }],
    says: ({ wall, job }) => LEAKS[wall][job][1],
  },
} satisfies Record<string, Rig>;

/** What this plate can't do, the most important first. */
function lacks({ starch, protein, veg, milk }: Record<string, string>): string[] {
  const out: string[] = [];
  if (starch === "none") out.push("No energy! You'd soon feel tired.");
  if (protein === "none") out.push("There's nothing here to help you grow and mend.");
  if (veg === "none") out.push("There are hardly any vitamins, and not much fibre.");
  if (milk === "none") out.push("Your bones and teeth need more than this.");
  return out;
}
