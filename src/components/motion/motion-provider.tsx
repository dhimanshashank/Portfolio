"use client";

import { MotionConfig } from "framer-motion";

/**
 * Site-wide Motion settings. `reducedMotion="user"` drops transform motion
 * (keeping fades) for anyone who asked their device for less movement.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
