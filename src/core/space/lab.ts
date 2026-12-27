// The space lab: nine small models of the sky and of space. Each has a dial that the child moves (the time, a distance, a place on a path) and
// some switches. What can be seen at each moment is worked out here; how it looks is in src/space3d/pictures.ts.
import { s } from "../schema";
import { CONSTELLATIONS, type Constellation } from "./constellations";
import { flownPast, ORDER, type PlanetName, PLANETS } from "./planets";

/** What the switches are set to. */
export type Switches = Record<string, string>;
interface Moment {
  /** Where the dial is. */
  at: number;
  set: Switches;
  figure: Constellation;
  spec: SpaceProps;
}
interface Switch {
  label: string;
  /** The first is how it starts. */
  options: [id: string, label: string][];
}
export interface Lab {
  dial: {
    start: number;
    end: number;
    /** Once round, in steps of the dial. */
    loop?: number;
    label: string;
    back: string;
    on: string;
    /** What the dial says. */
    says(m: Moment): string;
  };
  switches: Record<string, Switch>;
  /** The pictures it can show; the first two are shown if a lesson doesn't choose. */
  pictures: string[];
  /** What is so at this moment. */
  sees(m: Moment): string[];
  /** What Pip notices. */
  note(m: Moment, now: SpaceNow): string;
}

// ------------------------------------------------------------ day and night
export const PLACES = {
  uk: { name: "the UK", pin: "UK", lon: -2, lat: 53, ahead: 0 },
  newyork: { name: "New York", pin: "New York", lon: -74, lat: 41, ahead: -5 },
  japan: { name: "Japan", pin: "Japan", lon: 139, lat: 36, ahead: 9 },
  australia: { name: "Australia", pin: "Australia", lon: 151, lat: -34, ahead: 10 },
} as const;
export type PlaceName = keyof typeof PLACES;
export const DAY_START = 6;
export const DAY_END = 18;
/** The Moon in this sky is at first quarter: it rises at midday and sets at midnight. */
export const MOON_HIGHEST = 18;
export const hourAt = (at: number, place: string) => (((at + PLACES[place as PlaceName].ahead) % 24) + 24) % 24;
export const isDay = (hour: number) => hour > DAY_START && hour < DAY_END;
const moonUp = (hour: number) => Math.abs(((hour - MOON_HIGHEST + 36) % 24) - 12) < 6;
/** How long a stick's shadow is, in sticks. The Sun is where it is in the UK in March and September. */
export const shadowOf = (hour: number) => {
  const h = ((hour - 12) * Math.PI) / 12;
  const lat = (PLACES.uk.lat * Math.PI) / 180;
  const high = Math.cos(h) * Math.cos(lat);
  return { east: Math.sin(h) / high, north: (Math.cos(h) * Math.sin(lat)) / high, high };
};

export function clock(hour: number): string {
  if (hour === 0) return "midnight";
  if (hour === 12) return "midday";
  return `${hour % 12} ${hour < 12 ? "in the morning" : hour < 18 ? "in the afternoon" : hour < 21 ? "in the evening" : "at night"}`;
}

