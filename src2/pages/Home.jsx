import { Link } from "react-router-dom";
import { PROFILE } from "../data";
import ThreeHero from "../components/ThreeHero";
import Reveal from "../components/Reveal";
import Marquee from "../components/Marquee";
import useTypewriter from "../components/useTypewriter";
import ContactBlock from "../components/ContactBlock";

const TYPED = ["web apps", "mobile apps", "clean UIs", "React Native apps"];

const STACK_MARQUEE = [
  "React.js",
  "React Native",
  "TypeScript",
  "Redux Toolkit",
  "Node.js",
  "Express",
  "Firebase",
  "Socket.io",
  "Tailwind",
  "Figma",
];

const SKILL_GROUPS = [
  {
    no: "01",
    kind: "Frontend",
    title: ["Interfaces", "that feel right"],
    items: ["React.js", "JavaScript", "TypeScript", "Redux Toolkit", "Tailwind CSS", "Material UI", "Responsive Design"],
  },
  {
    no: "02",
    kind: "Mobile",
    title: ["React Native", "apps that ship"],
    items: ["React Native", "React Navigation", "Push Notifications", "Android Studio", "Play Store release"],
  },
  {
    no: "03",
    kind: "Backend & APIs",
    title: ["APIs & data", "wired up right"],
    items: ["Node.js", "Express", "REST APIs", "Firebase Firestore", "Socket.io", "JWT / OTP / Google Auth", "Razorpay"],
  },
];

