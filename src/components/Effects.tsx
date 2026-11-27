"use client";

import { useEffect } from "react";

const on = () => typeof document !== "undefined" && document.documentElement.dataset.anim !== "off" && !matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Global pointer effects: card spotlight, 3D tilt, button ripple. Mount once. */
export function useInteractionEffects() {
  useEffect(() => {
    let tilted: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      if (!on() || e.pointerType === "touch") return;
      const t = e.target as Element | null;
      const spot = t?.closest?.(".spot") as HTMLElement | null;
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
        spot.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
      const tilt = t?.closest?.(".tilt") as HTMLElement | null;
      if (tilted && tilted !== tilt) reset(tilted);
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tilt.style.setProperty("--ry", `${x * 10}deg`);
        tilt.style.setProperty("--rx", `${-y * 10}deg`);
        tilt.style.setProperty("--ty", "-3px");
        tilted = tilt;
      }
    };
    const reset = (el: HTMLElement) => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--ty", "0px");
    };
    const leave = () => tilted && reset(tilted);
    const down = (e: PointerEvent) => {
      if (!on()) return;
      const b = (e.target as Element | null)?.closest?.(".btn, .btn-primary, .btn-ghost, .btn-danger, .pill, .icon-btn") as HTMLElement | null;
      if (!b) return;
      const r = b.getBoundingClientRect();
      const d = document.createElement("span");
      const size = Math.max(r.width, r.height) * 2.2;
      d.className = "ripple-dot";
      d.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${size}px;height:${size}px`;
      if (getComputedStyle(b).position === "static") b.style.position = "relative";
      b.style.overflow = "hidden";
      b.appendChild(d);
      setTimeout(() => d.remove(), 650);
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerdown", down, { passive: true });
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerdown", down);
    };
  }, []);
}

/** Confetti burst from a point (defaults to screen centre-top). */
export function celebrate(x = window.innerWidth / 2, y = window.innerHeight * 0.35) {
  if (!on()) return;
  const css = getComputedStyle(document.documentElement);
  const colors = [css.getPropertyValue("--color-gold") || "#d4a62a", css.getPropertyValue("--color-brand") || "#1f3f99", "#16c172", "#f5d77a", "#ffffff", "#ef4444"];
  for (let i = 0; i < 70; i++) {
    const s = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const dist = 120 + Math.random() * 260;
    const w = 5 + Math.random() * 6;
    s.className = "confetti-bit";
    s.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${w * (0.4 + Math.random())}px;background:${colors[i % colors.length].trim()};--cx:${Math.cos(angle) * dist}px;--cy:${Math.sin(angle) * dist + 220}px;--cr:${Math.random() * 720 - 360}deg;--ct:${1.2 + Math.random() * 0.9}s`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 2300);
  }
}

/** Slow drifting colour blobs + twinkling gold sparkles behind the app. */
export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="anim-drift absolute -left-[10vw] -top-[10vh] size-[45vw] rounded-full bg-brand/20 blur-[90px]" />
      <div className="anim-drift absolute -bottom-[15vh] -right-[8vw] size-[40vw] rounded-full bg-gold/20 blur-[90px]" style={{ animationDelay: "-8s" }} />
      <div className="anim-drift absolute left-[40vw] top-[30vh] size-[30vw] rounded-full bg-brand-deep/15 blur-[100px]" style={{ animationDelay: "-15s" }} />
    </div>
  );
}

/** Four-point gold sparkles scattered over a container (place inside a relative element). */
export function Sparkles({ count = 7, seed = 3 }: { count?: number; seed?: number }) {
  let s = seed * 9973;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const size = 8 + rnd() * 10;
        return (
          <svg
            key={i}
            aria-hidden
            viewBox="0 0 24 24"
            className="anim-twinkle pointer-events-none absolute text-gold-light"
            style={{ left: `${5 + rnd() * 90}%`, top: `${8 + rnd() * 80}%`, width: size, height: size, "--d": `${Math.round(rnd() * 3000)}ms` } as React.CSSProperties}
          >
            <path d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0Z" fill="currentColor" />
          </svg>
        );
      })}
    </>
  );
}