const day: Lab = {
  dial: {
    start: 12, end: 48, loop: 24, label: "the time", back: "earlier", on: "later",
    says: ({ at, set }) => clock(hourAt(at, set.place)),
  },
  switches: {
    place: { label: "Pip is in", options: [["uk", "the UK"], ["newyork", "New York"], ["japan", "Japan"], ["australia", "Australia"]] },
    clouds: { label: "Clouds", options: [["no", "none"], ["yes", "lots"]] },
    glare: { label: "Sunlight", options: [["on", "bright"], ["off", "✨ dimmed"]] },
  },
  pictures: ["space", "sky", "garden"],
  sees({ at, set }) {
    const hour = hourAt(at, set.place);
    const light = isDay(hour);
    const clear = set.clouds === "no";
    const out = [`hour:${hour}`, light ? "day" : "night", `${set.place}:${light ? "day" : "night"}`];
    if (hour === 12) out.push("midday", `${set.place}:midday`);
    if (hour === 0) out.push("midnight", `${set.place}:midnight`);
    if (hour === DAY_START) out.push("sunrise");
    if (hour === DAY_END) out.push("sunset");
    if (light && clear) {
      const { east } = shadowOf(hour);
      out.push("sun", hour === 12 ? "shadow:shortest" : Math.abs(hour - 12) >= 3 ? "shadow:long" : "shadow:middling");
      if (hour !== 12) out.push(east > 0 ? "shadow:east" : "shadow:west");
      if (set.glare === "off") out.push("daystars");
    }
    if (moonUp(hour) && clear) out.push("moon", light ? "daymoon" : "nightmoon");
    if (!light && hour !== DAY_START && hour !== DAY_END) out.push(clear ? "stars" : "hidden-stars");
    return out;
  },
  note({ at, set, spec }, { so }) {
    const hour = hourAt(at, set.place);
    const has = (x: string) => so.includes(x);
    const here = PLACES[set.place as PlaceName].name;
    if (has("daystars")) return "Without the Sun's glare, there are the stars! They were there all the time.";
    if (has("hidden-stars")) return "It's night, but clouds are in the way of the stars.";
    if (has("sunrise")) return `Sunrise! Pip is turning to face the Sun.`;
    if (has("sunset")) return "Sunset! Pip is turning away from the Sun.";
    if (has("day") && set.clouds === "yes") return "It's day. The Sun is behind the clouds.";
    if (hour === 12) return spec.pictures?.[0] === "garden" ? "Midday! The Sun is as high as it gets, and the shadow is shortest." : "Midday! The Sun is as high as it gets.";
    if (spec.pictures?.[0] === "garden" && has("sun")) return `The shadow is ${has("shadow:long") ? "long" : "short"}, and it ${Math.abs(hour - 12) < 3 ? "points north, and a little to the" : "points"} ${hour < 12 ? "west" : "east"}: away from the Sun.`;
    if (has("daymoon")) return "It's day, and there's a pale Moon in the blue sky!";
    if (has("day")) return hour < 12 ? "Morning. The Sun is getting higher." : "Afternoon. The Sun is getting lower.";
    if (hour === 0) return `Midnight. ${here[0].toUpperCase()}${here.slice(1)} faces right away from the Sun.`;
    return has("moon") ? "It's night. The Moon and the stars are out." : "It's night. The sky is full of stars.";
  },
};

// ------------------------------------------------------------ the year
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const SEASONS = ["winter", "spring", "summer", "autumn"] as const;
/** The pattern that the Earth's night side faces in each season. */
export const NIGHT_SKY: Constellation[] = ["orion", "leo", "cygnus", "pegasus"];
/** December, January and February are winter. */
export const seasonAt = (month: number) => Math.floor(((month + 1) % 12) / 3);
/** The spare quarter days saved up after so many whole years. */
const quarters = (at: number) => Math.floor(at / 12);

