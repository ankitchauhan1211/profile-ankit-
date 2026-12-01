import * as THREE from "three";
import * as T from "./textures.js";
import { PROFILE, ROOMS, projects, skillGroups, stats, contactTargets, liveCount } from "./content.js";

/* =========================================================
   The house itself: shell, rooms, furniture and every
   content surface. Pure Three.js, procedural geometry,
   zero external assets.

   Footprint (top view, metres)
   ---------------------------------------------------------
        x -33       -11        11        33
   z-23  +----------+----------+----------+
         | PROFILE  |  SKILLS  | PROJECTS |   north wing
   z -5  +--[door]--+--[door]--+--[door]--+
         |            CORRIDOR            |
   z  5  +--[door]--+--[door]--+--[door]--+
         |EXPERIENCE| ACHIEVE  | CONTACT  |   south wing
   z 23  +----------+----------+----------+
   ========================================================= */

export const H = 5;              // wall height
const WT = 0.3;                  // wall thickness
const DOOR_W = 4.4;
const DOOR_H = 3.2;
const X_EDGE = 33;
const X_MID = 11;
const Z_OUT = 23;
const Z_HALL = 5;
const EYE = 1.68;

export const LAYOUT = { H, X_EDGE, X_MID, Z_OUT, Z_HALL, EYE };

/** Room centre in world space. */
export function roomCenter(room) {
  return { x: room.bay * 22, z: room.side === "north" ? -14 : 14 };
}

/** Where the camera stands when teleporting into a room (just inside the door). */
export function roomSpawn(room) {
  const c = roomCenter(room);
  const inward = room.side === "north" ? -1 : 1;
  return {
    pos: new THREE.Vector3(c.x, EYE, c.z - inward * 6.2),
    look: new THREE.Vector3(c.x, 2.1, c.z + inward * 7),
  };
}

export const HALL_SPAWN = {
  pos: new THREE.Vector3(-27, EYE, 0),
  look: new THREE.Vector3(20, 2.0, 0),
};

/* ---------------------------------------------------------
   local room frame: lx across the room, lz inward from the
   door, so every room is described the same way.
   --------------------------------------------------------- */
function frameFor(room) {
  const c = roomCenter(room);
  const north = room.side === "north";
  return {
    room,
    north,
    cx: c.x,
    cz: c.z,
    p(lx, ly, lz) {
      return north
        ? new THREE.Vector3(c.x + lx, ly, c.z + 9 - lz)
        : new THREE.Vector3(c.x - lx, ly, c.z - 9 + lz);
    },
    ry(theta) {
      return north ? Math.PI - theta : -theta;
    },
  };
}

