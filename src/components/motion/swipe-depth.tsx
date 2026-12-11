"use client";

import { useEffect } from "react";

/**
 * <SwipeDepth target="work-row">
 *
 * Phones only: as the card row is swiped, cards away from the centre shrink
 * and dim a little, so the one in focus stands forward. Reads the row's
 * scroll on each frame; transform and opacity only.
 */
export function SwipeDepth({ target }: { target: string }) {
  useEffect(() => {
    const row = document.getElementById(target);
    if (!row) return;
    const mq = window.matchMedia("(max-width: 767px) and (prefers-reduced-motion: no-preference)");
    // Move the card itself, not its wrapper (wrappers may carry their own motion).
    const items = Array.from(row.children) as HTMLElement[];
    const cards = items.map((w) => (w.firstElementChild as HTMLElement | null) ?? w);
    let raf = 0;

    const update = () => {
      raf = 0;
      if (!mq.matches) {
        for (const c of cards) {
          c.style.transform = "";
          c.style.opacity = "";
        }
        return;
      }
      const rr = row.getBoundingClientRect();
      const anchor = rr.left + 20; // cards snap to the row's left padding
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const r = items[i].getBoundingClientRect();
        const d = Math.min(1, Math.abs(r.left - anchor) / r.width);
        c.style.transform = `scale(${(1 - d * 0.06).toFixed(4)})`;
        c.style.opacity = (1 - d * 0.3).toFixed(3);
        c.style.transformOrigin = r.left > anchor ? "left center" : "right center";
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    row.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    mq.addEventListener("change", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      row.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      mq.removeEventListener("change", onScroll);
    };
  }, [target]);

  return null;
}
