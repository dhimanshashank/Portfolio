import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { projects, moreWork } from "@/lib/work-data";
import { person } from "@/lib/person";
import { lenses } from "@/lib/lenses";
import { SectionHead, Chip } from "@/components/sections/bits";
import { WorkCard } from "@/components/sections/work-card";
import { ProofNumber } from "@/components/receipt/receipt";
import { Closing } from "@/components/sections/closing";
import { InView } from "@/components/sections/in-view";
import { artUrl } from "@/lib/assets";
import { JsonLd } from "@/components/seo/json-ld";
import { workGraph } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Work",
  description:
    "Online exam proctoring for 200+ students, three AI features in daily use, a chat system 70% faster, and Tracklane, built in public.",
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  return (
    <>
      <JsonLd data={workGraph()} />
      <section className="container-site pt-10 md:pt-16">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_260px] lg:grid-cols-[1fr_320px]">
          <SectionHead
            as="h1"
            kicker="Work"
            title="Systems people use every day."
            lede="Each one starts with what it does for people. The technical detail is there when you want it, and every number opens its proof."
          />
          <div className="spin-slow relative mx-auto hidden aspect-square w-full max-w-[320px] md:block">
            <Image src={artUrl("/art/gyroscope.webp")} alt="" fill sizes="320px" quality={90} className="object-contain mix-blend-multiply" priority />
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2 border-y border-line py-4">
          <span className="mr-1 font-mono text-[11.5px] uppercase tracking-[0.08em] text-ink-4">
            View by team
          </span>
          <span className="inline-flex min-h-9 items-center rounded-full bg-ink px-3.5 text-[13.5px] font-medium text-paper">
            All work
          </span>
          {lenses.map((l) => (
            <Link
              key={l.area}
              href={`/for/${l.area}`}
              className="inline-flex min-h-9 items-center rounded-full border border-line-strong bg-card/60 px-3.5 text-[13.5px] text-ink-2 transition-colors hover:border-ink hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
          <a
            href={person.github.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex min-h-9 items-center gap-1.5 text-[13.5px] font-medium text-ink-2 underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
          >
            GitHub ({person.github.handle}) ↗
          </a>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {projects.map((p, i) => (
            <WorkCard key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>

      <section className="container-site mt-24 md:mt-28">
        <h2 className="display-md">Smaller pieces</h2>
        <InView as="ul" className="mt-6 border-t border-line">
          {moreWork.map((w, i) => (
            <li
              key={w.id}
              className="rise grid gap-3 border-b border-line py-6 md:grid-cols-[220px_1fr_160px] md:gap-8"
              style={{ ["--d" as string]: i }}
            >
              <div>
                <p className="text-[17px] font-medium">{w.title}</p>
                <p className="text-[14px] text-ink-4">
                  {w.org} · {w.year}
                </p>
              </div>
              <div>
                <p className="text-[16px] leading-relaxed text-ink-2">{w.line}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {w.stack.map((s) => (
                    <Chip key={s}>{s}</Chip>
                  ))}
                </div>
              </div>
              <div className="md:text-right">
                {w.proof && (
                  <>
                    <ProofNumber receipt={w.proof} className="font-display text-[26px] font-medium leading-none" />
                    <p className="mt-1 text-[13px] text-ink-3">{w.proof.label}</p>
                  </>
                )}
                {w.live && (
                  <a
                    href={w.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-11 items-center text-[15px] font-medium text-accent underline underline-offset-4"
                  >
                    Live demo ↗
                  </a>
                )}
              </div>
            </li>
          ))}
        </InView>
      </section>

      <Closing />
    </>
  );
}
