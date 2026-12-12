"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { EASE_OUT } from "@/lib/motion";

const FOLLOW = { stiffness: 600, damping: 40, mass: 0.45 };
// A loose pencil loop, drawn slightly past where it started.
const LOOP = "M37 15 C31 6 13 7 8.5 20 C4 33 16 43.5 28 41.5 C40 39.5 44.5 26 38.5 17 C35 12 28.5 9.5 21 11";

type Hover = { key: number; label: string; dark: boolean };

/**
 * <CursorHalo>
 *
 * The pointer itself is a pencil (a plain CSS cursor, so it never lags). Over
 * anything clickable this sketches a quick pencil loop around the tip, a new
 * angle each time, the way you'd circle something on paper; elements with
 * data-cursor="…" also get a small paper tag ("View", "Copy", "Walk in").
 * Mouse only; nothing for touch screens or reduced motion.
 */
export function CursorHalo() {
  const [on, setOn] = useState(false);
  const [hover, setHover] = useState<Hover | null>(null);
  const [down, setDown] = useState(false);
  const [inside, setInside] = useState(false);
  const lastHit = useRef<Element | null>(null);
  const count = useRef(0);
  const insideRef = useRef(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, FOLLOW);
  const sy = useSpring(y, FOLLOW);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!on) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      if (!insideRef.current) {
        insideRef.current = true;
        setInside(true);
      }
    };
    const over = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const typing = t?.closest?.("input, textarea, select, [contenteditable='true']");
      const hit = typing ? null : t?.closest?.("[data-cursor], a, button, [role='button'], summary, label") ?? null;
      if (hit === lastHit.current) return;
      lastHit.current = hit;
      if (!hit) return setHover(null);
      count.current += 1;
      setHover({
        key: count.current,
        label: hit.getAttribute("data-cursor") || "",
        dark: !!hit.closest(".bg-ink, [data-cursor-theme='dark']"),
      });
    };
    const leave = () => {
      insideRef.current = false;
      setInside(false);
    };
    const press = () => setDown(true);
    const release = () => setDown(false);
    const hide = () => {
      lastHit.current = null;
      setHover(null);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("blur", hide);
    };
  }, [on, x, y]);

  if (!on) return null;
  const show = inside && hover;
  const tilt = hover ? ((hover.key * 67) % 120) - 60 : 0;

  return (
    <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[90]" style={{ x: sx, y: sy }}>
      <AnimatePresence>
        {show && (
          <motion.svg
            key={hover.key}
            viewBox="0 0 48 48"
            className="absolute -left-6 -top-6 h-12 w-12 overflow-visible"
            initial={{ opacity: 1, transform: `rotate(${tilt}deg) scale(0.9)` }}
            animate={{ opacity: 1, transform: `rotate(${tilt}deg) scale(${down ? 0.78 : 1})` }}
            exit={{ opacity: 0, transform: `rotate(${tilt + 12}deg) scale(1.08)`, transition: { duration: 0.18, ease: EASE_OUT } }}
            transition={{ type: "spring", duration: 0.35, bounce: 0.25 }}
          >
            <motion.path
              d={LOOP}
              fill="none"
              stroke={hover.dark ? "rgb(255 190 150)" : "var(--signal-cta)"}
              strokeWidth={1.7}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.32, ease: EASE_OUT }}
            />
          </motion.svg>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {show && hover.label && (
          <motion.span
            key={hover.label}
            className={
              "absolute left-[18px] top-[22px] whitespace-nowrap rounded-[7px] border px-2 py-[3px] font-mono text-[11px] tracking-[0.02em] shadow-[0_8px_20px_-10px_rgb(18_17_16/0.55)] " +
              (hover.dark ? "border-paper/20 bg-paper text-ink" : "border-ink/10 bg-ink text-paper")
            }
            initial={{ opacity: 0, transform: "translateY(-4px) rotate(-6deg) scale(0.9)" }}
            animate={{ opacity: 1, transform: "translateY(0px) rotate(-2deg) scale(1)" }}
            exit={{ opacity: 0, transform: "translateY(-2px) rotate(-2deg) scale(0.96)", transition: { duration: 0.12 } }}
            transition={{ type: "spring", duration: 0.32, bounce: 0.2 }}
          >
            {hover.label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
