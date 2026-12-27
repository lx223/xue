// Draws the pictures of the space lab with three.js. Meshes are kept and used again: each frame takes as many of each kind as it needs, and hides the rest.
import {
  BackSide, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, type Object3D, PerspectiveCamera, PointLight, Points,
  PointsMaterial, Quaternion, Scene, SphereGeometry, Sprite, TorusGeometry, Vector3, type WebGLRenderer,
} from "three";
import type { Look } from "../core/pip/decorations";
import { buildPip } from "../pip3d/body";
import { buildEarth, buildMoon, buildPlanet, buildRings, buildSun, dot, glow, starField } from "./planets";
import type { Eye, Frame, Skin, Thing, V } from "./view";

const UP = new Vector3(0, 1, 0);
const vec = (v: V) => new Vector3(...v);

type Of<K extends Thing["k"]> = Extract<Thing, { k: K }>;
interface Kept {
  used: number;
  all: Object3D[];
}

const PLAIN: Partial<Record<Skin, string>> = { cloud: "#ffffff", leaves: "#3f9d48", sea: "#1f86d6", lamp: "#ffffff", clay: "#c98b5a" };
const TUBE = new CylinderGeometry(1, 1, 1, 10, 1);
const SMOOTH = new SphereGeometry(1, 128, 96);

export class SpacePainter {
  private scene = new Scene();
  /** Pip has lights of their own, or the night would hide them. */
  private front = new Scene();
  private lamp = new PointLight("#fffaf0", 1, 0, 0);
  private dim = new HemisphereLight("#a9b4ff", "#6a6fae", 0.5);
  private eye = new PerspectiveCamera(40, 1, 0.05, 400);
  private kept = new Map<string, Kept>();
  private pip = buildPip();
  private stand = new Group();
  private dressed?: Look;
  private night = starField();

  constructor() {
    this.scene.add(this.lamp, this.dim, this.night);
    this.stand.add(this.pip.root);
    const key = new PointLight("#fff6e8", 2.2, 0, 0);
    key.position.set(-3, 40, 50);
    this.front.add(this.stand, new HemisphereLight("#ffffff", "#ffe9d2", 2.4), key);
  }

