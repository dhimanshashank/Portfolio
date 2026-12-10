"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { worldHref } from "@/lib/world";

// Lazy: three.js, the rig and the dock UI load only once the page is idle,
// so none of it is in the initial bundle (see next/dist/docs/.../lazy-loading.md).
const AvatarDock = dynamic(() => import("./avatar-dock"), { ssr: false });

type NetInfo = { saveData?: boolean; effectiveType?: string };

/**
 * <AvatarDockMount> — always mounted, near-zero weight. Decides *whether* and
 * *when* the avatar dock appears:
 *  - only if the 3D world has a URL (see src/lib/world.ts);
 *  - never on save-data / 2G connections;
 *  - after the page has loaded, the welcome curtain has played and the
 *    browser is idle — and, on a first desktop visit, after the ⌘K hint
 *    (same corner) has had its moment.
 */
export function AvatarDockMount() {
  const [href, setHref] = useState("");

  useEffect(() => {
    const url = worldHref();
    if (!url) return;
    const net = (navigator as Navigator & { connection?: NetInfo }).connection;
    if (net?.saveData || /(^|-)2g$/.test(net?.effectiveType ?? "")) return;

    let hintPending = false;
    try {
      hintPending =
        !window.matchMedia("(hover: none)").matches &&
        localStorage.getItem("term-hint-seen") !== "1";
    } catch {}
    const delay = hintPending ? 12000 : 4500;

    let idleId = 0;
    let t: ReturnType<typeof setTimeout> | null = null;
    const start = () => {
      t = setTimeout(() => {
        const go = () => setHref(url);
        if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(go, { timeout: 3000 });
        else go();
      }, delay);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      if (t) clearTimeout(t);
      if (idleId && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
    };
  }, []);

  return href ? <AvatarDock href={href} /> : null;
}
