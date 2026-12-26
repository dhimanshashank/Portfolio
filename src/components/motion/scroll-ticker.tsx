"use client";

import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { useRef, useState } from "react";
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

function wrapPct(v: number) {
  const mod = ((v % 50) + 50) % 50;
  return mod - 50;
}

function LogoTrack({
  items,
  baseSpeed,
  pausedRef,
  selectedId,
  onSelect,
}: {
  items: StackChip[];
  baseSpeed: number;
  pausedRef: React.RefObject<boolean>;
  selectedId: string | null;
  onSelect: (chip: StackChip) => void;
}) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(-25);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 42, stiffness: 300, mass: 0.45 });
  const velocityFactor = useTransform(smoothVelocity, [-2400, 0, 2400], [-3.8, 0, 3.8], { clamp: true });
  const dirRef = useRef(baseSpeed >= 0 ? 1 : -1);
  const speedScale = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const dt = Math.min(delta, 40) / 1000;
    // Smoothly decelerate to 0 on hover/selection instead of a hard snap
    const targetScale = pausedRef.current ? 0 : 1;
    speedScale.current += (targetScale - speedScale.current) * Math.min(1, dt * 8);
    if (speedScale.current < 0.005) return;

    const vf = velocityFactor.get();
    if (vf > 0.08) dirRef.current = baseSpeed >= 0 ? 1 : -1;
    else if (vf < -0.08) dirRef.current = baseSpeed >= 0 ? -1 : 1;

    const baseMove = dirRef.current * Math.abs(baseSpeed) * dt;
    const boostMove = (baseSpeed >= 0 ? 1 : -1) * vf * Math.abs(baseSpeed) * 1.45 * dt;
    baseX.set(wrapPct(baseX.get() + (baseMove + boostMove) * speedScale.current));
  });

  const transform = useMotionTemplate`translate3d(${baseX}%, 0, 0)`;

  return (
    <motion.div
      style={reduce ? undefined : { transform }}
      className="flex w-max items-center gap-3.5 py-1 will-change-transform md:gap-4"
    >
      {[...items, ...items].map((item, i) => {
        const mark = techFor(item.tech);
        const active = selectedId === item.id;
        return (
          <button
            key={`${item.id}-${i}`}
            type="button"
            onClick={() => onSelect(item)}
            aria-pressed={active}
            className={cn(
              "group/chip press relative flex shrink-0 items-center gap-3.5 rounded-2xl border px-4 py-2.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] md:px-5 md:py-3",
              active
                ? "border-signal-cta bg-card shadow-[0_14px_32px_-18px_rgba(206,74,13,0.45)] -translate-y-0.5"
                : "border-line bg-card/90 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset] hover:-translate-y-1 hover:border-ink/40 hover:bg-card hover:shadow-[0_18px_36px_-22px_rgba(18,17,16,0.35)]",
            )}
          >
            <span
              className={cn(
                "grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line/80 bg-paper-soft transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/chip:scale-105 group-hover/chip:-rotate-3 md:h-11 md:w-11",
                active && "border-signal-cta/40 bg-paper",
              )}
            >
              {mark ? (
                <TechMark tech={mark} className="h-6 w-6 text-ink-2" />
              ) : (
                <span className="font-mono text-[12px] font-medium text-ink-3">{item.label.slice(0, 2)}</span>
              )}
            </span>

            <span className="flex flex-col pr-1">
              <span className="flex items-center gap-1.5 text-[15px] font-semibold leading-tight tracking-[-0.01em] text-ink md:text-[16px]">
                {item.label}
                <span
                  aria-hidden
                  className={cn(
                    "text-[12px] text-ink-4 transition-transform duration-200 group-hover/chip:translate-x-0.5 group-hover/chip:-translate-y-0.5",
                    active ? "text-accent" : "opacity-0 group-hover/chip:opacity-100",
                  )}
                >
                  ↗
                </span>
              </span>
              <span
                className={cn(
                  "mt-0.5 font-mono text-[12px] leading-tight md:text-[12px]",
                  item.accent ? "font-medium text-accent" : "text-ink-3",
                )}
              >
                {item.metric}
              </span>
            </span>
          </button>
        );
      })}
    </motion.div>
  );
}

/**
 * <ScrollTicker>
 *
 * Interactive scroll-velocity stack showcase: full-color tech logo chips
 * paired with real production outcomes. Accelerates and reverses smoothly
 * with vertical scroll inertia, eases to a stop on hover, and opens an
 * inline proof readout + case study jump when any chip is clicked.
 */
export function ScrollTicker({ className }: { className?: string }) {
  const pausedRef = useRef(false);
  const [selected, setSelected] = useState<StackChip | null>(null);

  const handleSelect = (chip: StackChip) => {
    setSelected((cur) => {
      const next = cur?.id === chip.id ? null : chip;
      pausedRef.current = next !== null;
      return next;
    });
  };

  return (
    <section
      aria-label="Production stack and outcomes"
      onPointerEnter={() => {
        pausedRef.current = true;
      }}
      onPointerLeave={() => {
        if (!selected) pausedRef.current = false;
      }}
      className={cn(
        "relative overflow-hidden border-y border-line/85 bg-paper-soft/55 py-6 md:py-8",
        className,
      )}
    >
      <div className="container-site mb-4 flex items-center justify-between gap-4 font-mono text-[12px] uppercase tracking-[0.12em] text-ink-4">
        <span>Stack in production</span>
        <span className="hidden sm:inline">Click any tool for context</span>
      </div>

      <div className="space-y-3 [mask-image:linear-gradient(90deg,transparent,black_5%,black_95%,transparent)] md:space-y-3.5">
        <LogoTrack
          items={ROW_A}
          baseSpeed={-1.0}
          pausedRef={pausedRef}
          selectedId={selected?.id ?? null}
          onSelect={handleSelect}
        />
        <LogoTrack
          items={ROW_B}
          baseSpeed={0.85}
          pausedRef={pausedRef}
          selectedId={selected?.id ?? null}
          onSelect={handleSelect}
        />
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
            <div className="container-site pt-4">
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
                    onClick={() => {
                      setSelected(null);
                      pausedRef.current = false;
                    }}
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
