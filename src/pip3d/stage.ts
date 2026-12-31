// Draws Pip into any number of canvases with one WebGL context: phones allow only a few, and each Pip on screen
// would otherwise need its own. Each picture is drawn off screen, then copied to the canvas that wants it.
// Other 3D pictures, such as the Moon in src/space3d, are drawn with the same one: see paint().
import { Box3, DirectionalLight, HemisphereLight, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { type BodyId, type ColourId, type DecorationId, findDecoration, type Look, type Outfit, PLAIN, wearing } from "../core/pip/decorations";
import type { MoveId } from "../core/pip/moves";
import type { Mood } from "../core/stages/types";
import { buildPip, type Pip, type Pose } from "./body";
import { buildDecoration } from "./decorations";
import { FIT } from "./outfits";

/** The part of the scene a view shows, in Pip's units (see parts.ts). Matched by .buddy-3d in src/ui/styles.css. */
const VIEW = { size: 3.42, centreY: 0.36 };
const FPS = 30;
const HOP_S = 0.45;
const MAX_DPR = 2;
/** How long to wait for a lost context to come back before giving up on 3D. */
const LOST_MS = 2000;
/** Slower than this between frames, on average, and Pip stops moving so the lesson gets the time instead. */
const SLOW_FRAME_MS = 50;
/** Drawing done by the processor, not a graphics chip. Browsers don't reliably say so when asked not to. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
const PICTURE_PX = 208;
/** The moment of joining in that is shown where nothing moves. */
const MET_STILL = 0.18;
const AT_REST: Pose = { mood: "happy", talking: false, t: 0, since: Infinity, turn: 0, hop: 1 };

interface Shown {
  mood: Mood;
  talking: boolean;
  look: Look;
  move?: MoveId;
  /** The child has joined in with the greeting that Pip offers. */
  met?: boolean;
}

export interface PipView {
  show(next: Partial<Shown>): void;
  /** Turn Pip by hand, in radians. */
  turnBy(angle: number): void;
  /** Turn the shortest way to face the child. */
  front(): void;
  /** Turn smoothly by this much more. */
  spin(angle: number): void;
  hop(): void;
  dispose(): void;
}

interface View extends Shown {
  canvas: HTMLCanvasElement;
  started: number;
  moodSince: number;
  metSince: number;
  hopSince: number;
  turn: number;
  turnTo: number;
  dirty: boolean;
}

export class Stage {
  private scene = new Scene();
  private camera = camera();
  private pip: Pip;
  private dressed?: Look;
  private views = new Set<View>();
  private pictures = new Map<string, HTMLCanvasElement>();
  private frame = 0;
  private last = 0;
  private lost = false; // keep the last picture meanwhile
  private ticked = 0;
  private frameMs = 1000 / 60;

  /** `still`: no animation, one picture for each change. For slow devices, and people who prefer less motion. */
  private constructor(
    private renderer: WebGLRenderer,
    private still: boolean,
    onGone: () => void,
  ) {
    renderer.setPixelRatio(1);
    renderer.setClearColor("#000000", 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.autoClear = false;
    lights(this.scene, true);
    this.pip = buildPip();
    this.scene.add(this.pip.root);
    // The browser can take the context away, for example while the tab is in the background, and usually gives it back.
    let waiting: number | undefined;
    renderer.domElement.addEventListener("webglcontextlost", () => {
      this.lost = true;
      waiting = window.setTimeout(onGone, LOST_MS);
    });
    renderer.domElement.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      clearTimeout(waiting);
      this.redraw();
    });
  }

  /** Null when this browser can't do WebGL: use the flat Pip. `onGone` is called if it stops being able to later. */
  static create(calm: boolean, onGone: () => void): Stage | null {
    const canvas = document.createElement("canvas");
    const wants = { alpha: true, antialias: true, powerPreference: "low-power" } as const;
    try {
      const quick = webgl(canvas, { ...wants, failIfMajorPerformanceCaveat: true });
      // Refused for want of a graphics chip: ask again on a fresh canvas, as the refusal sticks to the first.
      const slow = quick ? null : document.createElement("canvas");
      const context = quick ?? (slow && webgl(slow, wants));
      if (!context || context.isContextLost()) return null;
      const still = calm || !quick || SOFTWARE.test(rendererName(context));
      return new Stage(new WebGLRenderer({ canvas: slow ?? canvas, context, ...wants }), still, onGone);
    } catch (e) {
      console.warn("3D is unavailable, so Pip is drawn flat", e);
      return null;
    }
  }

  view(canvas: HTMLCanvasElement, shown: Partial<Shown> = {}): PipView {
    const now = performance.now();
    const v: View = { mood: "happy", talking: false, look: PLAIN, ...shown, canvas, started: now, moodSince: now, metSince: now, hopSince: -Infinity, turn: 0, turnTo: 0, dirty: true };
    this.views.add(v);
    this.drawPip(v, now); // now, not on the next frame, so there's no blink as it takes the flat Pip's place
    const resized = new ResizeObserver(() => {
      v.dirty = true;
      this.wake();
    });
    resized.observe(canvas);
    this.wake();
    const change = (f: () => void) => {
      f();
      v.dirty = true;
      this.wake();
    };
    return {
      show: (next) =>
        change(() => {
          if ((next.mood && next.mood !== v.mood) || ("move" in next && next.move !== v.move)) v.moodSince = performance.now();
          if (next.met && !v.met) v.metSince = performance.now();
          Object.assign(v, next);
        }),
      turnBy: (a) => change(() => (v.turn = v.turnTo = v.turn + a)),
      front: () => change(() => (v.turnTo = Math.round(v.turn / (2 * Math.PI)) * 2 * Math.PI)),
      spin: (a) => change(() => (v.turnTo += a)),
      hop: () => change(() => (v.hopSince = performance.now())),
      dispose: () => {
        resized.disconnect();
        this.views.delete(v);
      },
    };
  }

  /** A picture of a body in this colour, for its button. */
  bodyPicture(body: BodyId, colour: ColourId): HTMLCanvasElement {
    return this.once(`${body} ${colour}`, (canvas) => this.drawOnce({ ...PLAIN, body, colour }, -0.25, 0.32, canvas));
  }

  /** A picture of this Pip in a whole outfit. */
  outfitPicture(outfit: Outfit, body: BodyId, colour: ColourId): HTMLCanvasElement {
    return this.once(`${outfit.id} ${body} ${colour}`, (canvas) => this.drawOnce({ body, colour, worn: wearing(outfit) }, -0.25, 0.32, canvas));
  }

  /** A picture of Pip doing a dance or a greeting, for its button. */
  movePicture(move: MoveId, body: BodyId, colour: ColourId): HTMLCanvasElement {
    return this.once(`${move} ${body} ${colour}`, (canvas) => this.drawOnce({ ...PLAIN, body, colour }, 0, 0.32, canvas, { mood: "wow", move }, 3.5));
  }

  /** A picture of one decoration for its button. Clothes and things for Pip's back are shown on Pip: alone, they are hard to make out. */
  picture(id: DecorationId): HTMLCanvasElement {
    return this.once(id, (canvas) => {
      const slot = findDecoration(id)!.slot;
      if (slot === "suit" || (slot === "back" && !FIT[id]?.beside)) return this.drawOnce({ ...PLAIN, worn: { [slot]: id } }, ANGLE[id] ?? -0.25, 0.18, canvas);
      const scene = new Scene();
      lights(scene, false);
      const item = buildDecoration(id);
      item.rotation.y += ANGLE[id] ?? -0.35;
      scene.add(item);
      const box = new Box3().setFromObject(item);
      const size = box.getSize(new Vector3());
      this.draw(scene, camera(Math.max(size.x, size.y) * 1.14, box.getCenter(new Vector3())), canvas, PICTURE_PX);
    });
  }

  private once(key: string, draw: (canvas: HTMLCanvasElement) => void): HTMLCanvasElement {
    let canvas = this.pictures.get(key);
    if (!canvas) {
      canvas = document.createElement("canvas");
      draw(canvas);
      if (!this.lost) this.pictures.set(key, canvas);
    }
    return canvas;
  }

  private drawOnce(look: Look, turn: number, centreY: number, canvas: HTMLCanvasElement, doing: Partial<Pose> = {}, size = 3.1) {
    this.pip.dress(look);
    this.dressed = look;
    this.pip.pose({ ...AT_REST, turn, ...doing });
    this.draw(this.scene, camera(size, new Vector3(0, centreY, 0)), canvas, PICTURE_PX);
  }

  private redraw() {
    for (const v of this.views) v.dirty = true;
    this.wake();
  }

  private wake() {
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.frame = 0;
    if (!this.views.size) return;
    this.watchSpeed(now);
    const turning = [...this.views].some((v) => v.turn !== v.turnTo);
    if (!this.still) this.wake();
    // Idle breathing doesn't need every frame; turning does. The 4 ms allows for frames that come slightly early.
    const due = now - this.last >= 1000 / FPS - 4 || turning;
    if (!due) return this.wake();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    for (const v of this.views) {
      if (this.still) v.turn = v.turnTo;
      else {
        v.turn += (v.turnTo - v.turn) * (1 - Math.exp(-dt * 7));
        if (Math.abs(v.turnTo - v.turn) < 0.002) v.turn = v.turnTo = v.turnTo % (2 * Math.PI);
      }
      if (this.still && !v.dirty) continue;
      this.drawPip(v, now);
      v.dirty = false;
    }
  };

  private watchSpeed(now: number) {
    const ms = now - this.ticked;
    this.ticked = now;
    if (this.still || ms > 500) return; // the first frame, or back from another tab
    this.frameMs += (ms - this.frameMs) * 0.03;
    if (this.frameMs < SLOW_FRAME_MS) return;
    this.still = true;
    this.redraw();
  }

  private drawPip(v: View, now: number) {
    if (this.dressed !== v.look) {
      this.pip.dress(v.look);
      this.dressed = v.look;
    }
    const s = (from: number) => (now - from) / 1000;
    this.pip.pose(
      this.still
        ? { ...AT_REST, mood: v.mood, move: v.move, met: v.met ? MET_STILL : undefined, turn: v.turn }
        : { mood: v.mood, move: v.move, met: v.met ? s(v.metSince) : undefined, talking: v.talking, t: s(v.started), since: s(v.moodSince), turn: v.turn, hop: Math.min(1, s(v.hopSince) / HOP_S) },
    );
    const { canvas } = v;
    this.draw(this.scene, this.camera, canvas, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, MAX_DPR)));
  }

  private draw(scene: Scene, cam: PerspectiveCamera, to: HTMLCanvasElement, size: number) {
    this.paint(to, size, size, (gl) => gl.render(scene, cam));
  }

  /** No animation, please: draw only when something changes. */
  get calm() {
    return this.still;
  }

  /** Draw any 3D picture into a canvas, `w` × `h` pixels. False if it couldn't be: the canvas is hidden, or 3D is away for a moment. */
  paint(to: HTMLCanvasElement, w: number, h: number, render: (gl: WebGLRenderer) => void): boolean {
    if (!w || !h || this.lost) return false;
    if (to.width !== w || to.height !== h) [to.width, to.height] = [w, h];
    const gl = this.renderer;
    // One drawing area, as big as the biggest canvas so far: resizing it for each picture would be slow.
    const { width, height } = gl.domElement;
    if (width < w || height < h) gl.setSize(Math.max(width, w), Math.max(height, h), false);
    gl.setViewport(0, 0, w, h);
    gl.setScissor(0, 0, w, h);
    gl.setScissorTest(true);
    gl.clear();
    render(gl);
    const paint = to.getContext("2d")!;
    paint.clearRect(0, 0, w, h);
    paint.drawImage(gl.domElement, 0, gl.domElement.height - h, w, h, 0, 0, w, h);
    return true;
  }
}

