import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./world.css";
import { WorldEngine, webglAvailable, detectTier } from "./engine.js";
import { ROOMS, PROFILE } from "./content.js";

const isTouchDevice = () =>
  typeof window !== "undefined" &&
  ((navigator.maxTouchPoints || 0) > 1 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ""));

/* ---------------- virtual joystick ---------------- */

function Joystick({ onMove }) {
  const ref = useRef(null);
  const knob = useRef(null);
  const active = useRef(null);

  const set = (x, y) => {
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    onMove(x, y);
  };

  const handle = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2);
    let dy = (e.clientY - cy) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    set(dx, dy);
  };

  return (
    <div
      ref={ref}
      className="w3d-joy"
      aria-label="Movement joystick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        active.current = e.pointerId;
        handle(e);
      }}
      onPointerMove={(e) => {
        if (active.current === e.pointerId) handle(e);
      }}
      onPointerUp={(e) => {
        if (active.current === e.pointerId) {
          active.current = null;
          set(0, 0);
        }
      }}
      onPointerCancel={() => {
        active.current = null;
        set(0, 0);
      }}
    >
      <i ref={knob} />
    </div>
  );
}

/* ---------------- look surface (touch) ---------------- */

function LookPad({ engine }) {
  const state = useRef(null);
  return (
    <div
      className="w3d-look"
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") return;
        e.currentTarget.setPointerCapture(e.pointerId);
        state.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), moved: 0 };
      }}
      onPointerMove={(e) => {
        const s = state.current;
        if (!s || s.id !== e.pointerId) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        s.moved += Math.abs(dx) + Math.abs(dy);
        s.x = e.clientX;
        s.y = e.clientY;
        engine.current?.look(dx, dy);
      }}
      onPointerUp={(e) => {
        const s = state.current;
        state.current = null;
        if (!s || s.id !== e.pointerId) return;
        if (s.moved < 12 && Date.now() - s.t < 350) {
          if (engine.current?.intro?.active) engine.current.skipIntro();
          else engine.current?.activate();
        }
      }}
      onPointerCancel={() => {
        state.current = null;
      }}
    />
  );
}

/* ---------------- the experience ---------------- */

