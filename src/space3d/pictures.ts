// What each picture of the space lab shows. `at` may be part of the way between two steps of the dial, while a picture moves to where the child put it.
// Nothing here is to scale: at the real scale the planets would be too small to see.
import { CONSTELLATIONS, type Constellation } from "../core/space/constellations";
import { DISTANCES, eclipseAt, hourAt, labOf, type LabName, looks, magnitude, MONTHS, MOON_HIGHEST, MOON_TRIP, NIGHT_SKY, type PlaceName, PLACES, type SpaceNow, type SpaceProps, STARS, type StarName } from "../core/space/lab";
import { ORDER, type PlanetName, PLANETS } from "../core/space/planets";
import { add, blend, cross, type Eye, type Frame, sub, type Thing, times, unit, type V } from "./view";

const { PI, sin, cos, min, max, abs, sqrt } = Math;
const RAD = PI / 180;
const NIGHT = "#120d33"; // as --night in space3d.css
const BLUE = "#8fd0ff";
const WHITE = "#ffffff";

interface Ask {
  spec: SpaceProps;
  now: SpaceNow;
  /** Where the dial is, on its way. */
  at: number;
  /** Seconds, for small movements. */
  t: number;
  /** Width over height. */
  aspect: number;
  /** In the round window. */
  small: boolean;
}
type Picture = (ask: Ask) => Frame;

/** Look a little to the right, when there is room, so that the round window at the top right hides nothing. */
const aside = (eye: Eye, by: number, { aspect, small }: Ask): Eye => (small || aspect < 1.3 ? eye : { ...eye, at: add(eye.at, [by, 0, 0]), to: add(eye.to, [by, 0, 0]) });
const disc = (at: V, r: number, colour: string, o = 1, n = 40): Thing => ({ k: "face", pts: Array.from({ length: n }, (_, i): V => [at[0] + cos((i / n) * 2 * PI) * r, at[1], at[2] + sin((i / n) * 2 * PI) * r]), colour, o });
/** A direction in the sky over the UK, where x is east, y is up and z is south. `turn` is how long ago it was at its highest, in hours; `dec` is how far north of the equator. */
function inSky(turn: number, dec = 0, lat: number = PLACES.uk.lat): V {
  const h = turn * 15 * RAD;
  const [d, l] = [dec * RAD, lat * RAD];
  return [-sin(h) * cos(d), sin(d) * sin(l) + cos(d) * cos(l) * cos(h), cos(d) * sin(l) * cos(h) - sin(d) * cos(l)];
}
/** Where the North Star is. */
const POLE: V = [0, sin(PLACES.uk.lat * RAD), -cos(PLACES.uk.lat * RAD)];

const daylight = (hour: number) => min(1, max(0, (cos(((hour - 12) * PI) / 12) + 0.12) / 0.4));
const skyColour = (hour: number) => {
  const light = daylight(hour);
  return light < 0.5 ? blend(NIGHT, "#c98bb0", light * 2) : blend("#f3b98f", BLUE, light * 2 - 1);
};
const tree = (x: number, z: number, h: number): Thing[] => [
  { k: "line", from: [x, 0, z], to: [x, h * 0.5, z], colour: "#7a4a21", wide: h * 0.07 },
  { k: "ball", at: [x, h * 0.72, z], r: h * 0.34, skin: "leaves", lit: true },
];

/** Pip on a ball at this place, looking `towards` a direction. */
function onBall(r: number, lon: number, lat: number, height: number, towards: V): Extract<Thing, { k: "pip" }> {
  const up: V = [cos(lat * RAD) * cos(lon), sin(lat * RAD), -cos(lat * RAD) * sin(lon)];
  const ahead = unit(add(towards, up, -(towards[0] * up[0] + towards[1] * up[1] + towards[2] * up[2])));
  return { k: "pip", at: times(up, r), up, ahead, size: height };
}

// ------------------------------------------------------------ day and night
const fromSpace: Picture = ({ now, at, spec }) => {
  const place = PLACES[now.set.place as PlaceName];
  // The Sun is far away along −x, so that is where the UK faces at midday.
  const spin = PI + ((at - 12) * PI) / 12 - PLACES.uk.lon * RAD;
  const south = place.lat < 0;
  const pins = (Object.keys(PLACES) as PlaceName[]).filter((p) => p === now.set.place || spec.use.includes("place"));
  const eye: V = south ? [0, 0.6, 7.6] : [0, 4.6, 5.9];
  const sees = (v: V) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2] > 1.05;
  return {
    id: "day-space",
    sky: NIGHT,
    eye: { at: eye, to: [-0.15, 0, 0], fov: 33 },
    light: { at: [-30, 0, 0], strong: now.set.glare === "off" ? 1.6 : 4, dim: 0.35 },
    things: [
      { k: "stars", o: 1 },
      { k: "glow", at: [-5.4, 0.6, 0], size: 6, colour: "#ffb648" },
      { k: "ball", at: [-5.4, 0.6, 0], r: 1.5, skin: "sun" },
      ...[-0.7, 0, 0.7].map((z): Thing => ({ k: "line", from: [-3.3, 0.25, z], to: [-1.7, 0.05, z], colour: "#ffd66b", wide: 0.02, o: 0.8 })),
      { k: "glow", at: [0, 0, 0], size: 3.2, colour: "#3f9cff", o: 0.7 },
      { k: "line", from: [0, -1.45, 0], to: [0, 1.45, 0], colour: "#c9b8ff", wide: 0.018 },
      { k: "ball", at: [0, 0, 0], r: 1, skin: "earth", spin, lit: true },
      onBall(1, spin + place.lon * RAD, place.lat, 0.62, [0, 1, 0]),
    ],
    names: [
      ...pins.flatMap((p) => {
        const { up } = onBall(1, spin + PLACES[p].lon * RAD, PLACES[p].lat, 1, [0, 1, 0]);
        return sees(times(up, 1.05)) ? [{ text: PLACES[p].pin, at: times(up, p === now.set.place ? 0.8 : 1.05) }] : [];
      }),
    ],
  };
};
const cloudsAt = (t: number, many: boolean): Thing[] =>
  (many ? [[-9, 6.6, 15], [-2, 8.4, 16], [5, 6, 15], [11, 8, 16], [-14, 9, 17], [1, 5, 17], [15, 5.4, 17], [-7, 4.6, 17], [8, 10.4, 17], [-4, 11, 17], [-12, 5, 16], [4, 9.5, 17]] : [[-7, 5.2, 18], [8.5, 6, 18]]).flatMap(([x, y, z], i) =>
    [[-1.1, 0, 0.85], [0, 0.45, 1.15], [1.2, 0.05, 0.9]].map(([dx, dy, r]): Thing => ({ k: "ball", at: [x + dx * (many ? 1.7 : 1) + sin(t * 0.1 + i) * 0.5, y + dy, z], r: r * (many ? 1.6 : 1), skin: "cloud" })),
  );
