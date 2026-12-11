"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type Scenario = "normal" | "busy" | "down";

const SCENARIOS: Record<Scenario, { label: string; steps: { name: string; state: "ok" | "skip" | "fail" | "wait" }[]; result: string }> = {
  normal: {
    label: "Normal day",
    steps: [
      { name: "Request comes in", state: "ok" },
      { name: "Within limits?", state: "ok" },
      { name: "Main model", state: "ok" },
      { name: "Backup model", state: "skip" },
      { name: "Answer saved", state: "ok" },
    ],
    result: "The main model answers. Nothing special happens, which is the point.",
  },
  busy: {
    label: "Too many requests",
    steps: [
      { name: "Request comes in", state: "ok" },
      { name: "Within limits?", state: "wait" },
      { name: "Main model", state: "ok" },
      { name: "Backup model", state: "skip" },
      { name: "Answer saved", state: "ok" },
    ],
    result: "The request waits its turn and is retried, instead of failing for the user or running up the bill.",
  },
  down: {
    label: "Provider is down",
    steps: [
      { name: "Request comes in", state: "ok" },
      { name: "Within limits?", state: "ok" },
      { name: "Main model", state: "fail" },
      { name: "Backup model", state: "ok" },
      { name: "Answer saved", state: "ok" },
    ],
    result: "The main model fails, so the router sends the same request to a backup model. The user never sees the outage.",
  },
};

/**
 * How a model call is handled, as three switchable scenarios. Same steps
 * every time; their states change. Horizontal on laptops, a list on phones.
 */
export function ModelCallDemo() {
  const [s, setS] = useState<Scenario>("normal");
  const sc = SCENARIOS[s];

  return (
    <div className="mt-6 rounded-[22px] border border-line bg-card p-4 md:p-6">
      <div role="radiogroup" aria-label="Scenario" className="flex flex-wrap gap-2">
        {(Object.keys(SCENARIOS) as Scenario[]).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={s === k}
            onClick={() => setS(k)}
            className={cn(
              "min-h-10 rounded-full border px-4 text-[14px] transition-colors",
              s === k ? "border-ink bg-ink text-paper" : "border-line-strong text-ink-2 hover:border-ink",
            )}
          >
            {SCENARIOS[k].label}
          </button>
        ))}
      </div>

      <ol className="mt-5 grid gap-2 md:grid-cols-5 md:gap-3">
        {sc.steps.map((st, i) => (
          <li
            key={st.name}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-3 py-3 text-[14px] transition-colors duration-500 md:flex-col md:items-start md:gap-2",
              st.state === "ok" && "border-ok/40 bg-ok/[0.06]",
              st.state === "fail" && "border-danger/50 bg-danger/[0.06]",
              st.state === "wait" && "border-warn/60 bg-warn/[0.08]",
              st.state === "skip" && "border-line bg-paper opacity-60",
            )}
            style={{ transitionDelay: `${i * 70}ms` }}
          >
            <span
              aria-hidden
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[12px]",
                st.state === "ok" && "bg-ok text-white",
                st.state === "fail" && "bg-danger text-white",
                st.state === "wait" && "bg-warn text-white",
                st.state === "skip" && "bg-line text-ink-4",
              )}
            >
              {st.state === "ok" ? "✓" : st.state === "fail" ? "×" : st.state === "wait" ? "…" : "–"}
            </span>
            <span className="leading-snug">
              {st.name}
              <span className="sr-only">
                : {st.state === "ok" ? "done" : st.state === "fail" ? "failed" : st.state === "wait" ? "waits and retries" : "not needed"}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p key={s} className="mt-4 text-[15px] leading-relaxed text-ink-2 motion-safe:animate-[fade-in_0.4s_both]" aria-live="polite">
        {sc.result}
      </p>
    </div>
  );
}
