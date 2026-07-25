import { NavLink } from "react-router-dom";

export default function Nav() {
  const linkClass = ({ isActive }) => (isActive ? "active" : "");
  return (
    <nav>
      <NavLink to="/" className="brand" style={{ textDecoration: "none" }}>
        AC/
      </NavLink>
      <div className="links">
        <NavLink to="/about" className={linkClass}>about</NavLink>
        <NavLink to="/projects" className={linkClass}>projects</NavLink>
        <NavLink to="/contact" className={linkClass}>contact</NavLink>
        <NavLink to="/game" className={linkClass}>game</NavLink>
      </div>
    </nav>
  );
}