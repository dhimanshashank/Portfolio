"use client";

import { useEffect, useRef } from "react";
import { canTilt, tiltRest, tiltTo } from "@/lib/tilt";
import { cn } from "@/lib/utils";

/**
 * Tilts its child a few degrees toward the pointer and moves a soft light
 * across it. Mouse only; phones and reduced motion get the still card.
 * `max` is the full swing, so 6 turns it 3° either way. `within` names an
 * ancestor whose hover drives the tilt, for art under a card-wide link.
 */
export function TiltCard({
  children,
  className,
  max = 6,
  within,
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
  within?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const host = within ? el?.closest<HTMLElement>(within) : el;
    if (!el || !host) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (!canTilt(e.pointerType)) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => tiltTo(el, el.getBoundingClientRect(), e.clientX, e.clientY, max));
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      tiltRest(el);
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [max, within]);

  return (
    <div ref={ref} className="[perspective:1000px]">
      <div className={cn("tilt-card", className)}>
        {children}
        <span aria-hidden className="tilt-light" />
      </div>
    </div>
  );
}
