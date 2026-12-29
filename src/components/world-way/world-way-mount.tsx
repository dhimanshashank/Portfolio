"use client";

import { useEffect } from "react";
import { WORLD_LINK } from "@/lib/world";

type NetInfo = { saveData?: boolean; effectiveType?: string };

/** The links this takes over: plain <a href={WORLD_LINK}>, wherever they are. */
const worldLink = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLAnchorElement>(`a[href="${WORLD_LINK}"]`) : null);

/** The world only talks to a site it knows (PARENT in public/world/index.html), and only from the same origin. */
const canEmbed = () => WORLD_LINK.startsWith("/") && /(^|\.)shashankdhiman\.in$|^localhost$|^127\.0\.0\.1$/.test(window.location.hostname);

/**
 * <WorldWayMount> — makes every link to the 3D version open through the
 * pencil drawing (see world-way.ts). The links stay real links: a new tab,
 * no JavaScript, or data saving all go straight to the world page. Weighs
 * next to nothing; the drawing itself loads when someone reaches for a link.
 */
export function WorldWayMount() {
  useEffect(() => {
    const net = (navigator as Navigator & { connection?: NetInfo }).connection;
    if (!canEmbed() || net?.saveData) return;

    // a few KB, once the page has settled, so a tap answers at once (a finger gives no warning the way a mouse does)
    const idle = setTimeout(() => import("./world-way").catch(() => {}), 2500);
    const reach = (e: Event) => {
      if (worldLink(e.target)) import("./world-way").then((m) => m.warmUp(), () => {});
    };
    const click = (e: MouseEvent) => {
      const a = worldLink(e.target);
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      import("./world-way").then(
        (m) => m.enterWorld(a, e.clientX, e.clientY),
        () => window.location.assign(a.href)
      );
    };
    const reaches = ["pointerover", "focusin", "touchstart"] as const;
    reaches.forEach((k) => document.addEventListener(k, reach, { passive: true }));
    document.addEventListener("click", click);
    return () => {
      clearTimeout(idle);
      reaches.forEach((k) => document.removeEventListener(k, reach));
      document.removeEventListener("click", click);
    };
  }, []);

  return null;
}