/** The sky in the south, over Pip's shoulder. */
const inTheSky: Picture = ({ now, at, t, small }) => {
  const hour = hourAt(at, now.set.place);
  const cloudy = now.set.clouds === "yes";
  const dimmed = now.set.glare === "off";
  const light = dimmed ? min(0.35, daylight(hour)) : daylight(hour);
  // Lower and narrower than they really go, so that they stay in the picture for longer.
  const [sun, moon] = [12, MOON_HIGHEST].map((highest): V => {
    const [x, y, z] = inSky(hour - highest, 0, 60);
    return [x * 0.75, y, z];
  });
  const colour = dimmed ? blend(NIGHT, "#33508f", light * 2.4) : skyColour(hour);
  return {
    id: "day-sky",
    sky: cloudy ? blend(colour, "#c8d3df", 0.55 * daylight(hour)) : colour,
    eye: { at: [0, 1.9, -5.2], to: [0, small ? 3.6 : 3.3, 3], fov: small ? 72 : 62 },
    light: { at: [40, 10, -6], strong: 1.2 + light * 2, dim: 0.5 + light }, // from the west, where the Sun goes: so the Moon is half lit
    things: [
      { k: "stars", o: 1 - min(1, light * (dimmed ? 1 : 1.6)), turn: ((hour - 12) * PI) / 12, axis: POLE },
      ...(sun[1] > -0.12 ? ([{ k: "glow", at: times(sun, 26), size: dimmed ? 5 : 15, colour: "#fff0b0", o: dimmed ? 0.4 : 1 }, { k: "ball", at: times(sun, 26), r: 1.5, skin: "sun" }] as Thing[]) : []),
      ...(moon[1] > -0.1 ? ([{ k: "ball", at: times(moon, 27), r: 1.7, skin: "moon", tint: blend(WHITE, blend(colour, WHITE, 0.6), light) }] as Thing[]) : []),
      ...cloudsAt(t, cloudy).map((c) => ({ ...c, tint: blend("#4a4a72", WHITE, light) }) as Thing),
      disc([0, -0.02, 0], 24, blend("#1d3a35", "#7cc26a", light)),
      ...tree(-6.5, 8, 2.6),
      ...tree(7, 9, 3.4),
      ...tree(4.4, 12, 2.3),
      { k: "pip", at: [0, 0, 0], up: [0, 1, 0], ahead: [0, 0, 1], size: 1.7 },
    ],
  };
};
/** The stick in the garden, looking south, with the Sun behind it. */
const garden: Picture = (ask) => {
  const { now, at, small, spec } = ask;
  const hour = hourAt(at, "uk");
  const light = daylight(hour);
  const sun = inSky(hour - 12);
  const tip = (h: number): V => {
    const s = inSky(h - 12);
    const k = 1.2 / max(s[1], 0.05);
    const long = min(1, 6.4 / (k * sqrt(s[0] ** 2 + s[2] ** 2) || 1));
    return [-s[0] * k * long, 0.012, -s[2] * k * long];
  };
  const up = sun[1] > 0.03;
  const end = tip(hour);
  const side = times(unit(cross(end, [0, 1, 0])), 0.075);
  const marks = [...now.seen].flatMap((x) => (x.startsWith("hour:") ? [Number(x.slice(5))] : [])).filter((h) => h > 6 && h < 18);
  return {
    id: "day-garden",
    sky: skyColour(hour),
    eye: aside({ at: [0, 4.4, -10], to: [0, 2.3, 0], fov: small ? 58 : 49 }, -1.7, ask), // looking south, so west is on the right
    light: { at: times(sun[1] > 0 ? sun : [0, 1, -1], 30), strong: 0.5 + light * 2.6, dim: 0.5 + light },
    things: [
      { k: "stars", o: 1 - min(1, light * 1.6), turn: ((hour - 12) * PI) / 12, axis: POLE },
      ...(sun[1] > -0.12 ? ([{ k: "glow", at: times(sun, 12.5), size: 7, colour: "#fff0b0" }, { k: "ball", at: times(sun, 12.5), r: 0.75, skin: "sun" }] as Thing[]) : []),
      disc([0, -0.03, 0], 7.6, blend("#1d3a35", "#7cc26a", light)),
      disc([0, 0, 0], 4.6, blend("#4b4668", "#e8d9b0", light)),
      ...tree(-5.2, 4, 2),
      ...tree(5.6, 3.4, 2.4),
      ...(up ? ([{ k: "face", pts: [side, times(side, -1), add(end, side, -1), add(end, side)].map(([x, , z]): V => [x, 0.012, z]), colour: "#3d3356", o: 0.8 }] as Thing[]) : []),
      ...marks.map((h): Thing => ({ k: "ball", at: tip(h), r: 0.09, skin: "lamp", tint: h === 12 ? "#d9480f" : "#2563eb" })),
      { k: "line", from: [0, 0, 0], to: [0, 1.2, 0], colour: "#8a5a2b", wide: 0.075 },
      { k: "pip", at: [-3.4, 0, 1.6], up: [0, 1, 0], ahead: unit([3.4, 0, -4]), size: 1.5 },
    ],
    names: small
      ? []
      : [
          { text: "east", at: [5.4, 0.1, 0], quiet: true },
          { text: "west", at: [-5.4, 0.1, 0], quiet: true },
          { text: "north", at: [0, 0.1, -4], quiet: true },
          ...(spec.secret ? [] : marks.filter((h) => h % 3 === 0 || h === now.at).map((h) => ({ text: h > 12 ? String(h - 12) : String(h), at: add(tip(h), [0, 0.38, 0]) }))),
        ],
  };
};

