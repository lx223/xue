// The Sun, the Earth and the Moon, painted by code: there are no picture files.
// Maps are drawn flat, with longitude across (−180 to 180) and latitude down (90 to −90), then wrapped round a ball.
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, type ColorRepresentation, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Points, PointsMaterial, RingGeometry, ShaderChunk, SphereGeometry, Sprite,
  SpriteMaterial, SRGBColorSpace,
} from "three";
import type { PlanetName } from "../core/space/planets";
import { LAND } from "./land";

const { PI, cos, sin, sqrt } = Math;
const [W, H] = [2048, 1024];
const px = (lon: number) => ((lon + 180) / 360) * W;
const py = (lat: number) => ((90 - lat) / 180) * H;

function canvas(w = W, h = H) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

function texture(c: HTMLCanvasElement, colour = true) {
  const t = new CanvasTexture(c);
  if (colour) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The same "random" numbers every time, so every child sees the same Moon. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** A round patch on the ball, `r` degrees across from its middle. Wider on the flat map near the poles, and drawn twice where it crosses the edge. */
function patch(g: CanvasRenderingContext2D, lon: number, lat: number, r: number, fill: string | CanvasGradient, squash = 1) {
  const stretch = 1 / Math.max(0.15, cos((lat * PI) / 180));
  for (const shift of [-360, 0, 360]) {
    g.save();
    g.translate(px(lon + shift), py(lat));
    g.scale(stretch, squash);
    g.fillStyle = fill;
    g.beginPath();
    g.arc(0, 0, (r / 180) * H, 0, 2 * PI);
    g.fill();
    g.restore();
  }
}

function soft(g: CanvasRenderingContext2D, r: number, stops: [number, string][]) {
  const f = g.createRadialGradient(0, 0, 0, 0, 0, (r / 180) * H);
  for (const [at, colour] of stops) f.addColorStop(at, colour);
  return f;
}

const BALL = new SphereGeometry(1, 96, 64);

export function buildEarth(): { earth: Mesh; clouds: Mesh } {
  const { c, g } = canvas();
  const sea = g.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, "#5fb4e8");
  sea.addColorStop(0.35, "#1f86d6");
  sea.addColorStop(0.5, "#1574cc");
  sea.addColorStop(0.65, "#1f86d6");
  sea.addColorStop(1, "#5fb4e8");
  g.fillStyle = sea;
  g.fillRect(0, 0, W, H);
  // Ice, forest, desert, rainforest, and the same again going south.
  const land = g.createLinearGradient(0, 0, 0, H);
  for (const [lat, colour] of [[80, "#f4f9ff"], [70, "#dfeadb"], [60, "#6fae62"], [45, "#69b551"], [30, "#d9c076"], [20, "#e3c06d"], [8, "#5fae4b"], [-8, "#3f9d48"], [-22, "#c9b566"], [-35, "#7ab558"], [-58, "#7ab558"], [-64, "#f4f9ff"]] as const)
    land.addColorStop((90 - lat) / 180, colour);
  g.fillStyle = land;
  g.strokeStyle = "#bfe6fa"; // shallow water round the coast
  g.lineWidth = 7;
  g.lineJoin = "round";
  const rings = new Path2D();
  for (const ring of LAND.trim().split("\n")) {
    ring.split(" ").forEach((p, i) => {
      const [lon, lat] = p.split(",").map(Number);
      if (i) rings.lineTo(px(lon), py(lat));
      else rings.moveTo(px(lon), py(lat));
    });
    rings.closePath();
  }
  g.stroke(rings);
  g.fill(rings);
  const earth = new Mesh(BALL, new MeshStandardMaterial({ map: texture(c), roughness: 0.75 }));

  const sky = canvas(W / 2, H / 2);
  sky.g.scale(0.5, 0.5);
  const next = random(11);
  for (let i = 0; i < 46; i++) {
    const [lon, lat] = [next() * 360 - 180, (next() + next() - 1) * 68];
    for (let j = 0; j < 9; j++) patch(sky.g, lon + (next() - 0.5) * 26, lat + (next() - 0.5) * 5, 1.5 + next() * 3, "rgba(255,255,255,0.62)", 0.7);
  }
  const clouds = new Mesh(BALL, new MeshStandardMaterial({ map: texture(sky.c), transparent: true, opacity: 0.8, roughness: 1, depthWrite: false }));
  clouds.scale.setScalar(1.018);
  return { earth, clouds };
}

