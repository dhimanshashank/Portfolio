"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Tilts its child a few degrees toward the pointer and moves a soft light
 * across it, like a print turned under a lamp. Mouse/pen only; phones and
 * reduced motion get the still card. Writes CSS variables, no re-renders.
 */
export function TiltCard({ children, className, max = 6 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${(0.5 - y) * max}deg`);
      el.style.setProperty("--ry", `${(x - 0.5) * max}deg`);
      el.style.setProperty("--lx", `${x * 100}%`);
      el.style.setProperty("--ly", `${y * 100}%`);
      el.dataset.tilt = "on";
    });
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    delete el.dataset.tilt;
  };

  return (
    <div className="[perspective:1000px]">
      <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className={cn("tilt-card", className)}>
        {children}
        <span aria-hidden className="tilt-light" />
      </div>
    </div>
  );
}
