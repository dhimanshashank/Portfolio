"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useLayoutEffect, useRef, useState } from "react";
import { career, type CareerStop } from "@/lib/experience-data";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { assetUrl } from "@/lib/assets";

/** Pencil-sketch logo for each place (see public/brands/sm). */
function logoFor(c: CareerStop): string | null {
  if (c.org.startsWith("Guru Nanak")) return assetUrl("/brands/sm/gne.webp");
  if (c.org.startsWith("Qspider")) return assetUrl("/brands/sm/qspider.webp");
  if (c.org.startsWith("Masters' Union") && c.kind !== "award") return assetUrl("/brands/sm/masters-union.webp");
  return null;
}

const NODE = 46; // node circle size in px; the rail runs through its centre

/**
 * <CareerLine>
 *
 * Career as a line a pencil draws while you scroll. Each stop has a sketched
 * icon (cap, laptop, medal, arrow) that inks in, in orange, the moment the
 * line reaches it; the current role ends with a live "now" marker.
 * `compact` (homepage) shows the Masters' Union years and folds the rest.
 */
export function CareerLine({ compact = false }: { compact?: boolean }) {
  const stops = compact ? career.filter((c) => c.org.startsWith("Masters")) : career;
  const earlier = compact ? career.filter((c) => !c.org.startsWith("Masters")) : [];
  const reduce = useReducedMotion();

  const listRef = useRef<HTMLOListElement>(null);
  const [railH, setRailH] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const [reached, setReached] = useState(0);

  // A reading line 65% down the screen: the pencil sits where it crosses the
  // list, and each stop inks in as the line passes it, the last one included.
  const [olH, setOlH] = useState(1);
  const [firstY, setFirstY] = useState(0);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 65%", "end 65%"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.4 });
  const fill = useTransform(p, (v) => (reduce ? 1 : Math.min(1, Math.max(0, (v * olH - firstY) / Math.max(1, railH)))));
  const fillTf = useMotionTemplate`scaleY(${fill})`;
  const penY = useTransform(fill, (v) => v * railH);
  // The pencil lifts off once the line is drawn, and on the way in.
  const penLift = useTransform(fill, [0, 0.03, 0.96, 1], [-10, 0, 0, -14]);
  const penOpacity = useTransform(fill, [0, 0.03, 0.96, 1], [0, 1, 1, 0]);
  const penTf = useMotionTemplate`translate3d(0, ${penY}px, 0) translate3d(${penLift}px, ${penLift}px, 0)`;

  // Measure the rail and where each node sits on it (0–1).
  useLayoutEffect(() => {
    const ol = listRef.current;
    if (!ol) return;
    const measure = () => {
      const items = [...ol.querySelectorAll<HTMLElement>("[data-node]")];
      if (!items.length) return;
      const box = ol.getBoundingClientRect();
      const ys = items.map((el) => el.getBoundingClientRect().top - box.top);
      setOlH(box.height);
      setFirstY(ys[0] + NODE / 2);
      const h = Math.max(1, ys[ys.length - 1] - ys[0]);
      setRailH(h);
      setMarks(ys.map((y) => (y - ys[0]) / h));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ol);
    return () => ro.disconnect();
  }, []);

  useMotionValueEvent(fill, "change", (v) => {
    const n = marks.filter((m) => v >= m - 0.015).length;
    if (n !== reached) setReached(n);
  });

  const shown = reduce ? stops.length : reached;

  return (
    <div>
      <ol ref={listRef} className="career-track relative" style={{ ["--node" as string]: `${NODE}px` }}>
        {/* Rail: a faint dashed guide, and the orange line the pencil draws over it. */}
        <span aria-hidden className="career-guide absolute" style={{ left: NODE / 2 - 1, top: NODE / 2, height: railH }} />
        <motion.span
          aria-hidden
          className="absolute w-[2px] origin-top rounded-full bg-signal-cta"
          style={{ left: NODE / 2 - 1, top: NODE / 2, height: railH, transform: fillTf }}
        />
        {!reduce && railH > 0 && (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute z-[2]"
            style={{ left: NODE / 2, top: NODE / 2, transform: penTf, opacity: penOpacity }}
          >
            <PencilDown />
          </motion.span>
        )}

        {stops.map((c, n) => {
          const on = n < shown;
          const now = c === career[career.length - 1];
          return (
            <li
              key={c.date + c.title}
              className={cn(
                "relative grid grid-cols-[var(--node)_1fr] gap-x-4 md:gap-x-6",
                n < stops.length - 1 && (compact ? "pb-6 md:pb-8" : "pb-8 md:pb-10"),
              )}
            >
              <span
                data-node
                aria-hidden
                className={cn("career-node relative z-[1] grid place-items-center rounded-full border bg-paper", on && "is-on")}
                style={{ width: NODE, height: NODE }}
              >
                {logoFor(c) ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 14 KB sketch logo
                  <img src={logoFor(c)!} alt="" width={34} height={34} draggable={false} className="career-logo h-[34px] w-[34px] select-none object-contain" />
                ) : (
                  <AwardMedal />
                )}
                {c.kind === "promotion" && (
                  <span className="career-badge absolute -right-1 -top-1 grid h-[18px] w-[18px] place-items-center rounded-full bg-signal-cta text-paper">
                    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5"><path d="M6 10V2.5M2.8 5.5 6 2.3l3.2 3.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                )}
                {now && on && <span className="career-now absolute inset-[-5px] rounded-full" />}
              </span>

              <motion.div
                initial={false}
                animate={{ opacity: on ? 1 : 0.4, transform: on ? "translateX(0px)" : "translateX(10px)" }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
                className="min-w-0 pt-[3px]"
              >
                <p className="flex items-center gap-2 font-mono text-[12.5px] text-ink-4">
                  {c.date}
                  {now && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-signal-cta/10 px-2 py-[1px] text-[12px] text-accent">
                      <span className="career-now-dot h-1.5 w-1.5 rounded-full bg-signal-cta" />
                      now
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[17px] font-medium leading-snug">
                  {c.title}
                  {c.kind === "promotion" && (
                    <span className="ml-2 rounded-full border border-signal-cta/40 px-2 py-[2px] align-middle font-mono text-[12px] text-accent">
                      promoted
                    </span>
                  )}
                </p>
                <p className="text-[14px] text-ink-3">{c.org}</p>
                <p className={cn("mt-1 max-w-[56ch] text-[15px] leading-relaxed text-ink-2", compact && "hidden md:block")}>
                  {c.line}
                </p>
              </motion.div>
            </li>
          );
        })}
      </ol>
      {earlier.length > 0 && (
        <p className="mt-6 border-t border-line pt-4 text-[14px] leading-relaxed text-ink-3">
          <span className="text-ink-2">Before that:</span>{" "}
          {earlier.map((c) => `${c.title} (${c.org.split(",")[0]}, ${c.date})`).join(" · ")}
        </p>
      )}
    </div>
  );
}

/**
 * The same pencil as the pointer (same drawing, same files), held at a
 * writing angle with its tip on the line.
 */
function PencilDown() {
  return (
    <span className="career-pen block">
      {/* eslint-disable-next-line @next/next/no-img-element -- 32px cursor art, already sized */}
      <img
        src="/cursor/pen-timeline.png"
        alt=""
        width={40}
        height={40}
        draggable={false}
        className="absolute left-[-3.75px] top-[-3.75px] h-10 w-10 max-w-none select-none"
      />
    </span>
  );
}

/**
 * The award stop: a rosette medal on two ribbon tails. Before it is reached
 * it is a faint pencil outline; when the line reaches it the ribbons drop,
 * the medal swings in, fills orange, and three small sparkles flash once.
 */
const ROSETTE =
  "M20 6.8Q22.71 5.11 24.43 7.81Q27.61 7.46 27.97 10.64Q30.99 11.71 29.94 14.73Q32.2 17 29.94 19.27Q30.99 22.29 27.97 23.36Q27.61 26.54 24.43 26.19Q22.71 28.89 20 27.2Q17.29 28.89 15.57 26.19Q12.39 26.54 12.03 23.36Q9.01 22.29 10.06 19.27Q7.8 17 10.06 14.73Q9.01 11.71 12.03 10.64Q12.39 7.46 15.57 7.81Q17.29 5.11 20 6.8Z";
const STAR = "M20 12.6L21.09 15.5L24.18 15.64L21.76 17.57L22.59 20.56L20 18.85L17.41 20.56L18.24 17.57L15.82 15.64L18.91 15.5Z";
const SPARK = "M0 -3.2C.3 -.9 .9 -.3 3.2 0C.9 .3 .3 .9 0 3.2C-.3 .9 -.9 .3 -3.2 0C-.9 -.3 -.3 -.9 0 -3.2Z";

function AwardMedal() {
  return (
    <svg viewBox="0 0 40 40" className="award-medal h-[34px] w-[34px] overflow-visible">
      <g className="award-ribbons">
        <path d="M14.6 24.5 11.4 35.4l3.3-1.6 2.3 2.8 3-10.4" />
        <path d="M25.4 24.5l3.2 10.9-3.3-1.6-2.3 2.8-3-10.4" />
      </g>
      <g className="award-face">
        <path className="award-rosette" d={ROSETTE} />
        <circle className="award-disc" cx="20" cy="17" r="6.6" />
        <path className="award-star" d={STAR} />
      </g>
      <g className="award-sparks">
        <g transform="translate(5.5 9) scale(.9)"><path d={SPARK} /></g>
        <g transform="translate(35 7.5) scale(1.1)"><path d={SPARK} /></g>
        <g transform="translate(36 24) scale(.7)"><path d={SPARK} /></g>
      </g>
    </svg>
  );
}
