import { PROFILE } from "../data";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <span>© {new Date().getFullYear()} {PROFILE.name}</span>
        <span className="footer-slogan">Code. Design. Ship.</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
