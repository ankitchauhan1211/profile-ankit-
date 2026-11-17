import { useState } from "react";
import { PROFILE } from "../data";
import Reveal from "./Reveal";

/** Contact section: pitch + socials on the left, mailto form on the right. */
export default function ContactBlock({ id = "contact" }) {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent("Portfolio contact from " + (form.name || "someone"));
    const body = encodeURIComponent(
      `${form.message}\n\n— ${form.name} (${form.email})`
    );
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
    setSent(true);
  };

  return (
    <section id={id} className="contact">
      <div className="contact-inner">
        <Reveal className="contact-copy">
          <p className="eyebrow">Start here</p>
          <h2 className="h-display">
            Every great project starts with a <span className="accent">conversation.</span>
          </h2>
          <p className="lead">
            Open to freelance work, contract projects and full-time roles — React.js and
            React Native. Tell me what you need; I usually reply within a day.
          </p>

          <a href={"mailto:" + PROFILE.email} className="mail-link">
            {PROFILE.email}
          </a>

          <div className="social-row">
            <a className="btn btn-light" href={PROFILE.github} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
            <a className="btn btn-light" href={PROFILE.linkedin} target="_blank" rel="noreferrer">
              LinkedIn ↗
            </a>
            <span className="btn btn-light" style={{ cursor: "default" }}>
              {PROFILE.location}
            </span>
          </div>
        </Reveal>

        <Reveal as="form" className="form" onSubmit={handleSubmit}>
          <p className="form-title">
            Tell me what
            <br />
            <span className="accent">you need</span>
          </p>

          <div className="field">
            <label htmlFor="cf-name">Your name</label>
            <input
              id="cf-name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="Your name"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="cf-email">Email</label>
            <input
              id="cf-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@email.com"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="cf-msg">Project details</label>
            <textarea
              id="cf-msg"
              name="message"
              rows="4"
              value={form.message}
              onChange={handleChange}
              placeholder="A few lines about your idea"
              required
            />
          </div>

          <button type="submit" className="btn btn-accent">
            Send message ↗
          </button>

          {sent && <p className="form-note"># opening your email client…</p>}
        </Reveal>
      </div>
    </section>
  );
}
