import { PROFILE } from "../data";

export default function Projects() {
  return (
    <section id="projects" className="page">
      <div className="section-label">02 — projects</div>
      <h2 className="section-title">A few things I've built recently.</h2>
      <div className="proj-grid">
        {PROFILE.projects.map((p, i) => (
          <a key={i} href={p.link} className="proj-card">
            <div className="proj-num">{String(i + 1).padStart(2, "0")}</div>
            <div className="proj-name">{p.name}</div>
            <div className="proj-desc">{p.desc}</div>
            <div className="proj-stack">{p.stack}</div>
            <div className="proj-arrow">view project →</div>
          </a>
        ))}
      </div>
    </section>
  );
}