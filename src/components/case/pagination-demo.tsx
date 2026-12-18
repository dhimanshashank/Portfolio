"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 50;

/**
 * Interactive comparison of OFFSET vs keyset cursor pagination as a user
 * scrolls deeper into chat history (page 1 → page 500).
 */
export function PaginationDemo() {
  const [page, setPage] = useState(1);
  const offsetSkipped = (page - 1) * PAGE_SIZE;
  const offsetRows = offsetSkipped + PAGE_SIZE;
  const offsetPct = Math.min(100, Math.max(4, (page / 500) * 100));
  const deep = page >= 50;

  return (
    <div className="mt-6 rounded-[22px] border border-line bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="chat-page-slider" className="text-[14px] font-medium text-ink-2">
          Scroll depth into chat history
        </label>
        <span className="font-mono text-[13px] text-ink">
          Page {page} <span className="text-ink-4">· {offsetRows.toLocaleString()} messages back</span>
        </span>
      </div>

      <input
        id="chat-page-slider"
        type="range"
        min={1}
        max={500}
        step={1}
        value={page}
        onChange={(e) => setPage(Number(e.target.value))}
        className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-line accent-signal-cta"
      />
      <div className="mt-1.5 flex justify-between font-mono text-[11px] text-ink-4">
        <button type="button" onClick={() => setPage(1)} className="hover:text-ink">Page 1</button>
        <button type="button" onClick={() => setPage(50)} className="hover:text-ink">Page 50</button>
        <button type="button" onClick={() => setPage(250)} className="hover:text-ink">Page 250</button>
        <button type="button" onClick={() => setPage(500)} className="hover:text-ink">Page 500</button>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-paper p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[12px] text-ink-3">OFFSET {offsetSkipped}</span>
            <span className={cn("font-mono text-[13px] font-medium", deep ? "text-danger" : "text-ink-2")}>
              {offsetRows.toLocaleString()} rows read
            </span>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-line/70">
            <div
              className={cn(
                "h-full rounded-full transition-[width,background-color] duration-200",
                deep ? "bg-danger" : "bg-ink-3",
              )}
              style={{ width: `${offsetPct}%` }}
            />
          </div>
          <p className="mt-3 text-[13.5px] leading-snug text-ink-3">
            {offsetSkipped === 0
              ? "Fast on page 1 — reads 50 rows and returns them."
              : `Reads and throws away ${offsetSkipped.toLocaleString()} newer rows first. If a message arrives mid-scroll, rows shift and duplicate.`}
          </p>
        </div>

        <div className="rounded-2xl border border-ok/40 bg-ok/[0.04] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[12px] text-ink-3">WHERE id &lt; $cursor</span>
            <span className="font-mono text-[13px] font-medium text-ok">{PAGE_SIZE} rows read</span>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-line/70">
            <div className="h-full w-[4%] rounded-full bg-ok" />
          </div>
          <p className="mt-3 text-[13.5px] leading-snug text-ink-2">
            Jumps straight to the cursor in the index. Page {page} costs the exact same as page 1, and new messages never shift what you&apos;re reading.
          </p>
        </div>
      </div>
    </div>
  );
}
