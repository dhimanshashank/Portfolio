"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { NAV } from "./nav-data";

type Edges = { l: number; r: number; dir: "left" | "right" | "none"; show: boolean };

/**
 * <LiquidNav>
 *
 * The laptop nav. One glass pill sits behind the current page and slides
 * to whichever link you point at. Its edges move at different speeds: the
 * edge in the direction of travel leads, the far edge catches up, so the
 * pill stretches between links like a drop of liquid and settles with a
 * slight overshoot. When the pointer leaves, it flows back to the current
 * page. Keyboard focus moves it too.
 */
export function LiquidNav({ pathname }: { pathname: string }) {
  const navRef = useRef<HTMLElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [edges, setEdges] = useState<Edges>({ l: 0, r: 0, dir: "none", show: false });
  const [hover, setHover] = useState<number | null>(null);

  const activeIndex = NAV.findIndex((l) => pathname === l.href || pathname.startsWith(l.href + "/"));
  const target = hover ?? (activeIndex >= 0 ? activeIndex : null);

  const measure = useCallback(
    (i: number | null) => {
      const nav = navRef.current;
      const el = i === null ? null : links.current[i];
      if (!nav || !el) {
        setEdges((e) => ({ ...e, show: false }));
        return;
      }
      const n = nav.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const l = r.left - n.left;
      const right = n.right - r.right;
      setEdges((e) => ({
        l,
        r: right,
        dir: !e.show ? "none" : l > e.l ? "right" : l < e.l ? "left" : e.dir,
        show: true,
      }));
    },
    [],
  );

  useLayoutEffect(() => measure(target), [target, measure]);

  useEffect(() => {
    const onResize = () => measure(target);
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [target, measure]);

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="liquid-nav relative hidden items-center rounded-full p-1 md:flex"
      onPointerLeave={() => setHover(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(null);
      }}
    >
      <span
        aria-hidden
        className="liquid-pill"
        data-dir={edges.dir}
        data-show={edges.show || undefined}
        style={{ left: edges.l, right: edges.r }}
      />
      {NAV.map((l, i) => (
        <Link
          key={l.href}
          ref={(el) => {
            links.current[i] = el;
          }}
          href={l.href}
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
