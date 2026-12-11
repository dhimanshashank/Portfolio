"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ExamFlow } from "@/components/diagrams/exam-flow";

const COPY = {
  before: [
    ["Each student's laptop", "Sends its full video, does no checking"],
    ["Our server", "Opens and checks every frame: 100% at 5 students"],
    ["Reviewer's screen", "Alerts stall"],
  ],
  after: [
    ["Each student's laptop", "Checks its own camera, sends small alerts"],
    ["Our server", "Passes video along unopened; steady at 200+"],
    ["Reviewer's screen", "Alerts arrive in 110ms"],
  ],
} as const;

/** Before/after switch for where the video checking happens. */
export function MoveTheWork() {
  const [mode, setMode] = useState<"before" | "after">("before");

  return (
    <div className="mt-6 rounded-[22px] border border-line bg-card p-4 md:p-6">
      <div role="radiogroup" aria-label="Show the design" className="relative inline-grid grid-cols-2 rounded-full border border-line-strong p-1">
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
            mode === "before" ? "bg-danger" : "translate-x-full bg-ok",
          )}
        />
        {(["before", "after"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "relative z-10 min-h-10 rounded-full px-5 text-[15px] font-medium transition-colors duration-300",
              mode === m ? "text-white" : "text-ink-3 hover:text-ink",
            )}
          >
            {m === "before" ? "First design" : "Final design"}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-line bg-paper p-2 md:p-4">
        <ExamFlow state={mode === "before" ? "five" : "fix"} className="h-auto w-full" />
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {COPY[mode].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-paper px-4 py-3">
            <dt className="font-mono text-[12px] text-ink-4">{k}</dt>
            <dd key={v} className="mt-1 text-[15px] leading-snug motion-safe:animate-[fade-in_0.4s_both]">
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
