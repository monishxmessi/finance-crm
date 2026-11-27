"use client";

import { useEffect, useRef, useState } from "react";

function animationsOn() {
  if (typeof window === "undefined") return false;
  if (document.documentElement.dataset.anim === "off") return false;
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Number that counts up from 0 (or its previous value) with an ease-out. */
export function CountUp({ value, format, duration = 1200 }: { value: number; format: (n: number) => string; duration?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);

  useEffect(() => {
    if (!animationsOn()) {
      setShown(value);
      from.current = value;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - t, 3);
      setShown(a + (value - a) * e);
      if (t < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <span className="tabular-nums">{format(shown)}</span>;
}
