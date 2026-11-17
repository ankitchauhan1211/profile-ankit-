import { PROFILE } from "../data";
import Reveal from "../components/Reveal";
import Marquee from "../components/Marquee";

export default function About() {
  return (
    <>
      <section className="page">
        <Reveal className="page-head">
          <p className="eyebrow">01 — About</p>
          <h1 className="h-display">
            A little about how I work
            <br />
            <span className="accent">and what I’m into.</span>
          </h1>
        </Reveal>

        <div className="split">
          <Reveal className="split-main">
            {PROFILE.about.map((line) => (
              <p className="lead" key={line}>
                {line}
              </p>
            ))}

            <div className="rule" />

            <div className="stats">
              <div className="stat">
                <b>1.4+</b>
                <span>Years experience</span>
              </div>
              <div className="stat">
                <b>10+</b>
                <span>Projects</span>
              </div>
              <div className="stat">
                <b>{PROFILE.skills.length}+</b>
                <span>Tools used</span>
              </div>
            </div>
          </Reveal>

          <Reveal className="split-side">
            <div className="frame-l">
              <div className="code-card">
                <div className="code-bar">
                  <span className="code-dot" style={{ background: "var(--accent)" }} />
                  <span className="code-dot" style={{ background: "var(--sand)" }} />
                  <span className="code-dot" style={{ background: "#6e625a" }} />
                  <span className="code-file">skills.json</span>
                </div>
                <div className="code-body">
                  <span className="code-key">const</span> skills = [{"\n"}
                  {PROFILE.skills.map((s, i) => (
                    <span key={s}>
                      {"  "}
                      <span className="code-str">"{s}"</span>
                      {i < PROFILE.skills.length - 1 ? "," : ""}
                      {"\n"}
                    </span>
                  ))}
                  ];
                  <span className="caret">▍</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <Marquee items={PROFILE.achievements} label="Highlights" />

      <section className="band">
        <div className="sec">
          <div className="sec-inner">
            <Reveal>
              <p className="eyebrow">Where I’ve worked</p>
              <h2 className="h-display">Experience</h2>
            </Reveal>

            <div className="timeline">
              {PROFILE.experience.map((e) => (
                <Reveal key={e.org + e.period} className="timeline-row">
                  <div className="timeline-when">{e.period}</div>
                  <div className="timeline-main">
                    <p className="timeline-role">
                      {e.role} <span className="timeline-org">— {e.org}</span>
                    </p>
                    <p className="timeline-desc">{e.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal>
              <p className="eyebrow">Services</p>
              <h2 className="h-sub">What I take on</h2>
            </Reveal>

            <Reveal className="tag-cloud">
              {PROFILE.services.map((s) => (
                <span className="tag" key={s}>
                  {s}
                </span>
              ))}
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
