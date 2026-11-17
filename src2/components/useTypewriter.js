import { useEffect, useRef, useState } from "react";

/**
 * Types each word out, pauses, deletes it, then moves to the next one.
 * Returns the first word untouched when reduced motion is requested.
 */
export default function useTypewriter(words, { typeMs = 100, deleteMs = 50, holdMs = 1700 } = {}) {
  const [word, setWord] = useState(words[0] ?? "");
  const state = useRef({ wi: 0, ci: (words[0] ?? "").length, del: false });

  useEffect(() => {
    const reduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || words.length === 0) return;

    let timer;
    const tick = () => {
      const s = state.current;
      const w = words[s.wi];
      let delay = s.del ? deleteMs : typeMs;

      if (!s.del && s.ci >= w.length) {
        s.del = true;
        delay = holdMs;
      } else if (s.del && s.ci <= 0) {
        s.del = false;
        s.wi = (s.wi + 1) % words.length;
        delay = 300;
      } else {
        s.ci += s.del ? -1 : 1;
        setWord(words[s.wi].slice(0, s.ci));
      }
      timer = setTimeout(tick, delay);
    };

    timer = setTimeout(tick, typeMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return word;
}
