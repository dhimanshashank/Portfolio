"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

const MOUSE = "(hover: hover) and (pointer: fine)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(MOUSE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * <CursorHalo>
 *
 * The pointer itself is a pencil (a plain CSS cursor, so it never lags). Over
 * anything with data-cursor="…" a small tag sits beside the pencil and says
 * what a click will do. The words are read live, so "Copy" becomes "Copied"
 * in place. The tag keeps clear of the pencil's body and flips near the edges
 * of the screen; on [data-circle] (proof numbers) it sits above the circle.
 * Mouse only. Writes straight to the DOM, no re-renders.
 */
export function CursorHalo() {
  const on = useSyncExternalStore(subscribe, () => window.matchMedia(MOUSE).matches, () => false);
  const tagRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tag = tagRef.current;
    const text = tag?.firstElementChild as HTMLElement | null;
    if (!on || !tag || !text) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let mx = 0, my = 0, tx = 0, ty = 0;
    let hit: Element | null = null;
    let seen = false;
    let frame = 0;
    let width = 0;
    let timer = 0;

    const tick = () => {
      const host = seen && hit?.isConnected ? hit.closest<HTMLElement>("[data-cursor]") : null;
      const label = host && !hit?.closest("input, textarea, select, [contenteditable='true']") ? host.dataset.cursor : "";
      if (label && text.textContent !== label) {
        text.textContent = label;
        width = text.offsetWidth;
      }
      const ring = host?.matches("[data-circle]") ? host.getBoundingClientRect() : null;
      const gx = ring ? ring.right - 14 : mx;
      const gy = ring ? ring.top - 6 : my;
      const k = still.matches ? 1 : 0.34;
      tx += (gx - tx) * k;
      ty += (gy - ty) * k;
      tag.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      tag.toggleAttribute("data-on", !!label);
      tag.toggleAttribute("data-dark", !!hit?.closest(".bg-ink, [data-cursor-theme='dark']"));
      tag.toggleAttribute("data-left", gx + 34 + width > window.innerWidth);
      tag.toggleAttribute("data-below", gy < 56);
      frame = label || Math.abs(gx - tx) + Math.abs(gy - ty) > 0.2 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const look = () => {
      if (!seen) return;
      hit = document.elementFromPoint(mx, my);
      wake();
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX;
      my = e.clientY;
      if (!seen) {
        tx = mx;
        ty = my;
        seen = true;
      }
      hit = e.target as Element;
      wake();
    };
    const leave = () => {
      seen = false;
      wake();
    };
    const down = () => tag.setAttribute("data-down", "");
    const up = () => {
      tag.removeAttribute("data-down");
      // A click can put something else under a still mouse (a picture opening).
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const before = hit?.closest("[data-cursor]");
        if (seen && document.elementFromPoint(mx, my)?.closest("[data-cursor]") !== before) hit = null;
        wake();
        timer = window.setTimeout(look, 600);
      }, 40);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", look, { passive: true, capture: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("blur", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", look, { capture: true });
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("blur", leave);
    };
  }, [on]);

  if (!on) return null;
  return (
    <div ref={tagRef} aria-hidden className="cursor-tag">
      <span />
    </div>
  );
}
