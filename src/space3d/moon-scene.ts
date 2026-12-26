// The Sun, the Earth and the Moon in 3D, with Pip on the Earth. The child drags the Moon round, and sees two views of the
// same moment: from space, and from where Pip stands.
//
// The middle of the Earth is (0, 0, 0) and its radius is 1. North is up (+y) and the Sun is far away along −x.
// Sizes and distances are not to scale: the real Moon would be 60 Earth radii away.
import {
  BufferGeometry, Color, CylinderGeometry, DirectionalLight, Float32BufferAttribute, Group, HemisphereLight, type Intersection, Matrix4, Mesh, type MeshStandardMaterial, PerspectiveCamera, Plane, Points,
  PointsMaterial, Quaternion, Raycaster, Scene, TorusGeometry, Vector2, Vector3, type WebGLRenderer,
} from "three";
import type { Look } from "../core/pip/decorations";
import { buildPip } from "../pip3d/body";
import { between, wrap } from "../core/space/phases";
import { buildEarth, buildMoon, buildSun, dot, flat, glow } from "./planets";

const { PI, atan2, cos, exp, max, min, sin, tan } = Math;
const RAD = PI / 180;

const MOON_R = 0.45;
const ORBIT_R = 3.5;
/** The Moon's path is tilted, so at full moon the Moon misses the Earth's shadow. Really 5°, and steeper here to clear it at this scale. */
const TILT = 21 * RAD;
const SUN = new Vector3(-8.6, 0, 0);
const SUN_R = 2.1;
/** Where Pip stands: the UK. */
const HOME = { lon: -2, lat: 53 };
const PIP = 0.42;

const NIGHT = "#120d33"; // as --night in space3d.css

/** Things only the view from space shows, such as the Moon's path. */
const EXTRAS = 1;

export type Place = "space" | "earth";

const moonAt = (angle: number) => {
  const a = angle * RAD;
  return new Vector3(-cos(a) * cos(TILT), -cos(a) * sin(TILT), sin(a)).multiplyScalar(ORBIT_R);
};

/** What one picture shows. The scene is shared: each picture on the page has a Shot of its own, and sets it up before drawing. */
export interface Shot {
  /** Degrees since new moon. Moves smoothly towards `aim`. */
  angle: number;
  aim: number;
  place: Place;
  /** 0 in space, 1 beside Pip. */
  flown: number;
  /** Which way the child has turned the view from space, in degrees. No `up` yet: chosen to suit the picture's shape. */
  round: number;
  up?: number;
  /** Width over height. */
  aspect: number;
  /** Show the Earth's shadow. */
  shadow: boolean;
  /** Show the white ring that says "drag me". */
  handle: boolean;
  look: Look;
}

/** A tall picture has room for a rounder path. */
const upFor = (s: Shot) => s.up ?? (s.aspect > 1.25 ? 27 : 40);

/** Turn the view from space, by a distance dragged in pixels. */
export function turnView(s: Shot, dx: number, dy: number) {
  s.round = max(-75, min(75, s.round - dx * 0.3));
  s.up = max(6, min(86, upFor(s) + dy * 0.3));
}

/** Move a shot on by `dt` seconds: the Moon slides to where the child put it, and the view flies between its two places. */
export function advance(s: Shot, dt: number, calm: boolean) {
  s.angle += between(s.angle, s.aim) * (calm ? 1 : 1 - exp(-dt * 12));
  const goal = s.place === "earth" ? 1 : 0;
  const left = goal - s.flown;
  s.flown = calm ? goal : s.flown + Math.sign(left) * min(Math.abs(left), dt / 1.5);
}

export class MoonScene {
  private shot!: Shot;
  private dressed?: Look;
  private space = new Scene();
  /** Pip has lights of their own, or the Earth's night would hide them. */
  private front = new Scene();
  private from = { space: new PerspectiveCamera(30, 1, 0.1, 200), earth: new PerspectiveCamera(66, 1, 0.02, 200) };
  private flying = new PerspectiveCamera(30, 1, 0.02, 200);
  private lens = new PerspectiveCamera(19, 1, 1.5, 60);
  private earth: Mesh;
  private clouds: Mesh;
  private moon = buildMoon();
  private pip = buildPip();
  private stand = new Group();
  private sun = new Group();
  private ring: Mesh;
  private halo: Mesh;
  private shade: Mesh;