/** The Moon's dark seas, where they really are on the side that faces us: longitude, latitude and size in degrees. */
const SEAS = [
  [-16, 33, 18], [-32, 36, 9], [17, 27, 11], [31, 9, 13], [22, 14, 8], [59, 17, 7], [52, -6, 11], [48, 3, 7], [35, -15, 6], [-17, -20, 12], [-24, -10, 11],
  [-39, -24, 6], [-55, 18, 15], [-50, 32, 11], [-46, 2, 13], [-60, 6, 9], [0, 56, 6], [-18, 57, 6], [16, 55, 6], [-34, 56, 5], [4, 13, 5], [-8, 4, 6],
] as const;
/** Craters bright enough to see from the Earth. */
const BRIGHT = [[-11, -43, 2.6, 26], [-20, 10, 2.2, 11], [-38, 8, 1.3, 8], [-47, 24, 1.3, 5], [61, -9, 2, 7]] as const;

export function buildMoon(): Mesh {
  const paint = canvas();
  const height = canvas();
  const next = random(5);
  paint.g.fillStyle = "#d9d4c8";
  paint.g.fillRect(0, 0, W, H);
  height.g.fillStyle = "#808080";
  height.g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) patch(paint.g, next() * 360 - 180, next() * 170 - 85, 3 + next() * 8, next() > 0.5 ? "rgba(255,252,240,0.10)" : "rgba(120,112,110,0.08)");
  for (const [lon, lat, r] of SEAS) {
    patch(paint.g, lon, lat, r * 1.15, soft(paint.g, r * 1.15, [[0, "rgba(118,116,126,0.85)"], [0.72, "rgba(124,121,130,0.72)"], [1, "rgba(130,126,132,0)"]]));
    patch(height.g, lon, lat, r, soft(height.g, r, [[0, "rgba(96,96,96,0.7)"], [0.8, "rgba(96,96,96,0.6)"], [1, "rgba(96,96,96,0)"]]));
  }
  for (const [lon, lat, r, rays] of BRIGHT) {
    patch(paint.g, lon, lat, rays * 0.45, soft(paint.g, rays * 0.45, [[0, "rgba(255,253,244,0.8)"], [1, "rgba(255,253,244,0)"]]));
    for (let i = 0; i < 11; i++) {
      const turn = (i + next() * 0.7) * ((2 * PI) / 11);
      const long = rays * (0.55 + next() * 0.6);
      for (let k = 0.2; k < 1; k += 0.04) patch(paint.g, lon + cos(turn) * long * k, lat + sin(turn) * long * k, 0.9 * (1.1 - k), "rgba(255,253,244,0.28)");
    }
    crater(lon, lat, r);
  }
  for (let i = 0; i < 520; i++) {
    const r = 0.5 + next() ** 5 * 5.5;
    const [lon, lat] = [next() * 360 - 180, (Math.asin(next() * 2 - 1) * 180) / PI];
    const inSea = SEAS.some(([x, y, s]) => sqrt((x - lon) ** 2 + (y - lat) ** 2) < s);
    if (inSea && r > 0.9) continue; // the seas are smoother
    crater(lon, lat, r);
  }
  function crater(lon: number, lat: number, r: number) {
    patch(paint.g, lon, lat, r * 1.3, soft(paint.g, r * 1.3, [[0, "rgba(140,134,130,0.4)"], [0.62, "rgba(140,134,130,0.34)"], [0.76, "rgba(255,252,242,0.5)"], [1, "rgba(255,252,242,0)"]]));
    patch(height.g, lon, lat, r * 1.4, soft(height.g, r * 1.4, [[0, "rgba(40,40,40,0.75)"], [0.5, "rgba(46,46,46,0.7)"], [0.7, "rgba(235,235,235,0.8)"], [1, "rgba(128,128,128,0)"]]));
  }
  const moon = new Mesh(BALL, new MeshStandardMaterial({ map: texture(paint.c), bumpMap: texture(height.c, false), bumpScale: 2, roughness: 1 }));
  // The real Moon looks almost evenly bright right up to the edge of its dark half, unlike a smooth ball. So make light
  // that falls on it at a slant count for more.
  moon.material.color.setScalar(1.05);
  moon.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_pars_fragment>",
      ShaderChunk.lights_physical_pars_fragment.replace("float dotNL = saturate( dot( geometryNormal, directLight.direction ) );", "float dotNL = pow( saturate( dot( geometryNormal, directLight.direction ) ), 0.42 );"),
    );
  };
  return moon;
}