export default function World() {
  const hostRef = useRef(null);
  const engineRef = useRef(null);
  const navigate = useNavigate();

  const [touch] = useState(isTouchDevice);
  const [tier] = useState(() => (webglAvailable() ? detectTier() : null));
  const [supported] = useState(() => webglAvailable());
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("Booting");
  const [ready, setReady] = useState(false);
  const [intro, setIntro] = useState(true);
  const [locked, setLocked] = useState(false);
  const [focus, setFocus] = useState(null);
  const [room, setRoom] = useState("hall");
  const [toast, setToast] = useState(null);
  const [help, setHelp] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [lost, setLost] = useState(false);
  const [failed, setFailed] = useState(null);
  const [hintSeen, setHintSeen] = useState(false);
  const [roomsOpen, setRoomsOpen] = useState(false);
  // iOS Safari has no element fullscreen — don't offer a button that can't work
  const [canFullscreen] = useState(() => typeof document !== "undefined" && Boolean(document.fullscreenEnabled));

  /* ----- mount the engine once ----- */
  useEffect(() => {
    if (!supported || !hostRef.current) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const engine = new WorldEngine(hostRef.current, {
      onProgress: (p, label) => {
        setProgress(p);
        if (label) setStage(label);
      },
      onReady: () => setReady(true),
      onIntroEnd: () => setIntro(false),
      onLock: (v) => setLocked(v),
      onFocus: (f) => setFocus(f),
      onRoom: (r) => setRoom(r),
      onAction: (a) => setToast(a),
      onToggleHelp: () => setHelp((v) => !v),
      onExit: () => navigate("/"),
      onInput: () => setHintSeen(true),
      onContextLost: () => setLost(true),
    });
    engineRef.current = engine;
    engine.init().catch((err) => {
      console.error("[3D world] failed to start", err);
      setFailed(err?.message || "Unknown error");
    });

    return () => {
      engineRef.current = null;
      engine.dispose();
      document.body.style.overflow = prevOverflow;
    };
  }, [supported, navigate]);

  /* ----- the movement hint bows out on its own ----- */
  useEffect(() => {
    if (!ready || intro || hintSeen) return undefined;
    const id = setTimeout(() => setHintSeen(true), 14000);
    return () => clearTimeout(id);
  }, [ready, intro, hintSeen]);

  /* ----- toast lifetime ----- */
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(id);
  }, [toast]);

  /* ----- the help sheet needs the cursor back ----- */
  useEffect(() => {
    if (help) engineRef.current?.unlock();
  }, [help]);

  /* ----- fullscreen state ----- */
  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await hostRef.current?.parentElement?.requestFullscreen?.();
    } catch {
      /* some browsers refuse without a direct gesture; nothing breaks */
    }
  }, []);

  const openHelp = useCallback(() => {
    engineRef.current?.unlock();
    setHelp(true);
  }, []);

  const go = useCallback((id) => {
    engineRef.current?.teleport(id);
    setHelp(false);
    setRoomsOpen(false);
  }, []);

  if (!supported) {
    return (
      <div className="w3d">
        <div className="w3d-fallback">
          <div className="w3d-fallback-card">
            <h3>This device can&rsquo;t run the 3D house</h3>
            <p>
              WebGL isn&rsquo;t available in this browser, so the interactive house can&rsquo;t start. Everything in
              it — about, skills, projects, experience, achievements and contact — is also on the classic portfolio.
            </p>
            <div className="w3d-help-foot">
              <Link to="/" className="w3d-btn">
                ← Back to portfolio
              </Link>
              <Link to="/projects" className="w3d-btn ghost" style={{ color: "var(--ink)", borderColor: "var(--ink)" }}>
                See projects
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const here = ROOMS.find((r) => r.id === room);

  return (
    <div className={"w3d" + (locked ? "" : " unlocked")}>
      <div className="w3d-stage" ref={hostRef} />

      {ready && touch && <LookPad engine={engineRef} />}

      {/* top bar */}
      {ready && (
        <div className="w3d-top">
          <div className="w3d-brand">
            <b>{PROFILE.name}</b>
            <span>{here ? `Room ${here.no} · ${here.name}` : "Main corridor"}</span>
          </div>
          <button
            type="button"
            className={"w3d-btn ghost w3d-compact-only" + (roomsOpen ? " on" : "")}
            onClick={() => setRoomsOpen((v) => !v)}
          >
            {roomsOpen ? "Close rooms" : "Rooms"}
          </button>
          {!touch && (
            <button
              type="button"
              className={"w3d-btn ghost" + (locked ? " on" : "")}
              onClick={() => (locked ? engineRef.current?.unlock() : engineRef.current?.lock())}
            >
              {locked ? "Mouse lock on" : "Mouse lock"}
            </button>
          )}
          <button type="button" className="w3d-btn ghost w3d-wide-only" onClick={() => engineRef.current?.resetView()}>
            Reset view
          </button>
          {canFullscreen && (
            <button type="button" className={"w3d-btn ghost" + (fullscreen ? " on" : "")} onClick={toggleFullscreen}>
              {fullscreen ? "Exit full" : touch ? "Full" : "Full screen"}
            </button>
          )}
          <button type="button" className="w3d-btn ghost" onClick={openHelp}>
            {touch ? "Help" : "Controls"}
          </button>
          <Link to="/" className="w3d-btn">
            ← Portfolio
          </Link>
        </div>
      )}

      {/* room rail */}
      {ready && (
        <div className={"w3d-rail" + (roomsOpen ? " open" : "")}>
          <button
            type="button"
            className={"w3d-room" + (room === "hall" ? " here" : "")}
            onClick={() => {
              engineRef.current?.resetView();
              setRoomsOpen(false);
            }}
          >
            <i>00</i> Corridor
          </button>
          {ROOMS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={"w3d-room" + (room === r.id ? " here" : "")}
              onClick={() => go(r.id)}
            >
              <i>{r.no}</i> {r.name}
            </button>
          ))}
        </div>
      )}

      {/* reticle + focus read-out */}
      {ready && !intro && <div className={"w3d-reticle" + (focus ? " hot" : "")} />}
      {ready && !intro && focus && (
        <div className="w3d-focus">
          <b>{focus.title}</b>
          {focus.hint ? <span>{focus.hint}</span> : null}
          {focus.kind === "link" || focus.kind === "mailto" || focus.kind === "exit" ? (
            <em>{touch ? "Tap the action button" : "Click or press E"}</em>
          ) : null}
        </div>
      )}

      {/* desktop keyboard hints */}
      {ready && !intro && !touch && (
        <div className="w3d-hints">
          <span className="w3d-key">
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> move
          </span>
          <span className="w3d-key">
            <kbd>Drag</kbd> look around
          </span>
          <span className="w3d-key">
            <kbd>L</kbd> mouse lock
          </span>
          <span className="w3d-key">
            <kbd>Shift</kbd> run
          </span>
          <span className="w3d-key">
            <kbd>E</kbd> interact
          </span>
          <span className="w3d-key">
            <kbd>1</kbd>–<kbd>6</kbd> rooms
          </span>
          <span className="w3d-key">
            <kbd>Esc</kbd> release mouse
          </span>
          <span className="w3d-key">
            <kbd>H</kbd> help
          </span>
        </div>
      )}

      {/* touch controls */}
      {ready && touch && !intro && (
        <>
          <Joystick onMove={(x, y) => engineRef.current?.setJoystick(x, y)} />
          <div className="w3d-touch-actions">
            <button
              type="button"
              className="w3d-tap"
              disabled={!focus}
              onClick={() => engineRef.current?.activate()}
            >
              {focus ? "Open" : "Look at an object"}
            </button>
          </div>
        </>
      )}

      {/* first-run movement hint — never blocks the view */}
      {ready && !intro && !touch && !locked && !help && !hintSeen && (
        <div className="w3d-veil">
          <h3>
            Hold <span className="accent">left click</span> and drag to look around
          </h3>
          <p>
            Trackpad friendly: drag to turn, <b>W A S D</b> or the arrow keys to walk, and click a screen or panel to
            open it. Prefer classic FPS mouse look? Turn on mouse lock — Esc gives the cursor back.
          </p>
          <div className="w3d-veil-actions">
            <button type="button" className="w3d-btn" onClick={() => setHintSeen(true)}>
              Got it
            </button>
            <button
              type="button"
              className="w3d-btn ghost"
              onClick={() => {
                setHintSeen(true);
                engineRef.current?.lock();
              }}
            >
              Use mouse lock
            </button>
          </div>
        </div>
      )}

      {/* cinematic intro caption */}
      {ready && intro && (
        <div className="w3d-intro">
          <h2>
            Welcome to <span>My World</span>
          </h2>
          <p>{PROFILE.role}</p>
          <button type="button" className="w3d-btn skip" onClick={() => engineRef.current?.skipIntro()}>
            Skip intro →
          </button>
        </div>
      )}

      {/* toast */}
      {toast && (
        <div className="w3d-toast">
          <b>{toast.title}</b>
          {toast.message ? <span>{toast.message}</span> : null}
        </div>
      )}

      {/* loader */}
      {!ready && !failed && (
        <div className="w3d-loader">
          <p className="eyebrow">Building the house · {tier} quality</p>
          <h2>
            MY 3D
            <br />
            <span>WORLD</span>
          </h2>
          <div className="w3d-bar">
            <i style={{ width: `${progress}%` }} />
          </div>
          <small>
            {stage} — {Math.round(progress)}%
          </small>
        </div>
      )}

      {/* hard failure */}
      {failed && (
        <div className="w3d-fallback">
          <div className="w3d-fallback-card">
            <h3>The 3D house couldn&rsquo;t start</h3>
            <p>
              Something went wrong while building the scene ({failed}). The classic portfolio has all of the same
              content and is unaffected.
            </p>
            <div className="w3d-help-foot">
              <Link to="/" className="w3d-btn">
                ← Back to portfolio
              </Link>
              <button type="button" className="w3d-btn" onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* webgl context loss */}
      {lost && (
        <div className="w3d-fallback">
          <div className="w3d-fallback-card">
            <h3>Rendering paused</h3>
            <p>
              The browser dropped the WebGL context — usually it needed the memory back. Reload to walk through the
              house again, or head back to the classic portfolio.
            </p>
            <div className="w3d-help-foot">
              <button type="button" className="w3d-btn" onClick={() => window.location.reload()}>
                Reload the house
              </button>
              <Link to="/" className="w3d-btn ghost" style={{ color: "var(--ink)", borderColor: "var(--ink)" }}>
                ← Portfolio
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* controls sheet */}
      {help && (
        <div className="w3d-help" onClick={() => setHelp(false)}>
          <div className="w3d-help-card" onClick={(e) => e.stopPropagation()}>
            <h3>How to explore the house</h3>
            <h4>Desktop</h4>
            <ul>
              <li>
                <b>W / ↑</b> Walk forward
              </li>
              <li>
                <b>S / ↓</b> Walk back
              </li>
              <li>
                <b>A / ←</b> Step left
              </li>
              <li>
                <b>D / →</b> Step right
              </li>
              <li>
                <b>Drag</b> Look around (hold left click — works on a trackpad)
              </li>
              <li>
                <b>L</b> Toggle mouse lock for FPS-style look
              </li>
              <li>
                <b>Shift</b> Run
              </li>
              <li>
                <b>Click</b> Open the screen or panel you clicked
              </li>
              <li>
                <b>E</b> Open what&rsquo;s under the crosshair
              </li>
              <li>
                <b>Esc</b> Release the mouse
              </li>
              <li>
                <b>1 – 6</b> Jump to a room
              </li>
              <li>
                <b>0 / R</b> Back to the corridor
              </li>
              <li>
                <b>H</b> Show this sheet
              </li>
            </ul>
            <h4>Phone &amp; tablet</h4>
            <ul>
              <li>
                <b>Joystick</b> Walk in any direction
              </li>
              <li>
                <b>Drag</b> Look around
              </li>
              <li>
                <b>Tap</b> Open what&rsquo;s under the crosshair
              </li>
              <li>
                <b>Rooms</b> Use the top bar menu
              </li>
            </ul>
            <h4>What&rsquo;s inside</h4>
            <ul>
              {ROOMS.map((r) => (
                <li key={r.id}>
                  <b>{r.no}</b> {r.name} — {r.blurb}
                </li>
              ))}
            </ul>
            <div className="w3d-help-foot">
              <button type="button" className="w3d-btn" onClick={() => setHelp(false)}>
                Got it
              </button>
              <Link to="/" className="w3d-btn ghost" style={{ color: "var(--ink)", borderColor: "var(--ink)" }}>
                ← Back to portfolio
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
