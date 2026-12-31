"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { SPRING_FOLLOW } from "@/lib/motion";

/**
 * Pulls its child toward the cursor while hovered and springs back on leave,
 * carrying velocity so a fast exit overshoots a touch. Mouse only.
 */
export function Magnetic({
  children,
  strength = 0.3,
  className,
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, SPRING_FOLLOW);
  const y = useSpring(my, SPRING_FOLLOW);
  const transform = useMotionTemplate`translate3d(${x}px, ${y}px, 0)`;

  return (
    <motion.span
      className={className ?? "inline-flex"}
      style={{ transform }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - (r.left + r.width / 2)) * strength);
        my.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}
