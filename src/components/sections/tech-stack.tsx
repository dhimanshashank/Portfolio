"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useId, useState } from "react";
import { techFor } from "@/lib/tech";
import { cn } from "@/lib/utils";
import { TechMark } from "./tech-icon";

/**
 * <TechStack>
 *
 * The tools behind a piece of work as a row of overlapping paper chips with
 * full-colour logos. Point at one and it rises to the front, its neighbours
 * lean away to make room, and a name tag glides over from the last chip.
 * Names stay in the page for screen readers and search; `labels` also prints
 * them as a quiet line underneath.
 */
export function TechStack({
  items,
  className,
  size = 34,
  labels = false,
}: {
  items: string[];
  className?: string;
  size?: number;
  labels?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const id = useId();
  const known = items.map((name) => ({ name, tech: techFor(name) }));

  return (
    <div className={className}>
      <LayoutGroup id={id}>
        <ul className="flex flex-wrap items-center pl-[6px]" aria-label="Tools used" onPointerLeave={() => setActive(null)}>
          {known.map(({ name, tech }, i) => {
            const on = active === i;
            const shift = active === null || on ? 0 : i < active ? -5 : 5;
            return (
              <motion.li
                key={name}
                className="relative -ml-[6px]"
                style={{ zIndex: on ? 30 : known.length - i }}
                animate={{ transform: `translateX(${shift}px)` }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
              >
                <button
                  type="button"
                  aria-label={name}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive((v) => (v === i ? null : v))}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActive((v) => (v === i ? null : i));
                  }}
                  className={cn("stack-chip relative z-[1] grid place-items-center rounded-full border border-line bg-paper", on && "is-on")}
                  style={{ width: size, height: size }}
                >
                  {tech ? (
                    <TechMark tech={tech} className="h-[56%] w-[56%] text-ink-2" />
                  ) : (
                    <span className="font-mono text-[10px] text-ink-3">{name.slice(0, 2)}</span>
                  )}
                </button>
                <span className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 flex w-0 justify-center">
                  <AnimatePresence>
                    {on && (
                      <motion.span
                        layoutId="stack-tip"
                        role="tooltip"
                        className="relative whitespace-nowrap rounded-[8px] bg-ink px-2 py-1 text-[12px] font-medium text-paper shadow-[0_10px_24px_-12px_rgb(18_17_16/0.6)]"
                        initial={{ opacity: 0, y: 5, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 3, scale: 0.96, transition: { duration: 0.12 } }}
                        transition={{ type: "spring", duration: 0.32, bounce: 0.15 }}
                      >
                        {name}
                        <span className="absolute left-1/2 top-full -ml-[4px] block h-0 w-0 border-x-[4px] border-t-[4px] border-x-transparent border-t-ink" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </motion.li>
            );
          })}
        </ul>
      </LayoutGroup>
      {labels && <p className="mt-3 font-mono text-[12px] leading-relaxed text-ink-4">{items.join(" / ")}</p>}
    </div>
  );
}