// ------------------------------------------------------------ the year
const ORBIT = 3.6;
/** The Earth on its path: January is towards Orion, and it goes round anticlockwise, seen from above the North Pole. */
const onOrbit = (at: number, r = ORBIT): V => [cos((at * PI) / 6) * r, 0, -sin((at * PI) / 6) * r];
/** A constellation as a picture on the wall of the sky, `size` high, facing the middle. */
function figure(id: Constellation, middle: V, high: number, o = 1): Thing[] {
  const { stars, lines } = CONSTELLATIONS[id];
  const flat = flatten(id);
  const right = unit(cross([0, 1, 0], middle));
  const at = flat.map(([x, y]): V => add(add(middle, right, -x * high), [0, 1, 0], y * high));
  return [
    ...lines.map(([a, b]): Thing => ({ k: "line", from: at[a], to: at[b], colour: "#a9b4ff", wide: high * 0.012, o: o * 0.8 })),
    ...stars.map(({ mag }, i): Thing => ({ k: "dot", at: at[i], size: 11 - mag * 1.4, colour: "#fffbe6", o })),
  ];
}
/** A pattern as it looks in the sky: x to the right (west), y up (north), and one unit high or wide. */
function flatten(id: Constellation): [number, number][] {
  const { stars } = CONSTELLATIONS[id];
  const hours = stars.map(({ ra }) => (ra > 18 && stars.some((s) => s.ra < 6) ? ra - 24 : ra));
  const mid = (xs: number[]) => (min(...xs) + max(...xs)) / 2;
  const [h, d] = [mid(hours), mid(stars.map((s) => s.dec))];
  const at = stars.map(({ dec }, i): [number, number] => [-(hours[i] - h) * 15 * cos(d * RAD), dec - d]);
  const big = max(...at.flat().map(abs)) * 2;
  return at.map(([x, y]) => [x / big, y / big]);
}
const orbitAbove: Picture = (ask) => {
  const { now, at, aspect, spec, small } = ask;
  const earth = onOrbit(at);
  const tall = aspect < 1.7 && !small;
  const starry = spec.use.includes("look") || (spec.pictures ?? []).includes("sky");
  const out = unit(earth);
  const looking = now.set.look === "night" ? out : times(out, -1);
  const wall = 8.2;
  const home = Math.atan2(-looking[2], looking[0]);
  return {
    id: "year-space",
    sky: NIGHT,
    eye: aside({ at: [0, starry ? 15 : 9.5, starry ? 16 : 11], to: [0, 0, !starry ? 0.2 : tall ? -1.6 : 1], fov: (starry ? 43 : 36) * (tall ? 1.35 : 1) }, starry ? 1.5 : 0, ask),
    light: { at: [0, 0, 0], strong: 3.6, dim: 0.4 },
    things: [
      { k: "stars", o: 0.5 },
      ...(starry ? NIGHT_SKY.flatMap((id, i) => figure(id, onOrbit(i * 3, wall), 3.1, now.so.some((x) => x.endsWith(`:${id}`)) ? 1 : 0.45)) : []),
      { k: "ring", at: [0, 0, 0], r: ORBIT, colour: "#a9b4ff", wide: 0.03, o: 0.75 },
      ...Array.from({ length: 12 }, (_, i): Thing => ({ k: "ball", at: onOrbit(i), r: 0.055, skin: "lamp", tint: "#c9d1ff" })),
      { k: "glow", at: [0, 0, 0], size: 4.4, colour: "#ffb648", o: now.set.glare === "off" ? 0.35 : 1 },
      { k: "ball", at: [0, 0, 0], r: 0.85, skin: "sun" },
      ...(starry ? ([{ k: "cone", from: add(earth, looking, 0.35), to: add(earth, looking, now.set.look === "night" ? 3.6 : 2.6), r0: 0.12, r1: 0.95, colour: "#c4b5fd", o: 0.28 }] as Thing[]) : []),
      { k: "ball", at: earth, r: 0.42, skin: "earth", spin: home + 2 * RAD, lit: true },
      { ...onBall(0.42, home, 40, 0.42, [0, 1, 0]), at: add(earth, onBall(0.42, home, 40, 1, [0, 1, 0]).at) },
    ],
    names: starry
      ? NIGHT_SKY.map((id, i) => ({ text: CONSTELLATIONS[id].name.split(",")[0], at: add(onOrbit(i * 3, wall), [0, i === 1 ? 2 : -2.1, 0]) }))
      : MONTHS.map((m, i) => ({ text: m.slice(0, 3), at: onOrbit(i, ORBIT * 1.34), quiet: i !== ((Math.round(at) % 12) + 12) % 12 })),
  };
};
/** What is straight ahead, high in the south: at midnight, or at midday. */
const yearSky: Picture = ({ now, at, small }) => {
  const dayTime = now.set.look === "day";
  const dimmed = now.set.glare === "off";
  const which = ((((at + (dayTime ? 6 : 0)) / 3) % 4) + 4) % 4;
  const seen = !dayTime || dimmed;
  return {
    id: "year-sky",
    sky: dayTime ? (dimmed ? "#22336b" : BLUE) : NIGHT,
    eye: { at: [0, 1.7, -4.4], to: [0, 4.1, 3], fov: small ? 64 : 60 },
    light: { at: [-4, 9, -8], strong: dayTime && !dimmed ? 3 : 1.2, dim: 0.9 },
    things: [
      { k: "stars", o: seen ? 0.5 : 0, turn: (at * PI) / 6, axis: POLE },
      ...(seen ? NIGHT_SKY.flatMap((id, i) => {
        const off = ((which - i + 6) % 4) - 2;
        return abs(off) < 1 ? figure(id, [off * 16, 8.4, 11], 6.4, 1 - abs(off) * 0.7) : [];
      }) : []),
      ...(dayTime ? ([{ k: "glow", at: [0, 7.6, 10], size: dimmed ? 3 : 11, colour: "#fff0b0" }, { k: "ball", at: [0, 7.6, 10], r: 0.8, skin: "sun" }] as Thing[]) : []),
      disc([0, -0.02, 0], 24, dayTime && !dimmed ? "#7cc26a" : "#1d3a35"),
      ...tree(-6.5, 8, 2.6),
      ...tree(7, 9, 3.4),
      { k: "pip", at: [0, 0, 0], up: [0, 1, 0], ahead: [0, 0, 1], size: 1.7 },
    ],
  };
};

