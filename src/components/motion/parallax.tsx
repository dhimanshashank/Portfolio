"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform, useMotionTemplate } from "framer-motion";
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
  className,
}: {
  children: React.ReactNode;
  distance?: number;
  turn?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.4 });
  const y = useTransform(smooth, [0, 1], [0, -distance]);
  const r = useTransform(smooth, [0, 1], [0, turn]);
  const transform = useMotionTemplate`translate3d(0, ${y}px, 0) rotate(${r}deg)`;

  return (
    <motion.div ref={ref} className={className} style={reduce ? undefined : { transform }}>
      {children}
    </motion.div>
  );
}
