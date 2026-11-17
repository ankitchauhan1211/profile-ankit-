import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import "./App.css";

import Nav from "./components/Nav";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import Home from "./pages/Home";
import About from "./pages/About";
import Projects from "./pages/Projects";
import Contact from "./pages/Contact";
import Chess from "./pages/Chess";

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* the game runs full-bleed with its own theme */}
        <Route
          path="/game"
          element={
            <>
              <Link to="/" className="game-back">
                ← Portfolio
              </Link>
              <Chess />
            </>
          }
        />
        <Route
          path="*"
          element={
            <div className="app" id="top">
              <Nav />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="*" element={<Home />} />
              </Routes>
              <Footer />
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
