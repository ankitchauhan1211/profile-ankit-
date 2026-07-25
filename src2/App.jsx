import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";

import Nav from "./components/Nav";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import About from "./pages/About";
import Projects from "./pages/Projects";
import Contact from "./pages/Contact";
import Chess from "./pages/Chess";

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <div className="noise"></div>
        <Nav />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/game" element={<Chess />} />
        </Routes>
        <Footer />
      </div>
    </BrowserRouter>
  );
}