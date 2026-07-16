import { useState } from "react";
import { PROFILE } from "../data";

function Terminal() {
  const [tab, setTab] = useState("about");
  return (
    <div className="terminal">
      <div className="term-bar">
        <div className="term-dot" style={{ background: "#e8524a" }}></div>
        <div className="term-dot" style={{ background: "#e8a33d" }}></div>
        <div className="term-dot" style={{ background: "#3d8f8b" }}></div>
        <div className="term-title">ankit@portfolio: ~/about</div>
      </div>
      <div className="term-tabs">
        <button
          className={"term-tab" + (tab === "about" ? " active" : "")}
          onClick={() => setTab("about")}
        >
          about.md
        </button>
        <button
          className={"term-tab" + (tab === "skills" ? " active" : "")}
          onClick={() => setTab("skills")}
        >
          skills.json
        </button>
      </div>
      <div className="term-body">
        {tab === "about" && (
          <div>
            {PROFILE.about.map((line, i) => (
              <p key={i} style={{ marginBottom: "14px" }}>
                <span className="comment"># </span>
                {line}
              </p>
            ))}
            <span className="cursor"></span>
          </div>
        )}
        {tab === "skills" && (
          <div>
            <span className="key">const</span> skills <span className="key">=</span> [<br />
            {PROFILE.skills.map((s, i) => (
              <span key={i}>
                &nbsp;&nbsp;<span className="str">"{s}"</span>
                {i < PROFILE.skills.length - 1 ? "," : ""}
                <br />
              </span>
            ))}
            ];<span className="cursor"></span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function About() {
  return (
    <section id="about" className="page">
      <div className="section-label">01 — about</div>
      <h2 className="section-title">A little about how I work and what I'm into.</h2>
      <Terminal />

      <div className="timeline">
        <div className="timeline-label">experience</div>
        {PROFILE.experience.map((e, i) => (
          <div className="timeline-row" key={i}>
            <div className="timeline-period">{e.period}</div>
            <div>
              <div className="timeline-role">{e.role} <span className="timeline-org">— {e.org}</span></div>
              <div className="timeline-desc">{e.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}