// ------------------------------------------------------------ the Moon's month
const monthSpace: Picture = ({ now, at, aspect }) => {
  const R = 3.1;
  const place = (d: number): V => [-cos((d / MOON_TRIP) * 2 * PI) * R, 0, sin((d / MOON_TRIP) * 2 * PI) * R];
  const off = now.set.gravity === "off";
  const from = now.since.gravity ?? 0;
  let moon = place(at);
  if (off) {
    const start = place(from);
    const ahead = unit(cross([0, -1, 0], start)); // straight on, along the path it was on
    moon = add(start, times(unit([-ahead[0], 0, -ahead[2]]), -1), max(0, at - from) * 0.72);
  }
  return {
    id: "month",
    sky: NIGHT,
    eye: { at: [0, 6.4, 9], to: [0, -0.2, 0], fov: aspect < 1.1 ? 50 : 40 },
    light: { at: [-30, 4, 6], strong: 3.8, dim: 0.5 },
    things: [
      { k: "stars", o: 1 },
      { k: "ring", at: [0, 0, 0], r: R, colour: "#a9b4ff", wide: 0.028, o: off ? 0.2 : 0.75 },
      ...(off ? [] : ([{ k: "line", from: [0, 0, 0], to: moon, colour: "#ffd66b", wide: 0.022, o: 0.55 }] as Thing[])),
      { k: "glow", at: [0, 0, 0], size: 3.2, colour: "#3f9cff", o: 0.7 },
      { k: "ball", at: [0, 0, 0], r: 1, skin: "earth", spin: at * 2 * PI, lit: true },
      onBall(1, at * 2 * PI, 53, 0.5, [0, 1, 0]),
      { k: "ball", at: moon, r: 0.4, skin: "moon", spin: Math.atan2(-moon[2], moon[0]) + PI, lit: true },
    ],
    names: [
      { text: "Earth", at: [0, -1.35, 0] },
      { text: "Moon", at: add(moon, [0, -0.72, 0]) },
    ],
  };
};

// ------------------------------------------------------------ the planets
/** Where each planet's path is drawn, and how big it is there. */
const PATH: Record<PlanetName, [far: number, r: number]> = { mercury: [2, 0.24], venus: [2.9, 0.36], earth: [3.9, 0.38], mars: [4.9, 0.3], jupiter: [6.5, 0.85], saturn: [8.4, 0.72], uranus: [10, 0.5], neptune: [11.4, 0.5] };
/** Where each planet starts: spread out, so that none hides another. */
const BEGIN: Record<PlanetName, number> = { mercury: 4.5, venus: 2.9, earth: 0, mars: 3.8, jupiter: 0.95, saturn: 2.4, uranus: -0.45, neptune: 3.5 };
const planetAt = (p: PlanetName, years: number): V => {
  const turn = BEGIN[p] + (years / PLANETS[p].year) * 2 * PI;
  return [cos(turn) * PATH[p][0], 0, -sin(turn) * PATH[p][0]];
};
const solarSystem: Picture = ({ now, at, aspect, spec }) => {
  const visit = now.set.visit as PlanetName | "sun";
  const racing = spec.use.includes("to");
  const things: Thing[] = [
    { k: "stars", o: 1 },
    { k: "glow", at: [0, 0, 0], size: 6, colour: "#ffb648" },
    { k: "ball", at: [0, 0, 0], r: 1.05, skin: "sun" },
    ...ORDER.map((p): Thing => ({ k: "ring", at: [0, 0, 0], r: PATH[p][0], colour: "#a9b4ff", wide: visit === "sun" ? 0.024 : 0.007, o: p === visit ? 0.9 : 0.4 })),
    ...ORDER.flatMap((p): Thing[] => {
      const v = planetAt(p, at);
      return [{ k: "ball", at: v, r: PATH[p][1], skin: p, spin: at * 8, lit: true }, ...(p === "saturn" ? ([{ k: "rings", at: v, r: PATH[p][1] }] as Thing[]) : [])];
    }),
    ...(racing ? ORDER.slice(0, 5).map((p): Thing => ({ k: "ball", at: planetAt(p, 0), r: 0.07, skin: "lamp", tint: "#ffd66b" })) : []),
  ];
  const names = ORDER.map((p) => ({ text: PLANETS[p].name, at: add(planetAt(p, at), [0, -PATH[p][1] - 0.36, 0]) }));
  if (visit === "sun") {
    const near = racing ? 7 : 11.8;
    const tall = aspect < 1.1;
    return { id: "planets", sky: NIGHT, eye: { at: [0, near * (tall ? 2.2 : 1.55), near * (tall ? 1.5 : 1.75)], to: [0, 0, near * 0.06], fov: tall ? 44 : aspect < 1.7 ? 42 : 34 }, light: { at: [0, 0, 0], strong: 3.4, dim: 0.75 }, things, names, spots: racing ? [] : ORDER.map((p) => ({ do: `visit:${p}`, text: "", at: planetAt(p, at) })) };
  }
  // Beside the planet, on its sunny side, with the Earth next to it at the right size.
  const [far, r] = PATH[visit];
  const here = planetAt(visit, at);
  const out = times(here, 1 / far);
  const along: V = [-out[2], 0, out[0]];
  const eye = add(add(add(here, out, -r * 3.3), along, r * 3.2), [0, 1, 0], r * 1.1);
  const beside = r / PLANETS[visit].wide;
  const right = unit(cross(sub(here, eye), [0, 1, 0]));
  const gap = add(here, right, r * (visit === "saturn" ? 2.5 : 1.25) + beside * 1.25);
  const you = visit === "earth";
  return {
    id: "planets",
    sky: NIGHT,
    eye: { at: eye, to: add(here, right, you ? 0 : r * 0.45), fov: (visit === "saturn" ? 52 : 40) * (aspect < 1.1 ? 1.2 : 1) },
    light: { at: [0, 0, 0], strong: 3.4, dim: 0.75 },
    things: [...things, ...(you ? [] : ([{ k: "ball", at: gap, r: beside, skin: "earth", spin: 1, lit: true }] as Thing[]))],
    names: you ? [] : [{ text: "Earth, for size", at: add(gap, [0, -beside - r * 0.18, 0]), quiet: true }],
  };
};