  constructor() {
    this.space.background = new Color(NIGHT);
    const { earth, clouds } = buildEarth();
    [this.earth, this.clouds] = [earth, clouds];
    this.moon.scale.setScalar(MOON_R);

    const ball = buildSun();
    ball.scale.setScalar(SUN_R);
    const flare = glow("#ffb648", SUN_R * 5.4, 0.3);
    this.sun.position.copy(SUN);
    const air = glow("#3f9cff", 3.1, 0.55);
    this.ring = new Mesh(new TorusGeometry(ORBIT_R, 0.028, 8, 200), flat("#a9b4ff", 0.75));
    // A flat ring, tipped so that full moon (+x) is the highest point.
    this.ring.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(-sin(TILT), cos(TILT), 0));
    this.halo = new Mesh(new TorusGeometry(MOON_R * 1.5, 0.035, 10, 64), flat("#ffffff", 0.9));
    this.shade = new Mesh(new CylinderGeometry(0.8, 1, ORBIT_R + 1.6, 48, 1, true), flat("#7c5cff", 0.32));
    this.shade.rotation.z = -PI / 2;
    this.shade.position.x = (ORBIT_R + 1.6) / 2;
    this.shade.visible = false;

    const light = new DirectionalLight("#fffaf0", 4.2);
    light.position.copy(SUN);
    light.layers.enableAll();
    const dim = new HemisphereLight("#7f8cff", "#4a4f9c", 0.32);
    dim.layers.enableAll();
    this.space.add(earth, clouds, this.moon, light, dim, stars());
    this.space.add(air, this.ring, this.halo, this.shade, this.sun);
    this.sun.add(ball, flare);
    for (const extra of [ball, flare, air, this.ring, this.halo, this.shade]) extra.layers.set(EXTRAS);
    for (const cam of [this.from.space, this.from.earth, this.flying]) cam.layers.enable(EXTRAS);

