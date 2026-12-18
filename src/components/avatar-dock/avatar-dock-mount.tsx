"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { worldHref } from "@/lib/world";
import { CubeIcon } from "@/components/site/nav-data";

// Lazy: three.js, the rig and the dock UI load only once the page is idle,
// so none of it is in the initial bundle (see next/dist/docs/.../lazy-loading.md).
const AvatarDock = dynamic(() => import("./avatar-dock"), { ssr: false });

type NetInfo = { saveData?: boolean; effectiveType?: string };

const HIDDEN_KEY = "avatar-dock:hidden";
const AWAKE_KEY = "avatar-dock:awake";

/**
 * <AvatarDockMount> — always mounted, near-zero weight. Decides *whether* and
 * *when* the avatar dock appears:
 *  - only if the 3D world has a URL (see src/lib/world.ts);
 *  - never on save-data / 2G connections;
 *  - desktop / laptop viewports with a fine pointer (`any-pointer: fine` so
 *    Windows touchscreen laptops with trackpads/mice are included);
 *  - wakes quickly (8% scroll or 2.2 s, or immediately once awake in this
 *    session) so he appears across every route without blocking first paint;
 *  - if hidden via ×, leaves a tiny corner pill to bring him back anytime.
 */
export function AvatarDockMount() {
  const [href, setHref] = useState("");
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const url = worldHref();
    if (!url) return;
    const net = (navigator as Navigator & { connection?: NetInfo }).connection;
    if (net?.saveData || /(^|-)2g$/.test(net?.effectiveType ?? "")) return;

    // Phones and narrow tablets use the header "3D" link instead.
    if (!window.matchMedia("(min-width: 900px) and (any-pointer: fine)").matches) return;

    const onDismiss = () => {
      setDismissed(true);
      setHref("");
    };
    window.addEventListener("avatar-dock:dismissed", onDismiss);

    try {
      if (sessionStorage.getItem(HIDDEN_KEY) === "1") {
        const id = requestAnimationFrame(() => setDismissed(true));
        return () => {
          cancelAnimationFrame(id);
          window.removeEventListener("avatar-dock:dismissed", onDismiss);
        };
      }
    } catch {}

    let idleId = 0;
    let done = false;
    let scrollAttached = false;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0 || window.scrollY > 120 || window.scrollY / max > 0.08) show();
    };
    const show = () => {
      if (done) return;
      done = true;
      if (scrollAttached) {
        window.removeEventListener("scroll", onScroll);
        scrollAttached = false;
      }
      try {
        sessionStorage.setItem(AWAKE_KEY, "1");
      } catch {}
      const go = () => setHref(url);
      if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(go, { timeout: 1200 });
      else go();
    };

    try {
      if (sessionStorage.getItem(AWAKE_KEY) === "1") {
        const fast = setTimeout(show, 350);
        return () => {
          done = true;
          clearTimeout(fast);
          if (idleId && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
          window.removeEventListener("avatar-dock:dismissed", onDismiss);
        };
      }
    } catch {}

    const t = setTimeout(show, 2200);
    window.addEventListener("scroll", onScroll, { passive: true });
    scrollAttached = true;

    return () => {
      done = true;
      if (scrollAttached) window.removeEventListener("scroll", onScroll);
      clearTimeout(t);
      if (idleId && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
      window.removeEventListener("avatar-dock:dismissed", onDismiss);
    };
  }, []);

  const restore = () => {
    try {
      sessionStorage.removeItem(HIDDEN_KEY);
      sessionStorage.setItem(AWAKE_KEY, "1");
      const raw = localStorage.getItem("avatar-dock:v1");
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        delete parsed.dismissed;
        localStorage.setItem("avatar-dock:v1", JSON.stringify(parsed));
      }
    } catch {}
    setDismissed(false);
    const url = worldHref();
    if (url) setHref(url);
  };

  if (dismissed) {
    return (
      <button
        type="button"
        onClick={restore}
        aria-label="Show 3D avatar guide"
        className="fixed bottom-4 right-4 z-[75] hidden h-10 items-center gap-2 rounded-full border border-paper/15 bg-ink/88 px-3.5 font-mono text-[11px] tracking-[0.04em] text-paper/85 shadow-[0_12px_28px_-10px_rgba(0,0,0,0.55)] backdrop-blur-md transition-[transform,border-color,color,background-color] duration-200 hover:-translate-y-0.5 hover:border-paper/35 hover:bg-ink hover:text-paper active:scale-[0.97] lg:inline-flex"
      >
        <CubeIcon className="h-4 w-4 text-paper" />
        3D guide
      </button>
    );
  }

  return href ? <AvatarDock href={href} /> : null;
}
