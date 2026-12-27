// The planets, in order from the Sun. Years are in Earth years, distances are from the Sun compared with the Earth's, and widths are compared with the Earth's.
// From NASA's planetary fact sheet (https://nssdc.gsfc.nasa.gov/planetary/factsheet/).
export const PLANETS = {
  mercury: { name: "Mercury", year: 0.24, yearSays: "88 days", far: 0.4, wide: 0.4, rocky: true, fact: "Mercury is small, rocky, and nearest to the Sun." },
  venus: { name: "Venus", year: 0.62, yearSays: "225 days", far: 0.7, wide: 0.95, rocky: true, fact: "Venus is the hottest of all! Its thick air keeps the heat in." },
  earth: { name: "Earth", year: 1, yearSays: "365 days", far: 1, wide: 1, rocky: true, fact: "Home! Earth is the one with seas, and us." },
  mars: { name: "Mars", year: 1.88, yearSays: "687 days", far: 1.5, wide: 0.5, rocky: true, fact: "Mars is red and dusty. It's the last of the small, rocky ones." },
  jupiter: { name: "Jupiter", year: 11.9, yearSays: "12 years", far: 5.2, wide: 11, rocky: false, fact: "Jupiter is the biggest! That red spot is a storm wider than the Earth." },
  saturn: { name: "Saturn", year: 29.4, yearSays: "29 years", far: 9.6, wide: 9.1, rocky: false, fact: "Saturn's bright rings are bits of ice and rock." },
  uranus: { name: "Uranus", year: 84, yearSays: "84 years", far: 19, wide: 4, rocky: false, fact: "Uranus is an icy giant that spins on its side." },
  neptune: { name: "Neptune", year: 165, yearSays: "165 years", far: 30, wide: 3.9, rocky: false, fact: "Neptune is dark, windy, and furthest from the Sun." },
} as const;
export type PlanetName = keyof typeof PLANETS;
export const ORDER = Object.keys(PLANETS) as PlanetName[];

/** What to say about the planets flown past on the way, if there were any. `last` is where Pip was: `visit:venus`. */
export function flownPast(to: PlanetName, last?: string): string {
  const from = ORDER.indexOf(last?.split(":")[1] as PlanetName); // −1 for the Sun
  const here = ORDER.indexOf(to);
  const past = ORDER.slice(Math.min(from, here) + 1, Math.max(from, here)).map((p) => PLANETS[p].name);
  return past.length ? `Whoosh! We flew past ${past.length > 2 ? `${past.length} planets` : past.join(" and ")}.` : "";
}
