import { useSyncExternalStore } from "react";

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const subscribe = (cb: () => void) => {
  const m = window.matchMedia(REDUCED_MOTION);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * Whether the visitor asked for less motion. Use this one, not framer-motion's:
 * that reads the setting during hydration, so the first client render can
 * differ from the server's HTML and React throws the page away and rebuilds
 * it. This gives `onServer` until the page has hydrated, then the real value.
 * An effect that runs only once should ask matchMedia itself.
 */
export function useReducedMotion(onServer = false) {
  return useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED_MOTION).matches, () => onServer);
}