export class HouseBuilder {
  constructor(scene, tier) {
    this.scene = scene;
    this.tier = tier;
    this.low = tier === "low";
    this.solids = [];        // collision AABBs
    this.interactives = [];  // raycast targets
    this.updaters = [];      // per-frame callbacks
    this.lights = [];

    this.G = {
      box: new THREE.BoxGeometry(1, 1, 1),
      plane: new THREE.PlaneGeometry(1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, this.low ? 12 : 24),
      cone: new THREE.ConeGeometry(1, 1, this.low ? 8 : 18),
      sphere: new THREE.SphereGeometry(1, this.low ? 10 : 20, this.low ? 8 : 14),
      ico: new THREE.IcosahedronGeometry(1, 0),
      torus: new THREE.TorusGeometry(1, 0.02, 6, this.low ? 40 : 110),
    };

    const floorMap = T.woodFloor([22, 16]);
    this.M = {
      floor: new THREE.MeshStandardMaterial({
        map: floorMap,
        roughnessMap: this.low ? null : T.woodRough([22, 16]),
        roughness: 0.62,
        metalness: 0.04,
        envMapIntensity: 0.35,
      }),
      wall: new THREE.MeshStandardMaterial({ map: T.plaster(T.PALETTE.cream, [6, 1]), roughness: 0.94 }),
      wall2: new THREE.MeshStandardMaterial({ map: T.plaster(T.PALETTE.cream2, [4, 1]), roughness: 0.94 }),
      ceiling: new THREE.MeshStandardMaterial({ color: 0xfdf8ef, roughness: 0.96 }),
      cream: new THREE.MeshStandardMaterial({ color: T.HEX.cream, roughness: 0.9 }),
      ink: new THREE.MeshStandardMaterial({ color: T.HEX.ink, roughness: 0.55, metalness: 0.08 }),
      inkSoft: new THREE.MeshStandardMaterial({ color: T.HEX.inkSoft, roughness: 0.7 }),
      accent: new THREE.MeshStandardMaterial({ color: T.HEX.accent, roughness: 0.38, metalness: 0.12, envMapIntensity: 0.9 }),
      accentGlow: new THREE.MeshBasicMaterial({ color: T.HEX.accent }),
      sand: new THREE.MeshStandardMaterial({ color: T.HEX.sand, roughness: 0.8 }),
      metal: new THREE.MeshStandardMaterial({ color: 0xb9b2a6, roughness: 0.28, metalness: 0.85, envMapIntensity: 1 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.6 }),
      glass: this.low
        ? new THREE.MeshBasicMaterial({ color: 0xdceaf7, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
        : new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            roughness: 0.04,
            metalness: 0,
            transparent: true,
            opacity: 0.2,
            side: THREE.DoubleSide,
            envMapIntensity: 1.4,
            clearcoat: 1,
          }),
      leaf: new THREE.MeshStandardMaterial({ color: 0x4e6b3b, roughness: 0.85, flatShading: true }),
      leafLight: new THREE.MeshStandardMaterial({ color: 0x6d8a4a, roughness: 0.85, flatShading: true }),
      trunk: new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 0.9 }),
      grass: new THREE.MeshStandardMaterial({ color: 0x7e8c5a, roughness: 1 }),
      hill: new THREE.MeshStandardMaterial({ color: 0x9aa379, roughness: 1, flatShading: true }),
      fabric: new THREE.MeshStandardMaterial({ color: 0x3d4a63, roughness: 0.95 }),
      fabric2: new THREE.MeshStandardMaterial({ color: 0xe7d5ad, roughness: 0.95 }),
      lamp: new THREE.MeshBasicMaterial({ color: 0xfff3dd }),
    };
  }

  /* ---------------- primitives ---------------- */

  box(w, h, d, mat, x, y, z, ry = 0, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(this.G.box, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = cast && !this.low;
    m.receiveShadow = receive;
    this.scene.add(m);
    return m;
  }

  plane(w, h, mat, pos, ry = 0, rx = 0) {
    const m = new THREE.Mesh(this.G.plane, mat);
    m.scale.set(w, h, 1);
    m.position.copy(pos);
    m.rotation.set(rx, ry, 0);
    this.scene.add(m);
    return m;
  }

  cyl(r, h, mat, x, y, z, rt = r) {
    const m = new THREE.Mesh(this.G.cyl, mat);
    m.scale.set(r, h, r);
    if (rt !== r) {
      // taper by scaling the top ring is not possible on a shared geometry,
      // so a tapered piece gets its own cone-ish geometry
      const g = new THREE.CylinderGeometry(rt, r, 1, this.low ? 12 : 24);
      m.geometry = g;
      m.userData.ownGeo = true;
    }
    m.position.set(x, y, z);
    m.castShadow = !this.low;
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  /** register a world-space collision box from a placed object */
  solid(obj, inflate = 0.06) {
    obj.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(obj);
    this.solids.push({
      x0: b.min.x - inflate,
      x1: b.max.x + inflate,
      z0: b.min.z - inflate,
      z1: b.max.z + inflate,
    });
    return obj;
  }

  solidBox(x0, x1, z0, z1) {
    this.solids.push({ x0, x1, z0, z1 });
  }

  /* ---------------- walls ---------------- */

  /**
   * Wall with rectangular holes (doorways and windows).
   * axis 'x' → runs along x at z = at. axis 'z' → runs along z at x = at.
   * holes: [{ from, to, bottom, top, glass }]
   */
  wall({ axis, at, from, to, holes = [], h = H, t = WT, mat = this.M.wall }) {
    const sorted = [...holes].sort((a, b) => a.from - b.from);
    const put = (a, b, y0, y1) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      const w = b - a;
      const hh = y1 - y0;
      const cx = (a + b) / 2;
      const cy = (y0 + y1) / 2;
      const m =
        axis === "x"
          ? this.box(w, hh, t, mat, cx, cy, at, 0, { cast: false })
          : this.box(t, hh, w, mat, at, cy, cx, 0, { cast: false });
      m.receiveShadow = true;
      return m;
    };

    let cursor = from;
    for (const hole of sorted) {
      put(cursor, hole.from, 0, h);
      if (hole.from > cursor) {
        if (axis === "x") this.solidBox(cursor, hole.from, at - t / 2, at + t / 2);
        else this.solidBox(at - t / 2, at + t / 2, cursor, hole.from);
      }
      const bottom = hole.bottom ?? 0;
      const top = hole.top ?? h;
      put(hole.from, hole.to, 0, bottom);
      put(hole.from, hole.to, top, h);
      if (bottom > 0.2) {
        // a window still blocks movement
        if (axis === "x") this.solidBox(hole.from, hole.to, at - t / 2, at + t / 2);
        else this.solidBox(at - t / 2, at + t / 2, hole.from, hole.to);
        if (hole.glass !== false) this.glazing(axis, at, hole, bottom, top);
      } else {
        // doorway: frame it in accent so it reads as a way through
        this.doorFrame(axis, at, hole, top);
      }
      cursor = hole.to;
    }
    put(cursor, to, 0, h);
    if (to > cursor) {
      if (axis === "x") this.solidBox(cursor, to, at - t / 2, at + t / 2);
      else this.solidBox(at - t / 2, at + t / 2, cursor, to);
    }
  }

  glazing(axis, at, hole, bottom, top) {
    const w = hole.to - hole.from;
    const hh = top - bottom;
    const cx = (hole.from + hole.to) / 2;
    const cy = (bottom + top) / 2;
    const pos =
      axis === "x" ? new THREE.Vector3(cx, cy, at) : new THREE.Vector3(at, cy, cx);
    const ry = axis === "x" ? 0 : Math.PI / 2;
    this.plane(w - 0.1, hh - 0.1, this.M.glass, pos, ry);

    // slim mullions
    const mull = Math.max(1, Math.round(w / 4));
    for (let i = 1; i < mull; i++) {
      const o = hole.from + (w * i) / mull;
      if (axis === "x") this.box(0.09, hh, 0.14, this.M.ink, o, cy, at, 0, { cast: false });
      else this.box(0.14, hh, 0.09, this.M.ink, at, cy, o, 0, { cast: false });
    }
    // sill + head
    if (axis === "x") {
      this.box(w, 0.12, 0.5, this.M.ink, cx, bottom, at, 0, { cast: false });
      this.box(w, 0.12, 0.42, this.M.ink, cx, top, at, 0, { cast: false });
    } else {
      this.box(0.5, 0.12, w, this.M.ink, at, bottom, cx, 0, { cast: false });
      this.box(0.42, 0.12, w, this.M.ink, at, top, cx, 0, { cast: false });
    }
  }

  doorFrame(axis, at, hole, top) {
    const w = hole.to - hole.from;
    const cx = (hole.from + hole.to) / 2;
    if (axis === "x") {
      this.box(w + 0.5, 0.16, 0.44, this.M.accent, cx, top + 0.08, at, 0, { cast: false });
      this.box(0.18, top, 0.44, this.M.accent, hole.from - 0.09, top / 2, at, 0, { cast: false });
      this.box(0.18, top, 0.44, this.M.accent, hole.to + 0.09, top / 2, at, 0, { cast: false });
      this.box(w, 0.04, 0.5, this.M.metal, cx, 0.02, at, 0, { cast: false });
    } else {
      this.box(0.44, 0.16, w + 0.5, this.M.accent, at, top + 0.08, cx, 0, { cast: false });
      this.box(0.44, top, 0.18, this.M.accent, at, top / 2, hole.from - 0.09, 0, { cast: false });
      this.box(0.44, top, 0.18, this.M.accent, at, top / 2, hole.to + 0.09, 0, { cast: false });
      this.box(0.5, 0.04, w, this.M.metal, at, 0.02, cx, 0, { cast: false });
    }
  }

  /* ---------------- content surfaces ---------------- */

  /** Framed, lit information panel on a wall. */
  infoPanel({ pos, ry, w, h, texture, title, hint, kind = "info", href, interactive = true }) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = ry;
    this.scene.add(g);

    const back = new THREE.Mesh(this.G.box, this.M.ink);
    back.scale.set(w + 0.18, h + 0.18, 0.1);
    back.position.z = -0.03;
    back.receiveShadow = true;
    g.add(back);

    const face = new THREE.Mesh(
      this.G.plane,
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.82, metalness: 0 })
    );
    face.scale.set(w, h, 1);
    face.position.z = 0.04;
    g.add(face);

    if (interactive) {
      face.userData = { interactive: true, kind, title, hint, href };
      this.interactives.push(face);
    }
    return g;
  }

  /** Self-lit screen (projects, kiosks) — reads as a real display. */
  screen({ pos, ry, w, h, texture, title, hint, kind, href, tilt = 0 }) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.order = "YXZ";
    g.rotation.set(tilt, ry, 0);
    this.scene.add(g);

    const bezel = new THREE.Mesh(this.G.box, this.M.ink);
    bezel.scale.set(w + 0.34, h + 0.34, 0.18);
    bezel.castShadow = !this.low;
    g.add(bezel);

    const glow = new THREE.Mesh(this.G.plane, this.M.accentGlow);
    glow.scale.set(w + 0.2, h + 0.2, 1);
    glow.position.z = 0.1;
    g.add(glow);

    const face = new THREE.Mesh(this.G.plane, new THREE.MeshBasicMaterial({ map: texture }));
    face.scale.set(w, h, 1);
    face.position.z = 0.11;
    g.add(face);

    face.userData = { interactive: true, kind, title, hint, href };
    this.interactives.push(face);
    return g;
  }

  roomSign(text, sub, pos, ry) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = ry;
    this.scene.add(g);
    const back = new THREE.Mesh(this.G.box, this.M.ink);
    back.scale.set(2.4, 1.2, 0.12);
    g.add(back);
    const face = new THREE.Mesh(
      this.G.plane,
      new THREE.MeshBasicMaterial({ map: T.sign(text, { sub }) })
    );
    face.scale.set(2.3, 1.15, 1);
    face.position.z = 0.07;
    g.add(face);
    return g;
  }

  art(pos, ry, size, seed) {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = ry;
    this.scene.add(g);
    const f = new THREE.Mesh(this.G.box, this.M.ink);
    f.scale.set(size + 0.16, size + 0.16, 0.1);
    g.add(f);
    const face = new THREE.Mesh(this.G.plane, new THREE.MeshStandardMaterial({ map: T.artwork(seed), roughness: 0.8 }));
    face.scale.set(size, size, 1);
    face.position.z = 0.055;
    g.add(face);
    return g;
  }

  /* ---------------- furniture ---------------- */

  rug(w, d, x, z, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0.012, z);
    g.rotation.y = ry;
    this.scene.add(g);
    const base = new THREE.Mesh(this.G.plane, new THREE.MeshStandardMaterial({ color: 0x2f3b50, roughness: 1 }));
    base.scale.set(w, d, 1);
    base.rotation.x = -Math.PI / 2;
    base.receiveShadow = true;
    g.add(base);
    const inner = new THREE.Mesh(this.G.plane, new THREE.MeshStandardMaterial({ color: T.HEX.accent, roughness: 1 }));
    inner.scale.set(w - 0.7, d - 0.7, 1);
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.004;
    g.add(inner);
    const core = new THREE.Mesh(this.G.plane, new THREE.MeshStandardMaterial({ color: 0x24303f, roughness: 1 }));
    core.scale.set(w - 1.4, d - 1.4, 1);
    core.rotation.x = -Math.PI / 2;
    core.position.y = 0.008;
    g.add(core);
    return g;
  }

  desk(x, z, ry = 0, w = 3.2, d = 1.4) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    this.scene.add(g);
    const top = new THREE.Mesh(this.G.box, this.M.wood);
    top.scale.set(w, 0.1, d);
    top.position.y = 0.76;
    top.castShadow = !this.low;
    top.receiveShadow = true;
    g.add(top);
    const apron = new THREE.Mesh(this.G.box, this.M.ink);
    apron.scale.set(w - 0.3, 0.26, d - 0.5);
    apron.position.y = 0.58;
    g.add(apron);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(this.G.box, this.M.metal);
        leg.scale.set(0.09, 0.72, 0.09);
        leg.position.set((sx * (w / 2 - 0.2)), 0.36, sz * (d / 2 - 0.2));
        leg.castShadow = !this.low;
        g.add(leg);
      }
    }
    this.solid(g);
    return g;
  }

  chair(x, z, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    this.scene.add(g);
    const seat = new THREE.Mesh(this.G.box, this.M.fabric);
    seat.scale.set(0.56, 0.1, 0.56);
    seat.position.y = 0.46;
    seat.castShadow = !this.low;
    g.add(seat);
    const back = new THREE.Mesh(this.G.box, this.M.fabric);
    back.scale.set(0.56, 0.6, 0.1);
    back.position.set(0, 0.78, -0.24);
    back.castShadow = !this.low;
    g.add(back);
    const stem = new THREE.Mesh(this.G.cyl, this.M.metal);
    stem.scale.set(0.05, 0.44, 0.05);
    stem.position.y = 0.23;
    g.add(stem);
    const foot = new THREE.Mesh(this.G.cyl, this.M.ink);
    foot.scale.set(0.3, 0.05, 0.3);
    foot.position.y = 0.03;
    g.add(foot);
    this.solid(g, 0.02);
    return g;
  }

  sofa(x, z, ry = 0, w = 2.6) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    this.scene.add(g);
    const base = new THREE.Mesh(this.G.box, this.M.fabric);
    base.scale.set(w, 0.44, 0.95);
    base.position.y = 0.26;
    base.castShadow = !this.low;
    g.add(base);
    const back = new THREE.Mesh(this.G.box, this.M.fabric);
    back.scale.set(w, 0.7, 0.24);
    back.position.set(0, 0.68, -0.36);
    back.castShadow = !this.low;
    g.add(back);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(this.G.box, this.M.fabric);
      arm.scale.set(0.22, 0.56, 0.95);
      arm.position.set(s * (w / 2 - 0.11), 0.5, 0);
      g.add(arm);
    }
    const n = Math.max(2, Math.round(w / 1.2));
    for (let i = 0; i < n; i++) {
      const c = new THREE.Mesh(this.G.box, this.M.fabric2);
      c.scale.set(w / n - 0.14, 0.14, 0.8);
      c.position.set(-w / 2 + (w / n) * (i + 0.5), 0.52, 0.03);
      g.add(c);
    }
    this.solid(g);
    return g;
  }

  table(x, z, ry = 0, w = 1.5, d = 0.8, h = 0.42) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    this.scene.add(g);
    const top = new THREE.Mesh(this.G.box, this.M.ink);
    top.scale.set(w, 0.08, d);
    top.position.y = h;
    top.castShadow = !this.low;
    g.add(top);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(this.G.box, this.M.metal);
        leg.scale.set(0.06, h, 0.06);
        leg.position.set(sx * (w / 2 - 0.12), h / 2, sz * (d / 2 - 0.12));
        g.add(leg);
      }
    this.solid(g);
    return g;
  }

  shelf(x, z, ry = 0, w = 2.4, h = 2.1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    this.scene.add(g);
    const d = 0.38;
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(this.G.box, this.M.wood);
      side.scale.set(0.08, h, d);
      side.position.set(s * (w / 2), h / 2, 0);
      side.castShadow = !this.low;
      g.add(side);
    }
    const rows = 4;
    for (let i = 0; i <= rows; i++) {
      const sh = new THREE.Mesh(this.G.box, this.M.wood);
      sh.scale.set(w, 0.06, d);
      sh.position.set(0, (h / rows) * i, 0);
      sh.receiveShadow = true;
      g.add(sh);
      if (i === rows) break;
      // books / boxes
      let cursor = -w / 2 + 0.16;
      while (cursor < w / 2 - 0.3) {
        const bw = 0.07 + Math.random() * 0.14;
        const bh = (h / rows) * (0.45 + Math.random() * 0.4);
        const mat = [this.M.accent, this.M.sand, this.M.ink, this.M.inkSoft][Math.floor(Math.random() * 4)];
        const b = new THREE.Mesh(this.G.box, mat);
        b.scale.set(bw, bh, d - 0.12);
        b.position.set(cursor + bw / 2, (h / rows) * i + bh / 2 + 0.03, 0);
        g.add(b);
        cursor += bw + 0.015 + Math.random() * 0.05;
      }
    }
    this.solid(g);
    return g;
  }

  plant(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    this.scene.add(g);
    const pot = new THREE.Mesh(this.G.cyl, this.M.sand);
    pot.scale.set(0.3, 0.42, 0.3);
    pot.position.y = 0.21;
    pot.castShadow = !this.low;
    pot.receiveShadow = true;
    g.add(pot);
    const rim = new THREE.Mesh(this.G.cyl, this.M.ink);
    rim.scale.set(0.33, 0.06, 0.33);
    rim.position.y = 0.42;
    g.add(rim);
    const n = this.low ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const leaf = new THREE.Mesh(this.G.ico, i % 2 ? this.M.leaf : this.M.leafLight);
      const a = (i / n) * Math.PI * 2;
      leaf.scale.set(0.34, 0.5, 0.2);
      leaf.position.set(Math.cos(a) * 0.22, 0.75 + (i % 3) * 0.26, Math.sin(a) * 0.22);
      leaf.rotation.set(Math.random(), a, Math.random() * 0.5);
      leaf.castShadow = !this.low;
      g.add(leaf);
    }
    this.solidBox(x - 0.4 * scale, x + 0.4 * scale, z - 0.4 * scale, z + 0.4 * scale);
    return g;
  }

  floorLamp(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    this.scene.add(g);
    const base = new THREE.Mesh(this.G.cyl, this.M.ink);
    base.scale.set(0.22, 0.05, 0.22);
    base.position.y = 0.03;
    g.add(base);
    const pole = new THREE.Mesh(this.G.cyl, this.M.metal);
    pole.scale.set(0.028, 1.7, 0.028);
    pole.position.y = 0.88;
    g.add(pole);
    const shade = new THREE.Mesh(this.G.cone, this.M.cream);
    shade.scale.set(0.34, 0.42, 0.34);
    shade.position.y = 1.86;
    shade.rotation.x = Math.PI;
    g.add(shade);
    const bulb = new THREE.Mesh(this.G.sphere, this.M.lamp);
    bulb.scale.setScalar(0.1);
    bulb.position.y = 1.66;
    g.add(bulb);
    this.solidBox(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
    return g;
  }

  pedestal(x, z, h = 1.0, r = 0.42) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    this.scene.add(g);
    const body = new THREE.Mesh(this.G.box, this.M.cream);
    body.scale.set(r * 2, h, r * 2);
    body.position.y = h / 2;
    body.castShadow = !this.low;
    body.receiveShadow = true;
    g.add(body);
    const cap = new THREE.Mesh(this.G.box, this.M.ink);
    cap.scale.set(r * 2.2, 0.06, r * 2.2);
    cap.position.y = h + 0.03;
    g.add(cap);
    this.solidBox(x - r - 0.1, x + r + 0.1, z - r - 0.1, z + r + 0.1);
    return g;
  }

  laptop(x, y, z, ry = 0, texture) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    this.scene.add(g);
    const base = new THREE.Mesh(this.G.box, this.M.metal);
    base.scale.set(0.84, 0.03, 0.58);
    base.castShadow = !this.low;
    g.add(base);
    const kb = new THREE.Mesh(this.G.plane, this.M.ink);
    kb.scale.set(0.7, 0.4, 1);
    kb.rotation.x = -Math.PI / 2;
    kb.position.set(0, 0.017, 0.04);
    g.add(kb);
    const lid = new THREE.Group();
    lid.position.set(0, 0.015, -0.28);
    lid.rotation.x = -0.32;
    g.add(lid);
    const panel = new THREE.Mesh(this.G.box, this.M.ink);
    panel.scale.set(0.84, 0.54, 0.02);
    panel.position.y = 0.27;
    lid.add(panel);
    if (texture) {
      const scr = new THREE.Mesh(this.G.plane, new THREE.MeshBasicMaterial({ map: texture }));
      scr.scale.set(0.76, 0.47, 1);
      scr.position.set(0, 0.27, 0.015);
      lid.add(scr);
    }
    return g;
  }

  /* ---------------- shell ---------------- */

  buildShell() {
    const { M } = this;

    // floor
    const floor = this.plane(X_EDGE * 2, Z_OUT * 2, M.floor, new THREE.Vector3(0, 0, 0), 0, -Math.PI / 2);
    floor.receiveShadow = true;

    // ceiling
    const ceil = this.plane(X_EDGE * 2, Z_OUT * 2, M.ceiling, new THREE.Vector3(0, H, 0), 0, Math.PI / 2);
    ceil.receiveShadow = false;

    // roof slab (exterior read only, never casts into the rooms)
    const roofW = X_EDGE * 2 + 3.4;
    const roofD = Z_OUT * 2 + 3.4;
    this.box(roofW, 0.5, roofD, M.wall2, 0, H + 0.26, 0, 0, { cast: false });
    this.box(roofW - 2.4, 0.26, roofD - 2.4, M.ceiling, 0, H + 0.6, 0, 0, { cast: false });
    // slim accent fascia around the roof edge, not a slab over the whole house
    for (const z of [-roofD / 2, roofD / 2]) {
      this.box(roofW + 0.5, 0.22, 0.5, M.accent, 0, H + 0.4, z, 0, { cast: false });
    }
    for (const x of [-roofW / 2, roofW / 2]) {
      this.box(0.5, 0.22, roofD + 0.5, M.accent, x, H + 0.4, 0, 0, { cast: false });
    }

    const win = (from, to) => ({ from, to, bottom: 1.0, top: 4.0 });

    // outer long walls, one wide window per room
    this.wall({
      axis: "x",
      at: -Z_OUT,
      from: -X_EDGE,
      to: X_EDGE,
      holes: [-22, 0, 22].flatMap((cx) => [win(cx - 9.6, cx - 5.2), win(cx + 5.2, cx + 9.6)]),
    });
    this.wall({
      axis: "x",
      at: Z_OUT,
      from: -X_EDGE,
      to: X_EDGE,
      holes: [-22, 0, 22].flatMap((cx) => [win(cx - 9.6, cx - 5.2), win(cx + 5.2, cx + 9.6)]),
    });

    // outer short walls — west end stays solid for the welcome wall
    this.wall({
      axis: "z",
      at: -X_EDGE,
      from: -Z_OUT,
      to: Z_OUT,
      holes: [win(-16.5, -11.5), win(11.5, 16.5)],
    });
    this.wall({
      axis: "z",
      at: X_EDGE,
      from: -Z_OUT,
      to: Z_OUT,
      holes: [win(-16.5, -11.5), { from: -2.6, to: 2.6, bottom: 1.2, top: 3.9 }, win(11.5, 16.5)],
    });

    // wing dividers
    for (const x of [-X_MID, X_MID]) {
      this.wall({ axis: "z", at: x, from: -Z_OUT, to: -Z_HALL });
      this.wall({ axis: "z", at: x, from: Z_HALL, to: Z_OUT });
    }

    // corridor partitions with the six doorways
    const doors = [-22, 0, 22].map((cx) => ({
      from: cx - DOOR_W / 2,
      to: cx + DOOR_W / 2,
      bottom: 0,
      top: DOOR_H,
    }));
    this.wall({ axis: "x", at: -Z_HALL, from: -X_EDGE, to: X_EDGE, holes: doors, mat: M.wall2 });
    this.wall({ axis: "x", at: Z_HALL, from: -X_EDGE, to: X_EDGE, holes: doors, mat: M.wall2 });

    // ceiling light strips
    const strip = (w, d, x, z) => {
      this.box(w + 0.3, 0.14, d + 0.3, M.ink, x, H - 0.07, z, 0, { cast: false, receive: false });
      this.box(w, 0.1, d, M.lamp, x, H - 0.17, z, 0, { cast: false, receive: false });
    };
    for (let x = -28; x <= 28; x += 8) strip(5.4, 0.28, x, 0);
    for (const r of ROOMS) {
      const c = roomCenter(r);
      strip(0.28, 9, c.x - 5.5, c.z);
      strip(0.28, 9, c.x + 5.5, c.z);
    }

    // corridor runner
    this.rug(60, 3.2, 0, 0);

    if (this.tier === "high") {
      for (const x of [-18, 18]) {
        const l = new THREE.PointLight(0xffeedd, 16, 34, 2.1);
        l.position.set(x, H - 0.8, 0);
        this.scene.add(l);
        this.lights.push(l);
      }
    }
  }

  buildCorridor() {
    const { M } = this;

    // welcome wall at the west end
    this.infoPanel({
      pos: new THREE.Vector3(-X_EDGE + 0.36, 2.5, 0),
      ry: Math.PI / 2,
      w: 6.4,
      h: 4,
      texture: T.panel({
        w: 1280,
        h: 800,
        dark: true,
        eyebrow: "Welcome to my world",
        title: PROFILE.name,
        body: [PROFILE.role, PROFILE.tagline],
        footer: "Six rooms · walk in through any door",
        badge: PROFILE.location,
      }),
      title: "Welcome to my world",
      hint: `${PROFILE.name} — ${PROFILE.location}`,
    });

    // signs + artwork along both corridor walls
    for (const r of ROOMS) {
      const c = roomCenter(r);
      const z = r.side === "north" ? -Z_HALL + 0.22 : Z_HALL - 0.22;
      const ry = r.side === "north" ? 0 : Math.PI;
      this.roomSign(r.sign, r.no, new THREE.Vector3(c.x, 4.1, z), ry);
      this.infoPanel({
        pos: new THREE.Vector3(c.x + (r.side === "north" ? 4.4 : -4.4), 2.0, z),
        ry,
        w: 2.6,
        h: 1.5,
        texture: T.panel({
          w: 780,
          h: 450,
          eyebrow: `Room ${r.no}`,
          title: r.name,
          body: [r.blurb],
          pad: 24,
        }),
        title: `${r.name} — room ${r.no}`,
        hint: r.blurb,
      });
    }

    this.art(new THREE.Vector3(-30, 2.6, -Z_HALL + 0.2), 0, 1.7, 3);
    this.art(new THREE.Vector3(-30, 2.6, Z_HALL - 0.2), Math.PI, 1.7, 9);
    this.art(new THREE.Vector3(30, 2.6, Z_HALL - 0.2), Math.PI, 1.7, 14);

    // back-to-portfolio console at the east end
    this.screen({
      pos: new THREE.Vector3(29.6, 2.2, -Z_HALL + 0.3),
      ry: 0,
      w: 2.9,
      h: 1.8,
      texture: T.panel({
        w: 928,
        h: 576,
        dark: true,
        eyebrow: "Exit",
        title: "Back to the classic portfolio",
        body: ["Leave the house and return to the scrollable site."],
        footer: "Click to leave",
        pad: 26,
      }),
      title: "Exit the 3D world",
      hint: "Go back to the classic portfolio",
      kind: "exit",
    });

    // a bench and plants to make the corridor feel lived in
    this.table(-16, -3.9, 0, 1.6, 0.6, 0.45);
    this.plant(-11.9, -2.6, 1.1);
    this.plant(11.9, 2.6, 1.1);
    this.plant(31.4, -3.4, 1.0);
    this.plant(-31.4, 3.4, 1.0);
  }

  /* ---------------- rooms ---------------- */

  buildRoom(room) {
    const f = frameFor(room);
    const c = roomCenter(room);

    // warm fill light per room
    if (!this.low) {
      const pl = new THREE.PointLight(0xffe9c9, 24, 30, 2.1);
      pl.position.set(c.x, H - 0.7, c.z);
      this.scene.add(pl);
      this.lights.push(pl);
    }

    switch (room.id) {
      case "profile":
        this.roomProfile(f);
        break;
      case "skills":
        this.roomSkills(f);
        break;
      case "projects":
        this.roomProjects(f);
        break;
      case "experience":
        this.roomExperience(f);
        break;
      case "achievements":
        this.roomAchievements(f);
        break;
      case "contact":
        this.roomContact(f);
        break;
      default:
        break;
    }
  }

  roomProfile(f) {
    // monogram "portrait" + about board on the far wall
    this.infoPanel({
      pos: f.p(-3.3, 2.35, 17.82),
      ry: f.ry(Math.PI),
      w: 2.5,
      h: 3.33,
      texture: T.monogram(PROFILE.name, PROFILE.role),
      title: PROFILE.name,
      hint: PROFILE.role,
    });

    this.infoPanel({
      pos: f.p(1.6, 2.4, 17.82),
      ry: f.ry(Math.PI),
      w: 6.2,
      h: 3.1,
      texture: T.panel({
        w: 1640,
        h: 820,
        eyebrow: "01 — About me",
        title: "A little about how I work",
        body: PROFILE.about,
        badge: PROFILE.location,
      }),
      title: "About me",
      hint: "The same intro as my portfolio's about page",
    });

    // stats + tagline on the side walls
    this.infoPanel({
      pos: f.p(-10.82, 2.4, 4.0),
      ry: f.ry(Math.PI / 2),
      w: 4.6,
      h: 2.56,
      texture: T.panel({
        w: 1080,
        h: 600,
        dark: true,
        eyebrow: "By the numbers",
        title: "Where I'm at",
        bullets: stats.map((s) => `${s.value} — ${s.label}`),
      }),
      title: "By the numbers",
      hint: stats.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(" · "),
    });

    this.infoPanel({
      pos: f.p(10.82, 2.4, 4.0),
      ry: f.ry(-Math.PI / 2),
      w: 4.6,
      h: 2.56,
      texture: T.panel({
        w: 1080,
        h: 600,
        eyebrow: "What I do",
        title: "Code. Design. Ship.",
        body: [PROFILE.tagline],
        footer: PROFILE.location,
      }),
      title: "What I do",
      hint: PROFILE.tagline,
    });

    this.art(f.p(10.82, 2.5, 14.2), f.ry(-Math.PI / 2), 1.8, 1);
    this.art(f.p(-5.2, 2.7, 0.22), f.ry(0), 1.5, 5);
    this.art(f.p(5.2, 2.7, 0.22), f.ry(0), 1.5, 7);

    // desk + laptop running the real "ankit.json" card
    const dp = f.p(-5.2, 0, 12.4);
    this.desk(dp.x, dp.z, f.ry(Math.PI), 3.4, 1.5);
    const lp = f.p(-5.2, 0.81, 12.4);
    this.laptop(lp.x, lp.y, lp.z, f.ry(Math.PI), T.panel({
      w: 760,
      h: 470,
      dark: true,
      eyebrow: "ankit.json",
      title: PROFILE.name,
      body: [PROFILE.role, PROFILE.location],
      footer: "open to work: true",
      pad: 22,
    }));
    const cp = f.p(-5.2, 0, 10.4);
    this.chair(cp.x, cp.z, f.ry(0));

    const sp = f.p(5.6, 0, 9.4);
    this.sofa(sp.x, sp.z, f.ry(-Math.PI / 2), 2.8);
    const tp = f.p(3.2, 0, 9.4);
    this.table(tp.x, tp.z, f.ry(Math.PI / 2), 1.3, 0.7, 0.42);
    const rp = f.p(5.0, 0, 9.4);
    this.rug(5.2, 4.2, rp.x, rp.z);

    const shp = f.p(9.9, 0, 15.2);
    this.shelf(shp.x, shp.z, f.ry(-Math.PI / 2), 2.6, 2.2);

    const l1 = f.p(-9.6, 0, 16.4);
    this.floorLamp(l1.x, l1.z);
    const pl1 = f.p(9.6, 0, 2.2);
    this.plant(pl1.x, pl1.z, 1.25);
    const pl2 = f.p(-9.6, 0, 2.2);
    this.plant(pl2.x, pl2.z, 1.1);
  }

  roomSkills(f) {
    const groups = skillGroups;
    const slots = [
      { lx: -2.5, ly: 2.5, lz: 17.82, th: Math.PI, w: 4.6, h: 2.5 },
      { lx: 2.5, ly: 2.5, lz: 17.82, th: Math.PI, w: 4.6, h: 2.5 },
      { lx: -10.82, ly: 2.5, lz: 4.0, th: Math.PI / 2, w: 4.6, h: 2.5 },
      { lx: -10.82, ly: 2.5, lz: 14.2, th: Math.PI / 2, w: 4.6, h: 2.5 },
      { lx: 10.82, ly: 2.5, lz: 4.0, th: -Math.PI / 2, w: 4.6, h: 2.5 },
      { lx: 10.82, ly: 2.5, lz: 14.2, th: -Math.PI / 2, w: 4.6, h: 2.5 },
      { lx: -6.4, ly: 2.5, lz: 0.22, th: 0, w: 5.0, h: 2.7 },
      { lx: 6.4, ly: 2.5, lz: 0.22, th: 0, w: 5.0, h: 2.7 },
    ];

    groups.forEach((g, i) => {
      const s = slots[i % slots.length];
      this.infoPanel({
        pos: f.p(s.lx, s.ly, s.lz),
        ry: f.ry(s.th),
        w: s.w,
        h: s.h,
        texture: T.panel({
          w: 1260,
          h: Math.round((1260 * s.h) / s.w),
          dark: i % 2 === 1,
          eyebrow: `Skill set ${String(i + 1).padStart(2, "0")}`,
          title: g.title,
          bullets: g.items,
          columns: g.items.length > 5 ? 2 : 1,
        }),
        title: g.title,
        hint: g.items.join(" · "),
      });
    });

    // centre plinth with the portfolio's hero shape
    const cp = f.p(0, 0, 10.6);
    this.pedestal(cp.x, cp.z, 0.9, 1.3);

    const core = new THREE.Group();
    core.position.set(cp.x, 2.6, cp.z);
    this.scene.add(core);

    const shell = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.25, 1)),
      new THREE.LineBasicMaterial({ color: T.HEX.ink })
    );
    core.add(shell);
    const octa = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), this.M.accent);
    core.add(octa);
    const ring = new THREE.Mesh(this.G.torus, this.M.accentGlow);
    ring.scale.set(1.95, 1.95, 1.95);
    ring.rotation.x = Math.PI / 2.3;
    core.add(ring);

    // orbiting skill cubes — real skills, straight from the data
    const headline = [
      "React.js",
      "React Native",
      "TypeScript",
      "JavaScript",
      "Redux Toolkit",
      "Node.js",
      "Firebase",
      "Socket.io",
      "REST APIs",
      "Tailwind CSS",
      "Razorpay",
      "Git",
    ].filter((s) => PROFILE.skills.includes(s));

    const cubes = [];
    headline.forEach((name, i) => {
      const mat = new THREE.MeshStandardMaterial({
        map: T.chip(name, i % 3 === 0),
        roughness: 0.55,
        metalness: 0.05,
      });
      const cube = new THREE.Mesh(this.G.box, mat);
      cube.scale.set(0.82, 0.44, 0.82);
      cube.castShadow = !this.low;
      cube.userData = { interactive: true, kind: "info", title: name, hint: "A tool I work with every day" };
      this.interactives.push(cube);
      this.scene.add(cube);
      cubes.push({ cube, a: (i / headline.length) * Math.PI * 2, r: 3.5 + (i % 3) * 0.5, y: 2.0 + (i % 4) * 0.46 });
    });

    this.updaters.push((t) => {
      core.rotation.y = t * 0.25;
      shell.rotation.x = t * 0.2;
      octa.rotation.set(-t * 0.4, t * 0.5, 0);
      ring.rotation.z = t * 0.3;
      for (const c of cubes) {
        const a = c.a + t * 0.18;
        c.cube.position.set(cp.x + Math.cos(a) * c.r, c.y + Math.sin(t * 0.7 + c.a) * 0.18, cp.z + Math.sin(a) * c.r);
        c.cube.rotation.y = -a + Math.PI / 2;
      }
    });

    const r = f.p(0, 0, 10.6);
    this.rug(9, 8.4, r.x, r.z);
    for (const s of [-1, 1]) {
      const p1 = f.p(s * 9.6, 0, 2.4);
      this.plant(p1.x, p1.z, 1.2);
      const p2 = f.p(s * 9.6, 0, 16.4);
      this.plant(p2.x, p2.z, 1.0);
    }
  }

  roomProjects(f) {
    const slots = [
      { lx: -2.5, ly: 2.35, lz: 17.75, th: Math.PI, w: 4.4, h: 2.75 },
      { lx: 2.5, ly: 2.35, lz: 17.75, th: Math.PI, w: 4.4, h: 2.75 },
      { lx: -10.75, ly: 2.35, lz: 4.0, th: Math.PI / 2, w: 4.4, h: 2.75 },
      { lx: -10.75, ly: 2.35, lz: 14.2, th: Math.PI / 2, w: 4.4, h: 2.75 },
      { lx: 10.75, ly: 2.35, lz: 4.0, th: -Math.PI / 2, w: 4.4, h: 2.75 },
      { lx: 10.75, ly: 2.35, lz: 14.2, th: -Math.PI / 2, w: 4.4, h: 2.75 },
      { lx: -6.6, ly: 2.35, lz: 0.3, th: 0, w: 4.4, h: 2.75 },
      { lx: 6.6, ly: 2.35, lz: 0.3, th: 0, w: 4.4, h: 2.75 },
    ];

    projects.slice(0, slots.length).forEach((p, i) => {
      const s = slots[i];
      this.screen({
        pos: f.p(s.lx, s.ly, s.lz),
        ry: f.ry(s.th),
        w: s.w,
        h: s.h,
        texture: T.projectScreen(p, p.index, p.live),
        title: p.name,
        hint: p.live ? "Click to open the live project ↗" : "Private / internal work — no public link",
        kind: p.live ? "link" : "info",
        href: p.live ? p.link : undefined,
      });

      // a small plinth grounds the screens on the end walls
      if (s.th === Math.PI || s.th === 0) {
        const pp = f.p(s.lx, 0, s.lz + (s.th === Math.PI ? -1.5 : 1.5));
        this.pedestal(pp.x, pp.z, 0.75, 0.38);
      }
    });

    if (projects.length > slots.length) {
      this.infoPanel({
        pos: f.p(0, 2.4, 0.3),
        ry: f.ry(0),
        w: 4.4,
        h: 2.4,
        texture: T.panel({
          w: 880,
          h: 480,
          eyebrow: "More work",
          title: `+${projects.length - slots.length} more projects`,
          body: ["The full list lives on the projects page of the classic portfolio."],
          pad: 22,
        }),
        title: "More projects",
        hint: "See the projects page in the classic portfolio",
      });
    }

    const bp = f.p(0, 0, 9.4);
    this.rug(10, 7.5, bp.x, bp.z);
    this.sofa(bp.x, bp.z, f.ry(Math.PI), 3.0);
    const tp = f.p(0, 0, 11.6);
    this.table(tp.x, tp.z, f.ry(0), 1.8, 0.9, 0.42);

    for (const s of [-1, 1]) {
      const p = f.p(s * 9.4, 0, 2.3);
      this.plant(p.x, p.z, 1.15);
    }
  }

  roomExperience(f) {
    const exp = PROFILE.experience;

    this.infoPanel({
      pos: f.p(0, 2.45, 17.82),
      ry: f.ry(Math.PI),
      w: 9.4,
      h: 3.67,
      texture: T.panel({
        w: 1760,
        h: 688,
        eyebrow: "04 — Experience",
        title: exp.length ? `${exp[0].role} — ${exp[0].org}` : "Experience",
        body: exp.length ? [exp[0].desc] : ["No experience listed yet."],
        badge: exp.length ? exp[0].period : undefined,
      }),
      title: exp.length ? `${exp[0].role} — ${exp[0].org}` : "Experience",
      hint: exp.length ? exp[0].period : "",
    });

    // timeline wall
    this.infoPanel({
      pos: f.p(-10.82, 2.45, 4.0),
      ry: f.ry(Math.PI / 2),
      w: 4.6,
      h: 2.38,
      texture: T.panel({
        w: 1200,
        h: 620,
        dark: true,
        eyebrow: "Timeline",
        title: "How I got here",
        bullets: exp.map((e) => `${e.period} · ${e.role} @ ${e.org}`),
      }),
      title: "Timeline",
      hint: exp.map((e) => `${e.period} ${e.org}`).join(" · "),
    });

    this.infoPanel({
      pos: f.p(10.82, 2.45, 4.0),
      ry: f.ry(-Math.PI / 2),
      w: 4.6,
      h: 2.38,
      texture: T.panel({
        w: 1200,
        h: 620,
        eyebrow: "On the job",
        title: "What I actually build",
        body: [PROFILE.about[1], PROFILE.about[2]].filter(Boolean),
      }),
      title: "What I actually build",
      hint: PROFILE.about[2] || "",
    });

    // accent timeline strip on the floor with markers
    const a = f.p(-8.5, 0.02, 3.2);
    const b = f.p(8.5, 0.02, 3.2);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const len = a.distanceTo(b);
    const horizontal = Math.abs(a.x - b.x) > Math.abs(a.z - b.z);
    this.box(horizontal ? len : 0.14, 0.02, horizontal ? 0.14 : len, this.M.accent, mid.x, 0.02, mid.z, 0, {
      cast: false,
    });
    exp.forEach((e, i) => {
      const t = exp.length === 1 ? 0.5 : i / (exp.length - 1);
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      const marker = new THREE.Mesh(this.G.cyl, this.M.accentGlow);
      marker.scale.set(0.22, 0.04, 0.22);
      marker.position.set(p.x, 0.04, p.z);
      this.scene.add(marker);
    });

    // meeting table
    const tp = f.p(0, 0, 9.6);
    this.rug(8.5, 6.5, tp.x, tp.z);
    this.table(tp.x, tp.z, f.ry(0), 3.6, 1.7, 0.74);
    for (const [lx, lz, th] of [
      [-1.2, 7.6, 0],
      [1.2, 7.6, 0],
      [-1.2, 11.6, Math.PI],
      [1.2, 11.6, Math.PI],
    ]) {
      const p = f.p(lx, 0, lz);
      this.chair(p.x, p.z, f.ry(th));
    }

    const shp = f.p(-9.8, 0, 15.0);
    this.shelf(shp.x, shp.z, f.ry(Math.PI / 2), 2.6, 2.2);
    const lp = f.p(9.6, 0, 15.4);
    this.floorLamp(lp.x, lp.z);
    for (const s of [-1, 1]) {
      const p = f.p(s * 9.5, 0, 2.3);
      this.plant(p.x, p.z, 1.1);
    }
    this.art(f.p(-6.0, 2.7, 0.22), f.ry(0), 1.5, 11);
    this.art(f.p(6.0, 2.7, 0.22), f.ry(0), 1.5, 2);
  }

  roomAchievements(f) {
    const items = PROFILE.achievements || [];
    const slots = [];
    // far wall: a row of four
    [-3.3, 0, 3.3].forEach((lx) => slots.push({ lx, ly: 3.45, lz: 17.84, th: Math.PI, w: 3.0, h: 1.5 }));
    [-3.3, 0, 3.3].forEach((lx) => slots.push({ lx, ly: 1.7, lz: 17.84, th: Math.PI, w: 3.0, h: 1.5 }));
    // side walls, two rows either side of the daylight
    for (const lz of [4.0, 14.2]) {
      for (const ly of [3.4, 1.75]) {
        slots.push({ lx: -10.84, ly, lz, th: Math.PI / 2, w: 3.0, h: 1.5 });
        slots.push({ lx: 10.84, ly, lz, th: -Math.PI / 2, w: 3.0, h: 1.5 });
      }
    }

    items.slice(0, slots.length).forEach((a, i) => {
      const s = slots[i];
      this.infoPanel({
        pos: f.p(s.lx, s.ly, s.lz),
        ry: f.ry(s.th),
        w: s.w,
        h: s.h,
        texture: T.panel({
          w: 760,
          h: 380,
          dark: i % 2 === 0,
          eyebrow: `Achievement ${String(i + 1).padStart(2, "0")}`,
          title: a,
          titleSize: a.length > 26 ? 40 : 48,
          pad: 22,
        }),
        title: a,
        hint: "Achievement",
      });
    });

    // services on the door wall
    this.infoPanel({
      pos: f.p(-6.4, 2.4, 0.26),
      ry: f.ry(0),
      w: 5.4,
      h: 3.2,
      texture: T.panel({
        w: 1080,
        h: 640,
        eyebrow: "How I can help",
        title: "What I take on",
        bullets: PROFILE.services,
        columns: 2,
      }),
      title: "What I take on",
      hint: PROFILE.services.join(" · "),
    });

    this.infoPanel({
      pos: f.p(6.4, 2.4, 0.26),
      ry: f.ry(0),
      w: 5.4,
      h: 3.2,
      texture: T.panel({
        w: 1080,
        h: 640,
        dark: true,
        eyebrow: "Scoreboard",
        title: "In numbers",
        bullets: stats.map((s) => `${s.value} — ${s.label}`),
        footer: `${liveCount} projects live right now`,
      }),
      title: "In numbers",
      hint: stats.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(" · "),
    });

    // trophy plinths
    const rp = f.p(0, 0, 9.4);
    this.rug(8.5, 7, rp.x, rp.z);
    [-2.8, 0, 2.8].forEach((lx, i) => {
      const p = f.p(lx, 0, 9.4);
      const h = 1.15 - Math.abs(i - 1) * 0.22;
      this.pedestal(p.x, p.z, h, 0.5);
      const shape =
        i === 1
          ? new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), this.M.accent)
          : new THREE.Mesh(this.G.ico, this.M.accent);
      shape.scale.setScalar(i === 1 ? 1 : 0.42);
      shape.position.set(p.x, h + 0.55, p.z);
      shape.castShadow = !this.low;
      this.scene.add(shape);
      this.updaters.push((t) => {
        shape.rotation.y = t * (0.4 + i * 0.12);
        shape.rotation.x = t * 0.18;
        shape.position.y = h + 0.55 + Math.sin(t * 1.2 + i) * 0.06;
      });
    });

    for (const s of [-1, 1]) {
      const p = f.p(s * 9.6, 0, 2.6);
      this.plant(p.x, p.z, 1.1);
    }
  }

  roomContact(f) {
    this.infoPanel({
      pos: f.p(0, 2.5, 17.82),
      ry: f.ry(Math.PI),
      w: 9.4,
      h: 3.95,
      texture: T.panel({
        w: 1600,
        h: 672,
        dark: true,
        eyebrow: "06 — Contact",
        title: "Let's build something",
        body: [PROFILE.tagline, `Based in ${PROFILE.location} · ${PROFILE.email}`],
        footer: "Use a console below to reach me",
        badge: "Open to work",
      }),
      title: "Let's build something",
      hint: PROFILE.email,
    });

    // working kiosks
    const spread = contactTargets.length > 1 ? 4.4 : 0;
    contactTargets.forEach((ct, i) => {
      const lx = (i - (contactTargets.length - 1) / 2) * spread;
      const base = f.p(lx, 0, 9.6);
      const g = new THREE.Group();
      g.position.set(base.x, 0, base.z);
      g.rotation.y = f.ry(Math.PI);
      this.scene.add(g);

      const stand = new THREE.Mesh(this.G.box, this.M.ink);
      stand.scale.set(1.5, 1.0, 0.6);
      stand.position.y = 0.5;
      stand.castShadow = !this.low;
      stand.receiveShadow = true;
      g.add(stand);
      const foot = new THREE.Mesh(this.G.box, this.M.accent);
      foot.scale.set(1.7, 0.1, 0.8);
      foot.position.y = 0.05;
      g.add(foot);
      this.solid(g, 0.1);

      const tex = T.panel({
        w: 760,
        h: 500,
        dark: false,
        eyebrow: ct.label,
        title: ct.label === "Email" ? "Say hello" : ct.label,
        body: [ct.value, ct.note],
        footer: "Click to open",
        pad: 24,
      });
      this.screen({
        pos: new THREE.Vector3(base.x, 1.28, base.z),
        ry: f.ry(Math.PI),
        w: 1.4,
        h: 0.92,
        texture: tex,
        title: `${ct.label} — ${ct.value}`,
        hint: ct.note,
        kind: ct.id === "email" ? "mailto" : "link",
        href: ct.href,
        tilt: -0.38,
      });
    });

    // reception desk + seating
    const dp = f.p(0, 0, 14.6);
    this.desk(dp.x, dp.z, f.ry(Math.PI), 5.0, 1.6);
    const cp = f.p(0, 0, 16.2);
    this.chair(cp.x, cp.z, f.ry(Math.PI));

    this.infoPanel({
      pos: f.p(-10.82, 2.45, 4.0),
      ry: f.ry(Math.PI / 2),
      w: 4.6,
      h: 2.46,
      texture: T.panel({
        w: 1120,
        h: 600,
        eyebrow: "Where I am",
        title: PROFILE.location,
        body: [PROFILE.role],
        footer: "Available for new work",
      }),
      title: PROFILE.location,
      hint: PROFILE.role,
    });

    this.art(f.p(10.82, 2.5, 4.0), f.ry(-Math.PI / 2), 2.0, 6);
    this.art(f.p(10.82, 2.5, 14.2), f.ry(-Math.PI / 2), 2.0, 13);

    const rp = f.p(0, 0, 9.6);
    this.rug(9, 6.5, rp.x, rp.z);
    const sp1 = f.p(-7.4, 0, 5.4);
    this.sofa(sp1.x, sp1.z, f.ry(Math.PI / 2), 2.4);
    for (const s of [-1, 1]) {
      const p = f.p(s * 9.6, 0, 16.2);
      this.plant(p.x, p.z, 1.2);
    }
    const lp = f.p(7.6, 0, 5.2);
    this.floorLamp(lp.x, lp.z);
  }

  /* ---------------- outside ---------------- */

  buildOutside() {
    const { M } = this;

    const ground = this.plane(700, 700, M.grass, new THREE.Vector3(0, -0.06, 0), 0, -Math.PI / 2);
    ground.receiveShadow = true;

    const terrace = this.plane(
      X_EDGE * 2 + 26,
      Z_OUT * 2 + 26,
      new THREE.MeshStandardMaterial({ map: T.paving([14, 10]), roughness: 0.95 }),
      new THREE.Vector3(0, -0.03, 0),
      0,
      -Math.PI / 2
    );
    terrace.receiveShadow = true;

    // hedges along the terrace edge
    const hedge = new THREE.MeshStandardMaterial({ color: 0x4a6138, roughness: 0.95, flatShading: true });
    for (let x = -X_EDGE - 10; x <= X_EDGE + 10; x += 6) {
      for (const z of [-Z_OUT - 12, Z_OUT + 12]) {
        this.box(5, 1.1, 1.2, hedge, x, 0.55, z, 0, { cast: !this.low, receive: true });
      }
    }
    for (let z = -Z_OUT - 8; z <= Z_OUT + 8; z += 6) {
      for (const x of [-X_EDGE - 12, X_EDGE + 12]) {
        this.box(1.2, 1.1, 5, hedge, x, 0.55, z, 0, { cast: !this.low, receive: true });
      }
    }

    // trees
    const seeds = [
      [-52, -40], [-44, 6], [-58, 34], [-30, -44], [8, -46], [40, -44],
      [54, -16], [58, 20], [46, 42], [16, 48], [-14, 46], [-48, -12],
    ];
    const count = this.low ? 6 : seeds.length;
    seeds.slice(0, count).forEach(([x, z], i) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const s = 0.85 + ((i * 37) % 10) / 20;
      g.scale.setScalar(s);
      this.scene.add(g);
      const trunk = new THREE.Mesh(this.G.cyl, M.trunk);
      trunk.scale.set(0.3, 3.4, 0.3);
      trunk.position.y = 1.7;
      trunk.castShadow = !this.low;
      g.add(trunk);
      for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(this.G.cone, k % 2 ? M.leaf : M.leafLight);
        c.scale.set(2.6 - k * 0.5, 2.6, 2.6 - k * 0.5);
        c.position.y = 3.4 + k * 1.5;
        c.castShadow = !this.low;
        g.add(c);
      }
    });

    // distant hills
    if (!this.low) {
      const hills = [
        [-180, -230, 70], [60, -260, 90], [240, -140, 80],
        [-250, 120, 85], [150, 250, 100], [-60, 290, 75],
      ];
      for (const [x, z, r] of hills) {
        const m = new THREE.Mesh(this.G.sphere, M.hill);
        m.scale.set(r, r * 0.42, r);
        m.position.set(x, -4, z);
        this.scene.add(m);
      }
    }
  }

  /** footprint guards + the data the engine needs */
  finish() {
    const pad = 0.6;
    this.solidBox(-X_EDGE - 4, -X_EDGE + pad, -Z_OUT - 4, Z_OUT + 4);
    this.solidBox(X_EDGE - pad, X_EDGE + 4, -Z_OUT - 4, Z_OUT + 4);
    this.solidBox(-X_EDGE - 4, X_EDGE + 4, -Z_OUT - 4, -Z_OUT + pad);
    this.solidBox(-X_EDGE - 4, X_EDGE + 4, Z_OUT - pad, Z_OUT + 4);

    return {
      solids: this.solids,
      interactives: this.interactives,
      updaters: this.updaters,
      lights: this.lights,
    };
  }

  build() {
    this.buildShell();
    this.buildCorridor();
    for (const r of ROOMS) this.buildRoom(r);
    this.buildOutside();
    return this.finish();
  }
}
