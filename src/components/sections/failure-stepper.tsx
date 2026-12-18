"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { emitAvatarReaction } from "@/lib/avatar-events";
import { ExamFlow, type ExamState } from "@/components/diagrams/exam-flow";

const STEPS: { tab: string; title: string; body: string; state: ExamState }[] = [
  {
    tab: "The plan",
    title: "Every webcam went to one server.",
    body: "Each student's camera streamed to our server, and the server checked every video frame for signs of cheating. In testing, with one or two people, it was fine.",
    state: "plan",
  },
  {
    tab: "Five students",
    title: "Five students joined. The server hit 100%.",
    body: "Checking one frame took up to a seventh of a second. With five cameras streaming at once, the server ran out of CPU before a single second could finish.",
    state: "five",
  },
  {
    tab: "The fix",
    title: "Move the checking into each student's browser.",
    body: "Each laptop now checks its own camera and sends only small alerts. The server passes video along without opening it, so it stays steady with 200+ students.",
    state: "fix",
  },
];

/**
 * <FailureStepper>
 *
 * The proctoring collapse in three steps. Tabs (with a sliding underline),
 * the Next button, arrow keys or a horizontal swipe on the panel move
 * through it; the diagram animates between states.
 */
export function FailureStepper({ showLink = true }: { showLink?: boolean }) {
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const s = STEPS[i];
  const go = (n: number) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, n));
    if (next !== i) {
      if (STEPS[next].state === "five") emitAvatarReaction({ kind: "crash" });
      else if (STEPS[next].state === "fix") emitAvatarReaction({ kind: "fixed" });
    }
    setI(next);
  };

  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-card">
      <div
        role="tablist"
        aria-label="What broke, step by step"
        className="relative grid grid-cols-3 border-b border-line"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(i + 1);
          if (e.key === "ArrowLeft") go(i - 1);
        }}
      >
        {STEPS.map((st, n) => (
          <button
            key={st.tab}
            role="tab"
            type="button"
            aria-selected={n === i}
            aria-controls="failure-panel"
            tabIndex={n === i ? 0 : -1}
            onClick={() => go(n)}
            className={cn(
              "flex min-h-14 flex-col items-start justify-center px-3 text-left transition-colors md:px-6",
              n === i ? "text-ink" : "text-ink-4 hover:text-ink-2",
            )}
          >
            <span className="font-mono text-[11px]">{String(n + 1).padStart(2, "0")}</span>
            <span className="text-[13.5px] font-medium md:text-[15px]">{st.tab}</span>
          </button>
        ))}
        <span
          aria-hidden
          className={cn(
            "absolute bottom-0 left-0 h-[2px] w-1/3 transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
            s.state === "five" ? "bg-danger" : "bg-signal-cta",
          )}
          style={{ transform: `translateX(${i * 100}%)` }}
        />
      </div>

      <div
        id="failure-panel"
        role="tabpanel"
        className="grid gap-6 p-5 md:grid-cols-[1fr_1.25fr] md:items-center md:gap-10 md:p-8"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1));
          touch.current = null;
        }}
      >
        <div key={i} className="motion-safe:animate-[fade-up_0.45s_cubic-bezier(0.16,1,0.3,1)_both]">
          <h3 className="display-md">{s.title}</h3>
          <p className="mt-3 max-w-[52ch] text-[16px] leading-relaxed text-ink-2">{s.body}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {i < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => go(i + 1)}
                className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-medium text-paper transition-[background-color,transform] hover:bg-signal-cta active:scale-[0.97]"
              >
                Next: {STEPS[i + 1].tab.toLowerCase()}
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => go(0)}
                className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-5 text-[15px] text-ink-2 transition-[border-color,transform] hover:border-ink active:scale-[0.97]"
              >
                <span aria-hidden className="transition-transform duration-500 group-hover:-rotate-180">↺</span> Start again
              </button>
            )}
            {showLink && (
              <Link href="/work/proctoring-system" className="link-slide inline-flex min-h-11 items-center px-1 text-[15px] font-medium text-accent">
                Read the full case study
              </Link>
            )}
          </div>
          <p className="mt-4 font-mono text-[11.5px] text-ink-4 md:hidden">Swipe the panel to step through</p>
        </div>

        <div className="order-first rounded-2xl border border-line bg-paper p-2 md:order-none md:p-4">
          <ExamFlow state={s.state} className="h-auto w-full" />
        </div>
      </div>
    </div>
  );
}