    this.pip.root.scale.setScalar(PIP);
    this.stand.add(this.pip.root);
    const key = new DirectionalLight("#fff6e8", 2.2);
    key.position.set(-3, 4, 5);
    this.front.add(this.stand, new HemisphereLight("#ffffff", "#ffe9d2", 2.2), key);
  }

  /** Give back the memory the painted maps take on the graphics chip. They go back by themselves if the scene is drawn again. */
  rest() {
    this.space.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const m = o.material as MeshStandardMaterial;
      m.map?.dispose();
      m.bumpMap?.dispose();
    });
  }

  /** The Moon's angle for a point on the picture (−1 to 1 each way), or null if it isn't near the Moon's path. */
  angleUnder(x: number, y: number, grabbing: boolean): number | null {
    if (this.shot.flown > 0.5) return null;
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x, y), this.from.space);
    const hits: Intersection[] = [];
    this.earth.raycast(ray, hits);
    if (grabbing && hits.length) return null;
    const flatPath = new Plane(new Vector3(-sin(TILT), cos(TILT), 0), 0);
    const at = ray.ray.intersectPlane(flatPath, new Vector3());
    if (!at) return null;
    const reach = at.length() / ORBIT_R;
    const near = new Vector3().copy(this.moon.position).project(this.from.space);
    const onMoon = Math.hypot((near.x - x) * this.from.space.aspect, near.y - y) < 0.24;
    if (grabbing && !onMoon && (reach < 0.72 || reach > 1.32)) return null;
    return wrap(atan2(at.z, -at.x / cos(TILT)) / RAD);
  }

  /** Where to write the names, as a share of the picture's width and height. Undefined when out of sight. */
  labels(): Record<"Sun" | "Earth" | "Moon", { x: number; y: number } | undefined> {
    const cam = this.camera();
    const spot = (v: Vector3) => {
      const p = v.project(cam);
      return this.shot.flown < 0.05 && Math.abs(p.x) < 0.97 && Math.abs(p.y) < 0.97 ? { x: (p.x + 1) / 2, y: (1 - p.y) / 2 } : undefined;
    };
    const m = this.moon.position;
    return { Sun: spot(new Vector3(this.sun.position.x, -SUN_R - 0.45, 0)), Earth: Math.hypot(m.x, m.z - 1.2) < 1.9 ? undefined : spot(new Vector3(0, -1.42, 0)), Moon: spot(new Vector3(m.x, m.y - MOON_R * 1.5 - 0.5, m.z)) };
  }

  /** Put everything where this shot has it. `t` is the time in seconds, for the small movements; 0 keeps everything still. */
  set(shot: Shot, t: number) {
    this.shot = shot;
    if (this.dressed !== shot.look) {
      this.dressed = shot.look;
      this.pip.dress({ ...shot.look, worn: { ...shot.look.worn, hat: "space-helmet" } });
    }
    this.shade.visible = shot.shadow;
    this.halo.visible = shot.handle;
    this.widen(this.from.space, shot.aspect);
    this.widen(this.from.earth, shot.aspect);

    const at = moonAt(shot.angle);
    this.moon.position.copy(at);
    this.moon.rotation.y = atan2(at.z, -at.x); // the same side always faces us
    // The Earth turns to the hour when the Moon is highest in Pip's sky.
    this.earth.rotation.y = atan2(-at.z, at.x) - HOME.lon * RAD;
    this.clouds.rotation.y = this.earth.rotation.y + t * 0.012;

    const south = new Vector3(at.x, 0, at.z).normalize();
    const up = south.clone().multiplyScalar(cos(HOME.lat * RAD)).setY(sin(HOME.lat * RAD));
    const ahead = at.clone().addScaledVector(up, -at.dot(up)).normalize();
    this.stand.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(up.clone().cross(ahead), up, ahead));
    this.stand.position.copy(up).multiplyScalar(1 + 1.04 * PIP);

    this.aimCameras(up, ahead);
    this.pip.pose({ mood: "happy", talking: false, t, since: Infinity, turn: 0, hop: 1 });

    this.halo.position.copy(at);
    this.halo.quaternion.copy(this.camera().quaternion);
    this.halo.scale.setScalar(1 + sin(t * 3.4) * 0.07);
    (this.ring.material as { opacity: number }).opacity = 0.75 * (1 - shot.flown * 0.7);
  }

  private aimCameras(up: Vector3, ahead: Vector3) {
    const { space, earth } = this.from;
    // From space: back far enough for the Moon's whole path and some of the Sun, clear of Pip's window at the top right.
    const wide = space.aspect > 1.25;
    const [left, right] = wide ? [-9.2, 7.4] : [-5.9, 4];
    this.sun.position.x = wide ? SUN.x : -7.1; // nearer on a narrow screen, so some of it shows
    const middle = new Vector3((left + right) / 2, wide ? 0.45 : 0.75, 0) /* a little low, to leave room for Pip's window */;
    const halfWidth = tan((space.fov / 2) * RAD) * space.aspect;
    const steep = sin(upFor(this.shot) * RAD);
    const away = max((right - left) / 2 / halfWidth + ORBIT_R * 0.55, (ORBIT_R * (0.78 + steep * 0.5)) / tan((space.fov / 2) * RAD) + ORBIT_R * 0.6);
    space.position.setFromSphericalCoords(away, (90 - upFor(this.shot)) * RAD, this.shot.round * RAD).add(middle);
    space.lookAt(middle);
    // From the Earth: over Pip's shoulder, looking up at the Moon.
    earth.position.copy(this.stand.position).addScaledVector(up, 1.4).addScaledVector(ahead, -1.75);
    earth.up.copy(up);
    const sight = this.moon.position.clone().sub(earth.position).normalize();
    earth.lookAt(earth.position.clone().add(sight.addScaledVector(ahead, 0.95).addScaledVector(up, -0.42)));
    this.lens.position.set(0, 0, 0);
    this.lens.lookAt(this.moon.position);
  }

  /** The camera the big picture is taken with: one of the two places, or somewhere on the way. */
  private camera(): PerspectiveCamera {
    const { space, earth } = this.from;
    const { flown } = this.shot;
    if (flown <= 0) return space;
    if (flown >= 1) return earth;
    const k = flown * flown * (3 - 2 * flown);
    const cam = this.flying;
    cam.position.lerpVectors(space.position, earth.position, 1 - (1 - k) ** 1.6);
    cam.quaternion.copy(new Quaternion().slerpQuaternions(space.quaternion, earth.quaternion, k));
    cam.fov = space.fov + (earth.fov - space.fov) * k;
    cam.aspect = space.aspect;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return cam;
  }

  /** The small round picture: the Moon as Pip sees it, close up, or the view from space when the big picture is Pip's. */
  drawWindow(gl: WebGLRenderer) {
    if (this.shot.place === "space") {
      this.earth.visible = this.clouds.visible = false;
      this.paint(gl, this.lens, false);
      this.earth.visible = this.clouds.visible = true;
      return;
    }
    const cam = this.from.space;
    const { aspect } = cam;
    this.widen(cam, 1);
    this.paint(gl, cam);
    this.widen(cam, aspect);
  }

  draw(gl: WebGLRenderer) {
    this.paint(gl, this.camera());
  }

  private widen(cam: PerspectiveCamera, aspect: number) {
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
  }

  private paint(gl: WebGLRenderer, cam: PerspectiveCamera, withPip = true) {
    gl.render(this.space, cam);
    if (withPip) gl.render(this.front, cam);
  }
}

function stars(): Points {
  const at: number[] = [];
  const tint: number[] = [];
  // Even over the whole sky, in a fixed pattern.
  for (let i = 0; i < 1500; i++) {
    const y = 1 - (2 * (i + 0.5)) / 1500;
    const turn = i * 2.39996 + sin(i * 12.9898) * 2;
    const r = Math.sqrt(1 - y * y);
    at.push(cos(turn) * r * 80, y * 80, sin(turn) * r * 80);
    const bright = 0.25 + 0.75 * Math.abs(sin(i * 78.233)) ** 4;
    tint.push(bright, bright, bright * (i % 5 ? 1 : 0.8));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  g.setAttribute("color", new Float32BufferAttribute(tint, 3));
  return new Points(g, new PointsMaterial({ size: 4.5, sizeAttenuation: false, map: dot(), vertexColors: true, transparent: true, depthWrite: false }));
}
