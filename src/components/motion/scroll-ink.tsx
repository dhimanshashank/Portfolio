"use client";

import {
  motion,
  useMotionTemplate,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Fragment, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * <ScrollInk>
 *
 * Spring-damped editorial scrub: each word settles smoothly from faint pencil
 * into crisp graphite ink as it moves through the reading zone, with a thin
 * left drafting ruler and a burnt-orange underline sweeping under *accent*
 * words. Snaps cleanly to full ink under prefers-reduced-motion.
 */
export function ScrollInk({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 86%", "end 48%"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 150, damping: 28, mass: 0.32 });
  const railScale = useMotionTemplate`scaleY(${smooth})`;

  const tokens = text.split(" ").map((raw) => {
    const accent = raw.startsWith("*") && raw.endsWith("*") && raw.length > 2;
    return { word: accent ? raw.slice(1, -1) : raw, accent };
  });

  return (
    <div ref={ref} className="relative pl-5 md:pl-7">
      <span
        aria-hidden
        className="absolute bottom-1 left-0 top-1.5 w-[2px] overflow-hidden rounded-full bg-line"
      >
        <motion.span
          style={{ transform: reduce ? "none" : railScale, transformOrigin: "top" }}
          className="block h-full w-full bg-signal-cta will-change-transform"
        />
      </span>
      <p className={cn("font-display leading-[1.12] tracking-[-0.028em]", className)}>
        {tokens.map((tok, i) => {
          const start = (i / tokens.length) * 0.74;
          const end = Math.min(1, start + 0.28);
          return (
            <Fragment key={i}>
              {reduce ? (
                <span className={tok.accent ? "text-accent underline decoration-signal-cta/60 decoration-2 underline-offset-[6px]" : undefined}>
                  {tok.word}
                </span>
              ) : (
                <InkWord
                  word={tok.word}
                  accent={tok.accent}
                  progress={smooth}
                  range={[start, end]}
                />
              )}
              {i < tokens.length - 1 ? " " : null}
            </Fragment>
          );
        })}
      </p>
    </div>
  );
}

function InkWord({
  word,
  accent,
  progress,
  range,
}: {
  word: string;
  accent: boolean;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  const y = useTransform(progress, range, [5, 0]);
  const underline = useTransform(progress, [range[0] + 0.04, range[1]], [0, 1]);
  const transform = useMotionTemplate`translate3d(0, ${y}px, 0)`;
  const underlineTf = useMotionTemplate`scaleX(${underline})`;

  return (
    <motion.span
      style={{ opacity, transform }}
      className={cn(
        "relative inline-block will-change-[opacity,transform]",
        accent && "text-accent",
      )}
    >
      {word}
      {accent && (
        <motion.span
          aria-hidden
          style={{ transform: underlineTf, transformOrigin: "left" }}
          className="pointer-events-none absolute -bottom-1 left-0 right-0 h-[2.5px] rounded-full bg-signal-cta/85"
        />
      )}
    </motion.span>
  );
}