// ------------------------------------------------------------ eclipses
const HIGH: Record<string, number> = { above: 1, level: 0, below: -1 };
const moonOnPath = (at: number, height: string, r: number, lift: number): V => {
  const a = (at / 12) * PI;
  return [-cos(a) * r, HIGH[height] * lift, sin(a) * r];
};
const eclipseSpace: Picture = (ask) => {
  const { now, at, aspect } = ask;
  const R = 3.3;
  const moon = moonOnPath(at, now.set.height, R, 1.25);
  const what = eclipseAt(now.at, now.set.height);
  return {
    id: "eclipse-space",
    sky: NIGHT,
    eye: aside({ at: [-0.6, 4.6, 12.4], to: [-1.1, aspect < 1.7 ? 1.3 : -0.1, 0], fov: aspect < 1.7 ? 46 : 34 }, 1.1, ask),
    light: { at: [-40, 0, 0], strong: 3.8, dim: 0.35 },
    things: [
      { k: "stars", o: 1 },
      { k: "glow", at: [-7, 0, 0], size: 7, colour: "#ffb648" },
      { k: "ball", at: [-7, 0, 0], r: 1.7, skin: "sun" },
      { k: "ring", at: [0, HIGH[now.set.height] * 1.25, 0], r: R, colour: "#a9b4ff", wide: 0.028, o: 0.75 },
      { k: "cone", from: [0, 0, 0], to: [6.4, 0, 0], r0: 0.98, r1: 0.62, colour: "#7c5cff", o: 0.3 },
      { k: "cone", from: moon, to: add(moon, [2.6, 0, 0]), r0: 0.38, r1: 0.1, colour: "#7c5cff", o: 0.42 },
      { k: "ball", at: [0, 0, 0], r: 1, skin: "earth", spin: PI, lit: true },
      ...(what === "solar" ? ([{ k: "ball", at: [-0.9, 0, 0], r: 0.13, skin: "lamp", tint: "#171331" }] as Thing[]) : []),
      { k: "ball", at: moon, r: 0.4, skin: "moon", spin: Math.atan2(-moon[2], moon[0]) + PI, lit: what !== "lunar", ...(what === "lunar" ? { tint: "#b4472f" } : {}) },
    ],
    names: [
      { text: "Sun", at: [-6.4, -2.15, 0] },
      { text: "Earth", at: [0, -1.4, 0.4] },
      { text: "Moon", at: add(moon, [0, aspect < 1.7 ? -0.72 : 0.72, 0]) },
    ],
  };
};
/** From the Earth, looking at the Moon. The Moon just covers the Sun, as the real one does. */
const eclipseSky: Picture = ({ now, at, small }) => {
  const moon = moonOnPath(at, now.set.height, 10, 1.55);
  const what = eclipseAt(now.at, now.set.height);
  const settled = abs(at - now.at) < 0.06;
  const nearSun = at < 1 || at > 23;
  const look = nearSun ? ([-10, 0, 0] as V) : moon;
  return {
    id: nearSun ? "eclipse-sun" : "eclipse-moon",
    sky: nearSun ? (what === "solar" && settled ? "#1b1740" : BLUE) : NIGHT,
    eye: { at: [0, 0, 0], to: look, fov: small ? 26 : 30 },
    light: { at: [-60, 0, 0], strong: 4, dim: 0.12 },
    things: [
      ...(nearSun && !(what === "solar" && settled) ? [] : ([{ k: "stars", o: 0.8 }] as Thing[])),
      ...(nearSun ? ([{ k: "glow", at: [-20, 0, 0], size: what === "solar" && settled ? 7 : 8, colour: what === "solar" && settled ? "#fff6e0" : "#fff0b0" }, { k: "ball", at: [-20, 0, 0], r: 2, skin: "sun" }] as Thing[]) : []),
      ...(nearSun ? ([{ k: "ball", at: moon, r: 1.04, skin: "lamp", tint: what === "solar" ? "#171331" : "#86bfe9" }] as Thing[]) : ([{ k: "ball", at: moon, r: 1.05, skin: "moon", spin: Math.atan2(-moon[2], moon[0]) + PI, lit: !(what === "lunar" && settled), ...(what === "lunar" && settled ? { tint: "#b4472f" } : {}) }] as Thing[])),
    ],
  };
};

