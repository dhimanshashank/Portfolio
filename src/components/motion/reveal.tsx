"use client";

import { useInView, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type From = "up" | "left" | "right" | "scale";
const HIDDEN: Record<From, string> = {
  up: "translateY(48px) rotate(1.2deg)",
  left: "translateX(-40px)",
  right: "translateX(56px) rotate(-3deg)",
  scale: "translateY(28px) scale(0.94)",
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
    // A plain CSS transition back to the element's own styles. Removing the
    // inline values can only ever land on the resting state, so nothing can
    // be left stuck part-way (or at scale 0) whatever the browser does.
    el.style.transition = `opacity 0.9s var(--ease-out-expo) ${delay}s, transform 0.9s var(--ease-out-expo) ${delay}s`;
    void el.offsetWidth;
    el.style.removeProperty("opacity");
    el.style.removeProperty("transform");
    window.setTimeout(
      () => el.style.removeProperty("transition"),
      (0.9 + delay) * 1000 + 150,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  return (
    <div ref={scope} className={cn(className)}>
      {children}
    </div>
  );
}
