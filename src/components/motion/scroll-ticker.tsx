"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { REDUCED_MOTION, useReducedMotion } from "@/lib/use-reduced-motion";
import { techFor } from "@/lib/tech";
import { TechMark } from "@/components/sections/tech-icon";
import { cn } from "@/lib/utils";

type StackChip = {
  id: string;
  tech: string;
  label: string;
  metric: string;
  accent?: boolean;
  detail: string;
  href: string;
  cta: string;
};

const ROW_A: StackChip[] = [
  {
    id: "webrtc",
    tech: "WebRTC (Mediasoup)",
    label: "Mediasoup SFU",
    metric: "200+ live streams",
    accent: true,
    detail: "Server forwards student webcam video without decoding frames, taking capacity from 5 students to 200+ on one box.",
    href: "/work/proctoring-system",
    cta: "Proctoring case study",
  },
  {
    id: "mediapipe",
    tech: "MediaPipe",
    label: "MediaPipe",
    metric: "In-browser vision",
    detail: "Runs face, gaze, and head-pose checks inside each student's browser so detection scales linearly with every laptop.",
    href: "/work/proctoring-system",
    cta: "Proctoring case study",
  },
  {
    id: "node",
    tech: "Node.js",
    label: "Node.js",
    metric: "+35% throughput",
    detail: "Async media intake, Socket.IO gateway, BullMQ recording stitcher, and core platform APIs running daily at Masters' Union.",
    href: "/work/proctoring-system",
    cta: "Proctoring case study",
  },
  {
    id: "postgres",
    tech: "PostgreSQL",
    label: "PostgreSQL",
    metric: "−50% query latency",
    accent: true,
    detail: "Composite indexes for exam event review and keyset cursor pagination across chat history without offset scans.",
    href: "/work/messaging-system#history",
    cta: "Chat case study",
  },
  {
    id: "react",
    tech: "React",
    label: "React 19",
    metric: "200 → 1 redraws",
    detail: "Moved live suspicion scores into an external store with useSyncExternalStore, dropping alert delay from 820ms to 110ms.",
    href: "/writing#dashboard-redraw-storm",
    cta: "Read incident note",
  },
  {
    id: "aws",
    tech: "AWS (Lambda, SQS, S3, DynamoDB)",
    label: "AWS · S3 / SQS",
    metric: "30s safe segments",
    detail: "Independent 30-second S3 video segments merged via background jobs so browser crashes never lose exam recordings.",
    href: "/writing#lost-recordings",
    cta: "Read incident note",
  },
];

const ROW_B: StackChip[] = [
  {
    id: "redis",
    tech: "Redis",
    label: "Redis",
    metric: "−70% chat reply",
    accent: true,
    detail: "Sorted-set online presence (ZRANGEBYSCORE), hot conversation caches, and Socket.IO fan-out cutting DB load by ~40%.",
    href: "/work/messaging-system#presence",
    cta: "Chat case study",
  },
  {
    id: "socketio",
    tech: "Socket.IO",
    label: "Socket.IO",
    metric: "<100ms delivery",
    detail: "Unified personal rooms for unread badges and conversation rooms for live messages across DMs, groups, and announcements.",
    href: "/work/messaging-system#delivery",
    cta: "Chat case study",
  },
  {
    id: "openrouter",
    tech: "OpenRouter",
    label: "OpenRouter",
    metric: "3 AI features live",
    accent: true,
    detail: "Production gateway with model fallbacks, retries, rate limits, and token budgets for exam summaries and assistants.",
    href: "/work/ai-features",
    cta: "AI features case study",
  },
  {
    id: "clickhouse",
    tech: "ClickHouse",
    label: "ClickHouse",
    metric: "−55% analytics",
    detail: "Monthly partitioned event tables ordered by dashboard filter keys, fed asynchronously via AWS Lambda and SQS.",
    href: "/work",
    cta: "See analytics pipeline",
  },
  {
    id: "typescript",
    tech: "TypeScript",
    label: "TypeScript",
    metric: "TrackLane · live",
    detail: "TrackLane's Fastify API and React app are both TypeScript, with 766 automated tests across them. Live as an early version.",
    href: "/work/tracklane",
    cta: "TrackLane case study",
  },
  {
    id: "docker",
    tech: "Docker",
    label: "Docker",
    metric: "TrackLane's API",
    detail: "TrackLane's API runs in Docker on Render, with the web app on Vercel and the database on Neon.",
    href: "/work/tracklane",
    cta: "TrackLane case study",
  },
];