// ------------------------------------------------------------ star patterns
/** Real distances run from tens to thousands of light years. Here they are squeezed, so that all of the pattern fits: the order is right. */
const depthOf = (ly: number, all: number[]) => {
  const [a, b] = [Math.log(min(...all)), Math.log(max(...all))];
  return 9 + ((Math.log(ly) - a) / (b - a || 1)) * 11;
};
const starPattern: Picture = ({ now, at, spec, aspect }) => {
  const id = spec.figure ?? "orion";
  const { stars: list, lines } = CONSTELLATIONS[id];
  const wide = 0.62;
  const from: V = [0, 0, 0];
  const all = list.map((s) => s.far);
  const spots = flatten(id).map(([x, y], i): V => {
    const d = depthOf(all[i], all);
    return [x * wide * d, y * wide * d, -d];
  });
  const joined = Math.round(at);
  const side = now.set.from === "side";
  const done = joined >= list.length;
  return {
    id: "stars",
    sky: NIGHT,
    eye: side ? { at: [23, 5, -9], to: [0, -0.2, -11.5], fov: aspect < 1.1 ? 46 : 36 } : { at: [0, 0, 0.01], to: [0, 0, -10], fov: aspect < 0.9 ? 56 : 48 },
    things: [
      { k: "stars", o: 0.35 },
      ...lines.filter(([a, b]) => a < joined && b < joined).map(([a, b]): Thing => ({ k: "line", from: spots[a], to: spots[b], colour: done ? "#ffd66b" : "#a9b4ff", wide: 0.035, o: 0.9 })),
      ...(side ? spots.map((s): Thing => ({ k: "line", from, to: s, colour: "#5b57a6", wide: 0.018, o: 0.6 })) : []),
      ...list.map(({ mag }, i): Thing => ({ k: "dot", at: spots[i], size: 21 - mag * 2.6, colour: i < joined ? "#fff3c4" : "#ffffff" })),
      ...(side ? ([{ k: "ball", at: from, r: 0.55, skin: "earth" }] as Thing[]) : []),
    ],
    names: side ? [{ text: "Earth", at: [0, -1.1, 0] }] : [],
    spots: side || done ? [] : list.map((_, i) => ({ do: `to:${i + 1}`, text: String(i + 1), at: spots[i], made: i < joined })),
  };
};

const nightTurn: Picture = ({ now, at }) => {
  const north = now.set.facing === "north";
  // At midnight, Orion (5.6 hours) is at its highest.
  const things = (["orion", "plough", "cassiopeia"] as const).filter((id) => north === (id !== "orion")).flatMap((id): Thing[] => {
    const { stars, lines } = CONSTELLATIONS[id];
    const spots = stars.map(({ ra, dec }) => times(inSky(at - 6 - (ra - 5.6), dec), 30));
    return [...lines.map(([a, b]): Thing => ({ k: "line", from: spots[a], to: spots[b], colour: "#a9b4ff", wide: 0.13, o: 0.9 })), ...stars.map(({ mag }, i): Thing => ({ k: "dot", at: spots[i], size: 15 - mag * 1.5, colour: "#fff3c4" }))];
  });
  const middle = (id: Constellation) => {
    const { stars } = CONSTELLATIONS[id];
    const sum = stars.reduce<V>((a, { ra, dec }) => add(a, inSky(at - 6 - (ra - 5.6), dec)), [0, 0, 0]);
    return times(unit(sum), 30);
  };
  /** Beside the pattern, on the side away from the North Star. */
  const outside = (id: Constellation) => add(middle(id), sub(middle(id), times(POLE, 30)), 0.3);
  const facing = north ? -1 : 1;
  return {
    id: `night-${now.set.facing}`,
    sky: NIGHT,
    eye: { at: [0, 1.9, -6.4 * facing], to: [0, north ? 8 : 5.6, 3 * facing], fov: north ? 84 : 74 },
    light: { at: [-4, 9, -8 * facing], strong: 1.3, dim: 0.9 },
    things: [
      { k: "stars", o: 0.35, turn: ((at - 6) * PI) / 12, axis: POLE },
      ...things,
      ...(north ? ([{ k: "dot", at: times(POLE, 30), size: 17, colour: "#cfe4ff" }] as Thing[]) : []),
      disc([0, -0.02, 0], 26, "#1d3a35"),
      ...tree(-7 * facing, 8 * facing, 2.6),
      ...tree(7.5 * facing, 9 * facing, 3.2),
      { k: "pip", at: [0, 0, 0], up: [0, 1, 0], ahead: [0, 0, facing], size: 1.5 },
    ],
    names: north
      ? [{ text: "North Star", at: add(times(POLE, 30), [0, -3.4, 0]) }, { text: "Plough", at: outside("plough"), quiet: true }, { text: "Cassiopeia", at: outside("cassiopeia"), quiet: true }]
      : [{ text: "east", at: [12, 0.4, 14], quiet: true }, { text: "west", at: [-12, 0.4, 14], quiet: true }, ...(middle("orion")[1] > 3 ? [{ text: "Orion", at: add(middle("orion"), [0, 1, 0]), quiet: true }] : [])],
  };
};

