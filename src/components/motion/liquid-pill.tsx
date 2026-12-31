"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

type Edges = { l: number; r: number; dir: "left" | "right" | "none"; show: boolean };

/**
 * <LiquidPill>
 *
 * The pill behind the laptop nav and the photo viewer's switch. It sits
 * behind the `target`-th sibling marked data-liquid and slides when that
 * changes. Its edges move at different speeds: the edge in the direction of
 * travel leads, the far edge catches up, so the pill stretches between items
 * like a drop of liquid and settles with a slight overshoot.
 */
export function LiquidPill({ target }: { target: number | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [edges, setEdges] = useState<Edges>({ l: 0, r: 0, dir: "none", show: false });

  const measure = useCallback(() => {
    const track = ref.current?.parentElement;
    const el = target === null ? null : track?.querySelectorAll(":scope > [data-liquid]")[target];
    if (!track || !el) {
      setEdges((e) => ({ ...e, show: false }));
      return;
    }
    const t = track.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const l = r.left - t.left;
    setEdges((e) => ({
      l,
      r: t.right - r.right,
      dir: !e.show ? "none" : l > e.l ? "right" : l < e.l ? "left" : e.dir,
      show: true,
    }));
  }, [target]);

  useLayoutEffect(() => measure(), [measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return (
    <span
      ref={ref}
      aria-hidden
      className="liquid-pill"
      data-dir={edges.dir}
      data-show={edges.show || undefined}
      style={{ left: edges.l, right: edges.r }}
    />
  );
}
