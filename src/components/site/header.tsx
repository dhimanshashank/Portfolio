"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { person } from "@/lib/person";
import { WORLD_LINK } from "@/lib/world";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { RollText, SwapArrow } from "@/components/motion/roll-text";
import { NAV, CubeIcon } from "./nav-data";
import { LiquidNav } from "./liquid-nav";

/**
 * <SiteHeader>
 *
 * Sticky glass bar. Laptop: name, four links (liquid pill), 3D, ⌘K, Resume.
 * Phone: name, Resume, and a menu button that opens a full-screen sheet.
 * It turns to frosted glass once the page scrolls, tucks away while you
 * scroll down to read, and comes back the moment you scroll up.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const { scrollY } = useScroll();

  // Close the phone menu whenever the route changes.
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
    setHidden(false);
  }

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 8);
    if (Math.abs(y - prev) < 6) return;
    setHidden(y > prev && y > 220);
  });

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const tucked = hidden && !open;

  return (
    <>
      <motion.header
        initial={false}
        animate={{ transform: tucked ? "translateY(-110%)" : "translateY(0%)" }}
        transition={{ duration: tucked ? 0.35 : 0.45, ease: EASE_OUT }}
        onFocusCapture={() => setHidden(false)}
        className={cn("glass-bar sticky top-0 z-50", (scrolled || open) && "is-glass")}
      >
        <div className="container-site flex h-[var(--nav-h)] items-center justify-between gap-4">
          <Link href="/" className="group flex items-baseline gap-2.5" aria-label={`${person.name}, home`}>
            <span className="whitespace-nowrap font-display text-[18px] md:text-[20px]">Shashank Dhiman</span>
            <span className="hidden text-[13px] text-ink-3 lg:inline">Backend &amp; AI</span>
          </Link>

          <LiquidNav pathname={pathname} />

          <div className="flex items-center gap-2">
            <a
              href={WORLD_LINK}
              className="roll-host press relative hidden h-9 items-center gap-1.5 rounded-full border border-line-strong bg-card/40 px-3 text-[14px] text-ink-2 transition-colors hover:border-ink hover:text-ink md:inline-flex"
            >
              <CubeIcon className="cube-spin h-4 w-4" />
              <RollText text="3D version" />
              <span className="hover-note" aria-hidden>
                Walk around a small 3D town of my work. Best on a laptop.
              </span>
            </a>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("open-terminal"))}
              className="press hidden h-9 items-center rounded-full border border-line-strong px-2.5 font-mono text-[12px] text-ink-3 transition-colors hover:border-ink hover:text-ink lg:inline-flex"
              aria-label="Open command menu"
              title="Command menu (Ctrl or ⌘ + K)"
            >
              ⌘K
            </button>
            <a
              href={person.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="roll-host fill-rise press inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-medium text-paper"
            >
              <RollText text="Resume" /> <SwapArrow />
            </a>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full md:hidden"
              aria-expanded={open}
              aria-controls="phone-menu"
              aria-label={open ? "Close menu" : "Open menu"}
            >
              <span className="relative block h-3 w-5" aria-hidden>
                <span
                  className={cn(
                    "absolute left-0 top-0 h-[1.5px] w-5 bg-ink transition-transform duration-300",
                    open && "translate-y-[5.25px] rotate-45",
                  )}
                />
                <span
                  className={cn(
                    "absolute bottom-0 left-0 h-[1.5px] w-5 bg-ink transition-transform duration-300",
                    open && "-translate-y-[5.25px] -rotate-45",
                  )}
                />
              </span>
            </button>
          </div>
        </div>
        {/^\/work\/.+/.test(pathname) && <span aria-hidden className="scroll-progress" />}
      </motion.header>

      {/* Phone menu: a sheet that wipes down from the bar, links rising in. */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="phone-menu"
            key="menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
            className="glass-sheet fixed inset-x-0 bottom-0 top-[var(--nav-h)] z-40 overflow-y-auto md:hidden"
          >
            <nav aria-label="Main" className="container-site flex flex-col pt-4">
              {[{ href: "/", label: "Home" }, ...NAV].map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={{ opacity: 0, transform: "translateY(28px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.08 + i * 0.05 }}
                >
                  <Link
                    href={l.href}
                    aria-current={(l.href === "/" ? pathname === "/" : isActive(l.href)) ? "page" : undefined}
                    className={cn(
                      "flex min-h-14 items-center justify-between border-b border-hairline font-display text-[30px] tracking-[-0.02em] active:text-accent",
                      (l.href === "/" ? pathname === "/" : isActive(l.href)) && "text-accent",
                    )}
                  >
                    {l.label}
                    <span aria-hidden className="text-[18px] text-ink-4">→</span>
                  </Link>
                </motion.div>
              ))}
            </nav>
            <motion.div
              className="container-site mt-8 grid gap-3 pb-10"
              initial={{ opacity: 0, transform: "translateY(20px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.35 }}
            >
              <a
                href={WORLD_LINK}
                className="press flex items-center justify-between rounded-2xl border border-line-strong bg-card/70 px-5 py-4"
              >
                <span>
                  <span className="block font-medium">Walk the 3D version</span>
                  <span className="block text-[14px] text-ink-3">A small town of my work. Works best on Wi-Fi.</span>
                </span>
                <CubeIcon className="h-6 w-6" />
              </a>
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-[15px] text-ink-3">
                <a href={`mailto:${person.email}`} className="py-2">{person.email}</a>
                <a href={person.linkedin.url} target="_blank" rel="noopener noreferrer" className="py-2">LinkedIn ↗</a>
                <a href={person.github.url} target="_blank" rel="noopener noreferrer" className="py-2">GitHub ↗</a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
