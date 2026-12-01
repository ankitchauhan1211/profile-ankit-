import { lazy, Suspense } from "react";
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

/* the 3D house is a heavy, optional experience — it only downloads
   when a visitor actually asks for it, so the portfolio stays fast */
const World = lazy(() => import("./world/World.jsx"));

function WorldBoot() {
  return (
    <div className="world-boot">
      <p className="eyebrow">Loading the experience</p>
      <h2>
        MY 3D
        <br />
        <span>WORLD</span>
      </h2>
      <small>Fetching the house…</small>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* the game runs full-bleed with its own theme */}
        {/* the 3D house takes over the viewport, like the game does */}
        <Route
          path="/world"
          element={
            <Suspense fallback={<WorldBoot />}>
              <World />
            </Suspense>
          }
        />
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