const webgl = (canvas: HTMLCanvasElement, options: WebGLContextAttributes) => canvas.getContext("webgl2", options) as WebGL2RenderingContext | null;

/** The plain name is hidden in some browsers, and the detailed one in others. */
function rendererName(gl: WebGL2RenderingContext): string {
  const detail = gl.getExtension("WEBGL_debug_renderer_info");
  return `${gl.getParameter(gl.RENDERER)} ${detail ? gl.getParameter(detail.UNMASKED_RENDERER_WEBGL) : ""}`;
}

/** How far to turn each decoration for its picture. */
const ANGLE: Partial<Record<DecorationId, number>> = { cape: Math.PI - 0.6, "dino-spikes": Math.PI / 2 + 0.55, "rocket-pack": 0.45, "royal-cape": Math.PI - 0.6, tiara: -0.15, "dino-hood": -0.3, "round-glasses": -0.25, "star-glasses": -0.25, "hero-mask": -0.2, "butterfly-wings": 0.2, "space-helmet": -0.2, "pirate-hat": -0.2, "bow-tie": 0 };

/** A camera that sees `size` units, from slightly above. */
function camera(size = VIEW.size, look = new Vector3(0, VIEW.centreY, 0)) {
  const fov = 24;
  const away = size / 2 / Math.tan((fov / 2) * (Math.PI / 180));
  const c = new PerspectiveCamera(fov, 1, 0.1, away * 3);
  c.position.set(look.x, look.y + away * 0.13, look.z + away);
  c.lookAt(look);
  return c;
}

function lights(scene: Scene, shadows: boolean) {
  const sky = new HemisphereLight("#ffffff", "#ffe9d2", 2.1);
  const sun = new DirectionalLight("#fff6e8", 2.1);
  sun.position.set(-2.2, 4.2, 4.5);
  const rim = new DirectionalLight("#dff1ff", 0.9);
  rim.position.set(3, 2, -3);
  scene.add(sky, sun, rim);
  if (!shadows) return;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 12 });
}
