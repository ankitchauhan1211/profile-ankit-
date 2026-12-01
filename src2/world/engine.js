import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import * as T from "./textures.js";
import { HouseBuilder, HALL_SPAWN, roomSpawn, LAYOUT } from "./house.js";
import { ROOMS } from "./content.js";

const PLAYER_R = 0.42;
const WALK = 4.4;
const RUN = 7.4;
const ACCEL = 11;
const RAY_RANGE = 9;

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Pick a rendering tier from what the device tells us about itself. */
export function detectTier() {
  const ua = navigator.userAgent || "";
  const touch = (navigator.maxTouchPoints || 0) > 1;
  const mobile = /Android|iPhone|iPad|iPod|Mobile|Silk/i.test(ua) || (touch && window.innerWidth < 1024);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || (mobile ? 4 : 8);
  if (mobile && (cores <= 4 || mem <= 4)) return "low";
  if (mobile) return "mid";
  if (cores <= 4 || mem <= 4) return "mid";
  return "high";
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

const INTRO_PATH = [
  { pos: [-86, 30, 58], look: [0, 4, 0] },
  { pos: [-52, 11, 17], look: [0, 2.6, 0] },
  { pos: [-27.5, LAYOUT.EYE, 0], look: [26, 2.0, 0] },
];
const INTRO_TIME = 5.4;

export class WorldEngine {
  constructor(container, cb = {}) {
    this.host = container;
    this.cb = cb;
    this.tier = detectTier();
    this.disposed = false;
    this.ready = false;

    this.keys = Object.create(null);
    this.joy = { x: 0, y: 0 };
    this.velocity = new THREE.Vector3();
    this.solids = [];
    this.interactives = [];
    this.updaters = [];
    this.focused = null;
    this.drag = null;
    this.room = null;
    this.bob = 0;
    this.paused = false;

    this.intro = { active: true, t: 0 };
    this.tween = null;

    this._clock = new THREE.Clock();
    this._ray = new THREE.Raycaster();
    this._ray.far = RAY_RANGE;
    this._center = new THREE.Vector2(0, 0);
    this._frames = 0;
    this._acc = 0;
    this._reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;
  }

  /* ---------------- setup ---------------- */

  async init() {
    const cb = this.cb;
    const say = (p, label) => cb.onProgress?.(p, label);

    say(4, "Waking up the renderer");

    const pr = this.tier === "high" ? 2 : this.tier === "mid" ? 1.5 : 1.25;
    this.maxPR = Math.min(window.devicePixelRatio || 1, pr);

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.tier !== "low",
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setPixelRatio(this.maxPR);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = this.tier !== "low";
    this.renderer.shadowMap.type = this.tier === "high" ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

    const cv = this.renderer.domElement;
    cv.style.cssText = "display:block;width:100%;height:100%;outline:none;touch-action:none";
    cv.tabIndex = 0;
    this.host.appendChild(cv);

    this._onLost = (e) => {
      e.preventDefault();
      this.paused = true;
      cb.onContextLost?.();
    };
    cv.addEventListener("webglcontextlost", this._onLost, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 520);
    this.camera.rotation.order = "YXZ";
    this.camera.position.set(...INTRO_PATH[0].pos);

    // sky + distance haze
    const skyTex = T.sky();
    skyTex.mapping = THREE.EquirectangularReflectionMapping;
    this.scene.background = skyTex;
    this.scene.fog = new THREE.Fog(0xe7d9b8, 120, 460);

    if (this.tier !== "low") {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      pmrem.dispose();
    }

    // texture budget follows the tier
    T.setTextureScale(this.tier === "high" ? 1 : this.tier === "mid" ? 0.75 : 0.5);

    say(10, "Loading the typefaces");
    try {
      await document.fonts?.ready;
    } catch {
      /* fonts are a nice-to-have */
    }

    say(14, "Pouring floors and walls");
    await raf();
    if (this.disposed) return;
    const b = new HouseBuilder(this.scene, this.tier);
    this.builder = b;
    b.buildShell();

    say(28, "Hanging the corridor");
    await raf();
    if (this.disposed) return;
    b.buildCorridor();

    let p = 34;
    for (const room of ROOMS) {
      say(p, `Furnishing ${room.name.toLowerCase()}`);
      await raf();
      if (this.disposed) return;
      b.buildRoom(room);
      p += 9;
    }

    say(90, "Planting the garden");
    await raf();
    if (this.disposed) return;
    b.buildOutside();

    const res = b.finish();
    this.solids = res.solids;
    this.interactives = res.interactives;
    this.updaters = res.updaters;

    say(94, "Lighting the scene");
    await raf();
    this.addLights();

    this.controls = new PointerLockControls(this.camera, cv);
    this.controls.addEventListener("lock", () => this.cb.onLock?.(true));
    this.controls.addEventListener("unlock", () => this.cb.onLock?.(false));

    this.bindInput();
    this.resize();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.host);

    say(97, "Warming up shaders");
    await raf();
    try {
      if (this.renderer.compileAsync) await this.renderer.compileAsync(this.scene, this.camera);
      else this.renderer.compile(this.scene, this.camera);
    } catch {
      /* compilation is only an optimisation */
    }

    if (this.disposed) return;
    // handy handle while developing: window.__world.teleport('projects')
    if (import.meta.env?.DEV) window.__world = this;

    say(100, "Welcome");
    this.ready = true;
    this.cb.onReady?.();
    this.start();
  }

  addLights() {
    const low = this.tier === "low";
    this.scene.add(new THREE.HemisphereLight(0xdfeaf8, 0xb29a75, low ? 1.6 : 0.95));
    if (low) this.scene.add(new THREE.AmbientLight(0xfff0d8, 0.5));

    const sun = new THREE.DirectionalLight(0xfff0d6, low ? 1.5 : 2.3);
    sun.position.set(48, 62, 34);
    if (!low) {
      sun.castShadow = true;
      const size = this.tier === "high" ? 2048 : 1024;
      sun.shadow.mapSize.set(size, size);
      const d = 52;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 210;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.035;
    }
    this.scene.add(sun);
    this.sun = sun;

    const fill = new THREE.DirectionalLight(0xcfe0f5, 0.5);
    fill.position.set(-40, 30, -30);
    this.scene.add(fill);
  }

  /* ---------------- input ---------------- */

  bindInput() {
    const cv = this.renderer.domElement;

    this._onKey = (e) => {
      const down = e.type === "keydown";
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "shift", " "].includes(k) || k.startsWith("arrow")) {
        this.keys[k] = down;
        if (k.startsWith("arrow") || k === " ") e.preventDefault();
      }
      if (down && (k === "e" || k === "enter")) this.activate();
      if (down && k === "r") this.resetView();
      if (down && k === "h") this.cb.onToggleHelp?.();
      if (down && k === "l") {
        if (this.controls?.isLocked) this.unlock();
        else this.lock();
      }
      if (down && /^[1-6]$/.test(k)) this.teleport(ROOMS[Number(k) - 1]?.id);
      if (down && k === "0") this.resetView();
      if (down && (k === "escape" || k === "f1")) {
        if (this.intro.active) this.skipIntro();
      }
      if (down && this.intro.active && (k === " " || k === "enter")) this.skipIntro();
    };
    window.addEventListener("keydown", this._onKey);
    window.addEventListener("keyup", this._onKey);

    /* Two ways to look around with a mouse or trackpad:
       drag with the left button (no pointer lock needed — the laptop
       trackpad way), or lock the pointer for classic FPS mouse look. */
    this._onPointerDown = (e) => {
      if (this.intro.active) {
        this.skipIntro();
        return;
      }
      this.cb.onInput?.();
      if (e.pointerType === "touch") return; // the touch overlay owns those
      if (this.controls.isLocked) {
        this.activate();
        return;
      }
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {
        /* capture is best effort */
      }
      cv.style.cursor = "grabbing";
    };

    this._onPointerMove = (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId || this.controls.isLocked) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      d.moved += Math.abs(dx) + Math.abs(dy);
      this.look(dx * 1.35, dy * 1.35);
    };

    this._onPointerUp = (e) => {
      const d = this.drag;
      this.drag = null;
      cv.style.cursor = "";
      if (!d || d.id !== e.pointerId) return;
      if (d.moved < 7) {
        // a clean click, not a drag → treat it as "open what I clicked"
        const r = cv.getBoundingClientRect();
        const hit = this.pick(
          new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        );
        if (hit) this.fire(hit);
      }
    };

    cv.addEventListener("pointerdown", this._onPointerDown);
    cv.addEventListener("pointermove", this._onPointerMove);
    cv.addEventListener("pointerup", this._onPointerUp);
    cv.addEventListener("pointercancel", this._onPointerUp);
    cv.addEventListener("contextmenu", (ev) => ev.preventDefault());

    this._onVis = () => {
      this.paused = document.hidden;
      if (!document.hidden) this._clock.getDelta();
    };
    document.addEventListener("visibilitychange", this._onVis);
  }

  lock() {
    try {
      this.controls?.lock();
    } catch {
      /* pointer lock can be refused; mouse-picking still works */
    }
  }

  unlock() {
    this.controls?.unlock();
  }

  /** Touch look — same maths PointerLockControls uses, without the lock. */
  look(dx, dy) {
    if (this.intro.active || this.tween) return;
    const e = new THREE.Euler(0, 0, 0, "YXZ");
    e.setFromQuaternion(this.camera.quaternion);
    e.y -= dx * 0.0032;
    e.x -= dy * 0.0032;
    e.x = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, e.x));
    this.camera.quaternion.setFromEuler(e);
  }

  setJoystick(x, y) {
    this.joy.x = x;
    this.joy.y = y;
  }

  /* ---------------- interaction ---------------- */

  pick(ndc) {
    if (!this.interactives.length) return null;
    this._ray.setFromCamera(ndc, this.camera);
    const hits = this._ray.intersectObjects(this.interactives, false);
    return hits.length ? hits[0].object : null;
  }

  activate() {
    const target = this.focused || this.pick(this._center);
    if (target) this.fire(target);
  }

  fire(obj) {
    const d = obj.userData || {};
    if (d.kind === "link" && d.href) {
      window.open(d.href, "_blank", "noopener,noreferrer");
      this.cb.onAction?.({ title: d.title, message: "Opening in a new tab ↗" });
    } else if (d.kind === "mailto" && d.href) {
      window.location.href = d.href;
      this.cb.onAction?.({ title: d.title, message: "Opening your mail app ↗" });
    } else if (d.kind === "exit") {
      this.cb.onExit?.();
    } else if (d.title) {
      this.cb.onAction?.({ title: d.title, message: d.hint || "" });
    }
  }

  /* ---------------- navigation ---------------- */

  teleport(roomId) {
    const room = ROOMS.find((r) => r.id === roomId);
    const target = room ? roomSpawn(room) : HALL_SPAWN;
    this.flyTo(target.pos, target.look);
  }

  resetView() {
    this.flyTo(HALL_SPAWN.pos, HALL_SPAWN.look);
  }

  flyTo(pos, look) {
    if (this.intro.active) this.skipIntro();
    const m = new THREE.Matrix4().lookAt(pos, look, new THREE.Vector3(0, 1, 0));
    const toQ = new THREE.Quaternion().setFromRotationMatrix(m);
    this.tween = {
      t: 0,
      dur: this._reduced ? 0.01 : 1.15,
      fromP: this.camera.position.clone(),
      toP: pos.clone(),
      fromQ: this.camera.quaternion.clone(),
      toQ,
    };
    this.velocity.set(0, 0, 0);
  }

  skipIntro() {
    if (!this.intro.active) return;
    this.intro.active = false;
    const last = INTRO_PATH[INTRO_PATH.length - 1];
    this.camera.position.set(...last.pos);
    this.camera.updateMatrixWorld();
    this.camera.lookAt(new THREE.Vector3(...last.look));
    this.cb.onIntroEnd?.();
  }

  /* ---------------- movement ---------------- */

  blocked(x, z) {
    const r = PLAYER_R;
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i];
      if (x + r > s.x0 && x - r < s.x1 && z + r > s.z0 && z - r < s.z1) return true;
    }
    return false;
  }

  move(dt) {
    const k = this.keys;
    let fwd = 0;
    let side = 0;
    if (k.w || k.arrowup) fwd += 1;
    if (k.s || k.arrowdown) fwd -= 1;
    if (k.d || k.arrowright) side += 1;
    if (k.a || k.arrowleft) side -= 1;
    fwd += -this.joy.y;
    side += this.joy.x;

    const len = Math.hypot(fwd, side);
    if (len > 1) {
      fwd /= len;
      side /= len;
    }

    const speed = k.shift ? RUN : WALK;
    const e = new THREE.Euler(0, 0, 0, "YXZ").setFromQuaternion(this.camera.quaternion);
    const yaw = e.y;
    const want = new THREE.Vector3(
      Math.sin(yaw) * -fwd + Math.cos(yaw) * side,
      0,
      Math.cos(yaw) * -fwd - Math.sin(yaw) * side
    ).multiplyScalar(speed);

    this.velocity.x += (want.x - this.velocity.x) * Math.min(1, ACCEL * dt);
    this.velocity.z += (want.z - this.velocity.z) * Math.min(1, ACCEL * dt);

    const p = this.camera.position;
    const nx = p.x + this.velocity.x * dt;
    if (!this.blocked(nx, p.z)) p.x = nx;
    else this.velocity.x = 0;
    const nz = p.z + this.velocity.z * dt;
    if (!this.blocked(p.x, nz)) p.z = nz;
    else this.velocity.z = 0;

    // subtle head bob while walking
    const sp = Math.hypot(this.velocity.x, this.velocity.z);
    if (!this._reduced) {
      this.bob += dt * sp * 2.1;
      p.y = LAYOUT.EYE + Math.sin(this.bob) * Math.min(0.035, sp * 0.008);
    } else {
      p.y = LAYOUT.EYE;
    }
    return sp;
  }

  whichRoom() {
    const { x, z } = this.camera.position;
    if (Math.abs(z) <= LAYOUT.Z_HALL) return "hall";
    const bay = x < -LAYOUT.X_MID ? -1 : x > LAYOUT.X_MID ? 1 : 0;
    const side = z < 0 ? "north" : "south";
    return ROOMS.find((r) => r.bay === bay && r.side === side)?.id || "hall";
  }

  /* ---------------- loop ---------------- */

  start() {
    if (this._raf) return;
    this._clock.getDelta();
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      this.frame();
    };
    this._raf = requestAnimationFrame(loop);
  }

  frame() {
    if (this.disposed || this.paused) return;
    const dt = Math.min(0.05, this._clock.getDelta());
    const t = this._clock.elapsedTime;

    if (this.intro.active) {
      this.intro.t += dt;
      const g = Math.min(1, this.intro.t / INTRO_TIME);
      const seg = g * (INTRO_PATH.length - 1);
      const i = Math.min(INTRO_PATH.length - 2, Math.floor(seg));
      const f = easeInOut(seg - i);
      const a = INTRO_PATH[i];
      const b = INTRO_PATH[i + 1];
      this.camera.position.set(
        a.pos[0] + (b.pos[0] - a.pos[0]) * f,
        a.pos[1] + (b.pos[1] - a.pos[1]) * f,
        a.pos[2] + (b.pos[2] - a.pos[2]) * f
      );
      const look = new THREE.Vector3(
        a.look[0] + (b.look[0] - a.look[0]) * f,
        a.look[1] + (b.look[1] - a.look[1]) * f,
        a.look[2] + (b.look[2] - a.look[2]) * f
      );
      this.camera.updateMatrixWorld();
      this.camera.lookAt(look);
      this.cb.onIntroProgress?.(g);
      if (g >= 1) {
        this.intro.active = false;
        this.cb.onIntroEnd?.();
      }
    } else if (this.tween) {
      this.tween.t += dt;
      const f = easeInOut(Math.min(1, this.tween.t / this.tween.dur));
      this.camera.position.lerpVectors(this.tween.fromP, this.tween.toP, f);
      this.camera.quaternion.slerpQuaternions(this.tween.fromQ, this.tween.toQ, f);
      if (f >= 1) this.tween = null;
    } else {
      this.move(dt);
    }

    for (let i = 0; i < this.updaters.length; i++) this.updaters[i](t, dt);

    // focus ray a few times a second, not every frame
    this._frames++;
    if (this._frames % 5 === 0 && !this.intro.active && !this.tween) {
      const hit = this.pick(this._center);
      if (hit !== this.focused) {
        this.focused = hit;
        const d = hit?.userData;
        this.cb.onFocus?.(d ? { title: d.title, hint: d.hint, kind: d.kind } : null);
      }
      const room = this.whichRoom();
      if (room !== this.room) {
        this.room = room;
        this.cb.onRoom?.(room);
      }
    }

    this.adapt(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Keep the frame rate honest by trimming resolution if we fall behind. */
  adapt(dt) {
    this._acc += dt;
    if (this._frames % 60 !== 0) return;
    const fps = 60 / this._acc;
    this._acc = 0;
    if (fps < 42 && this.renderer.getPixelRatio() > 0.8) {
      this.renderer.setPixelRatio(Math.max(0.8, this.renderer.getPixelRatio() - 0.2));
    } else if (fps > 58 && this.renderer.getPixelRatio() < this.maxPR) {
      this.renderer.setPixelRatio(Math.min(this.maxPR, this.renderer.getPixelRatio() + 0.1));
    }
    this.cb.onFps?.(Math.round(fps));
  }

  resize() {
    if (!this.renderer) return;
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.85 ? 72 : 62;
    this.camera.updateProjectionMatrix();
  }

  /* ---------------- teardown ---------------- */

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this._raf);
    this._raf = null;
    window.removeEventListener("keydown", this._onKey);
    window.removeEventListener("keyup", this._onKey);
    document.removeEventListener("visibilitychange", this._onVis);
    this._ro?.disconnect();

    try {
      this.controls?.unlock();
      this.controls?.dispose();
    } catch {
      /* already gone */
    }

    const seen = new Set();
    const killTexture = (t) => {
      if (t && t.isTexture && !seen.has(t)) {
        seen.add(t);
        t.dispose();
      }
    };
    this.scene?.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) {
        seen.add(o.geometry);
        o.geometry.dispose();
      }
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        if (seen.has(m)) continue;
        seen.add(m);
        for (const key of Object.keys(m)) killTexture(m[key]);
        m.dispose();
      }
    });
    if (this.builder) {
      for (const g of Object.values(this.builder.G)) g.dispose?.();
      for (const m of Object.values(this.builder.M)) {
        for (const key of Object.keys(m)) killTexture(m[key]);
        m.dispose?.();
      }
    }
    killTexture(this.scene?.background);
    this.envRT?.dispose();
    this.scene?.clear();

    const cv = this.renderer?.domElement;
    cv?.removeEventListener("webglcontextlost", this._onLost);
    cv?.removeEventListener("pointerdown", this._onPointerDown);
    cv?.removeEventListener("pointermove", this._onPointerMove);
    cv?.removeEventListener("pointerup", this._onPointerUp);
    cv?.removeEventListener("pointercancel", this._onPointerUp);
    this.renderer?.dispose();
    if (cv?.parentNode) cv.parentNode.removeChild(cv);

    this.solids = [];
    this.interactives = [];
    this.updaters = [];
    this.renderer = null;
  }
}
