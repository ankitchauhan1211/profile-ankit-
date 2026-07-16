import { useState } from "react";
import { PROFILE } from "../data";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    const subject = encodeURIComponent("Portfolio contact from " + (form.name || "someone"));
    const body = encodeURIComponent(form.message + "\n\n— " + form.name + " (" + form.email + ")");
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
    setSent(true);
  }

  return (
    <section id="contact" className="page">
      <div className="section-label">03 — contact</div>
      <h2 className="section-title">Want to work together or just say hi?</h2>

      <div className="contact-grid">
        <a className="contact-card" href={"mailto:" + PROFILE.email}>
          <span className="label">email</span>
          <span className="value">{PROFILE.email}</span>
        </a>
        <a className="contact-card" href={PROFILE.github} target="_blank" rel="noreferrer">
          <span className="label">github</span>
          <span className="value">view profile →</span>
        </a>
        <a className="contact-card" href={PROFILE.linkedin} target="_blank" rel="noreferrer">
          <span className="label">linkedin</span>
          <span className="value">connect →</span>
        </a>
        <div className="contact-card" style={{ cursor: "default" }}>
          <span className="label">based in</span>
          <span className="value">{PROFILE.location}</span>
        </div>
      </div>

      <form className="contact-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label htmlFor="name">name</label>
          <input id="name" name="name" type="text" value={form.name} onChange={handleChange} placeholder="your name" required />
        </div>
        <div className="form-row">
          <label htmlFor="email">email</label>
          <input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required />
        </div>
        <div className="form-row">
          <label htmlFor="message">message</label>
          <textarea id="message" name="message" rows="5" value={form.message} onChange={handleChange} placeholder="what's on your mind?" required />
        </div>
        <button type="submit" className="form-submit">send message →</button>
        {sent && <p className="form-note"># opening your email client…</p>}
      </form>
    </section>
  );
}