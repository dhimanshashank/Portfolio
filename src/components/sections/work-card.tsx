import Link from "next/link";
import Image from "next/image";
import type { Project } from "@/lib/work-data";
import { ProofNumber } from "@/components/receipt/receipt";
import { InView } from "./in-view";
import { Motif } from "./motifs";
import { StatusTag } from "./bits";
import { TechStack } from "./tech-stack";
import { cn } from "@/lib/utils";

/**
 * One project, as a card. The whole card opens the case study (stretched
 * title link), except the proof numbers, which open their receipts.
 */
export function WorkCard({ project, className }: { project: Project; index?: number; className?: string }) {
  const p = project;
  const href = `/work/${p.slug}`;
  return (
    <InView
      as="article"
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-card transition-[border-color,box-shadow,transform] duration-300 active:scale-[0.99] hover:-translate-y-1 hover:border-line-strong hover:shadow-[0_24px_48px_-32px_rgba(18,17,16,0.35)]",
        className,
      )}
    >
      <div className={cn("draw relative flex items-center", p.art ? "aspect-[2/1]" : "aspect-[5/2]", "justify-center border-b border-line bg-paper-soft text-ink-2")}>
        {p.art ? (
          <Image src={p.art} alt="" fill sizes="(max-width: 768px) 85vw, 600px" quality={90} className="motif-drift object-cover mix-blend-multiply" />
        ) : (
          <Motif id={p.id} className="motif-drift h-[78%] w-auto" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusTag status={p.status} />
          <span className="text-[13px] text-ink-4">
            {p.org} · {p.period}
          </span>
        </div>
        <h3 className="mt-3 font-display text-[26px] font-medium leading-tight tracking-[-0.02em] md:text-[30px]">
          <Link href={href} data-cursor="Read the story" className="after:absolute after:inset-0 after:content-['']">
            {p.title}
          </Link>
        </h3>
        <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{p.oneLiner}</p>

        {p.proof.length > 0 ? (
          <dl className="relative z-10 mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-line pt-4">
            {p.proof.slice(0, 2).map((r) => (
              <div key={r.label} className="min-w-0">
                <dt className="sr-only">{r.label}</dt>
                <dd>
                  <ProofNumber receipt={r} className="font-display text-[28px] font-medium leading-none tracking-[-0.02em]" />
                  <span className="mt-1 block text-[13px] leading-snug text-ink-3">{r.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-5 border-t border-line pt-4 text-[14px] text-ink-3">
            Numbers land with each shipped version.
          </p>
        )}

        <TechStack items={p.stack.slice(0, 6)} className="relative z-10 mt-auto hidden pt-6 md:block" />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
          <span className="inline-flex items-center gap-2 text-[15px] font-medium text-ink">
            {p.status === "In development" ? "See the build plan" : "Read the case study"}
            <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
          </span>
          {p.status === "Live, early version" && p.live && (
            <a
              href={p.live}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="Open the app"
              className="relative z-10 inline-flex min-h-11 items-center text-[15px] font-medium text-accent underline underline-offset-4"
            >
              {p.liveLabel ?? "Live demo"} ↗
            </a>
          )}
        </div>
      </div>
    </InView>
  );
}
