import * as THREE from "three";

/* =========================================================
   Canvas-generated textures.
   Everything the house is made of is drawn here at runtime,
   so the 3D experience ships without a single extra asset.
   Palette is taken straight from the portfolio theme.
   ========================================================= */

export const PALETTE = {
  cream: "#f8ebcb",
  cream2: "#f3e2bc",
  line: "#d9c69c",
  ink: "#29221f",
  inkSoft: "#4a3f39",
  muted: "#5e534d",
  accent: "#1e6fd9",
  sand: "#d9c69c",
};

export const HEX = {
  cream: 0xf8ebcb,
  cream2: 0xf3e2bc,
  line: 0xd9c69c,
  ink: 0x29221f,
  inkSoft: 0x4a3f39,
  accent: 0x1e6fd9,
  sand: 0xd9c69c,
  white: 0xfdf8ef,
};

const MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const DISPLAY = '"Bowlby One SC", Impact, "Arial Black", sans-serif';

/**
 * Global texture resolution scale. Drawing code always works in logical
 * pixels; weaker devices simply get a smaller canvas behind it, which
 * cuts VRAM by up to 4x without touching a single layout number.
 */
let SCALE = 1;
export function setTextureScale(s) {
  SCALE = Math.max(0.25, Math.min(1, s));
}

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w * SCALE));
  c.height = Math.max(2, Math.round(h * SCALE));
  const ctx = c.getContext("2d");
  ctx.scale(c.width / w, c.height / h);
  return [c, ctx];
}

