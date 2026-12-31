"use client";

import { motion, useMotionTemplate, useScroll, useSpring } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/**
 * <ScrollProgress>
 *
 * Razor-thin 2px reading hairline pinned to the top viewport edge. Uses a
 * spring-damped GPU scaleX transform so long case studies and /writing give
 * quiet spatial feedback while scrolling.
 */
export function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });
  const transform = useMotionTemplate`scaleX(${smooth})`;

  if (reduce) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] bg-transparent [.world-open_&]:hidden"
    >
      <motion.div
        style={{ transform, transformOrigin: "left" }}
        className="h-full w-full bg-signal-cta/90 will-change-transform"
      />
    </div>
  );
}
