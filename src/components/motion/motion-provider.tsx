"use client";

import { MotionConfig } from "framer-motion";
import { SmoothScroll } from "./smooth-scroll";

/**
 * Site-wide Motion settings. `reducedMotion="user"` drops transform motion
 * (keeping fades) for anyone who asked their device for less movement.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      <SmoothScroll />
      {children}
    </MotionConfig>
  );
}
