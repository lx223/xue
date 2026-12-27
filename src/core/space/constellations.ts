// Star patterns. Each star has its place in the sky (hours of right ascension, degrees of declination), how bright it looks (magnitude), and how far
// away it is in light years, all rounded. Positions and brightness are from the Yale Bright Star Catalogue; distances are from Hipparcos, and those of
// far-off stars, such as Orion's, are only known roughly.
interface Star {
  ra: number;
  dec: number;
  mag: number;
  far: number;
}
export interface Pattern {
  name: string;
  like: string;
  /** In the order they are joined. */
  stars: Star[];
  /** Lines between stars, by their place in the list. */
  lines: [number, number][];
}
const star = (ra: number, dec: number, mag: number, far: number): Star => ({ ra, dec, mag, far });

export const CONSTELLATIONS = {
  orion: {
    name: "Orion, the hunter",
    like: "two shoulders, two legs, and a belt of three stars",
    stars: [star(5.92, 7.4, 0.5, 550), star(5.42, 6.3, 1.6, 250), star(5.53, -0.3, 2.2, 1200), star(5.6, -1.2, 1.7, 2000), star(5.68, -1.9, 1.8, 1260), star(5.8, -9.7, 2.1, 650), star(5.24, -8.2, 0.1, 860)],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 5], [5, 6], [6, 2]],
  },
  plough: {
    name: "the Plough",
    like: "a saucepan with a bent handle",
    stars: [star(13.79, 49.3, 1.9, 104), star(13.4, 54.9, 2.2, 83), star(12.9, 56, 1.8, 83), star(12.26, 57, 3.3, 81), star(11.9, 53.7, 2.4, 83), star(11.03, 56.4, 2.4, 80), star(11.06, 61.8, 1.8, 123)],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
  },
  cassiopeia: {
    name: "Cassiopeia",
    like: "a wide letter W",
    stars: [star(0.15, 59.1, 2.3, 55), star(0.68, 56.5, 2.2, 228), star(0.95, 60.7, 2.2, 550), star(1.43, 60.2, 2.7, 99), star(1.91, 63.7, 3.4, 410)],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  leo: {
    name: "Leo, the lion",
    like: "a lion lying down, with a hook of stars for its head",
    stars: [star(9.76, 23.8, 3, 247), star(9.88, 26, 3.9, 124), star(10.28, 23.4, 3.4, 274), star(10.33, 19.8, 2.1, 130), star(10.12, 16.8, 3.5, 1270), star(10.14, 12, 1.4, 79), star(11.24, 15.4, 3.3, 165), star(11.82, 14.6, 2.1, 36), star(11.24, 20.5, 2.6, 58)],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 3]],
  },
  cygnus: {
    name: "Cygnus, the swan",
    like: "a swan flying with its wings out",
    stars: [star(20.69, 45.3, 1.3, 2600), star(20.37, 40.3, 2.2, 1800), star(19.94, 35.1, 3.9, 135), star(19.51, 28, 3.1, 430), star(20.77, 34, 2.5, 72), star(19.75, 45.1, 2.9, 165)],
    lines: [[0, 1], [1, 2], [2, 3], [1, 4], [1, 5]],
  },
  pegasus: {
    name: "Pegasus, the winged horse",
    like: "a great square of four stars",
    stars: [star(0.14, 29.1, 2.1, 97), star(23.06, 28.1, 2.4, 196), star(23.08, 15.2, 2.5, 133), star(0.22, 15.2, 2.8, 390)],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0]],
  },
} satisfies Record<string, Pattern>;
export type Constellation = keyof typeof CONSTELLATIONS;
