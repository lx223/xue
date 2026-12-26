// The Sun, the Earth and the Moon in 3D, with Pip on the Earth. The child drags the Moon round, and sees two views of the
// same moment: from space, and from where Pip stands.
//
// The middle of the Earth is (0, 0, 0) and its radius is 1. North is up (+y) and the Sun is far away along −x.
// Sizes and distances are not to scale: the real Moon would be 60 Earth radii away.
import {
  BufferGeometry, DirectionalLight, Float32BufferAttribute, Group, HemisphereLight, type Intersection, Matrix4, Mesh, PerspectiveCamera, Plane, Points, PointsMaterial,
  Quaternion, Raycaster, Scene, TorusGeometry, Vector2, Vector3, CylinderGeometry, type WebGLRenderer,
} from "three";
import { type Look } from "../core/pip/decorations";
import type { Mood } from "../core/stages/types";
import { buildPip } from "../pip3d/body";
import { between, wrap } from "./phases";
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

/** Things only the view from space shows, such as the Moon's path. */
const EXTRAS = 1;

export type Place = "space" | "earth";

const moonAt = (angle: number) => {
  const a = angle * RAD;
  return new Vector3(-cos(a) * cos(TILT), -cos(a) * sin(TILT), sin(a)).multiplyScalar(ORBIT_R);
};

export class MoonScene {
  /** Degrees since new moon. Moves smoothly towards `aim`. */
  angle: number;
  private aim: number;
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
  private place: Place = "space";
  private flown = 0; // 0 in space, 1 beside Pip
  /** Which way the child has turned the view from space. */
  private look = { round: 0, up: 0 }; // `up` is set by the first resize()
  private mood: Mood = "happy";
  private moodAt = 0;
  private hopAt = -9;
  private turn = 0;
  private facing = false;
  private started = false;

  constructor(
    angle: number,
    look: Look,
    private calm: boolean,
  ) {
    this.angle = this.aim = angle;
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

    this.pip.dress(look);
    this.pip.root.scale.setScalar(PIP);
    this.stand.add(this.pip.root);
    const key = new DirectionalLight("#fff6e8", 2.2);
    key.position.set(-3, 4, 5);
    this.front.add(this.stand, new HemisphereLight("#ffffff", "#ffe9d2", 2.2), key);
  }

  /** Move the Moon. `now` skips the slide. */
  moveTo(angle: number, now = false) {
    this.aim = this.angle + between(this.angle, angle);
    if (now || this.calm) this.angle = this.aim;
  }

  goTo(place: Place) {
    this.place = place;
    if (this.calm) this.flown = place === "earth" ? 1 : 0;
  }

  showShadow(on: boolean) {
    this.shade.visible = on;
  }

  /** The white ring that says "drag me". */
  showHandle(on: boolean) {
    this.halo.visible = on;
  }

  feel(mood: Mood, t: number) {
    if (mood === "wow") this.hopAt = t;
    this.mood = mood;
    this.moodAt = t;
    this.facing = mood !== "happy";
  }

  /** Turn the view from space, by a distance dragged in pixels. */
  turnView(dx: number, dy: number) {
    this.look.round = max(-75, min(75, this.look.round - dx * 0.3));
    this.look.up = max(6, min(86, this.look.up + dy * 0.3));
  }

