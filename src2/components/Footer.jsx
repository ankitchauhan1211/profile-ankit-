import { PROFILE } from "../data";

export default function Footer() {
  return (
    <footer>
      <span>© {new Date().getFullYear()} {PROFILE.name}</span>
      <span>built with react</span>
    </footer>
  );
}