// ------------------------------------------------------------ near and far stars
const fromTheShip: Picture = ({ now, at }) => {
  const id = now.set.star as StarName;
  const { colour, size } = STARS[id];
  const low = Math.floor(at);
  const mag = magnitude(id, low) + (magnitude(id, min(low + 1, DISTANCES.length - 1)) - magnitude(id, low)) * (at - low);
  const near = max(0, 1 - at * 1.6);
  const how = looks(id, now.at);
  const big = min(3.4, 0.35 + sqrt(size) * 0.62) * near ** 2;
  const shine = max(0, min(1, (6.6 - mag) / 9));
  return {
    id: "far",
    sky: blend(NIGHT, colour, near * (id === "proxima" ? 0.04 : 0.22)),
    eye: { at: [0, 0, 9], to: [0, 0, 0], fov: 46 },
    light: { at: [0, 1, 0], strong: 1.4, dim: 1.6 },
    things: [
      { k: "stars", o: 0.55 },
      ...(shine > 0 ? ([{ k: "glow", at: [0, 0.4, 0], size: 0.25 + shine * 1.6 + big * 3.4, colour, o: min(1, 0.35 + shine) }] as Thing[]) : []),
      ...(big > 0.02 ? ([{ k: "ball", at: [0, 0.4, 0], r: big, skin: "sun", tint: colour }] as Thing[]) : []),
      ...(shine > 0 ? ([{ k: "dot", at: [0, 0.4, 0.1 + big], size: big > 0.05 ? 0.1 : 2 + shine * 15, colour, o: how === "faint" ? 0.75 : 1 }] as Thing[]) : []),
      { k: "pip", at: [-2.6, -3.4, 2.6], up: [0, 1, 0], ahead: unit([2.6, 0.6, -2.6]), size: 1.9 },
    ],
    names: [{ text: `${STARS[id].name.replace("the", "The")}: ${how === "invisible" ? "too faint to see" : how}`, at: [0, how === "blinding" ? -2.9 : -0.8, 0] }],
  };
};