  /** The Moon's angle for a point on the picture (−1 to 1 each way), or null if it isn't near the Moon's path. */
  angleUnder(x: number, y: number, grabbing: boolean): number | null {
    if (this.flown > 0.5) return null;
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
      return this.flown < 0.05 && Math.abs(p.x) < 0.97 && Math.abs(p.y) < 0.97 ? { x: (p.x + 1) / 2, y: (1 - p.y) / 2 } : undefined;
    };
    const m = this.moon.position;
    return { Sun: spot(new Vector3(this.sun.position.x, -SUN_R - 0.45, 0)), Earth: Math.hypot(m.x, m.z - 1.2) < 1.9 ? undefined : spot(new Vector3(0, -1.42, 0)), Moon: spot(new Vector3(m.x, m.y - MOON_R * 1.5 - 0.5, m.z)) };
  }

  /** Move everything on by `dt` seconds. True while something is still moving. */
  step(dt: number, t: number): boolean {
    const slide = this.calm || !this.started ? 1 : 1 - exp(-dt * 12);
    this.angle += (this.aim - this.angle) * slide;
    const goal = this.place === "earth" ? 1 : 0;
    this.flown = this.calm ? goal : max(0, min(1, this.flown + Math.sign(goal - this.flown) * min(Math.abs(goal - this.flown), dt / 1.5)));

    const at = moonAt(this.angle);
    this.moon.position.copy(at);
    this.moon.rotation.y = atan2(at.z, -at.x); // the same side always faces us
    // The Earth turns to the hour when the Moon is highest in Pip's sky.
    this.earth.rotation.y = atan2(-at.z, at.x) - HOME.lon * RAD;
    this.clouds.rotation.y = this.earth.rotation.y + (this.calm ? 0 : t * 0.012);

    const south = new Vector3(at.x, 0, at.z).normalize();
    const up = south.clone().multiplyScalar(cos(HOME.lat * RAD)).setY(sin(HOME.lat * RAD));
    const ahead = at.clone().addScaledVector(up, -at.dot(up)).normalize();
    this.stand.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(up.clone().cross(ahead), up, ahead));
    this.stand.position.copy(up).multiplyScalar(1 + 1.04 * PIP);

    this.aimCameras(up, ahead);
    // Pip watches the Moon, and turns round to talk to the child.
    const toChild = this.camera().position.clone().sub(this.stand.position).applyQuaternion(this.stand.quaternion.clone().invert());
    const turnTo = this.facing ? atan2(toChild.x, toChild.z) : 0;
    this.turn += (between(this.turn / RAD, turnTo / RAD) * RAD) * (this.calm ? 1 : 1 - exp(-dt * 6));
    this.pip.pose({ mood: this.mood, talking: false, t: this.calm ? 0 : t, since: this.calm ? Infinity : t - this.moodAt, turn: this.turn, hop: this.calm ? 1 : min(1, (t - this.hopAt) / 0.5) });
    this.pip.root.position.y *= PIP;

    this.halo.position.copy(at);
    this.halo.quaternion.copy(this.camera().quaternion);
    this.halo.scale.setScalar(this.calm ? 1 : 1 + sin(t * 3.4) * 0.07);
    (this.ring.material as { opacity: number }).opacity = 0.75 * (1 - this.flown * 0.7);
    this.started = true;
    return !this.calm || Math.abs(this.aim - this.angle) > 0.01;
  }

  private aimCameras(up: Vector3, ahead: Vector3) {
    const { space, earth } = this.from;
    // From space: back far enough for the Moon's whole path, and for some of the Sun.
    const wide = space.aspect > 1.25;
    const [left, right] = wide ? [-9.6, 4.6] : [-5.9, 4];
    this.sun.position.x = wide ? SUN.x : -7.1; // nearer on a narrow screen, so some of it shows
    const middle = new Vector3((left + right) / 2, wide ? 0.45 : 0.75, 0) /* a little low, to leave room for Pip's window */;
    const halfWidth = tan((space.fov / 2) * RAD) * space.aspect;
    const steep = sin(this.look.up * RAD);
    const away = max((right - left) / 2 / halfWidth + ORBIT_R * 0.55, (ORBIT_R * (0.62 + steep * 0.5)) / tan((space.fov / 2) * RAD) + ORBIT_R * 0.6);
    space.position.setFromSphericalCoords(away, (90 - this.look.up) * RAD, this.look.round * RAD).add(middle);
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
    if (this.flown <= 0) return space;
    if (this.flown >= 1) return earth;
    const k = this.flown * this.flown * (3 - 2 * this.flown);
    const cam = this.flying;
    cam.position.lerpVectors(space.position, earth.position, 1 - (1 - k) ** 1.6);
    cam.quaternion.copy(new Quaternion().slerpQuaternions(space.quaternion, earth.quaternion, k));
    cam.fov = space.fov + (earth.fov - space.fov) * k;
    cam.aspect = space.aspect;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return cam;
  }

  resize(aspect: number) {
    this.look.up ||= aspect > 1.25 ? 27 : 40; // a tall picture has room for a rounder path
    for (const cam of [this.from.space, this.from.earth]) {
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
  }

  /** The Moon as Pip sees it, close up, in a square of `size` pixels. */
  drawLens(gl: WebGLRenderer, size: number) {
    this.earth.visible = this.clouds.visible = false;
    this.paint(gl, size, size, this.lens, false);
    this.earth.visible = this.clouds.visible = true;
  }

  drawFromSpace(gl: WebGLRenderer, size: number) {
    const cam = this.from.space;
    const { aspect } = cam;
    this.resizeOne(cam, 1);
    this.paint(gl, size, size, cam, true);
    this.resizeOne(cam, aspect);
  }

  draw(gl: WebGLRenderer, w: number, h: number) {
    this.paint(gl, w, h, this.camera(), true);
  }

  private resizeOne(cam: PerspectiveCamera, aspect: number) {
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
  }

  private paint(gl: WebGLRenderer, w: number, h: number, cam: PerspectiveCamera, withPip: boolean) {
    gl.setViewport(0, 0, w, h);
    gl.setScissor(0, 0, w, h);
    gl.setScissorTest(true);
    gl.autoClear = false;
    gl.clear();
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
