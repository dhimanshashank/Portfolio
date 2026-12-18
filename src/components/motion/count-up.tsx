"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { EASE_OUT } from "@/lib/motion";

const NUM = /^([^\d]*?)(\d+(?:\.\d+)?)(.*)$/;

/**
 * <CountUp value="200+">
 *
 * Counts the number in a value string up from zero the first time it scrolls
 * into view, keeping any prefix and suffix ("≈ ₹", "+", "%", " mo").
 * The server HTML holds the final value; with scripting on, CSS keeps it
 * hidden until this takes over so there's no flash of the end number.
 */
export function CountUp({ value, duration = 1.15 }: { value: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const reduce = useReducedMotion();
  const m = value.match(NUM);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!m || reduce) {
      el.dataset.ready = "";
      return;
    }
    const r = el.getBoundingClientRect();
    const visibleNow = r.top < window.innerHeight && r.bottom > 0;
    if (!inView && !visibleNow) return;

    const [, pre, num, post] = m;
    const target = parseFloat(num);
    const decimals = num.includes(".") ? num.split(".")[1].length : 0;
    el.textContent = `${pre}${(0).toFixed(decimals)}${post}`;
    el.dataset.ready = "";
    const controls = animate(0, target, {
      duration,
      ease: EASE_OUT,
      onUpdate: (v) => {
        el.textContent = `${pre}${v.toFixed(decimals)}${post}`;
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, value]);

  return (
    <span ref={ref} className="count-up">
      {value}
    </span>
  );
}
