"use client";

import { motion, useScroll, useSpring, useTransform, useMotionTemplate } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useRef } from "react";

/**
 * <Parallax>
 *
 * Moves its child at a different speed from the page as it scrolls past,
 * with a slight turn. Used on the hero portrait. Off for reduced motion.
 */
export function Parallax({
  children,
  distance = 90,
  turn = 2.5,
  through = false,
  className,
}: {
  children: React.ReactNode;
  distance?: number;
  turn?: number;
  /** For things mid-page: drift across the whole time it is on screen, centred on the middle. */
  through?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: through ? ["start end", "end start"] : ["start start", "end start"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.42 });
  const y = useTransform(smooth, [0, 1], through ? [distance / 2, -distance / 2] : [0, -distance]);
  const r = useTransform(smooth, [0, 1], through ? [-turn / 2, turn / 2] : [0, turn]);
  const transform = useMotionTemplate`translate3d(0, ${y}px, 0) rotate(${r}deg)`;

  return (
    <motion.div ref={ref} className={className} style={{ transform: reduce ? "none" : transform }}>
      {children}
    </motion.div>
  );
}
