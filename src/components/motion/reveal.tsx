"use client";

import { useInView } from "framer-motion";
import { useLayoutEffect, useRef } from "react";
import { REDUCED_MOTION } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

type From = "up" | "left" | "right" | "scale";
const HIDDEN: Record<From, string> = {
  up: "translate3d(0, 16px, 0)",
  left: "translate3d(-20px, 0, 0)",
  right: "translate3d(24px, 0, 0) rotate(-1.2deg)",
  scale: "translate3d(0, 14px, 0) scale(0.98)",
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
  const inView = useInView(scope, { once: true, margin: "0px 0px 60px 0px" });

  useLayoutEffect(() => {
    const el = scope.current;
    if (!el || window.matchMedia(REDUCED_MOTION).matches) return;
    if (laptopOnly && window.matchMedia("(max-width: 767px)").matches) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top < window.innerHeight * 0.98) return; // already visible or passed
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
    const d = Math.min(delay, 0.08);
    el.style.transition = `opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1) ${d}s, transform 0.48s cubic-bezier(0.22, 1, 0.36, 1) ${d}s`;
    void el.offsetWidth;
    el.style.removeProperty("opacity");
    el.style.removeProperty("transform");
    window.setTimeout(
      () => el.style.removeProperty("transition"),
      (0.48 + d) * 1000 + 120,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  return (
    <div ref={scope} className={cn(className)}>
      {children}
    </div>
  );
}
