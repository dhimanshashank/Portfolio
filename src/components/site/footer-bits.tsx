"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/** Shashank's local time, ticking each minute. Rendered after mount only. */
export function LocalTime() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
    const tick = () => setNow(fmt.format(new Date()).toUpperCase());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="tabular-nums" suppressHydrationWarning>
      {now ?? "—"}
    </span>
  );
}

/** Scrolls back to the top; the arrow nudges up on hover. */
export function BackToTop({ dark = false }: { dark?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduce && window.matchMedia("(any-pointer: fine)").matches) {
          window.dispatchEvent(new Event("lenis:top"));
        } else {
          window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        }
        document.getElementById("content")?.focus({ preventScroll: true });
      }}
      className={
        dark
          ? "to-top press group inline-flex min-h-9 items-center gap-2 rounded-full border border-paper/15 bg-paper/[0.05] px-3.5 text-[13px] text-paper/80 transition-colors hover:border-paper/40 hover:bg-paper/10 hover:text-paper"
          : "to-top press group inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-3.5 text-[14px] text-ink-2 transition-colors hover:border-ink hover:text-ink"
      }
    >
      Back to top
      <span className="relative grid h-4 w-4 place-items-center overflow-hidden" aria-hidden>
        <svg viewBox="0 0 16 16" className="to-top-arrow h-4 w-4">
          <path d="M8 13V3.5M4 7.5 8 3.5l4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
  );
}

/** Opens the hidden command terminal; shows ⌘K on Mac, Ctrl K elsewhere. Laptop only. */
export function TerminalHint({ dark = false }: { dark?: boolean }) {
  const mac = useSyncExternalStore(
    noop,
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => false,
  );
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("open-terminal"))}
      aria-label={`Open the terminal (${mac ? "Command" : "Control"} K)`}
      data-cursor="Open"
      className={
        dark
          ? "foot-term group hidden items-center gap-2 text-paper/55 transition-colors hover:text-paper md:inline-flex"
          : "foot-term group hidden items-center gap-2 text-ink-4 transition-colors hover:text-ink md:inline-flex"
      }
    >
      <span className="inline-flex gap-1" aria-hidden>
        <kbd className={dark ? "foot-kbd foot-kbd--dark" : "foot-kbd"}>{mac ? "⌘" : "Ctrl"}</kbd>
        <kbd className={dark ? "foot-kbd foot-kbd--dark" : "foot-kbd"}>K</kbd>
      </span>
      opens a terminal
    </button>
  );
}