const year: Lab = {
  dial: {
    start: 0, end: 48, loop: 12, label: "the month", back: "back", on: "on",
    says: ({ at }) => (at % 12 || !at ? MONTHS[at % 12] : `January again: ${at / 12} ${at === 12 ? "year" : "years"}`),
  },
  switches: {
    look: { label: "Pip looks out at", options: [["night", "midnight"], ["day", "midday"]] },
    glare: { label: "Sunlight", options: [["on", "bright"], ["off", "✨ dimmed"]] },
  },
  pictures: ["space", "sky"],
  sees({ at, set }) {
    const month = MONTHS[at % 12];
    const season = seasonAt(at);
    const out = [`month:${month}`, SEASONS[season]];
    if (set.look === "night") out.push(`night:${NIGHT_SKY[season]}`);
    else out.push(set.glare === "off" ? `day:${NIGHT_SKY[(season + 2) % 4]}` : "glare");
    if (at >= 48) out.push("leap");
    return out;
  },
  note({ at, set, spec }, { so }) {
    if (so.includes("leap")) return "Four trips, and four spare quarters. That makes one extra day: 29 February!";
    const season = seasonAt(at);
    if (set.look === "day") return set.glare === "on" ? "It's midday. The Sun is so bright that no stars can be seen." : `With the Sun dimmed, there's ${CONSTELLATIONS[NIGHT_SKY[(season + 2) % 4]].name}! It's up in the daytime.`;
    if (at && at % 12 === 0) return `Back where we started! ${at === 12 ? "One trip" : `${at / 12} trips`} round the Sun, and ${quarters(at) === 1 ? "a spare quarter of a day" : `${quarters(at)} spare quarters of a day`}.`;
    if (!spec.use.includes("look")) return at ? `It's ${MONTHS[at % 12]}, ${at < 12 ? `${Math.round(at * 30.4)} days since we set off` : "and we're still going"}.` : "Happy New Year! The Earth is ready to go round the Sun.";
    return `It's ${SEASONS[season]} in the UK. At midnight, we face ${CONSTELLATIONS[NIGHT_SKY[season]].name}.`;
  },
};

// ------------------------------------------------------------ the Moon's month
/** Days that the Moon takes to go once round the Earth. */
export const MOON_TRIP = 27;
/** With gravity off, the Moon has gone for good after this many days. */
const GONE = 4;
const month: Lab = {
  dial: { start: 0, end: 30, loop: MOON_TRIP, label: "the day", back: "back", on: "on", says: ({ at }) => (at === 1 ? "1 day" : `${at} days`) },
  switches: { gravity: { label: "Gravity", options: [["on", "on"], ["off", "off"]] } },
  pictures: ["space"],
  sees: ({ at, set }) => [`day:${at}`, `gravity:${set.gravity}`, ...(set.gravity === "on" && at >= MOON_TRIP ? ["trip"] : [])],
  note({ at, set }, { since, so }) {
    if (set.gravity === "off") return so.includes("away") ? "Come back! With no gravity, the Moon flies off in a straight line." : "Gravity is off. Let some days go by!";
    if (at >= MOON_TRIP) return "All the way round! It took about 27 days, and the Earth has spun 27 times.";
    if (since.gravity !== undefined) return "Gravity is back. It holds the Moon near the Earth.";
    return at ? `The Earth has spun ${at === 1 ? "once" : `${at} times`}. The Moon has gone ${at < 7 ? "only a little way" : at < 14 ? "about a quarter of the way" : at < 20 ? "about half way" : "most of the way"} round.` : "The Moon is ready to go round the Earth.";
  },
};

// ------------------------------------------------------------ the planets
const planets: Lab = {
  dial: { start: 0, end: 12, label: "Earth years", back: "back", on: "on", says: ({ at }) => (at === 1 ? "1 Earth year" : `${at} Earth years`) },
  switches: { visit: { label: "Fly to", options: [["sun", "the Sun"], ...ORDER.map((p): [string, string] => [p, PLANETS[p].name])] } },
  pictures: ["space"],
  sees({ at, set }) {
    const p = PLANETS[set.visit as PlanetName];
    return [`visit:${set.visit}`, ...(p ? [p.rocky ? "rocky" : "giant"] : []), ...ORDER.filter((x) => PLANETS[x].year <= at).map((x) => `lap:${x}`)];
  },
  note({ at, set }, { last }) {
    if (last === "to" || (set.visit === "sun" && at)) {
      const back = ORDER.filter((x) => PLANETS[x].year <= at).map((x) => PLANETS[x].name);
      return !at ? "Ready to race round the Sun!" : back.length === 1 ? `${back[0]} has been all the way round. The others haven't!` : `All the way round so far: ${back.join(", ")}.`;
    }
    if (set.visit === "sun") return "The Sun isn't a planet. It's a star, and everything here goes round it!";
    return [flownPast(set.visit as PlanetName, last), PLANETS[set.visit as PlanetName].fact].filter(Boolean).join(" ");
  },
};

