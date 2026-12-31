"use client";

import { useEffect, useRef, useState } from "react";
import { tracklaneRoadmap, versionStatus } from "@/lib/work-data";
import { cn } from "@/lib/utils";

/**
 * TrackLane's milestones as flags along a line you scroll sideways. It is an
 * ordinary scrolling row, so touch, trackpads and keys just work; a mouse can
 * drag it, and the arrows show there is more.
 */
export function RoadmapRail() {
  const railRef = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ progress: 0, start: true, end: false });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let grab: { x: number; left: number; px: number; t: number; v: number } | null = null;
    let timer = 0;

    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      setAt({ progress: max > 0 ? rail.scrollLeft / max : 1, start: rail.scrollLeft < 4, end: rail.scrollLeft > max - 4 });
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button) return;
      e.preventDefault();
      window.clearTimeout(timer);
      grab = { x: e.clientX, left: rail.scrollLeft, px: e.clientX, t: performance.now(), v: 0 };
      rail.setPointerCapture(e.pointerId);
      rail.dataset.drag = "";
      rail.dataset.cursor = "↔";
    };
    const move = (e: PointerEvent) => {
      if (!grab) return;
      const now = performance.now();
      grab.v = (0.6 * (e.clientX - grab.px)) / Math.max(1, now - grab.t) + 0.4 * grab.v;
      grab.px = e.clientX;
      grab.t = now;
      rail.scrollLeft = grab.left - (e.clientX - grab.x);
    };
    const up = () => {
      if (!grab) return;
      const w = rail.querySelector("li")?.offsetWidth ?? 300;
      const throwBy = performance.now() - grab.t < 90 ? grab.v * 260 : 0;
      grab = null;
      rail.dataset.cursor = "Drag";
      rail.scrollTo({ left: Math.round((rail.scrollLeft - throwBy) / w) * w, behavior: calm() ? "auto" : "smooth" });
      timer = window.setTimeout(() => delete rail.dataset.drag, 500);
    };

    sync();
    rail.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    rail.addEventListener("pointerdown", down);
    rail.addEventListener("pointermove", move);
    rail.addEventListener("pointerup", up);
    rail.addEventListener("pointercancel", up);
    return () => {
      window.clearTimeout(timer);
      rail.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      rail.removeEventListener("pointerdown", down);
      rail.removeEventListener("pointermove", move);
      rail.removeEventListener("pointerup", up);
      rail.removeEventListener("pointercancel", up);
    };
  }, []);

  const step = (by: 1 | -1) => {
    const rail = railRef.current;
    const w = rail?.querySelector("li")?.offsetWidth ?? 300;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail?.scrollBy({ left: by * w, behavior: calm ? "auto" : "smooth" });
  };
  const arrow =
    "press grid h-11 w-11 place-items-center rounded-full border border-line-strong text-[17px] transition-colors enabled:hover:bg-ink enabled:hover:text-paper disabled:opacity-35";

  return (
    <div className="mt-8">
      <div
        ref={railRef}
        className="rail"
        tabIndex={0}
        role="region"
        aria-label="TrackLane milestones, scrolls sideways"
        data-cursor="Drag"
        data-end={at.end || undefined}
      >
        <ol>
          {tracklaneRoadmap.map((v) => (
            <li key={v.v} data-status={v.status}>
              <svg viewBox="0 0 34 47" className="rail-flag" aria-hidden>
                <path d="M3 46V6" />
                <path d="M3 7c8-4 14 4 25 0v15c-11 4-17-4-25 0z" />
              </svg>
              <p className="mt-5 flex items-baseline gap-2 font-mono text-[13px]">
                <span className="text-ink">{v.v}</span>
                <span className={cn(v.status === "shipped" ? "text-ok" : v.status === "building" ? "text-accent" : "text-ink-4")}>
                  {versionStatus(v)}
                </span>
              </p>
              <h3 className="mt-1.5 font-display text-[21px] leading-tight tracking-[-0.015em] text-ink">{v.name}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-3">{v.teaches}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-2 flex min-h-11 items-center justify-between">
        <span aria-hidden className="block h-[3px] w-[200px] overflow-hidden rounded-full bg-line">
          <span
            className="block h-full origin-left rounded-full bg-ink"
            style={{ transform: `scaleX(${(0.17 + 0.83 * at.progress).toFixed(3)})` }}
          />
        </span>
        <span className="hidden gap-2 md:flex">
          <button type="button" className={arrow} onClick={() => step(-1)} disabled={at.start} aria-label="Earlier milestones">
            ←
          </button>
          <button type="button" className={arrow} onClick={() => step(1)} disabled={at.end} aria-label="Later milestones">
            →
          </button>
        </span>
      </div>
    </div>
  );
}
