import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { lenses, lensByArea } from "@/lib/lenses";
import { projectById } from "@/lib/work-data";
import { person } from "@/lib/person";
import { ProofTile } from "@/components/receipt/receipt";
import { WorkCard } from "@/components/sections/work-card";
import { Button } from "@/components/sections/bits";
import { Closing } from "@/components/sections/closing";
import { InView } from "@/components/sections/in-view";

export const dynamicParams = false;

export function generateStaticParams() {
  return lenses.map((l) => ({ area: l.area }));
}

export async function generateMetadata({ params }: PageProps<"/for/[area]">): Promise<Metadata> {
  const { area } = await params;
  const l = lensByArea(area);
  if (!l) return {};
  return {
    title: `${l.label}: why Shashank`,
    description: l.intro,
    robots: { index: false, follow: true },
  };
}

export default async function LensPage({ params }: PageProps<"/for/[area]">) {
  const { area } = await params;
  const l = lensByArea(area);
  if (!l) notFound();

  return (
    <>
      <section className="container-site pt-10 md:pt-16">
        <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-line pb-4">
          <Link
            href="/work"
            className="inline-flex min-h-9 items-center rounded-full border border-line-strong bg-card/60 px-3.5 text-[13.5px] text-ink-2 transition-colors hover:border-ink hover:text-ink"
          >
            ← All work
          </Link>
          {lenses.map((item) => (
            <Link
              key={item.area}
              href={`/for/${item.area}`}
              aria-current={item.area === l.area ? "page" : undefined}
              className={
                item.area === l.area
                  ? "inline-flex min-h-9 items-center rounded-full bg-ink px-3.5 text-[13.5px] font-medium text-paper"
                  : "inline-flex min-h-9 items-center rounded-full border border-line-strong bg-card/60 px-3.5 text-[13.5px] text-ink-2 transition-colors hover:border-ink hover:text-ink"
              }
            >
              {item.label}
            </Link>
          ))}
        </div>
        <p className="kicker">
          For {l.label.toLowerCase()} teams
        </p>
        <h1 className="display-xl mt-3 max-w-[17ch]">{l.title}</h1>
        <p className="mt-5 max-w-[56ch] text-[18px] leading-relaxed text-ink-2 md:text-[20px]">{l.intro}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button href="/contact">Write to me</Button>
          <Button href={person.resumeUrl} variant="secondary">
            Resume <span aria-hidden>↗</span>
          </Button>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-line pt-6 md:grid-cols-3">
          {l.proof.map((r) => (
            <ProofTile key={r.label} receipt={r} />
          ))}
        </div>
      </section>

      <section className="container-site mt-20 md:mt-24">
        <h2 className="display-md">What I&apos;d bring</h2>
        <InView as="ol" className="mt-6 grid gap-px overflow-hidden rounded-[22px] border border-line bg-line md:grid-cols-3">
          {l.bring.map((b, i) => (
            <li key={b.title} className="rise bg-card p-6" style={{ ["--d" as string]: i }}>
              <span className="font-mono text-[12px] text-accent">0{i + 1}</span>
              <p className="mt-2 font-display text-[22px] font-medium leading-tight tracking-[-0.02em]">{b.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{b.line}</p>
            </li>
          ))}
        </InView>
      </section>

      <section className="container-site mt-20 md:mt-24">
        <h2 className="display-md">The work, most relevant first</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {l.order.map((id, i) => {
            const p = projectById(id);
            return p ? <WorkCard key={id} project={p} index={i} /> : null;
          })}
        </div>
      </section>

      <Closing />
    </>
  );
}
