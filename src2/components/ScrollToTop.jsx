import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Puts each newly opened route back at the top of the page. */
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}
