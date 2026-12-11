"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Phone-only scroll track under a .swipe-row: a thin bar whose thumb
 * follows the row as you swipe, plus "2 / 4". Prev/next arrows step one
 * card. Hidden from md up, where the row becomes a grid.
 */
export function SwipeHint({ target, count }: { target: string; count: number }) {
  const [i, setI] = useState(0);
  const thumb = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const row = document.getElementById(target);
    if (!row) return;
    const onScroll = () => {
      const max = row.scrollWidth - row.clientWidth;
      const p = max > 0 ? row.scrollLeft / max : 0;
      if (thumb.current) thumb.current.style.transform = `translateX(${p * (100 / (1 / count) - 100)}%)`;
      const first = row.firstElementChild as HTMLElement | null;
      if (first) setI(Math.min(count - 1, Math.max(0, Math.round(row.scrollLeft / (first.offsetWidth + 14)))));
    };
    onScroll();
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => row.removeEventListener("scroll", onScroll);
  }, [target, count]);

  const go = (n: number) => {
    const row = document.getElementById(target);
    const el = row?.children[Math.max(0, Math.min(count - 1, n))] as HTMLElement | undefined;
    if (row && el) row.scrollTo({ left: el.offsetLeft - 20, behavior: "smooth" });
  };

  return (
    <div className="mt-4 flex items-center gap-4 md:hidden">
      <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-ink/10" aria-hidden>
        <span
          ref={thumb}
          className="absolute inset-y-0 left-0 rounded-full bg-ink transition-transform duration-150 ease-out"
          style={{ width: `${100 / count}%` }}
        />
      </div>
      <span className="font-mono text-[12px] tabular-nums text-ink-4" aria-live="polite">
        {i + 1} / {count}
      </span>
      <div className="flex">
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous card" className="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 disabled:text-ink/25">
          ←
        </button>
        <button type="button" onClick={() => go(i + 1)} disabled={i === count - 1} aria-label="Next card" className="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 disabled:text-ink/25">
          →
        </button>
      </div>
    </div>
  );
}
