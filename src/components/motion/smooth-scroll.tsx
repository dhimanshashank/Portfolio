"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

/**
 * <SmoothScroll>
 *
 * Site-wide smooth wheel inertia via Lenis on fine-pointer desktop/laptop
 * viewports. Automatically pauses when modals, lightboxes, or the 3D world
 * lock page scroll, and stays completely off under prefers-reduced-motion.
 */
export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(any-pointer: fine)").matches) return;

    const lenis = new Lenis({
      lerp: 0.11,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      autoRaf: false,
      anchors: { offset: -88 },
    });
    lenisRef.current = lenis;

    let raf = 0;
    const tick = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const syncLock = () => {
      const html = document.documentElement;
      const locked =
        html.classList.contains("world-open") ||
        html.classList.contains("world-trip") ||
        document.body.style.overflow === "hidden" ||
        html.style.overflow === "hidden";
      if (locked) lenis.stop();
      else lenis.start();
    };

    const onTop = () => lenis.scrollTo(0, { duration: 1.05 });
    window.addEventListener("lenis:top", onTop);

    const mo = new MutationObserver(syncLock);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    mo.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    syncLock();

    return () => {
      window.removeEventListener("lenis:top", onTop);
      cancelAnimationFrame(raf);
      mo.disconnect();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Reset residual inertia cleanly on route changes (preserving hash targets).
  useEffect(() => {
    if (!window.location.hash) {
      lenisRef.current?.scrollTo(0, { immediate: true });
    }
  }, [pathname]);

  return null;
}