  /** Give back the memory the painted maps take on the graphics chip. They go back by themselves if the scene is drawn again. */
  rest() {
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const m = o.material as MeshStandardMaterial;
      m.map?.dispose();
      m.bumpMap?.dispose();
    });
  }

  draw(gl: WebGLRenderer, { sky, light, things }: Frame, eye: Eye, aspect: number, look: Look, t: number) {
    this.scene.background = new Color(sky);
    this.lamp.visible = this.dim.visible = !!light;
    if (light) {
      this.lamp.position.set(...light.at);
      this.lamp.intensity = light.strong ?? 3;
      this.dim.intensity = light.dim ?? 0.5;
    }
    for (const k of this.kept.values()) k.used = 0;
    this.stand.visible = this.night.visible = false;
    for (const x of things) this.put(x, look, t);
    for (const { used, all } of this.kept.values()) all.forEach((o, i) => (o.visible = i < used));

    const cam = this.eye;
    cam.fov = eye.fov;
    cam.aspect = aspect;
    cam.position.set(...eye.at);
    cam.up.set(...(eye.up ?? [0, 1, 0]));
    cam.lookAt(...eye.to);
    cam.updateProjectionMatrix();
    this.night.position.copy(cam.position); // however far the eye goes, the background stars stay as far away
    gl.render(this.scene, cam);
    gl.render(this.front, cam); // always: it has no sky, so three.js goes back to clearing with nothing, as the pictures of Pip need
  }

  private take<T extends Object3D>(key: string, build: () => T): T {
    let kept = this.kept.get(key);
    if (!kept) this.kept.set(key, (kept = { used: 0, all: [] }));
    let o = kept.all[kept.used++] as T | undefined;
    if (!o) {
      o = build();
      kept.all.push(o);
      this.scene.add(o);
    }
    return o;
  }

  private put(x: Thing, look: Look, t: number) {
    if (x.k === "ball") this.ball(x);
    else if (x.k === "ring") {
      const o = this.take(`ring ${(x.wide / x.r).toFixed(4)}`, () => new Mesh(new TorusGeometry(1, x.wide / x.r, 8, 160), see()));
      paintIt(o, x.colour, x.o);
      o.position.set(...x.at);
      o.scale.setScalar(x.r);
      o.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), vec(x.up ?? [0, 1, 0]).normalize());
    } else if (x.k === "rings") {
      const o = this.take("rings", buildRings);
      o.position.set(...x.at);
      o.scale.setScalar(x.r);
      o.rotation.set(-Math.PI / 2 + 0.42, 0, 0);
    } else if (x.k === "line") {
      const o = this.take("line", () => new Mesh(TUBE, see()));
      paintIt(o, x.colour, x.o);
      stretch(o, x.from, x.to, x.wide, x.wide);
    } else if (x.k === "cone") {
      const thin = x.r1 / x.r0;
      const o = this.take(`cone ${thin.toFixed(3)}`, () => new Mesh(new CylinderGeometry(thin, 1, 1, 48, 1, true), see(DoubleSide)));
      paintIt(o, x.colour, x.o);
      stretch(o, x.from, x.to, x.r0, x.r0);
    } else if (x.k === "face") {
      const o = this.take(`face ${x.pts.length}`, () => new Mesh(fan(x.pts.length), see(DoubleSide)));
      paintIt(o, x.colour, x.o);
      const at = o.geometry.getAttribute("position");
      x.pts.forEach((p, i) => at.setXYZ(i, ...(p as [number, number, number])));
      at.needsUpdate = true;
      o.geometry.computeBoundingSphere();
    } else if (x.k === "glow") {
      const o = this.take(`glow ${x.colour}`, () => glow(x.colour, 1, 0.18)) as Sprite;
      o.position.set(...x.at);
      o.scale.setScalar(x.size);
      o.material.opacity = x.o ?? 1;
    } else if (x.k === "dot") {
      const o = this.take("dot", star);
      o.position.set(...x.at);
      o.material.color.set(x.colour);
      o.material.opacity = x.o ?? 1;
      o.material.size = x.size * this.grain;
    } else if (x.k === "stars") {
      this.night.visible = x.o > 0.01;
      this.night.material.opacity = x.o;
      this.night.quaternion.setFromAxisAngle(vec(x.axis ?? [0, 1, 0]), -(x.turn ?? 0));
    } else {
      this.stand.visible = true;
      if (this.dressed !== look) {
        this.dressed = look;
        this.pip.dress(look);
      }
      const up = vec(x.up);
      const ahead = vec(x.ahead).addScaledVector(up, -vec(x.ahead).dot(up)).normalize();
      this.stand.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(up.clone().cross(ahead), up, ahead));
      this.stand.scale.setScalar(x.size / TALL);
      this.stand.position.set(...x.at).addScaledVector(up, (FEET * x.size) / TALL);
      this.pip.pose({ mood: "happy", talking: false, t, since: Infinity, turn: 0, hop: 1 });
    }
  }

  /** Pixels of this picture for each pixel of one 400 pixels high. Set before drawing. */
  grain = 1;

  private ball({ at, r, skin, spin = 0, lit, tint }: Of<"ball">) {
    const o = this.take(`${skin} ${lit ? "lit" : "bright"}`, () => {
      if (skin === "earth") {
        const { earth, clouds } = buildEarth();
        earth.add(clouds);
        return lit ? earth : bright(earth);
      }
      if (skin === "moon") return lit ? buildMoon() : bright(buildMoon());
      if (skin === "sun") return buildSun();
      const plain = PLAIN[skin];
      if (!plain) return buildPlanet(skin as Parameters<typeof buildPlanet>[0]);
      return new Mesh(SMOOTH, lit ? new MeshLambertMaterial({ color: plain }) : new MeshBasicMaterial({ color: plain }));
    });
    const paint = o.material as MeshBasicMaterial;
    paint.color.set(tint ?? PLAIN[skin] ?? "#ffffff");
    o.position.set(...at);
    o.scale.setScalar(r);
    o.rotation.y = spin;
  }
}

/** Pip's height, and how far their middle is above their feet, in the units of src/pip3d. */
const TALL = 2.5;
const FEET = 1.04;

const see = (side?: typeof DoubleSide | typeof BackSide) => new MeshBasicMaterial({ transparent: true, ...(side ? { side } : {}) });
function paintIt(o: Mesh, colour: string, opacity = 1) {
  const m = o.material as MeshBasicMaterial;
  m.color.set(colour);
  m.opacity = opacity;
  m.depthWrite = opacity === 1;
}
function stretch(o: Mesh, from: V, to: V, x: number, z: number) {
  const [a, b] = [vec(from), vec(to)];
  o.position.copy(a).add(b).multiplyScalar(0.5);
  const along = b.sub(a);
  const long = along.length();
  o.scale.set(x, long || 0.0001, z);
  o.quaternion.copy(new Quaternion().setFromUnitVectors(UP, along.normalize()));
}
function fan(n: number): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(new Float32Array(n * 3), 3));
  g.setIndex(Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]).flat());
  return g;
}
function star(): Points<BufferGeometry, PointsMaterial> {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute([0, 0, 0], 3));
  return new Points(g, new PointsMaterial({ sizeAttenuation: false, map: dot(), transparent: true, depthWrite: false }));
}
/** The same ball, as if it gave out its own light. */
function bright(o: Mesh): Mesh {
  const { map } = o.material as MeshStandardMaterial;
  o.material = new MeshBasicMaterial({ map });
  return o;
}
