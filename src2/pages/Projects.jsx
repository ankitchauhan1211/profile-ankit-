import { PROFILE } from "../data";
import Reveal from "../components/Reveal";
import ContactBlock from "../components/ContactBlock";

export default function Projects() {
  return (
    <>
      <section className="page">
        <Reveal className="page-head">
          <p className="eyebrow">02 — Projects</p>
          <h1 className="h-display">
            A few things
            <br />
            <span className="accent">I’ve built recently.</span>
          </h1>
        </Reveal>

        <div className="work-grid">
          {PROFILE.projects.map((p, i) => {
            const live = p.link && p.link !== "#";
            return (
              <Reveal as="article" key={p.name} className="work-card lift">
                <div className="work-shot">
                  <div className="work-shot-inner">{p.name}</div>
                  <span className="work-kind">{p.kind || "Web app"}</span>
                  <span className="work-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="work-body">
                  <h3>{p.name}</h3>
                  <p>{p.desc}</p>
                  <p className="work-stack">{p.stack}</p>
                  {live ? (
                    <a
                      className="ul"
                      href={p.link}
                      target="_blank"
                      rel="noreferrer"
                      style={{ marginTop: "auto" }}
                    >
                      View project ↗
                    </a>
                  ) : (
                    <span className="micro" style={{ marginTop: "auto", color: "var(--muted)" }}>
                      Private / internal work
                    </span>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <ContactBlock />
    </>
  );
}