export default function Home() {
  const word = useTypewriter(TYPED);
  const isLive = (p) => Boolean(p.link) && p.link !== "#";
  // live work leads the home page; the rest fills in behind it
  const featured = [
    ...PROFILE.projects.filter(isLive),
    ...PROFILE.projects.filter((p) => !isLive(p)),
  ].slice(0, 4);
  const liveCount = PROFILE.projects.filter(isLive).length;

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section id="top" className="hero">
        <div className="hero-copy">
          <p className="eyebrow in1">Developer · Problem-solver · Shipper</p>

          <h1 className="hero-title in2">
            ANKIT
            <br />
            CHAUHAN
          </h1>

          <h2 className="hero-line2 in3">
            I build <span className="accent">{word}</span>
            <span className="caret">_</span>
            <br />
            that people enjoy using
          </h2>

          <p className="lead in4">{PROFILE.tagline}</p>

          <div className="hero-actions in5">
            <Link to="/world" className="btn btn-accent">
              Enter my 3D world <span aria-hidden="true">↗</span>
            </Link>
            <Link to="/projects" className="btn btn-ink">
              View my work <span aria-hidden="true">↗</span>
            </Link>
            <a href={"mailto:" + PROFILE.email} className="btn btn-ghost">
              Email me
            </a>
          </div>
        </div>

        <div className="hero-side in3">
          <div className="frame">
            <div className="stage-box">
              <ThreeHero />
              <span className="stage-tag">Built with Three.js ↗</span>
              <div className="stage-foot">
                <p>Move your mouse</p>
                <p>Code. Design. Ship.</p>
              </div>
            </div>
          </div>

          <Link to="/world" className="enter3d">
            <span className="k">New · Three.js experience</span>
            <span className="t">Enter my 3D world</span>
            <span className="d">
              Walk through a house where every room is a part of this portfolio — about, skills, projects,
              experience, achievements and contact.
            </span>
            <span className="go">Explore in 3D ↗</span>
          </Link>

          <div className="hero-card">
            <p>What I do</p>
            <p>Web apps. Mobile apps. Dashboards.</p>
          </div>
        </div>
      </section>

      <Marquee items={STACK_MARQUEE} />

      {/* ---------- ABOUT ---------- */}
      <section id="about" className="about">
        <Reveal className="about-copy">
          <p className="eyebrow">A little about me</p>
          <h2 className="h-display">
            Built with code
            <br />
            <span className="accent">made for impact</span>
          </h2>
          <p className="lead">{PROFILE.about[0]}</p>
          <p className="lead">{PROFILE.about[3]}</p>

          <div className="rule" />

          <p className="motto">
            Learn something new.
            <br />
            Build something meaningful.
          </p>

          <div className="stats">
            <div className="stat">
              <b>10+</b>
              <span>Projects built</span>
            </div>
            <div className="stat">
              <b>1.4+</b>
              <span>Years experience</span>
            </div>
            <div className="stat">
              <b>{liveCount}</b>
              <span>Shipped live</span>
            </div>
          </div>

          <Link to="/about" className="ul">
            More about me ↗
          </Link>
        </Reveal>

        <Reveal className="about-visual">
          <div className="frame-l">
            <div className="code-card">
              <div className="code-bar">
                <span className="code-dot" style={{ background: "var(--accent)" }} />
                <span className="code-dot" style={{ background: "var(--sand)" }} />
                <span className="code-dot" style={{ background: "#6e625a" }} />
                <span className="code-file">ankit.json</span>
              </div>
              <div className="code-body">
                {"{\n  "}
                <span className="code-key">"name"</span>: <span className="code-str">"{PROFILE.name}"</span>,{"\n  "}
                <span className="code-key">"role"</span>: <span className="code-str">"Frontend Developer"</span>,{"\n  "}
                <span className="code-key">"location"</span>: <span className="code-str">"{PROFILE.location}"</span>,{"\n  "}
                <span className="code-key">"stack"</span>: [<span className="code-str">"React"</span>,{" "}
                <span className="code-str">"React Native"</span>, <span className="code-str">"TypeScript"</span>],{"\n  "}
                <span className="code-key">"loves"</span>: <span className="code-str">"clean UI &amp; fast apps"</span>,{"\n  "}
                <span className="code-key">"openToWork"</span>: <span className="code-bool">true</span>
                {"\n}"}
                <span className="caret">▍</span>
              </div>
              <span className="code-badge">Based in {PROFILE.location} ↗</span>
            </div>
            <div className="sticker spin" aria-hidden="true">
              ✶
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- SKILLS ---------- */}
      <section id="skills" className="band">
        <div className="sec">
          <div className="sec-inner">
            <Reveal className="sec-head">
              <div>
                <p className="eyebrow">What I work with</p>
                <h2 className="h-display">My skills</h2>
              </div>
              <p className="lead" style={{ maxWidth: 360 }}>
                The tools and tech I use every day to design, build and ship products.
              </p>
            </Reveal>

            <div className="card-grid">
              {SKILL_GROUPS.map((g) => (
                <Reveal key={g.no} className="skill-card lift">
                  <span className="chip">
                    {g.no} — {g.kind}
                  </span>
                  <h3>
                    <span className="accent">{g.title[0]}</span>
                    <br />
                    {g.title[1]}
                  </h3>
                  <p>{g.items.join(" · ")}</p>
                </Reveal>
              ))}
            </div>

            <Reveal className="tag-cloud">
              {PROFILE.skills.map((s) => (
                <span className="tag" key={s}>
                  {s}
                </span>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------- WORK ---------- */}
      <section id="work" className="sec">
        <div className="sec-inner">
          <Reveal className="sec-head">
            <div>
              <p className="eyebrow">Selected work</p>
              <h2 className="h-display">Things I’ve built</h2>
            </div>
            <Link to="/projects" className="ul">
              All projects ↗
            </Link>
          </Reveal>

          <div className="work-grid">
            {featured.map((p, i) => {
              const live = isLive(p);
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
        </div>
      </section>

      {/* ---------- EXPERIENCE ---------- */}
      <section id="journey" className="band">
        <div className="sec">
          <div className="sec-inner">
            <Reveal>
              <p className="eyebrow">How I got here</p>
              <h2 className="h-display">My journey</h2>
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

            <Reveal className="sec-head">
              <div>
                <p className="eyebrow">How I can help</p>
                <h2 className="h-sub">What I take on</h2>
              </div>
            </Reveal>

            <div className="card-grid">
              {PROFILE.services.map((s, i) => (
                <Reveal key={s} className="journey-cell lift" style={{ border: "1.5px solid var(--ink)" }}>
                  <p className="journey-num">{String(i + 1).padStart(2, "0")}</p>
                  <h3>{s}</h3>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <ContactBlock />
    </>
  );
}
