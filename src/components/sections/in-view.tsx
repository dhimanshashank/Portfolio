"use client";

import { useEffect, useRef } from "react";

/**
 * <InView> — marks its element with `data-inview` the first time any part
 * of it reaches the screen; CSS reveals `.rise` children from that.
 * Line drawings (`.draw` strokes) are animated with the Web Animations API:
 * prepared paused (hidden) on mount, played on the first hit. Without JS or
 * with reduced motion they are simply shown. One observer per wrapper.
 */
export function InView({
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  as?: "div" | "section" | "li" | "ul" | "ol" | "article" | "figure";
  className?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.setAttribute("data-inview", "");
      return;
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sel = ":is(path, circle, rect):not(.nodraw)";
    const strokes = reduce
      ? []
      : Array.from(el.matches(".draw") ? el.querySelectorAll<SVGElement>(sel) : el.querySelectorAll<SVGElement>(`.draw ${sel}`));
    const anims = strokes.map((s) => {
      const d = parseFloat(s.style.getPropertyValue("--d")) || 0;
      const a = s.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 1400,
        delay: d * 90,
        easing: "cubic-bezier(0.25, 1, 0.5, 1)",
        fill: "both",
      });
      a.pause();
      return a;
    });

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.setAttribute("data-inview", "");
          anims.forEach((a) => a.play());
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px 8% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      anims.forEach((a) => a.finish());
    };
  }, []);

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} className={className} {...rest}>
      {children}
    </Tag>
  );
}
