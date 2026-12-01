import { useState } from "react";
import { NavLink, Link } from "react-router-dom";

const LINKS = [
  { to: "/about", label: "About" },
  { to: "/projects", label: "Work" },
  { to: "/world", label: "Explore in 3D", cls: "nav-3d" },
  { to: "/game", label: "Chess" },
  { to: "/contact", label: "Contact" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="nav-shell">
      <nav className="nav" aria-label="Main">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark" aria-hidden="true">A</span>
          <span className="brand-name">ANKIT</span>
          <span className="brand-tag">
            Frontend
            <br />
            developer
          </span>
        </Link>

        <button
          type="button"
          className={"nav-toggle" + (open ? " open" : "")}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span /> <span /> <span />
        </button>

        <div className={"nav-links" + (open ? " open" : "")}>
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              onClick={close}
              className={({ isActive }) => [l.cls, isActive ? "active" : ""].filter(Boolean).join(" ")}
            >
              {l.label}
            </NavLink>
          ))}
          <Link to="/contact" className="btn btn-accent btn-sm" onClick={close}>
            Hire me <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