// ------------------------------------------------------------ eclipses
export const eclipseAt = (at: number, height: string) => (height !== "level" ? undefined : at % 24 === 0 ? "solar" : at === 12 ? "lunar" : undefined);
const eclipse: Lab = {
  dial: { start: 4, end: 24, label: "the Moon on its path", back: "back", on: "on", says: ({ at }) => (at % 24 === 0 ? "new moon" : at === 12 ? "full moon" : at === 6 ? "first quarter" : at === 18 ? "last quarter" : at < 12 ? "growing" : "shrinking") },
  switches: { height: { label: "The Moon is", options: [["above", "a bit high"], ["level", "level"], ["below", "a bit low"]] } },
  pictures: ["space", "sky"],
  sees({ at, set }) {
    const what = eclipseAt(at, set.height);
    return [set.height, ...(at % 24 === 0 ? ["new", what ?? "new-miss"] : at === 12 ? ["full", what ?? "full-miss"] : ["phase"])];
  },
  note({ at, set }) {
    const what = eclipseAt(at, set.height);
    if (what === "solar") return "The Moon hides the Sun, and its shadow falls on the Earth. A solar eclipse!";
    if (what === "lunar") return "The Moon is in the Earth's shadow, and turns dim red. A lunar eclipse!";
    const miss = set.height === "above" ? "above" : "below";
    if (at % 24 === 0) return `New moon, but no eclipse. The Moon's shadow passes ${miss} the Earth.`;
    if (at === 12) return `Full moon, but no eclipse. The Moon passes ${miss} the Earth's shadow.`;
    if (Math.abs(at - 12) < 4) return "Nearly behind the Earth, but not in its shadow. We see most of the lit half.";
    return "No eclipse here. The Earth's shadow points the other way, nowhere near the Moon.";
  },
};

// ------------------------------------------------------------ star patterns
const joinedAt = (figure: Constellation) => CONSTELLATIONS[figure].stars.length;
const stars: Lab = {
  dial: { start: 0, end: 12, label: "stars joined", back: "back", on: "on", says: ({ at, figure }) => (at >= joinedAt(figure) ? CONSTELLATIONS[figure].name : `${at} of ${joinedAt(figure)} stars`) },
  switches: { from: { label: "Look from", options: [["earth", "the Earth"], ["side", "far out in space"]] } },
  pictures: ["sky"],
  sees: ({ at, set, figure }) => [`from:${set.from}`, ...(at >= joinedAt(figure) ? ["joined", `made:${figure}`, `${set.from}:${figure}`] : [])],
  note({ at, set, figure }) {
    const { name, like, n = joinedAt(figure) } = { ...CONSTELLATIONS[figure], n: joinedAt(figure) };
    if (set.from === "side") return "From here the pattern falls apart! Some of these stars are far behind the others.";
    return at >= n ? `It's ${name}: ${like}!` : at ? "Keep going! Tap the next star." : "Tap star number 1.";
  },
};

// ------------------------------------------------------------ the sky through one night
/** Stars near the North Star go round without ever setting. In the UK that is true of the Plough and Cassiopeia. */
const night: Lab = {
  dial: { start: 0, end: 12, label: "the time", back: "earlier", on: "later", says: ({ at }) => clock((18 + at) % 24) },
  switches: { facing: { label: "Look", options: [["north", "north"], ["south", "south"]] } },
  pictures: ["sky"],
  sees({ at, set }) {
    if (set.facing === "north") return ["north-star", "plough", "cassiopeia", ...(at === 12 ? ["plough:still-up"] : [])];
    return [Math.abs(at - 6) < 6 ? "orion" : "orion:low", ...(at === 6 ? ["orion:highest"] : []), ...(at === 12 ? ["orion:set"] : [])];
  },
  note({ at, set }) {
    if (set.facing === "north") return at ? "They all swing round the North Star, and it stays still!" : "There's the Plough, Cassiopeia and the North Star.";
    return at === 0 ? "Orion is just coming up in the east." : at === 6 ? "Orion is at its highest, in the south." : at === 12 ? "Orion has set in the west." : at < 6 ? "Orion is climbing." : "Orion is sinking.";
  },
};

