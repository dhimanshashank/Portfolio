import Link from "next/link";
import { STRENGTHS } from "@/lib/skills";
import { InView } from "./in-view";
import { TechStack } from "./tech-stack";

const PROOF_LINKS = [
  { href: "/work/messaging-system#history", label: "−70% chat reply time" },
  { href: "/work/proctoring-system", label: "200+ live exam streams" },
  { href: "/work/ai-features", label: "3 AI features in daily use" },
  { href: "/writing#lost-recordings", label: "Crash-safe S3 recordings" },
] as const;

/**
 * <StrengthBento>
 *
 * A clean 2×2 ruled engineering ledger matching the site's notebook aesthetic:
 * each area pairs what I build with the tools used and a direct jump to the
 * production system or incident that proves it.
 */
export function StrengthBento() {
  return (
    <InView className="mt-10 grid gap-px overflow-hidden rounded-[24px] border border-line bg-line md:grid-cols-2">
      {STRENGTHS.map((s, i) => {
        const proof = PROOF_LINKS[i];
        return (
          <article
            key={s.title}
            className="rise group flex flex-col justify-between bg-card p-7 transition-colors duration-200 hover:bg-paper-soft/55 lg:p-9"
            style={{ ["--d" as string]: i }}
          >
            <div>
              <h3 className="font-display text-[25px] font-medium leading-tight tracking-[-0.02em] text-ink lg:text-[28px]">
                {s.title}
              </h3>
              <p className="mt-2.5 max-w-[44ch] text-[15.5px] leading-relaxed text-ink-2">
                {s.line}
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-5">
              <TechStack items={s.tools} />
              {proof && (
                <Link
                  href={proof.href}
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink-2 underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                >
                  {proof.label} <span aria-hidden>→</span>
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </InView>
  );
}
