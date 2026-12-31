"use client";

import Link from "next/link";
import { useState } from "react";
import { LiquidPill } from "@/components/motion/liquid-pill";
import { cn } from "@/lib/utils";
import { NAV } from "./nav-data";

/**
 * <LiquidNav>
 *
 * The laptop nav. One glass pill sits behind the current page and flows to
 * whichever link you point at (see <LiquidPill>). When the pointer leaves, it
 * flows back to the current page. Keyboard focus moves it too.
 */
export function LiquidNav({ pathname }: { pathname: string }) {
  const [hover, setHover] = useState<number | null>(null);

  const activeIndex = NAV.findIndex((l) => pathname === l.href || pathname.startsWith(l.href + "/"));
  const target = hover ?? (activeIndex >= 0 ? activeIndex : null);

  return (
    <nav
      aria-label="Main"
      className="liquid-nav relative hidden items-center rounded-full p-1 md:flex"
      onPointerLeave={() => setHover(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(null);
      }}
    >
      <LiquidPill target={target} />
      {NAV.map((l, i) => (
        <Link
          key={l.href}
          href={l.href}
          data-liquid
          aria-current={i === activeIndex ? "page" : undefined}
          onPointerEnter={() => setHover(i)}
          onFocus={() => setHover(i)}
          className={cn(
            "relative z-10 rounded-full px-4 py-2 text-[15px] transition-colors duration-300",
            i === target ? "text-ink" : "text-ink-3 hover:text-ink",
          )}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
