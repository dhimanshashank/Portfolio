import Link from "next/link";
import Image from "next/image";
import type { Project, Receipt } from "@/lib/work-data";
import { ProofTile, ProofNumber } from "@/components/receipt/receipt";
import { Button, StatusTag } from "@/components/sections/bits";
import { TechStack } from "@/components/sections/tech-stack";
import { InView } from "@/components/sections/in-view";
import { cn } from "@/lib/utils";
import { Fold } from "./fold";

/**
 * Top of a case study: what it is in plain words, the facts, the proof.
 * `actions` moves the live and code links up under the first line as buttons,
 * for a product people can use right now.
 */
export function CaseHeader({ project, kicker, actions = false }: { project: Project; kicker?: string; actions?: boolean }) {
  const p = project;
  const liveLabel = p.liveLabel ?? "Live demo";
  const repoLabel = p.repoLabel ?? "Demo code";
  return (
    <header className="container-site pt-8 md:pt-14">
      <Link href="/work" className="inline-flex min-h-11 items-center gap-2 text-[15px] text-ink-3 hover:text-ink">
        <span aria-hidden>←</span> All work
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <StatusTag status={p.status} />
        {kicker && <span className="text-[13px] text-ink-4">{kicker}</span>}
      </div>
      <h1 className="display-xl mt-4 max-w-[16ch]">{p.caseTitle ?? p.title}</h1>
      <p className="mt-5 max-w-[56ch] text-[19px] leading-relaxed text-ink-2 md:text-[21px]">{p.oneLiner}</p>
      {actions && (
        <div className="mt-7 flex flex-wrap gap-3">
          {p.live && <Button href={p.live}>{liveLabel} ↗</Button>}
          {p.repo && (
            <Button href={p.repo} variant="secondary">
              {repoLabel} ↗
            </Button>
          )}
        </div>
      )}

      {p.caseArt && (
        <div className="case-art relative mt-8 aspect-[2.2/1] overflow-hidden rounded-[22px] border border-line bg-paper-soft md:mt-10">
          <Image
            src={p.caseArt}
            alt=""
            fill
            priority
            sizes="(max-width: 1200px) 100vw, 1200px"
            quality={90}
            className="object-cover mix-blend-multiply"
          />
        </div>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-5 text-[15px] md:grid-cols-4">
        <div>
          <dt className="text-[13px] text-ink-4">Where</dt>
          <dd className="mt-0.5">{p.org}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-ink-4">When</dt>
          <dd className="mt-0.5">{p.period}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-ink-4">My part</dt>
          <dd className="mt-0.5">{p.myPart ?? "Design to production"}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-ink-4">{actions && p.nextRelease ? "Next release" : p.live ? "Try it" : "Status"}</dt>
          <dd className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1">
            {actions && p.nextRelease ? (
              p.nextRelease
            ) : p.live ? (
              <a href={p.live} target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline underline-offset-4">
                {liveLabel} ↗
              </a>
            ) : (
              p.status
            )}
            {p.repo && !actions && (
              <a href={p.repo} target="_blank" rel="noopener noreferrer" className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink">
                {repoLabel} ↗
              </a>
            )}
          </dd>
        </div>
      </dl>

      {p.proof.length > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3">
          {p.proof.map((r) => (
            <ProofTile key={r.label} receipt={r} />
          ))}
        </div>
      )}

      <TechStack items={p.stack} labels size={38} className="mt-8" />
    </header>
  );
}

/**
 * One section of a case study, laid out like a design doc: a numbered label
 * on the left (sticky on laptops), the writing on the right.
 */
export function DocSection({
  n,
  label,
  title,
  id,
  children,
  wide = false,
}: {
  n: string;
  label: string;
  title: React.ReactNode;
  id?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <section id={id} className="container-site mt-20 scroll-mt-24 md:mt-28">
      <div className="grid gap-4 md:grid-cols-[180px_1fr] md:gap-10">
        <div className="md:sticky md:top-[calc(var(--nav-h)+24px)] md:self-start">
          <p className="flex items-baseline gap-2 text-[14px] text-ink-3">
            <span className="font-mono text-[12px] text-accent">{n}</span>
            {label}
          </p>
        </div>
        <div className={cn("min-w-0", !wide && "max-w-[44rem]")}>
          <h2 className="display-md">{title}</h2>
          <div className="prose-doc mt-5">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** Before → after, one row per measure. "After" values open receipts. */
export function BeforeAfter({
  rows,
}: {
  rows: { label: string; before: string; after: string; receipt?: Receipt }[];
}) {
  return (
    <InView className="overflow-hidden rounded-[18px] border border-line bg-card">
      <div className="grid grid-cols-[1.3fr_0.8fr_0.9fr] gap-3 border-b border-line bg-paper-soft px-4 py-2.5 text-[13px] text-ink-4 md:px-6">
        <span>Measure</span>
        <span>Before</span>
        <span>After</span>
      </div>
      {rows.map((r, i) => (
        <div
          key={r.label}
          className="rise grid grid-cols-[1.3fr_0.8fr_0.9fr] items-baseline gap-3 border-b border-line px-4 py-4 last:border-b-0 md:px-6"
          style={{ ["--d" as string]: i }}
        >
          <span className="text-[15px] leading-snug text-ink-2">{r.label}</span>
          <span className="font-mono text-[15px] text-ink-4 line-through decoration-ink/30">{r.before}</span>
          <span className="font-display text-[22px] font-medium leading-none tracking-[-0.02em] md:text-[26px]">
            {r.receipt ? <ProofNumber receipt={r.receipt}>{r.after}</ProofNumber> : r.after}
          </span>
        </div>
      ))}
    </InView>
  );
}

/** Folded "for engineers" detail. Closed by default so plain readers can skip it. */
export function ForEngineers({ title = "The technical version", children }: { title?: string; children: React.ReactNode }) {
  return (
    <Fold className="mt-6" title={title} icon={<span className="font-mono text-[12px] text-accent">{"</>"}</span>}>
      <div className="prose-doc border-t border-line px-5 pb-5 pt-4 text-[15px]">{children}</div>
    </Fold>
  );
}

export function CodeBlock({ filename, code, note }: { filename: string; code: string; note?: string }) {
  return (
    <figure className="mt-5 overflow-hidden rounded-[16px] bg-void text-bone">
      <figcaption className="flex items-center justify-between border-b border-hairline-void px-4 py-2.5 font-mono text-[12px] text-bone-3">
        {filename}
      </figcaption>
      <pre className="scroll-hint-x-dark overflow-x-auto px-4 py-4 font-mono text-[13px] leading-relaxed">
        <code>{code}</code>
      </pre>
      {note && <p className="border-t border-hairline-void px-4 py-3 text-[14px] leading-relaxed text-bone-2">{note}</p>}
    </figure>
  );
}

export function NextCase({ href, title, line }: { href: string; title: string; line: string }) {
  return (
    <div className="container-site mt-24 md:mt-32">
      <Link
        href={href}
        data-cursor="Read next"
        className="group flex flex-col gap-2 rounded-[26px] border border-line bg-card p-7 transition-colors hover:border-ink md:flex-row md:items-end md:justify-between md:p-10"
      >
        <div>
          <p className="text-[14px] text-ink-3">Next case study</p>
          <p className="display-md mt-2">{title}</p>
          <p className="mt-2 max-w-[52ch] text-[16px] text-ink-2">{line}</p>
        </div>
        <span aria-hidden className="text-[32px] transition-transform group-hover:translate-x-1">→</span>
      </Link>
    </div>
  );
}