/** Alternating the two lists keeps one project's tools from bunching up. */
const TOOLS = ROW_A.flatMap((a, i) => [a, ROW_B[i]]);

const SPEED = -34; // px per second

/**
 * <ScrollTicker>
 *
 * The production stack on one moving strip, like a ruler sliding past: each
 * tool with what it did here. It follows scroll speed, stops under a mouse or
 * keyboard focus, can be dragged, swiped or paused, and rests off screen.
 * Picking a tool opens its result and the case study behind it.
 */
export function ScrollTicker({ className }: { className?: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const beltRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const paused = choice ?? reduce;
  const [selected, setSelected] = useState<StackChip | null>(null);
  const [copies, setCopies] = useState(2);
  const hold = useRef(false);
  const wake = useRef(() => {});

  useEffect(() => {
    hold.current = paused || selected !== null;
    wake.current();
  }, [paused, selected]);

  useEffect(() => {
    const section = sectionRef.current;
    const belt = beltRef.current;
    const track = trackRef.current;
    if (!section || !belt || !track) return;
    let period = 1; // the width of one full set of tools
    let x = 0, v = 0, boost = 0, lastY = window.scrollY, last = 0, frame = 0;
    let over = false, focus = false, visible = false;
    let drag: { id: number; startX: number; px: number; t: number; moved: boolean } | null = null;

    const put = () => {
      // A focused tool near the start may sit a little to the right of zero.
      if (!(focus && x > 0)) x = ((x % period) - period) % period;
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    };
    const measure = () => {
      const a = track.children[0]?.getBoundingClientRect().left ?? 0;
      const b = track.children[TOOLS.length]?.getBoundingClientRect().left ?? 1;
      period = Math.max(1, b - a);
      // Enough sets to fill any screen, and one to roll in behind them.
      setCopies(Math.ceil(window.innerWidth / period) + 1);
      track.style.setProperty("--tick", `${period / (Math.round(period / 120) * 10)}px`);
      put();
    };
    const step = (now: number) => {
      const dt = Math.min(48, now - last || 16) / 1000;
      last = now;
      if (!drag) {
        const held = over || focus || hold.current;
        boost *= Math.exp(-dt * 5);
        const want = held ? 0 : SPEED * (1 + Math.abs(boost));
        v += (want - v) * Math.min(1, dt * (Math.abs(v) > 120 ? 2.6 : 6));
        x += v * dt;
        put();
        if (held && Math.abs(v) < 0.4) {
          v = 0;
          frame = 0;
          return;
        }
      }
      frame = visible ? requestAnimationFrame(step) : 0;
    };
    const go = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    wake.current = go;

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      go();
    });
    io.observe(section);

    const onScroll = () => {
      const d = window.scrollY - lastY;
      lastY = window.scrollY;
      boost = Math.max(-1.6, Math.min(1.6, boost + d / 90));
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      over = true;
      go();
    };
    const leave = () => {
      over = false;
      go();
    };
    const down = (e: PointerEvent) => {
      if (e.button) return;
      drag = { id: e.pointerId, startX: e.clientX, px: e.clientX, t: performance.now(), moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.startX) < 6) return;
        drag.moved = true;
        belt.setPointerCapture(drag.id);
        belt.dataset.cursor = "↔";
      }
      const now = performance.now();
      const dx = e.clientX - drag.px;
      v = 0.7 * ((dx / Math.max(1, now - drag.t)) * 1000) + 0.3 * v;
      x += dx;
      drag.px = e.clientX;
      drag.t = now;
      put();
    };
    const end = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) {
        if (performance.now() - drag.t > 90 || window.matchMedia(REDUCED_MOTION).matches) v = 0;
        v = Math.max(-2200, Math.min(2200, v));
        delete belt.dataset.cursor;
        // The click that ends a drag isn't a choice.
        belt.dataset.dragged = "";
        window.setTimeout(() => delete belt.dataset.dragged, 0);
      }
      drag = null;
      go();
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      x -= e.deltaX;
      put();
    };
    const focusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (!el.matches(":focus-visible")) return;
      focus = true;
      v = 0;
      const edge = window.innerWidth * 0.1;
      const left = x + el.offsetLeft;
      if (left < edge || left + el.offsetWidth > window.innerWidth - edge) {
        x = edge - el.offsetLeft;
        put();
      }
    };
    const focusOut = () => {
      focus = false;
      go();
    };

    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    belt.addEventListener("pointerenter", enter);
    belt.addEventListener("pointerleave", leave);
    belt.addEventListener("pointerdown", down);
    belt.addEventListener("wheel", wheel, { passive: false });
    belt.addEventListener("focusin", focusIn);
    belt.addEventListener("focusout", focusOut);
    return () => {
      visible = false;
      wake.current = () => {};
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      belt.removeEventListener("pointerenter", enter);
      belt.removeEventListener("pointerleave", leave);
      belt.removeEventListener("pointerdown", down);
      belt.removeEventListener("wheel", wheel);
      belt.removeEventListener("focusin", focusIn);
      belt.removeEventListener("focusout", focusOut);
    };
  }, []);

  const pick = (chip: StackChip) => {
    if (beltRef.current?.dataset.dragged !== undefined) return;
    setSelected((cur) => (cur?.id === chip.id ? null : chip));
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Production stack and outcomes"
      className={cn("relative overflow-hidden border-y border-line/85 bg-paper-soft/55 pt-5 md:pt-6", className)}
    >
      <div className="container-site flex flex-wrap items-center gap-x-5 font-mono text-[12px] text-ink-4">
        <span className="uppercase tracking-[0.12em]">Stack in production</span>
        <span className="order-3 basis-full sm:order-none sm:ml-auto sm:basis-auto">
          <span className="[@media(hover:none)]:hidden">Pick a tool to see what it did</span>
          <span className="hidden [@media(hover:none)]:inline">Tap a tool, or swipe</span>
        </span>
        <button
          type="button"
          onClick={() => setChoice(!paused)}
          className="press ml-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-3.5 text-ink-3 transition-colors hover:border-ink hover:text-ink sm:ml-0 md:min-h-9"
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
            {paused ? (
              <path d="M3.5 2l6 4-6 4z" fill="currentColor" />
            ) : (
              <path d="M3.5 2v8M8.5 2v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            )}
          </svg>
          {paused ? "Play" : "Pause"}
        </button>
      </div>

      <div ref={beltRef} className="belt mt-2.5">
        <div ref={trackRef} className="belt-track">
          {Array.from({ length: copies }, (_, c) =>
            TOOLS.map((item) => {
              const mark = techFor(item.tech);
              return (
                <button
                  key={`${item.id}-${c}`}
                  type="button"
                  onClick={() => pick(item)}
                  data-cursor="See why"
                  aria-pressed={selected?.id === item.id}
                  // Only the first set is real; the rest are there to look at.
                  tabIndex={c ? -1 : undefined}
                  aria-hidden={c ? true : undefined}
                  className="belt-tool"
                >
                  {mark && <TechMark tech={mark} className="belt-mark h-7 w-7 text-ink-2" />}
                  <span className="block">
                    <span className="belt-name">{item.label}</span>
                    <span className={cn("mt-1 block font-mono text-[12.5px] leading-tight", item.accent ? "font-medium text-accent" : "text-ink-3")}>
                      {item.metric}
                    </span>
                  </span>
                </button>
              );
            }),
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {selected && (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, height: 0, transform: "translate3d(0, -6px, 0)" }}
            animate={{ opacity: 1, height: "auto", transform: "translate3d(0, 0, 0)" }}
            exit={{ opacity: 0, height: 0, transform: "translate3d(0, -4px, 0)" }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="container-site py-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-card px-5 py-4 shadow-[0_16px_36px_-24px_rgba(18,17,16,0.3)] sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-ink">
                    <span>{selected.label}</span>
                    <span className="rounded-full bg-paper-soft px-2.5 py-0.5 font-mono text-[12px] font-medium text-accent">
                      {selected.metric}
                    </span>
                  </p>
                  <p className="mt-1 max-w-[66ch] text-[14.5px] leading-relaxed text-ink-2">
                    {selected.detail}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={selected.href}
                    className="press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-medium text-paper transition-colors hover:bg-signal-cta"
                  >
                    {selected.cta} <span aria-hidden>→</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close detail"
                    className="press grid h-10 w-10 place-items-center rounded-full border border-line text-ink-3 transition-colors hover:border-ink hover:text-ink"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
