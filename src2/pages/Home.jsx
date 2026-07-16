import { Link } from "react-router-dom";
import { PROFILE } from "../data";

export default function Home() {
  const first = PROFILE.name.split(" ")[0];
  const last = PROFILE.name.split(" ").slice(1).join(" ");
  return (
    <section className="hero">
      <div className="hero-eyebrow">available for work</div>
      <h1>
        <span className="line"><span>{first}</span></span>
        <span className="line"><span>{last}</span></span>
      </h1>
      <p className="hero-role">
        <strong>{PROFILE.role}.</strong> {PROFILE.tagline}
      </p>
      <div className="hero-links">
        <Link to="/about" className="hero-link">about me →</Link>
        <Link to="/projects" className="hero-link">see projects →</Link>
        <Link to="/contact" className="hero-link">get in touch →</Link>
      </div>
      <div className="scroll-hint">
        <div className="bar"></div>
        scroll
      </div>
    </section>
  );
}