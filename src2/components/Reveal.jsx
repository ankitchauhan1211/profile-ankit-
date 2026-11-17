import { useEffect, useRef } from "react";

/**
 * Fades + lifts its children into view the first time they are scrolled to.
 * Elements already on screen at mount stay visible, so nothing flashes.
 * The class is toggled on the node itself to avoid an extra render pass.
 */
export default function Reveal({ as = "div", className = "", children, ...rest }) {
  const Tag = as;
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) return;

    if (el.getBoundingClientRect().top <= window.innerHeight) return;

    el.classList.add("rv-hide");
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.remove("rv-hide");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    io.observe(el);

    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={`rv ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}