// ------------------------------------------------------------ near and far stars
export const STARS = {
  /** `light`: how much we can see it gives out, compared with the Sun. */
  sun: { name: "the Sun", light: 1, size: 1, colour: "#ffe08a" },
  sirius: { name: "Sirius", light: 25, size: 1.7, colour: "#cfe4ff" },
  proxima: { name: "Proxima", light: 0.00005, size: 0.15, colour: "#ff9a6b" },
  betelgeuse: { name: "Betelgeuse", light: 14000, size: 700, colour: "#ff8a4c" },
} as const;
export type StarName = keyof typeof STARS;
/** In light years. The first is how far the Sun is from us. */
export const DISTANCES = [0.0000158, 1, 4, 9, 50, 550, 5000];
const FAR = ["8 light minutes: where the Sun is", "1 light year", "4 light years", "9 light years", "50 light years", "550 light years", "5,000 light years"];
/** As astronomers measure it: the smaller the number, the brighter it looks. We can see down to about 6. */
export const magnitude = (star: string, at: number) => 4.83 - 2.5 * Math.log10(STARS[star as StarName].light) + 5 * Math.log10(DISTANCES[at] / 32.6);
export function looks(star: string, at: number): "blinding" | "very bright" | "bright" | "faint" | "invisible" {
  const m = magnitude(star, at);
  return m < -10 ? "blinding" : m < 0 ? "very bright" : m < 3 ? "bright" : m < 6 ? "faint" : "invisible";
}
const far: Lab = {
  dial: { start: 0, end: 6, label: "how far away it is", back: "nearer", on: "further", says: ({ at }) => FAR[at] },
  switches: { star: { label: "Star", options: [["sun", "the Sun"], ["sirius", "Sirius"], ["proxima", "Proxima"], ["betelgeuse", "Betelgeuse"]] } },
  pictures: ["sky"],
  sees: ({ at, set }) => [`far:${at}`, looks(set.star, at), `${set.star}:${looks(set.star, at)}`, ...(at ? [`${set.star}:dot`] : [])],
  note({ at, set }) {
    const { name } = STARS[set.star as StarName];
    const how = looks(set.star, at);
    const Name = name[0].toUpperCase() + name.slice(1);
    if (set.star === "betelgeuse" && !at) return "Help! Betelgeuse is so big that we'd be inside it!";
    if (!at) return set.star === "proxima" ? "Even this close, Proxima is a small, dim red star." : set.star === "sirius" ? "Too hot! Sirius gives out 25 times more light than the Sun." : "The Sun, where it really is. It's blinding!";
    return how === "invisible" ? `${Name} is too faint to see from here.` : how === "faint" ? `${Name} is one faint dot. You need a very dark night.` : `From here, ${name} is just a dot of light: ${how}.`;
  },
};

// ------------------------------------------------------------ is the Earth a ball?
/** Steps of the ship at which the sea hides the bottom of it, and all but the top. */
export const HULL_GONE = 4;
export const SAILS_LAST = 6;
const sail: Lab = {
  dial: { start: 0, end: 8, label: "how far the ship has gone", back: "come back", on: "sail on", says: ({ at }) => (at ? `${at * 4} kilometres away` : "in the harbour") },
  switches: { earth: { label: "Pretend the Earth is", options: [["ball", "a ball"], ["flat", "flat"]] } },
  pictures: ["telescope", "side"],
  sees({ at, set }) {
    if (set.earth === "flat") return ["flat", ...(at === 8 ? ["flat:whole"] : [])];
    return ["ball", at < HULL_GONE ? "whole" : at < SAILS_LAST ? "hull-gone" : at < 8 ? "sails-only" : "gone"];
  },
  note({ at, set }) {
    if (set.earth === "flat") return at < 6 ? "On a flat sea, we can see the whole ship." : "It's tiny now, but on a flat sea we could still see all of it.";
    if (at < HULL_GONE) return at ? "The ship is getting smaller." : "Ready to set sail!";
    return at < SAILS_LAST ? "Look! The bottom of the ship has gone, and the sails are still there." : at < 8 ? "Only the top of the sails is left." : "It has gone, right over the curve!";
  },
};

