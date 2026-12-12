"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useId, useState } from "react";
import { techFor } from "@/lib/tech";
import { TechMark } from "./tech-icon";

type Group = { label: string; items: string[] };

/**
 * <ToolGrid>
 *
 * Each skill as a logo tile. Hovering (or focusing, or tapping on a phone)
 * fills the tile with the tool's own colour and shows its name in a tooltip
 * that glides from tile to tile instead of blinking in and out.
 */
export function ToolGrid({ groups }: { groups: Group[] }) {
  return (
    <div className="mt-8 grid gap-x-10 gap-y-9 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((g) => (
        <ToolRow key={g.label} group={g} />
      ))}
    </div>
  );
}

function ToolRow({ group }: { group: Group }) {
  const [active, setActive] = useState<number | null>(null);
  const id = useId();
  return (
    <div>
      <h3 className="text-[14px] font-medium">{group.label}</h3>
      <LayoutGroup id={id}>
        <ul className="mt-3 flex flex-wrap gap-2.5" onPointerLeave={() => setActive(null)}>
          {group.items.map((name, i) => {
            const t = techFor(name);
            const on = active === i;
            return (
              <li key={name} className="relative">
                <button
                  type="button"
                  aria-label={name}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive((v) => (v === i ? null : v))}
                  onClick={() => setActive((v) => (v === i ? null : i))}
                  className="tool-tile press grid h-12 w-12 place-items-center rounded-[14px] border border-line bg-card text-ink-2"
                  style={t ? ({ "--brand": t.hex } as React.CSSProperties) : undefined}
                >
                  {t ? (
                    <TechMark tech={t} className="h-[24px] w-[24px]" />
                  ) : (
                    <span className="font-display text-[15px]">{name.slice(0, 2)}</span>
                  )}
                </button>
                <span className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-20 flex w-0 justify-center">
                  <AnimatePresence>
                    {on && (
                      <motion.span
                        layoutId="tip"
                        role="tooltip"
                        className="relative whitespace-nowrap rounded-[9px] bg-ink px-2.5 py-1.5 text-[12.5px] font-medium text-paper shadow-[0_10px_24px_-12px_rgb(18_17_16/0.6)]"
                        initial={{ opacity: 0, y: 6, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.96, transition: { duration: 0.12 } }}
                        transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
                      >
                        {name}
                        <span className="absolute left-1/2 top-full -ml-[5px] block h-0 w-0 border-x-[5px] border-t-[5px] border-x-transparent border-t-ink" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </li>
            );
          })}
        </ul>
      </LayoutGroup>
      <p className="mt-3 text-[13px] leading-relaxed text-ink-4 md:hidden">{group.items.join(" · ")}</p>
    </div>
  );
}
