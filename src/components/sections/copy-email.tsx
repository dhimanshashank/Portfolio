"use client";

import { useState } from "react";
import { emitAvatarReaction } from "@/lib/avatar-events";
import { cn } from "@/lib/utils";

/**
 * Copies the email address. The label and a drawn tick swap in place
 * (same width, no layout jump) and swap back after a moment.
 */
export function CopyEmail({ email, tone = "dark" }: { email: string; tone?: "dark" | "light" }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      data-cursor={copied ? "Copied" : "Copy"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setCopied(true);
          emitAvatarReaction({ kind: "copied" });
          setTimeout(() => setCopied(false), 1800);
        } catch {
          window.location.href = `mailto:${email}`;
        }
      }}
      className={cn(
        "press relative inline-flex min-h-12 items-center justify-center overflow-hidden whitespace-nowrap rounded-full border px-4 text-[14px] transition-colors sm:px-6 sm:text-[15.5px]",
        tone === "dark" ? "border-paper/25 text-paper hover:border-paper" : "border-line-strong text-ink hover:border-ink",
        copied && (tone === "dark" ? "border-ok text-paper" : "border-ok"),
      )}
    >
      <span
        className={cn(
          "transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          copied ? "-translate-y-3 opacity-0" : "translate-y-0 opacity-100",
        )}
      >
        Copy {email}
      </span>
      <span
        aria-hidden={!copied}
        className={cn(
          "absolute inset-0 flex items-center justify-center gap-2 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          copied ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
        )}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <path
            d="M3 8.5 6.5 12 13 4.5"
            fill="none"
            stroke="var(--ok)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            style={{ strokeDasharray: 1, strokeDashoffset: copied ? 0 : 1, transition: "stroke-dashoffset .4s .1s" }}
          />
        </svg>
        Copied
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? "Email copied" : ""}
      </span>
    </button>
  );
}