export const roundness = (shape: string, at: number) => (shape === "ball" ? 1 : Math.abs(Math.cos((at * Math.PI) / 6)));
const shade: Lab = {
  dial: { start: 0, end: 6, label: "turn it", back: "back", on: "turn", says: ({ at }) => (at ? `turned ${at} ${at === 1 ? "notch" : "notches"}` : "not turned yet") },
  switches: { shape: { label: "Hold up", options: [["plate", "a plate"], ["ball", "a ball"]] } },
  pictures: ["room"],
  sees({ at, set }) {
    const r = roundness(set.shape, at);
    return [set.shape, `${set.shape}:${r > 0.99 ? "round" : r > 0.1 ? "oval" : "line"}`, ...(set.shape === "ball" ? [`ball:${at}`] : [])];
  },
  note({ at, set }) {
    const r = roundness(set.shape, at);
    if (set.shape === "ball") return at ? "Still a round shadow! A ball's shadow is round whichever way it turns." : "A ball makes a round shadow. Now turn it.";
    return r > 0.99 ? "A round shadow. But is it always round? Turn it." : r > 0.1 ? "Now the shadow is squashed." : "Edge-on, a plate's shadow is only a line!";
  },
};

export const LABS = { day, year, month, planets, eclipse, stars, night, far, sail, shade } satisfies Record<string, Lab>;
export type LabName = keyof typeof LABS;
export const labOf = (spec: { lab: LabName }): Lab => LABS[spec.lab];

export interface SpaceProps {
  lab: LabName;
  /** What the child can use: `to` is the dial, the rest are switches. */
  use: string[];
  /** The big picture, and the one in the round window. */
  pictures?: string[];
  /** For `stars`: which pattern. */
  figure?: Constellation;
  /** Leave out what the dial says, so that it has to be worked out from the picture. */
  secret?: boolean;
  /** Where the dial stops, if not at the end. */
  until?: number;
}
/** Everything that was done, in order: `to:15` moves the dial, `place:japan` turns a switch. */
export interface SpaceWork {
  did: string[];
}
export interface SpaceNow {
  at: number;
  set: Switches;
  /** What is so now. */
  so: string[];
  /** What was ever so. */
  seen: Set<string>;
  /** Each thing as it became so, in order. Things can come back. */
  trail: string[];
  /** Where the dial was when each switch was last turned. */
  since: Record<string, number>;
  /** What was turned last: `to` or a switch, and for a switch what it was before. */
  last?: string;
  note: string;
}

/** With the figure's own number of stars as the end of its dial. */
export const endOf = (spec: SpaceProps) => (spec.lab === "stars" ? joinedAt(spec.figure ?? "orion") : (spec.until ?? labOf(spec).dial.end));

export function spaceNow(spec: SpaceProps, { did }: SpaceWork): SpaceNow {
  const lab = labOf(spec);
  const figure = spec.figure ?? "orion";
  const { dial } = lab;
  const set: Switches = Object.fromEntries(Object.entries(lab.switches).map(([k, { options }]) => [k, options[0][0]]));
  const now: SpaceNow = { at: dial.start, set, so: [], seen: new Set(), trail: [], since: {}, note: "" };
  let [low, high] = [dial.start, dial.start];
  const look = () => {
    const so = lab.sees({ at: now.at, set, figure, spec });
    [low, high] = [Math.min(low, now.at), Math.max(high, now.at)];
    if (dial.loop && set.gravity !== "off") for (let n = 1; n <= (high - low) / dial.loop; n++) so.push(`round:${n}`);
    if (set.gravity === "off" && now.at - now.since.gravity >= GONE) so.push("away");
    for (const x of so) {
      if (!now.so.includes(x)) now.trail.push(x);
      now.seen.add(x);
    }
    now.so = so;
  };
  look();
  for (const d of did) {
    const [what, value] = d.split(":");
    if (what === "to") {
      const to = Number(value);
      while (now.at !== to) {
        now.at += Math.sign(to - now.at);
        look();
      }
      now.last = "to";
    } else {
      now.last = `${what}:${set[what]}`;
      set[what] = value;
      now.since[what] = now.at;
      look();
    }
  }
  now.note = lab.note({ at: now.at, set, figure, spec }, now);
  return now;
}

