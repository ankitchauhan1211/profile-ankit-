import { PROFILE } from "../data";
import Reveal from "../components/Reveal";
import ContactBlock from "../components/ContactBlock";

export default function Contact() {
  return (
    <>
      <section className="page">
        <Reveal className="page-head">
          <p className="eyebrow">03 — Contact</p>
          <h1 className="h-display">
            Want to work together
            <br />
            <span className="accent">or just say hi?</span>
          </h1>
        </Reveal>

        <div className="list-grid">
          <Reveal as="a" className="info-card lift" href={"mailto:" + PROFILE.email}>
            <span className="label">Email</span>
            <span className="value">{PROFILE.email}</span>
          </Reveal>
          <Reveal
            as="a"
            className="info-card lift"
            href={PROFILE.github}
            target="_blank"
            rel="noreferrer"
          >
            <span className="label">GitHub</span>
            <span className="value">View profile ↗</span>
          </Reveal>
          <Reveal
            as="a"
            className="info-card lift"
            href={PROFILE.linkedin}
            target="_blank"
            rel="noreferrer"
          >
            <span className="label">LinkedIn</span>
            <span className="value">Connect ↗</span>
          </Reveal>
          <Reveal className="info-card">
            <span className="label">Based in</span>
            <span className="value">{PROFILE.location}</span>
          </Reveal>
        </div>
      </section>

      <ContactBlock id="contact-form" />
    </>
  );
}
