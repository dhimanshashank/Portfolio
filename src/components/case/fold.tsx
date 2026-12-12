"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * <Fold>
 *
 * A smooth accordion. The panel's grid row eases from 0fr to 1fr, so it
 * opens to its real height with nothing measured in JavaScript, and the
 * content settles in just behind it. Closed panels are inert, so keyboard
 * and screen-reader users skip what they can't see.
 */
export function Fold({
  title,
  icon,
  children,
  className,
}: {
  title: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={cn("fold rounded-[16px] border border-line bg-card", className)} data-open={open || undefined}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="fold-head flex min-h-12 w-full items-center justify-between gap-3 rounded-[16px] px-5 text-left text-[15px] font-medium"
      >
        {/* Icon and title each get their own wrapper: elements handed over from a
            server component trip React's list-key check when they sit side by side. */}
        <span className="flex items-center gap-2">
          {icon ? <span className="contents">{icon}</span> : null}
          <span>{title}</span>
        </span>
        <span aria-hidden className="fold-icon relative grid h-7 w-7 place-items-center rounded-full border border-line text-ink-3">
          <span className="absolute h-[1.5px] w-3 rounded bg-current" />
          <span className="fold-icon-v absolute h-3 w-[1.5px] rounded bg-current" />
        </span>
      </button>
      <div id={id} className="fold-panel" inert={!open}>
        <div className="min-h-0 overflow-hidden">
          <div className="fold-body">{children}</div>
        </div>
      </div>
    </div>
  );
}
