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
 *  - only on laptops and desktops (wide screen, mouse);
 *  - not while someone is reading the top of a page: only once they have
 *    scrolled through more than half of it, or after 25 s on the page, so
 *    its greeting never lands on top of the hero or a diagram mid-read.
 */
export function AvatarDockMount() {
  const [href, setHref] = useState("");

  useEffect(() => {
    const url = worldHref();
    if (!url) return;
    try {
      if (sessionStorage.getItem("avatar-dock:hidden") === "1") return;
    } catch {}
    const net = (navigator as Navigator & { connection?: NetInfo }).connection;
    if (net?.saveData || /(^|-)2g$/.test(net?.effectiveType ?? "")) return;

    // Phones and tablets get the header "3D" link and an in-page invite
    // instead: the avatar would cover text and its model is 2.8 MB.
    if (!window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches) return;
    let idleId = 0;
    let done = false;
    const show = () => {
      if (done) return;
      done = true;
      window.removeEventListener("scroll", onScroll);
      const go = () => setHref(url);
      if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(go, { timeout: 3000 });
      else go();
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max > 0.55) show();
    };
    const t = setTimeout(show, 25000);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      done = true;
      window.removeEventListener("scroll", onScroll);
      clearTimeout(t);
      if (idleId && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
    };
  }, []);

  return href ? <AvatarDock href={href} /> : null;
}