/** A round glow, always facing the camera. */
export function glow(colour: string, size: number, middle = 0): Sprite {
  const { c, g } = canvas(256, 256);
  const f = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  f.addColorStop(0, colour);
  if (middle) f.addColorStop(middle, colour);
  f.addColorStop(middle + (1 - middle) * 0.35, `${colour}55`);
  f.addColorStop(1, `${colour}00`);
  g.fillStyle = f;
  g.fillRect(0, 0, 256, 256);
  const s = new Sprite(new SpriteMaterial({ map: texture(c), transparent: true, depthWrite: false, blending: AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

/** A small round star. */
export function dot(): CanvasTexture {
  const { c, g } = canvas(32, 32);
  g.fillStyle = "#fff";
  g.arc(16, 16, 15, 0, 2 * PI);
  g.fill();
  return texture(c);
}

export function buildSun(): Mesh {
  const { c, g } = canvas(1024, 512);
  g.scale(0.5, 0.5);
  g.fillStyle = "#ffc42e";
  g.fillRect(0, 0, W, H);
  const next = random(3);
  const colours = ["rgba(255,236,150,0.35)", "rgba(255,150,30,0.22)", "rgba(255,246,196,0.3)"];
  for (let i = 0; i < 700; i++) patch(g, next() * 360 - 180, next() * 170 - 85, 2 + next() * 6, colours[i % 3]);
  return new Mesh(BALL, new MeshBasicMaterial({ map: texture(c) }));
}

export const flat = (color: ColorRepresentation, opacity = 1) => new MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });

/** The other planets, in stripes from north to south, with a few marks. */
const FACES: Record<Exclude<PlanetName, "earth">, { bands: [lat: number, colour: string][]; rough?: [string, number, number]; streaks?: number }> = {
  mercury: { bands: [[90, "#9c948a"], [0, "#b3a99c"], [-90, "#948b82"]], rough: ["rgba(70,62,58,0.35)", 170, 5] },
  venus: { bands: [[90, "#e6cf98"], [45, "#f3dfae"], [10, "#e9c987"], [-30, "#f5e2b4"], [-90, "#dfc388"]], streaks: 60 },
  mars: { bands: [[90, "#fff6ee"], [80, "#f0d9c8"], [74, "#c9683f"], [10, "#d2734a"], [-40, "#bd5a35"], [-80, "#c9683f"], [-86, "#fff6ee"], [-90, "#ffffff"]], rough: ["rgba(110,48,30,0.28)", 60, 13] },
  jupiter: { bands: [[90, "#a88f7a"], [60, "#cdb498"], [40, "#efe0c6"], [26, "#b9805a"], [14, "#c28b62"], [8, "#f6ead2"], [-6, "#f4e5c8"], [-10, "#a96f4c"], [-22, "#b87a52"], [-28, "#efdcbc"], [-50, "#c9ab8c"], [-90, "#a28a76"]], streaks: 220 },
  saturn: { bands: [[90, "#c9ad74"], [55, "#dcc48c"], [30, "#efdcaa"], [10, "#e3c98d"], [-15, "#f2e0b0"], [-45, "#d8bd83"], [-90, "#c0a46c"]], streaks: 60 },
  uranus: { bands: [[90, "#c5f1f2"], [0, "#97dde2"], [-90, "#7fcfd8"]] },
  neptune: { bands: [[90, "#3a62d8"], [20, "#4472ea"], [-20, "#335fd6"], [-90, "#2b4fbf"]], streaks: 40 },
};
export function buildPlanet(name: Exclude<PlanetName, "earth">): Mesh {
  const { c, g } = canvas(W / 2, H / 2);
  g.scale(0.5, 0.5);
  const { bands, rough, streaks = 0 } = FACES[name];
  const paint = g.createLinearGradient(0, 0, 0, H);
  for (const [lat, colour] of bands) paint.addColorStop((90 - lat) / 180, colour);
  g.fillStyle = paint;
  g.fillRect(0, 0, W, H);
  const next = random(name.length * 7 + name.charCodeAt(0));
  if (rough) for (let i = 0; i < rough[1]; i++) patch(g, next() * 360 - 180, next() * 140 - 70, 1 + next() * rough[2], rough[0], 0.7);
  for (let i = 0; i < streaks; i++) {
    g.fillStyle = next() > 0.5 ? "rgba(255,255,255,0.16)" : "rgba(80,40,20,0.12)";
    g.beginPath();
    g.ellipse(next() * W, py((next() - 0.5) * 130), 40 + next() * 190, 2 + next() * 7, 0, 0, 2 * PI);
    g.fill();
  }
  if (name === "jupiter") for (const lon of [-150, -30, 90]) for (const [r, colour] of [[11, "rgba(246,232,206,0.8)"], [8.5, "#c4532f"], [5, "#d9714a"]] as const) patch(g, lon, -21, r, colour, 0.62); // the storm, more than once so that it always shows
  if (name === "neptune") patch(g, 20, -20, 9, "rgba(22,40,120,0.7)", 0.6);
  return new Mesh(BALL, new MeshLambertMaterial({ map: texture(c) }));
}

/** Saturn's rings, for a planet one unit in radius. */
export function buildRings(): Mesh {
  const { c, g } = canvas(256, 4);
  for (const [from, to, colour] of [[0, 0.2, "rgba(214,196,150,0.35)"], [0.2, 0.62, "rgba(240,224,182,0.95)"], [0.62, 0.68, "rgba(0,0,0,0)"], [0.68, 0.94, "rgba(216,198,156,0.85)"], [0.94, 1, "rgba(216,198,156,0.2)"]] as const) {
    g.fillStyle = colour;
    g.fillRect(from * 256, 0, (to - from) * 256, 4);
  }
  const [inner, outer] = [1.25, 2.25];
  const ring = new RingGeometry(inner, outer, 96, 1);
  const at = ring.getAttribute("position");
  const uv = ring.getAttribute("uv");
  for (let i = 0; i < at.count; i++) uv.setXY(i, (Math.hypot(at.getX(i), at.getY(i)) - inner) / (outer - inner), 0.5);
  return new Mesh(ring, new MeshBasicMaterial({ map: texture(c), transparent: true, side: DoubleSide, depthWrite: false }));
}

/** The background stars: even over the whole sky, in a fixed pattern. */
export function starField(): Points<BufferGeometry, PointsMaterial> {
  const at: number[] = [];
  const tint: number[] = [];
  for (let i = 0; i < 1500; i++) {
    const y = 1 - (2 * (i + 0.5)) / 1500;
    const turn = i * 2.39996 + sin(i * 12.9898) * 2;
    const r = sqrt(1 - y * y);
    at.push(cos(turn) * r * 80, y * 80, sin(turn) * r * 80);
    const bright = 0.25 + 0.75 * Math.abs(sin(i * 78.233)) ** 4;
    tint.push(bright, bright, bright * (i % 5 ? 1 : 0.8));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  g.setAttribute("color", new Float32BufferAttribute(tint, 3));
  return new Points(g, new PointsMaterial({ size: 4.5, sizeAttenuation: false, map: dot(), vertexColors: true, transparent: true, depthWrite: false }));
}
