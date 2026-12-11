"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useRef } from "react";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

type From = "up" | "left" | "right" | "scale";
const HIDDEN: Record<From, string> = {
  up: "translateY(48px) rotate(1.2deg)",
  left: "translateX(-40px)",
  right: "translateX(56px) rotate(-3deg)",
  scale: "translateY(28px) scale(0.94)",
};
// The resting state written with the same functions, so the animation
// interpolates value by value (animating to "none" ended at scale(0)).
const SHOWN: Record<From, string> = {
  up: "translateY(0px) rotate(0deg)",
  left: "translateX(0px)",
  right: "translateX(0px) rotate(0deg)",
  scale: "translateY(0px) scale(1)",
};

/**
 * <Reveal>
 *
 * Rises into place the first time it scrolls into view. Anything already on
 * screen when the page loads is left alone, and the server HTML is never
 * hidden, so the page reads fine before (or without) scripting.
 */
export function Reveal({
  children,
  className,
  from = "up",
  delay = 0,
  laptopOnly = false,
}: {
  children: React.ReactNode;
  className?: string;
  from?: From;
  delay?: number;
  /** Skip on phones (e.g. inside a swipe row, which has its own motion). */
  laptopOnly?: boolean;
}) {
  const scope = useRef<HTMLDivElement>(null);
  const armed = useRef(false);
  const inView = useInView(scope, { once: true, margin: "0px 0px -12% 0px" });
  const reduce = useReducedMotion();

  useLayoutEffect(() => {
    const el = scope.current;
    if (!el || reduce) return;
    if (laptopOnly && window.matchMedia("(max-width: 767px)").matches) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92) return; // already visible
    el.style.opacity = "0";
    el.style.transform = HIDDEN[from];
    armed.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (!inView || !armed.current) return;
    armed.current = false;
    const el = scope.current;
    if (!el) return;
    const controls = animate(
      el,
      { opacity: [0, 1], transform: [HIDDEN[from], SHOWN[from]] },
      { duration: 0.9, ease: EASE_OUT, delay },
    );
    // Leave nothing behind once it lands: no inline opacity or transform.
    // (Next frame: Motion writes its final values just after it resolves.)
    controls.then(() =>
      requestAnimationFrame(() => {
        el.style.removeProperty("opacity");
        el.style.removeProperty("transform");
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  return (
    <div ref={scope} className={cn(className)}>
      {children}
    </div>
  );
}