const MOST = 60;
/** Do one more thing. Moving the dial to and fro is kept short: only where it turned back, and only if that showed something new. */
export function more(spec: SpaceProps, { did }: SpaceWork, next: string): SpaceWork {
  const longer = { did: [...did, next] };
  if (next.startsWith("to:") && did.at(-1)?.startsWith("to:")) {
    const shorter = { did: [...did.slice(0, -1), next] };
    if (spaceNow(spec, shorter).trail.length === spaceNow(spec, longer).trail.length || did.length >= MOST) return shorter;
    if (spaceNow(spec, shorter).seen.size === spaceNow(spec, longer).seen.size) return shorter;
  }
  return did.length >= MOST ? { did: [...did.slice(0, -1), next] } : longer;
}

/** Every filled-in part has to be so. */
export interface SpaceGoal {
  /** These are so now. */
  so?: string[];
  /** These were so at some time. */
  seen?: string[];
  /** These became so in this order, with anything in between. */
  order?: string[];
  key?: string;
}
export function spaceIs(w: SpaceWork, g: SpaceGoal, spec: SpaceProps): boolean {
  const { so, seen, trail } = spaceNow(spec, w);
  let from = 0;
  return (g.so ?? []).every((x) => so.includes(x)) && (g.seen ?? []).every((x) => seen.has(x)) && (g.order ?? []).every((x) => (from = trail.indexOf(x, from) + 1) > 0);
}

/** What is wrong with a space lab in a lesson. */
export function spaceProblems(spec: SpaceProps & { start: SpaceWork; goals: SpaceGoal[] }, answer: SpaceWork): string[] {
  const out: string[] = [];
  const { switches, pictures } = labOf(spec);
  for (const x of spec.use) if (x !== "to" && !switches[x]) out.push(`"${spec.lab}" has no switch "${x}"`);
  for (const p of spec.pictures ?? []) if (!pictures.includes(p)) out.push(`"${spec.lab}" has no picture "${p}"`);
  if ((spec.lab === "stars") !== (spec.figure !== undefined)) out.push(`only "stars" needs a figure`);
  for (const d of [...spec.start.did, ...answer.did]) {
    const [what, value] = d.split(":");
    if (what === "to" ? !(Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= endOf(spec)) : !switches[what]?.options.some(([id]) => id === value)) out.push(`"${spec.lab}" can't do "${d}"`);
  }
  if (out.length) return out;
  if (spec.start.did.some((d, i) => d !== answer.did[i])) out.push(`the answer must carry on from the start`);
  for (const d of answer.did.slice(spec.start.did.length)) if (!spec.use.includes(d.split(":")[0])) out.push(`the child can't do "${d}"`);
  return out;
}

export const SPACE_WORK = s.obj({ did: s.arr(s.text(), 0, MOST) });
export const SPACE_GOAL = s.obj({ so: s.opt(s.arr(s.text(), 1)), seen: s.opt(s.arr(s.text(), 1)), order: s.opt(s.arr(s.text(), 1)), key: s.opt(s.text()) });
export const SPACE_PROPS = {
  lab: s.str(Object.keys(LABS) as LabName[]),
  use: s.arr(s.text(), 1, 4),
  pictures: s.opt(s.arr(s.text(), 1, 2)),
  figure: s.opt(s.str(Object.keys(CONSTELLATIONS) as Constellation[])),
  secret: s.opt(s.bool()),
  until: s.opt(s.int(1, 48)),
};
