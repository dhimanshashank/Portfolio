"use client";

import { useEffect, useRef, useState } from "react";
import { LiquidPill } from "@/components/motion/liquid-pill";
import { REDUCED_MOTION } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Each card rests a moment in front before the next one slides in. */
const REST = 0.1;
function ease(p: number, steps: number) {
  const at = clamp(p) * steps;
  const i = Math.min(steps - 1, Math.floor(at));
  const t = clamp((at - i - REST) / (1 - 2 * REST));
  return (i + t * t * (3 - 2 * t)) / steps;
}
/** The page position that shows the row at `x`: ease() backwards. */
function unease(x: number, steps: number) {
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 22; k++) {
    const mid = (lo + hi) / 2;
    if (ease(mid, steps) < x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Phones only: names every card in a .swipe-row, and moves the row.
 *
 * Inside a pinned .work-stage the page's own scroll slides the cards, so a
 * sideways swipe or a tap on a name scrolls the page to match. Where the
 * stage isn't pinned, the row is ordinary sideways scrolling.
 */
export function SwipeTabs({ target, labels }: { target: string; labels: string[] }) {
  const [at, setAt] = useState(0);
  const jump = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const row = document.getElementById(target);
    const stage = row?.closest<HTMLElement>(".work-stage");
    const pin = stage?.parentElement;
    if (!row || !stage || !pin) return;
    const steps = labels.length - 1;
    const cards = Array.from(row.children) as HTMLElement[];

    // While a tap is moving the row, the pill goes straight to the chosen name.
    let lock = 0;
    const unlock = () => {
      window.clearTimeout(lock);
      lock = 0;
    };

    /** Where the pinned stretch of the page starts and how long it is. */
    const track = () => {
      const css = getComputedStyle(stage);
      if (css.position !== "sticky") return null;
      return {
        start: window.scrollY + pin.getBoundingClientRect().top - parseFloat(css.top),
        length: pin.offsetHeight - stage.offsetHeight,
      };
    };
    const reach = () => row.scrollWidth - row.clientWidth;

    let raf = 0;
    const slide = () => {
      raf = 0;
      const t = track();
      if (t) row.scrollLeft = ease((window.scrollY - t.start) / t.length, steps) * reach();
    };
    const onPage = () => {
      if (!raf) raf = requestAnimationFrame(slide);
    };

    const onRow = () => {
      if (lock) return;
      const edge = row.getBoundingClientRect().left + 20;
      const gaps = cards.map((c) => Math.abs(c.getBoundingClientRect().left - edge));
      setAt(gaps.indexOf(Math.min(...gaps)));
    };

    jump.current = (i) => {
      unlock();
      lock = window.setTimeout(unlock, 900);
      setAt(i);
      const behavior = window.matchMedia(REDUCED_MOTION).matches ? "auto" : "smooth";
      const t = track();
      if (t) window.scrollTo({ top: t.start + (i / steps) * t.length, behavior });
      else row.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior });
    };

    // Swiping the pinned row by hand: the card follows the finger, then settles.
    let drag: { x: number; left: number; from: number; time: number } | null = null;
    const down = (e: PointerEvent) => {
      unlock();
      if (e.pointerType === "mouse" || !track()) return;
      drag = { x: e.clientX, left: row.scrollLeft, from: Math.round((row.scrollLeft / reach()) * steps), time: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      const t = drag && track();
      if (!drag || !t || Math.abs(e.clientX - drag.x) < 6) return;
      const x = clamp((drag.left + drag.x - e.clientX) / reach());
      window.scrollTo({ top: t.start + unease(x, steps) * t.length, behavior: "instant" });
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      const { x, from, time } = drag;
      drag = null;
      const dx = x - e.clientX;
      if (Math.abs(dx) < 10) return;
      const flick = Math.abs(dx) / Math.max(1, e.timeStamp - time) > 0.35;
      const far = Math.abs(dx) > cards[0].offsetWidth * 0.3;
      jump.current(clamp(from + (flick || far ? Math.sign(dx) : 0), 0, steps));
    };
    const cancel = () => {
      drag = null; // the browser took the gesture: an ordinary page scroll
    };

    // Tabbing to a card that is off to the side brings it in front.
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      const i = cards.findIndex((c) => c.contains(el));
      if (i >= 0 && track() && el.matches(":focus-visible")) jump.current(i);
    };

    // The heading's true height, so it clears the screen exactly when it must.
    const head = stage.querySelector<HTMLElement>(".work-head");
    const measure = new ResizeObserver(() => {
      stage.style.setProperty("--head-real", `${head?.offsetHeight ?? 0}px`);
      onPage();
    });
    if (head) measure.observe(head);

    // Browsers hold back pictures in cards that are off to the side. Fetch them
    // once the row is a screen away, so no card slides in blank.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        row.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
        near.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(row);

    slide();
    window.addEventListener("scroll", onPage, { passive: true });
    window.addEventListener("resize", onPage);
    row.addEventListener("scroll", onRow, { passive: true });
    row.addEventListener("pointerdown", down);
    row.addEventListener("pointermove", move);
    row.addEventListener("pointerup", up);
    row.addEventListener("pointercancel", cancel);
    row.addEventListener("focusin", onFocus);
    return () => {
      unlock();
      measure.disconnect();
      near.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onPage);
      window.removeEventListener("resize", onPage);
      row.removeEventListener("scroll", onRow);
      row.removeEventListener("pointerdown", down);
      row.removeEventListener("pointermove", move);
      row.removeEventListener("pointerup", up);
      row.removeEventListener("pointercancel", cancel);
      row.removeEventListener("focusin", onFocus);
    };
  }, [target, labels.length]);

  return (
    <div role="group" aria-label="Projects" className="liquid-nav relative mt-3 flex rounded-full p-1 md:hidden">
      <LiquidPill target={at} />
      {labels.map((label, i) => (
        <button
          key={label}
          type="button"
          data-liquid
          aria-pressed={i === at}
          onClick={() => jump.current(i)}
          className={cn(
            "relative z-10 min-h-11 flex-auto rounded-full px-2 text-[14.5px] transition-colors duration-300",
            i === at ? "text-ink" : "text-ink-3",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
