import { useEffect, useRef } from "react";
import * as THREE from "three";

const CREAM = 0xf8ebcb;
const INK = 0x29221f;
const SAND = 0xd9c69c;

/**
 * Wireframe icosahedron + accent core + orbiting rings, reacting to the pointer.
 */
export default function ThreeHero({ accent = "#1e6fd9" }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const cv = renderer.domElement;
    cv.style.display = "block";
    cv.style.width = "100%";
    cv.style.height = "100%";
    host.appendChild(cv);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 10);

    const accentColor = new THREE.Color(accent);
    const hero = new THREE.Group();
    scene.add(hero);

    // outer wireframe shell
    const outerGeo = new THREE.IcosahedronGeometry(2.2, 1);
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(outerGeo),
      new THREE.LineBasicMaterial({ color: CREAM, transparent: true, opacity: 0.9 })
    );
    hero.add(wire);
    const dots = new THREE.Points(
      outerGeo,
      new THREE.PointsMaterial({ color: CREAM, size: 0.1 })
    );
    hero.add(dots);

    // faceted accent core
    const coreMat = new THREE.MeshBasicMaterial({ color: accentColor });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), coreMat);
    core.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(core.geometry),
        new THREE.LineBasicMaterial({ color: INK })
      )
    );
    hero.add(core);

    // rings + satellites
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.9,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.02, 8, 180), ringMat);
    ring1.rotation.x = Math.PI / 2.3;
    hero.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(3.5, 0.01, 8, 180),
      new THREE.MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.35 })
    );
    ring2.rotation.x = Math.PI / 1.7;
    ring2.rotation.y = 0.6;
    hero.add(ring2);

    const sat = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshBasicMaterial({ color: accentColor })
    );
    hero.add(sat);
    const sat2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 16, 16),
      new THREE.MeshBasicMaterial({ color: CREAM })
    );
    hero.add(sat2);

    // dust field
    const N = 500;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(
      dg,
      new THREE.PointsMaterial({ color: SAND, size: 0.03, transparent: true, opacity: 0.7 })
    );
    scene.add(dust);

    const mouse = { x: 0, y: 0 };
    const tgt = { x: 0, y: 0 };
    const onMove = (e) => {
      tgt.x = (e.clientX / window.innerWidth) * 2 - 1;
      tgt.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const s = Math.min(1, (w / h) * 1.05);
      hero.scale.set(s, s, s);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let visible = true;
    const vio = new IntersectionObserver((en) => {
      visible = en[0].isIntersecting;
    });
    vio.observe(host);

    const clock = new THREE.Clock();
    const v = new THREE.Vector3();
    let raf;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;

      const t = reduced ? 0 : clock.getElapsedTime();
      mouse.x += (tgt.x - mouse.x) * 0.06;
      mouse.y += (tgt.y - mouse.y) * 0.06;

      wire.rotation.set(t * 0.12 + mouse.y * 0.5, t * 0.2 + mouse.x * 0.7, 0);
      dots.rotation.copy(wire.rotation);
      core.rotation.set(-t * 0.3, -t * 0.45, t * 0.1);

      const p = 1 + Math.sin(t * 1.8) * 0.06;
      core.scale.set(p, p, p);

      ring1.rotation.z = t * 0.25;
      ring2.rotation.z = -t * 0.15;

      const a = t * 1.0;
      v.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0).applyEuler(ring1.rotation);
      sat.position.copy(v);

      const b = -t * 0.7 + 2;
      v.set(Math.cos(b) * 3.5, Math.sin(b) * 3.5, 0).applyEuler(ring2.rotation);
      sat2.position.copy(v);

      hero.position.y = Math.sin(t * 0.9) * 0.15 + 0.25;
      dust.rotation.y = t * 0.02 + mouse.x * 0.08;
      dust.rotation.x = mouse.y * 0.05;

      camera.position.x += (mouse.x * 0.8 - camera.position.x) * 0.05;
      camera.position.y += (-mouse.y * 0.5 - camera.position.y) * 0.05;
      camera.lookAt(0, 0.2, 0);

      renderer.render(scene, camera);
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      vio.disconnect();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
      renderer.dispose();
      if (cv.parentNode) cv.parentNode.removeChild(cv);
    };
  }, [accent]);

  return <div ref={hostRef} className="stage-canvas" aria-hidden="true" />;
}