// ------------------------------------------------------------ is the Earth a ball?
const BALL = 13;
/** A sailing ship on the sea, `at` the bottom of it, leaning with the curve. */
function ship(at: V, up: V, across: V, k: number, flat = false): Thing[] {
  const p = (x: number, y: number): V => add(add(at, across, x * k), up, y * k);
  const sheet = (pts: [number, number][], colour: string): Thing => ({ k: "face", pts: pts.map(([x, y]) => p(x, y)), colour });
  return [
    sheet([[-0.75, 0.42], [0.8, 0.42], [0.55, -0.04], [-0.5, -0.04]], "#c2410c"),
    ...(flat ? [] : [sheet([[-0.75, 0.42], [0.8, 0.42], [0.77, 0.33], [-0.72, 0.33]], "#fdba74")]),
    { k: "line", from: p(0, 0.4), to: p(0, 2), colour: "#7a4a21", wide: 0.035 * k },
    sheet([[0.06, 0.62], [0.72, 0.62], [0.06, 1.85]], "#ffffff"),
    sheet([[-0.06, 0.62], [-0.6, 0.62], [-0.06, 1.7]], "#fee2e2"),
    sheet([[0, 2], [0.32, 1.92], [0, 1.82]], "#7c3aed"),
  ];
}
/** How far round the ball the ship is, for each step. The eye is low, so the sea hides the hull at step 4 and all of it at 8. */
const roundBall = (at: number) => at * 0.0762;
const EYE_HIGH = 0.26;
const sideOn: Picture = ({ now, at, aspect }) => {
  const flat = now.set.earth === "flat";
  const a = roundBall(at);
  const up: V = flat ? [0, 1, 0] : [sin(a), cos(a), 0];
  const start = -3.2;
  const foot: V = flat ? [start + BALL * a, 0, 0] : [start + BALL * sin(a), BALL * (cos(a) - 1), 0];
  const eye: V = [start - 0.55, EYE_HIGH + 0.42, 0];
  const top = add(foot, up, 1.05);
  return {
    id: `sail-side-${now.set.earth}`,
    sky: BLUE,
    eye: { at: [0.4, 0.6, 14], to: [0.4, -0.9, 0], fov: aspect < 1.1 ? 42 : 34 },
    light: { at: [-6, 12, 10], strong: 2.4, dim: 1.4 },
    things: [
      ...(flat
        ? ([{ k: "face", pts: [[start - 6, 0, 0], [9, 0, 0], [9, -0.5, 0], [start - 6, -0.5, 0]], colour: "#1f86d6" }, { k: "face", pts: [[start - 6, -0.5, 0], [9, -0.5, 0], [9, -1.1, 0], [start - 6, -1.1, 0]], colour: "#8b6f47" }] as Thing[])
        : ([{ k: "ball", at: [start, -BALL, -1.2], r: BALL, skin: "sea", lit: true }] as Thing[])),
      ...ship(foot, up, flat ? [1, 0, 0] : [cos(a), -sin(a), 0], 0.55),
      { k: "line", from: eye, to: top, colour: "#facc15", wide: 0.022, o: 0.95 },
      { k: "face", pts: [[start - 1.1, 0.06, 0.05], [start - 0.4, 0.06, 0.05], [start - 0.4, 0.2, 0.05], [start - 1.1, 0.2, 0.05]], colour: "#8b6f47" },
      { k: "pip", at: [start - 0.75, 0.2, 0.05], up: [0, 1, 0], ahead: unit([1, 0, 0.7]), size: 0.8 },
    ],
    names: [],
  };
};
/** How much of the ship the sea hides at each step, where the ship is 2 high and its hull 0.42. */
const SUNK = [0, 0, 0, 0.21, 0.43, 0.8, 1.25, 1.5, 2.2];
const throughTelescope: Picture = ({ now, at }) => {
  const flat = now.set.earth === "flat";
  // The ship starts near, and a telescope is needed: so it doesn't shrink as fast as it really would.
  const a = roundBall(at);
  const far = 3.4 + at * 0.85;
  const low = min(7, Math.floor(at));
  const hidden = flat ? 0 : SUNK[low] + (SUNK[low + 1] - SUNK[low]) * (at - low);
  const k = 1.25 - at * 0.045;
  const waves = [0.9, 1.7, 2.6].map((z): Thing => ({ k: "line", from: [-9, -0.94, -z], to: [9, -0.94, -z], colour: "#5fb4e8", wide: 0.012, o: 0.6 }));
  return {
    id: "sail-telescope",
    sky: BLUE,
    eye: { at: [0, 0.1, 3.2], to: [0, 0.12, -4], fov: 34 },
    things: [
      ...ship([0, -0.95 - hidden * k + (flat ? at * 0.03 : 0), -far], [sin(a * 0.2), cos(a * 0.2), 0], [1, 0, 0], k, true),
      // The sea in front: its edge is the horizon.
      ...(flat ? ([{ k: "face", pts: [[-30, -0.95 + at * 0.03, -far + 0.09], [30, -0.95 + at * 0.03, -far + 0.09], [30, -9, -far + 0.09], [-30, -9, -far + 0.09]], colour: "#1f86d6" }] as Thing[]) : ([{ k: "face", pts: [[-30, -0.95, -far + 0.09], [30, -0.95, -far + 0.09], [30, -9, -far + 0.09], [-30, -9, -far + 0.09]], colour: "#1f86d6" }] as Thing[])),
      ...waves,
    ],
    names: [],
  };
};
const shadows: Picture = ({ now, at }) => {
  const ball = now.set.shape === "ball";
  const turn = (at * PI) / 6;
  const [face, rim]: V[] = [[cos(turn), 0, sin(turn)], [-sin(turn), 0, cos(turn)]];
  const oval = (middle: V, x: V, r: number, colour: string, o?: number): Thing => ({ k: "face", pts: Array.from({ length: 40 }, (_, i): V => add(add(middle, x, cos((i / 20) * PI) * r), [0, 1, 0], sin((i / 20) * PI) * r)), colour, o });
  const wall = 3.4;
  const spread = 1.7;
  const wide = ball ? 1 : max(0.05, abs(cos(turn)));
  return {
    id: "shade",
    sky: "#2a2350",
    eye: { at: [-5.2, 2.4, 8.2], to: [0.5, 0.1, 0], fov: 42 },
    light: { at: [-4.4, 0, 0], strong: 3, dim: 0.9 },
    things: [
      { k: "face", pts: [[-6, -1.9, -4], [wall, -1.9, -4], [wall, -1.9, 4], [-6, -1.9, 4]], colour: "#4b3f7a" },
      { k: "face", pts: [[wall, -1.9, -3.6], [wall, 3, -3.6], [wall, 3, 3.2], [wall, -1.9, 3.2]], colour: "#f1e7c8" },
      { k: "cone", from: [-3.6, 0, 0], to: [wall - 0.05, 0, 0], r0: 0.12, r1: 2.2, colour: "#ffe9a8", o: 0.16 },
      oval([wall - 0.03, 0, 0], [0, 0, wide], spread * 0.86, "#3d3356", 0.92),
      { k: "ball", at: [-3.7, 0, 0], r: 0.24, skin: "lamp", tint: "#fff3c4" },
      { k: "glow", at: [-3.7, 0, 0], size: 1.9, colour: "#ffd66b" },
      { k: "line", from: [-3.7, -0.24, 0], to: [-3.7, -1.9, 0], colour: "#8a80b8", wide: 0.07 },
      { k: "line", from: [0, -0.8, 0], to: [0, -1.9, 0], colour: "#8a80b8", wide: 0.05 },
      ...(ball ? ([{ k: "ball", at: [0, 0, 0], r: 0.86, skin: "jupiter", spin: turn, lit: true }] as Thing[]) : [oval(times(face, -0.03), rim, 0.86, "#e0533d"), oval(times(face, -0.045), rim, 0.6, "#fff7ed"), oval(times(face, 0.03), rim, 0.86, "#f59e7a")]),
    ],
    names: [{ text: "shadow", at: [wall, -1.62, 1.4], quiet: true }],
  };
};

const PICTURES: Record<LabName, Record<string, Picture>> = {
  day: { space: fromSpace, sky: inTheSky, garden },
  year: { space: orbitAbove, sky: yearSky },
  month: { space: monthSpace },
  planets: { space: solarSystem },
  eclipse: { space: eclipseSpace, sky: eclipseSky },
  stars: { sky: starPattern },
  night: { sky: nightTurn },
  far: { sky: fromTheShip },
  sail: { telescope: throughTelescope, side: sideOn },
  shade: { room: shadows },
};
/** The names of the pictures on show: the big one, and the one in the window. */
export const picturesOf = (spec: SpaceProps) => spec.pictures ?? labOf(spec).pictures.slice(0, 2);
export const frameOf = (picture: string, ask: Ask): Frame => PICTURES[ask.spec.lab][picture](ask);

/** How a drag moves the dial: round a path, seen from space, or to the side. `turn` is steps for each picture's width. */
export const DRAG: Partial<Record<LabName, { round?: (v: V) => number; height?: (now: SpaceNow) => number; turn?: number }>> = {
  day: { turn: 22 },
  year: { round: (v) => ((Math.atan2(-v[2], v[0]) / PI) * 6 + 12) % 12 },
  month: { round: (v) => ((Math.atan2(v[2], -v[0]) / (2 * PI) + 1) % 1) * MOON_TRIP },
  eclipse: { round: (v) => ((Math.atan2(v[2], -v[0]) / PI) * 12 + 24) % 24, height: (now) => HIGH[now.set.height] * 1.25 },
  night: { turn: 14 },
  far: { turn: -8 },
  sail: { turn: 9 },
  shade: { turn: 8 },
};
