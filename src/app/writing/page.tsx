import type { Metadata } from "next";
import Image from "next/image";
import { MeArt } from "@/components/sections/me-art";
import { articles, incidents, upcoming } from "@/lib/writing";
import { SectionHead, Chip } from "@/components/sections/bits";
import { ForEngineers } from "@/components/case/case-parts";
import { Closing } from "@/components/sections/closing";

export const metadata: Metadata = {
  title: "Writing",
  description:
    "Long write-ups and short incident notes: what broke in production, why, and how it was fixed, in plain words first.",
  alternates: { canonical: "/writing" },
};

export default function WritingPage() {
  return (
    <>
      <section className="container-site relative pt-10 md:pt-16">
        <MeArt pose="think" motion="rise" priority sizes="170px" className="pointer-events-none absolute right-8 top-6 hidden w-[170px] lg:block xl:right-16" />
        <SectionHead
          as="h1"
          kicker="Writing"
          title="What broke, and what I learned."
          lede="Postmortems and build notes from real production issues, with the queries and logs attached."
        />

        <div className="mt-12 grid gap-4">
          {articles.map((a) => (
            <a
              key={a.url}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group grid gap-4 rounded-[24px] border border-line bg-card p-6 transition-colors hover:border-ink md:grid-cols-[1fr_auto] md:items-end md:p-10"
            >
              <div>
                <p className="text-[13px] text-ink-4">
                  Long read · {a.minutes} min · {a.date}
                </p>
                <h2 className="display-md mt-2 max-w-[24ch]">{a.title}</h2>
                <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-ink-2">{a.line}</p>
              </div>
              <span className="inline-flex items-center gap-2 text-[15px] font-medium">
                Read it <span aria-hidden className="transition-transform group-hover:translate-x-0.5">↗</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="container-site mt-20 md:mt-24">
        <h2 className="display-md">Incident notes</h2>
        <div className="mt-6 grid gap-6">
          {incidents.map((n) => (
            <article key={n.id} id={n.id} className="group scroll-mt-24 rounded-[24px] border border-line bg-card p-6 md:p-10">
              <div className="grid gap-6 md:grid-cols-[1.25fr_0.95fr] md:items-center md:gap-10">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink-4">
                    <span className="rounded-full bg-danger/10 px-2.5 py-1 font-mono text-[11px] text-danger">INCIDENT</span>
                    <span>{n.date}</span>
                  </div>
                  <h3 className="mt-3 font-display text-[28px] font-medium leading-tight tracking-[-0.02em] md:text-[34px]">
                    {n.title}
                  </h3>
                </div>
                {n.art && (
                  <div className="relative aspect-[16/9] overflow-hidden rounded-[18px] border border-line bg-paper-soft">
                    <Image
                      src={n.art.src}
                      alt={n.art.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 440px"
                      quality={90}
                      className="object-cover mix-blend-multiply transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                )}
              </div>
              <dl className="mt-7 grid gap-6 border-t border-line pt-6 md:grid-cols-3">
                {[
                  ["What happened", n.what],
                  ["Why", n.why],
                  ["The fix", n.fix],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[14px] font-medium text-ink">{k}</dt>
                    <dd className="mt-1.5 text-[15.5px] leading-relaxed text-ink-2">{v}</dd>
                  </div>
                ))}
              </dl>
              <ForEngineers>
                <pre className="scroll-hint-x-dark overflow-x-auto rounded-xl bg-void p-4 font-mono text-[12.5px] leading-relaxed text-bone">
                  {n.evidence}
                </pre>
                <p>{n.technical}</p>
                <div className="flex flex-wrap gap-1.5">
                  {n.tags.map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                </div>
              </ForEngineers>
            </article>
          ))}
        </div>
      </section>

      <section className="container-site mt-20 md:mt-24">
        <h2 className="display-md">Coming next</h2>
        <ul className="mt-6 border-t border-line">
          {upcoming.map((u) => (
            <li key={u} className="flex items-start justify-between gap-4 border-b border-line py-4 text-[16px] text-ink-2">
              <span>{u}</span>
              <span className="shrink-0 text-[13px] text-ink-4">In progress</span>
            </li>
          ))}
        </ul>
      </section>

      <Closing title="Want the long version of something?" line="Ask about any system here and I'll walk you through it." />
    </>
  );
}