function finish(c, { repeat, srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.needsUpdate = true;
  return t;
}

function spacing(ctx, px) {
  try {
    ctx.letterSpacing = px + "px";
  } catch {
    /* older browsers simply render without tracking */
  }
}

function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? line + " " + w : w;
    if (ctx.measureText(next).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/* ---------------- surfaces ---------------- */

/** Warm oak plank flooring with grain, seams and a subtle sheen. */
export function woodFloor(repeat = [10, 10]) {
  const [c, ctx] = canvas(1024, 1024);
  const planks = 8;
  const ph = 1024 / planks;

  for (let i = 0; i < planks; i++) {
    const base = 128 + Math.random() * 26;
    ctx.fillStyle = `rgb(${base + 40},${base - 2},${base - 46})`;
    ctx.fillRect(0, i * ph, 1024, ph);

    // grain
    for (let g = 0; g < 190; g++) {
      const y = i * ph + Math.random() * ph;
      const len = 90 + Math.random() * 500;
      const x = Math.random() * 1024;
      ctx.strokeStyle = `rgba(${Math.random() > 0.5 ? 92 : 190},${60 + Math.random() * 40},${30},${0.04 + Math.random() * 0.1})`;
      ctx.lineWidth = 0.6 + Math.random() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + len * 0.3, y + 2, x + len * 0.6, y - 2, x + len, y);
      ctx.stroke();
    }
    // knots
    if (Math.random() > 0.55) {
      const kx = Math.random() * 1024;
      const ky = i * ph + ph * 0.5;
      for (let r = 14; r > 0; r -= 2) {
        ctx.strokeStyle = `rgba(70,42,22,${0.05 + r / 240})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 1.5, r * 0.7, 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // plank seam
    ctx.fillStyle = "rgba(42,24,12,0.42)";
    ctx.fillRect(0, i * ph, 1024, 2.5);
    // short-edge joints
    const jx = Math.random() * 1024;
    ctx.fillRect(jx, i * ph, 2.5, ph);
  }
  return finish(c, { repeat });
}

/** Floor roughness companion so planks catch light unevenly. */
export function woodRough(repeat = [10, 10]) {
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = "#8a8a8a";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const v = 110 + Math.random() * 90;
    ctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 18, 1 + Math.random() * 3);
  }
  return finish(c, { repeat, srgb: false });
}

/** Painted plaster for the walls — cream with a faint tooth. */
export function plaster(tint = PALETTE.cream, repeat = [3, 3]) {
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "80,66,54"},${Math.random() * 0.045})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  return finish(c, { repeat });
}

/** Brushed-concrete terrace / outdoor paving. */
export function paving(repeat = [8, 8]) {
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = "#cdbd9b";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    const v = Math.random() * 60 + 150;
    ctx.fillStyle = `rgba(${v},${v - 10},${v - 36},${Math.random() * 0.3})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  ctx.strokeStyle = "rgba(90,78,60,0.35)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  return finish(c, { repeat });
}

/** Sky dome gradient, cream near the horizon fading to a deep blue. */
export function sky() {
  const [c, ctx] = canvas(32, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#113f81");
  g.addColorStop(0.35, "#4f8fd8");
  g.addColorStop(0.62, "#b9d6ef");
  g.addColorStop(0.82, PALETTE.cream);
  g.addColorStop(1, "#e3cfa4");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 512);
  return finish(c);
}

/* ---------------- content panels ---------------- */

/**
 * The workhorse: a neo-brutalist information panel.
 * Used for every wall display in the house.
 */
export function panel({
  w = 1024,
  h = 1024,
  dark = false,
  eyebrow,
  title,
  titleSize,
  body = [],
  bullets = [],
  columns = 1,
  footer,
  badge,
  pad = 56,
} = {}) {
  const [c, ctx] = canvas(w, h);
  const bg = dark ? PALETTE.ink : PALETTE.cream;
  const fg = dark ? PALETTE.cream : PALETTE.ink;
  const soft = dark ? "#cdbd9b" : PALETTE.muted;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // hard shadow + frame, the portfolio's signature
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(pad + 14, pad + 14, w - pad * 2, h - pad * 2);
  ctx.fillStyle = bg;
  ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  const x = pad + 46;
  const maxW = w - pad * 2 - 92;
  let y = pad + 96;

  ctx.textBaseline = "alphabetic";

  if (eyebrow) {
    ctx.font = `700 26px ${MONO}`;
    spacing(ctx, 6);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(String(eyebrow).toUpperCase(), x, y);
    spacing(ctx, 0);
    y += 56;
  }

  if (title) {
    const size = titleSize || (String(title).length > 22 ? 58 : 76);
    ctx.font = `400 ${size}px ${DISPLAY}`;
    ctx.fillStyle = fg;
    for (const line of wrap(ctx, title, maxW)) {
      ctx.fillText(line, x, y + size * 0.78);
      y += size * 1.02;
    }
    y += 26;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(x, y, 128, 8);
    y += 56;
  }

  if (body.length) {
    ctx.font = `400 30px ${MONO}`;
    ctx.fillStyle = soft;
    for (const para of body) {
      for (const line of wrap(ctx, para, maxW)) {
        ctx.fillText(line, x, y + 24);
        y += 46;
      }
      y += 22;
    }
  }

  if (bullets.length) {
    y += 8;
    const colW = (maxW - (columns - 1) * 36) / columns;
    const perCol = Math.ceil(bullets.length / columns);
    ctx.font = `500 29px ${MONO}`;
    bullets.forEach((b, i) => {
      const col = Math.floor(i / perCol);
      const row = i % perCol;
      const bx = x + col * (colW + 36);
      const by = y + row * 50;
      ctx.fillStyle = PALETTE.accent;
      ctx.fillRect(bx, by + 12, 16, 16);
      ctx.fillStyle = fg;
      const lines = wrap(ctx, b, colW - 34);
      ctx.fillText(lines[0] + (lines.length > 1 ? "…" : ""), bx + 32, by + 28);
    });
    y += perCol * 50 + 18;
  }

  if (badge) {
    ctx.font = `700 24px ${MONO}`;
    spacing(ctx, 4);
    const tw = ctx.measureText(badge.toUpperCase()).width;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(w - pad - 46 - tw - 44, pad + 44, tw + 44, 56);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(badge.toUpperCase(), w - pad - 46 - tw - 22, pad + 82);
    spacing(ctx, 0);
  }

  if (footer) {
    ctx.font = `700 25px ${MONO}`;
    spacing(ctx, 5);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(String(footer).toUpperCase(), x, h - pad - 46);
    spacing(ctx, 0);
  }

  return finish(c, { aniso: 8 });
}

/** A project "monitor" — browser chrome, title, stack and a call to action. */
export function projectScreen(p, index, live) {
  const w = 1024;
  const h = 640;
  const [c, ctx] = canvas(w, h);

  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, w, h);

  // faint grid, like the hero stage
  ctx.strokeStyle = "rgba(217,198,156,0.10)";
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }
  for (let i = 0; i < h; i += 48) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(w, i);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, w * 0.55);
  g.addColorStop(0, "rgba(30,111,217,0.42)");
  g.addColorStop(1, "rgba(30,111,217,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // chrome bar
  ctx.fillStyle = "#1d1816";
  ctx.fillRect(0, 0, w, 64);
  const dots = [PALETTE.accent, PALETTE.sand, "#6e625a"];
  dots.forEach((d, i) => {
    ctx.fillStyle = d;
    ctx.beginPath();
    ctx.arc(40 + i * 34, 32, 11, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.font = `500 22px ${MONO}`;
  ctx.fillStyle = "#9b8f86";
  ctx.fillText(live ? (p.link || "").replace(/^https?:\/\//, "").slice(0, 52) : "local / internal build", 160, 40);

  const x = 56;
  let y = 150;

  ctx.font = `700 24px ${MONO}`;
  spacing(ctx, 6);
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(`${String(index + 1).padStart(2, "0")} — ${(p.kind || "Project").toUpperCase()}`, x, y);
  spacing(ctx, 0);

  y += 64;
  ctx.font = `400 70px ${DISPLAY}`;
  ctx.fillStyle = PALETTE.cream;
  for (const line of wrap(ctx, p.name, w - x * 2)) {
    ctx.fillText(line, x, y);
    y += 74;
  }

  y += 16;
  ctx.font = `400 26px ${MONO}`;
  ctx.fillStyle = "#cdbd9b";
  for (const line of wrap(ctx, p.desc, w - x * 2).slice(0, 4)) {
    ctx.fillText(line, x, y);
    y += 40;
  }

  ctx.font = `500 23px ${MONO}`;
  ctx.fillStyle = PALETTE.sand;
  const stackLines = wrap(ctx, p.stack, w - x * 2).slice(0, 2);
  stackLines.forEach((line, i) => {
    ctx.fillText(line, x, h - 160 + i * 34);
  });

  // CTA strip
  ctx.fillStyle = live ? PALETTE.accent : "#3a322e";
  ctx.fillRect(x, h - 96, live ? 420 : 470, 58);
  ctx.font = `700 24px ${MONO}`;
  spacing(ctx, 5);
  ctx.fillStyle = live ? PALETTE.cream : "#9b8f86";
  ctx.fillText(live ? "CLICK TO OPEN PROJECT ↗" : "PRIVATE / INTERNAL WORK", x + 22, h - 58);
  spacing(ctx, 0);

  return finish(c, { aniso: 8 });
}

/** Small sign / room marker. */
export function sign(text, { sub, dark = true, w = 512, h = 256 } = {}) {
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = dark ? PALETTE.ink : PALETTE.cream;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.textAlign = "center";
  ctx.font = `400 ${text.length > 12 ? 44 : 58}px ${DISPLAY}`;
  ctx.fillStyle = dark ? PALETTE.cream : PALETTE.ink;
  ctx.fillText(text, w / 2, sub ? h / 2 + 6 : h / 2 + 20);
  if (sub) {
    ctx.font = `700 22px ${MONO}`;
    spacing(ctx, 5);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(sub.toUpperCase(), w / 2, h / 2 + 58);
    spacing(ctx, 0);
  }
  return finish(c, { aniso: 4 });
}

/** A single skill written on a cube face. */
export function chip(text, accent = false) {
  const [c, ctx] = canvas(512, 256);
  ctx.fillStyle = accent ? PALETTE.accent : PALETTE.cream;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = accent ? PALETTE.cream : PALETTE.ink;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.textAlign = "center";
  ctx.fillStyle = accent ? PALETTE.cream : PALETTE.ink;
  let size = 56;
  ctx.font = `700 ${size}px ${MONO}`;
  while (ctx.measureText(text).width > 440 && size > 20) {
    size -= 2;
    ctx.font = `700 ${size}px ${MONO}`;
  }
  ctx.fillText(text, 256, 128 + size * 0.34);
  return finish(c, { aniso: 4 });
}

/** Monogram "portrait" plate — initials, name and role. */
export function monogram(name, role) {
  const [c, ctx] = canvas(768, 1024);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, 768, 1024);
  const g = ctx.createRadialGradient(384, 420, 20, 384, 420, 460);
  g.addColorStop(0, "rgba(30,111,217,0.55)");
  g.addColorStop(1, "rgba(30,111,217,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 1024);

  ctx.strokeStyle = "rgba(217,198,156,0.16)";
  for (let i = 0; i < 768; i += 42) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
  }

  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  ctx.textAlign = "center";
  ctx.lineWidth = 14;
  ctx.strokeStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.arc(384, 420, 210, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `400 230px ${DISPLAY}`;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(initials, 384, 500);

  ctx.font = `400 64px ${DISPLAY}`;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(name, 384, 760);

  ctx.font = `500 26px ${MONO}`;
  ctx.fillStyle = PALETTE.sand;
  wrap(ctx, role, 620)
    .slice(0, 3)
    .forEach((l, i) => ctx.fillText(l, 384, 820 + i * 38));

  ctx.font = `700 22px ${MONO}`;
  spacing(ctx, 6);
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText("MONOGRAM PLATE", 384, 960);
  spacing(ctx, 0);
  return finish(c, { aniso: 8 });
}

/** Framed artwork for the corridor walls. */
export function artwork(seed = 0) {
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = PALETTE.cream2;
  ctx.fillRect(0, 0, 512, 512);
  const rnd = (n) => Math.abs(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1;
  const colors = [PALETTE.accent, PALETTE.ink, PALETTE.sand, "#f8ebcb"];
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = colors[Math.floor(rnd(i) * colors.length)];
    const s = 60 + rnd(i + 20) * 190;
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(rnd(i + 3) * 512, rnd(i + 7) * 512, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(rnd(i + 5) * 420, rnd(i + 9) * 420, s, s * (0.3 + rnd(i) * 0.9));
    }
  }
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, 496, 496);
  return finish(c, { aniso: 4 });
}
