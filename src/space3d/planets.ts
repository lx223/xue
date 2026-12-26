// The Sun, the Earth and the Moon, painted by code: there are no picture files.
// Maps are drawn flat, with longitude across (−180 to 180) and latitude down (90 to −90), then wrapped round a ball.
import { AdditiveBlending, CanvasTexture, type ColorRepresentation, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderChunk, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace } from "three";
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
