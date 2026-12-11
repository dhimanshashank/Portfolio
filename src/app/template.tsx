"use client";

import { motion } from "framer-motion";
import { useEffect } from "react";
import { EASE_OUT } from "@/lib/motion";

// The first page a visitor lands on renders as is (no hidden content in the
// server HTML). Every page after that slides up into place.
const session = { navigated: false };

export default function Template({ children }: { children: React.ReactNode }) {
  const first = !session.navigated;
  useEffect(() => {
    session.navigated = true;
  }, []);

  return (
    <motion.div
      initial={first ? false : { opacity: 0, transform: "translateY(22px)" }}
      animate={{
        opacity: 1,
        transform: "translateY(0px)",
        // Leave no transform behind: it would trap fixed and sticky children.
        transitionEnd: { transform: "none" },
      }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}
